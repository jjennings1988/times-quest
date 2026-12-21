/* 0.52 "One button, one finish line": today's expedition (remember → learn → build),
   read aloud, and hints that name the slip the child actually made. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const Mistakes=require('../public/mistakes'),Narrator=require('../public/narrate'),Expedition=require('../public/expedition');
let checks=0;
function check(name,condition){assert.ok(condition,name);checks++;}
const pause=()=>new Promise(r=>setTimeout(r,18));
const slip=(text,given)=>Mistakes.diagnose({text},given);

async function main(){
  // ---- the mistake a wrong answer shows ----
  check('one group short is named with the fix',slip('7 × 8',48).kind==='short'&&slip('7 × 8',48).text==='48 is 6 groups of 8. You need 7: add one more 8.');
  check('one short the other way round is named too',slip('7 × 8',49).kind==='short'&&slip('7 × 8',49).text.includes('7 groups of 7')&&slip('7 × 8',49).text.includes('one more 7'));
  check('one group too many',slip('7 × 8',64).kind==='over'&&slip('7 × 8',63).kind==='over'&&slip('7 × 8',64).text.includes('take one 8 away'));
  check('adding instead of multiplying',slip('6 × 7',13).kind==='added'&&slip('6 × 7',13).text.startsWith('6 + 7 is 13.'));
  check('swapped digits',slip('7 × 8',65).kind==='swapped'&&slip('6 × 9',45).kind==='swapped');
  check('a neighbouring fact in the same table',slip('7 × 8',40).kind==='neighbour'&&slip('7 × 8',40).text==='40 is 5 groups of 8. This one is 7 groups of 8.'&&slip('7 × 8',21).text.includes('7 groups of 3'));
  check('a zero fact answered with the other number',slip('7 × 0',7).kind==='zero'&&slip('0 × 4',4).kind==='zero'&&slip('7 × 0',3)===null);
  check('ten groups answered without the tens',slip('10 × 7',7).kind==='tens'&&slip('4 × 10',4).kind==='tens');
  check('a near miss',slip('7 × 8',55).kind==='near'&&slip('7 × 8',58).kind==='near');
  check('division and missing-number questions check the guess by multiplying',slip('42 ÷ 7',5).text==='7 groups of 5 make 35, not 42. Try a bigger number.'&&slip('7 × ? = 42',8).kind==='share-high');
  check('a right answer, a blank, or an unrelated guess says nothing',slip('7 × 8',56)===null&&slip('7 × 8',NaN)===null&&slip('7 × 8',3)===null&&slip('42 ÷ 7',6)===null&&Mistakes.diagnose({},5)===null);
  check('the question as written sets the wording (8 × 7 is 8 groups of 7)',slip('8 × 7',49).text==='49 is 7 groups of 7. You need 8: add one more 7.');
  {let named=0,total=0;for(let a=2;a<=12;a++)for(let b=2;b<=12;b++)for(const g of [(a-1)*b,a*(b-1),(a+1)*b,a+b]){if(g===a*b)continue;total++;if(slip(`${a} × ${b}`,g))named++;}
    check('every one-group and adding slip from 2 × 2 to 12 × 12 is recognised',named===total&&total>400);}
  for(let a=0;a<=12;a++)for(let b=0;b<=12;b++)for(let g=0;g<=160;g+=7){const d=slip(`${a} × ${b}`,g);if(d)assert.ok(!/undefined|NaN|Infinity/.test(d.text)&&d.text.length<140,`${a}×${b} given ${g}: ${d.text}`);}
  checks++;

  // ---- words a voice can say ----
  const say=Narrator.speechText;
  check('times, equals and unknowns are spoken as words',say('7 × 8 = ?')==='7 times 8 equals what'&&say('9 × 6 = 60 − 6')==='9 times 6 equals 60 minus 6'&&say('7 × ? = 42')==='7 times what equals 42');
  check('division, arrows and families',say('42 ÷ 7')==='42 divided by 7'&&say('7 → 14 → 28')==='7, then 14, then 28'&&say('Learn the ×6s')==='Learn the times 6s');
  check('markup, entities and symbols are dropped',say('<b>Double it!</b><br>8 + 8 = <em>16</em> ✓ 💡')==='Double it!. 8 + 8 equals 16'||say('<b>Double it!</b><br>8 + 8 = <em>16</em> ✓ 💡')==='Double it! 8 + 8 equals 16');
  check('empty or missing text says nothing',say('')===''&&say(null)===''&&say('<i></i>')==='');
  check('without a voice, no button is drawn and nothing is spoken',Narrator.supported()===false&&Narrator.button('Hello')===''&&Narrator.speak('Hello')===false);

  // ---- today's expedition rules ----
  const D='2026-11-14';
  {const v=Expedition.view(null,D,{due:5});
    check('a returning day starts with remembering',v.next==='remember'&&!v.complete&&v.steps.map(s=>s.id).join()==='remember,learn,build'&&v.steps[0].current);
    check('with nothing to remember, the day starts at learning',Expedition.view(null,D,{due:2}).next==='learn'&&Expedition.view(null,D,{due:0}).steps[0].state==='clear');}
  {let t=Expedition.mark(null,D,'remember');check('after the warm-up comes learning',Expedition.view(t,D,{due:5}).next==='learn');
    t=Expedition.mark(t,D,'learn');check('after learning comes building',Expedition.view(t,D,{due:5}).next==='build'&&!Expedition.view(t,D,{due:5}).complete);
    t=Expedition.mark(t,D,'build');const v=Expedition.view(t,D,{due:5});check('three steps make a finished day, cheered once',v.complete&&v.cheer&&v.next===null&&!Expedition.view(Expedition.mark(t,D,'cheered'),D,{due:5}).cheer);
    check('a new day starts fresh',!Expedition.view(t,'2026-11-15',{due:0}).complete&&Expedition.normalize(t,'2026-11-15').learn===false);}
  check('a skipped warm-up never blocks the finish line',Expedition.view({day:D,skipRemember:true,learn:true,build:true},D,{due:6}).complete&&Expedition.view({day:D,skipRemember:true},D,{due:6}).steps[0].state==='skipped');
  check('rounds count for the right step; other play counts for none',Expedition.stepForMode('review')==='remember'&&['lesson','trial','boss','fact-trail','practice'].every(m=>Expedition.stepForMode(m)==='learn')&&Expedition.stepForMode('siege')===null&&Expedition.stepForMode('speed')===null);
  check('damaged records are ignored',Expedition.normalize('x',D).learn===false&&Expedition.normalize({day:D,learn:'yes'},D).learn===false&&Expedition.mark(null,D,'nonsense').learn===false);

  // ---- in the app ----
  const source=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8').replace(/<script src="([^"]+\.js)"><\/script>/g,(_,name)=>`<script>${fs.readFileSync(path.join(__dirname,'../public',name),'utf8')}</script>`);
  const errors=[],spoken=[];
  const dom=new JSDOM(source,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://session.test/',beforeParse(w){
    w.HTMLElement.prototype.scrollIntoView=()=>{};w.confirm=()=>true;w.addEventListener('error',e=>errors.push(e.message));
    const original=w.setTimeout.bind(w);w.setTimeout=(fn,ms,...args)=>original(fn,Math.min(ms,4),...args);
    // A stand-in voice, so the read-aloud path runs.
    w.SpeechSynthesisUtterance=function(text){this.text=text;};w.speechSynthesis={cancel(){},getVoices(){return [];},speak(u){spoken.push(u.text);}};
  }});
  const w=dom.window,ev=s=>w.eval(s),$=id=>w.document.getElementById(id);
  await pause();
  const fresh=()=>{ev('quiz=null;state=defaultState();migrateState();state.journey.onboardingDone=true;');spoken.length=0;};
  const type=async n=>{w.pressKey('back');w.pressKey('back');w.pressKey('back');for(const digit of String(n))w.pressKey(digit);w.pressKey('enter');await pause();await pause();};
  try{
    check('the app boots with the new modules',errors.length===0&&ev('typeof Mistakes.diagnose')==='function'&&ev('typeof Expedition.view')==='function'&&ev('Narrator.supported()'));
    fresh();
    check('reading aloud is on by default and has a grown-up switch',ev('state.settings.narrate')===true&&(w.renderParent(),$('parent-body').innerHTML.includes("toggleSetting('narrate')")));

    // The hint names the slip.
    ev("startQuiz({mode:'practice',fams:[7],queue:[{a:7,b:8,text:'7 × 8',ans:56},{a:7,b:6,text:'7 × 6',ans:42}],timed:false,title:'Practice'})");
    await type(48);
    const hint=$('hint-body');
    check('a wrong answer is answered with what the child actually did',hint.querySelector('.hint-mistake')?.textContent==='48 is 6 groups of 8. You need 7: add one more 8.'&&hint.querySelector('.hint-mistake').dataset.mistake==='short');
    check('the general strategy and model still follow',!!hint.querySelector('.hint-strategy-label')&&!!hint.querySelector('.math-visual'));
    check('the hint is read aloud, slip first',spoken.some(t=>t.startsWith('48 is 6 groups of 8.')));
    check('a speaker button repeats it on request',!!hint.querySelector('.say-btn[data-say]'));
    w.dismissHint();await type(56);
    w.showQuestionHelp();check('asking for help shows no slip (nothing was answered)',!$('hint-body').querySelector('.hint-mistake'));
    w.dismissHint();await type(42);
    while(ev('quiz'))await type(ev('quiz.queue[quiz.idx].ans'));

    // The finished round counted for today.
    check('a finished learning round ticks Learn for today',ev('expeditionToday().learn')===true&&ev('expeditionToday().build')===false);
    check('the results screen shows today’s three steps and the last one to do',!!$('results-body').querySelector('.today-strip')&&$('results-body').textContent.includes('Build in Willowbrook'));
    w.showScreen('screen-map');
    check('the one button now leads to Willowbrook',ev('nextAction().offer')==='build'&&$('continue-btn').textContent.includes('Build in Willowbrook'));
    check('the map shows Today with Build as the current step',$('today-strip-host').querySelector('.today-step.current')?.textContent.includes('Build')&&$('today-strip-host').querySelectorAll('.today-step.done').length===1&&!$('today-strip-host').querySelector('.today-step.clear'));
    check('a child can choose to keep learning instead',$('continue-skip').textContent==='Keep learning'&&(w.skipDayOffer(),ev('nextAction().offer')!=='build'));
    ev("markExpedition('build')");w.renderMap();
    check('three steps done shows the finish line',$('today-strip-host').querySelector('.today-strip.complete')?.textContent.includes('Done for today!')&&ev('expeditionView().complete'));
    check('the button still offers more for a child who wants it',$('continue-btn').textContent.length>5&&ev('nextAction().offer')!=='build');
    check('the finish is cheered once',ev('cheerExpedition()')===true&&ev('cheerExpedition()')===false);

    // A round left early counts for nothing.
    fresh();ev("startQuiz({mode:'practice',fams:[2],queue:[{a:2,b:3,text:'2 × 3',ans:6},{a:2,b:4,text:'2 × 4',ans:8}],timed:false,title:'Practice'})");w.quitQuiz();
    check('leaving a round early does not tick a step',ev('expeditionToday().learn')===false);
    fresh();ev("state.journey.today={day:'2001-01-01',learn:true,build:true,remember:true}");
    check('yesterday’s finished expedition does not carry over',ev('expeditionView().complete')===false);
    ev("state.journey.today={day:5}");ev('migrateState()');check('a damaged record is cleared on load',ev('state.journey.today')===null||ev('expeditionToday().learn')===false);

    // The realm page leads with one step.
    fresh();w.openRealm(0);const body=$('realm-body');
    check('a realm opens on one recommended step, with the rest folded away',body.querySelector('.realm-next-card')&&body.querySelector('details.realm-more')&&!body.querySelector('details.realm-more').open&&body.querySelector('details.realm-more .mode-grid')&&body.querySelector('details.realm-more .fact-trail-card')&&!body.querySelector('.realm-hero ~ .realm-progress-card'));
    check('the folded section still names the stars',body.querySelector('.realm-more summary').textContent.includes('0/3'));

    // Lessons are read aloud.
    fresh();w.beginLesson(2);await pause();
    check('a lesson reads its first instruction aloud',spoken.some(t=>t.includes('Make a second raft')));
    check('and offers a speaker button',!!$('journey-body').querySelector('.strategy-heading .say-btn'));
    spoken.length=0;w.strategyAction('act');w.strategyAction('reason',0);
    check('feedback is spoken with the question it belongs to',spoken.some(t=>t.includes('whole groups, or single items')&&t.includes('What makes this a double?')));
    fresh();ev('state.settings.narrate=false');w.beginLesson(2);await pause();
    check('with read aloud off nothing is spoken until the button is tapped',spoken.length===0&&(($('journey-body').querySelector('.say-btn').click()),spoken.length===1));
    fresh();w.beginStartingLesson(9);await pause();check('the nines lesson reads aloud too',spoken.some(t=>t.includes('Ten racks each hold four lanterns'))&&!!$('journey-body').querySelector('.nine-heading .say-btn'));
    fresh();w.beginLesson(0);await pause();check('and so does Poof’s first lesson',spoken.some(t=>t.includes('How many supplies do you think the three baskets hold altogether?')));
    for(const fam of [4,9])for(const successes of [0,2,3,4]){
      fresh();w.beginStartingLesson(fam);w.startGuardianTry(true);
      ev('checkpointRound(); quiz=null; migrateState(); resumeRound()');
      check('shortcut survives reload',ev('quiz.lessonSkip'));
      for(let i=0;i<4;i++){
        if(i>=successes){w.showQuestionHelp();w.dismissHint();}
        await type(ev('quiz.queue[quiz.idx].ans'));
      }
      check('only independent shortcut answers open the challenge',w.challengeReady(fam)===(successes>=3));
      check('only a failed shortcut keeps the model',!!ev('state.journey.current')===(successes<3));
      check('no shortcut star',!ev('state.realms['+fam+'].trial'));
    }
    fresh();ev('state=allAccessState();state.summitDone=false;migrateState()');
    for(let stage=0;stage<3;stage++){
      w.startSummit();
      check('four facts for this climb',ev('quiz.summitStage')===stage&&ev('quiz.queue.length')===4);
      for(let j=0;j<4;j++){
        if(j===1)ev('checkpointRound();quiz=null;migrateState();resumeRound()');
        await type(ev('quiz.queue[quiz.idx].ans'));
      }
      check('only the peak lights the beacon',ev('state.summitDone')===(stage===2));
      check('checkpoint round trip',ev('state.journey.summitStage')===(stage+1)%3);
      check('the main action goes to the next checkpoint or beacon',$('results-body').querySelector('.result-next .gold').getAttribute('onclick')===(stage===2?'visitBeacon()':'startSummit()'));
    }
    fresh();ev('state.journey.routes=[9];state.realms[9].trial=true;startBoss(9)');
    w.toggleQuiet();spoken.length=0;w.sayAuto('No automatic audio');
    check('quiet mode leaves narration preferences intact',!spoken.length&&ev('state.settings.narrate')&&$('quiet-button').getAttribute('aria-pressed')==='true');
    w.toggleQuiet();
    await type(39);
    check('removing a single light gets a focused prompt',$('hint-body').querySelector('[data-mistake="single-light"]')&&$('hint-body').querySelector('details:not([open])'));
    ev('quiz=null;migrateState();resumeRound()');
    check('reopening cannot turn a supported try into a fresh answer',ev('quiz.locked')&&$('hint-card').style.display==='block');
    w.dismissHint();await type(36);await type(63);
    check('the fresh fact earns credit but the retry stays on the trail',ev('state.realms[9].trailFacts.includes(7)&&!state.realms[9].trailFacts.includes(4)'));
    fresh();ev('state.journey.routes=[9];state.realms[9].trial=true;startBoss(9)');
    w.moveLanternRack(4);await type(36);
    check('a modeled fact advances restoration but stays separate from independent recall',ev('quiz.battle.hp===quiz.battle.maxHP-1&&fact(9,4).evidence.modeled===1&&fact(9,4).evidence.attempts===0&&factRating(9,4)===0&&Rounds.summary(quiz).includes("1 with a model")'));
    fresh();ev("activeProfileId='retrytest';profileBook.profiles=[{id:activeProfileId,name:'Leaf',avatar:0}]");
    const setItem=w.Storage.prototype.setItem;
    w.Storage.prototype.setItem=()=>{throw new Error('storage full');};
    await w.finishToday();
    check('failed save shows a warning instead of promising success',!$('results-body').querySelector('.save-warning').hidden&&$('results-body').querySelector('[data-save-success]').hidden);
    w.Storage.prototype.setItem=setItem;await w.retrySaving();
    check('retry writes progress and clears the warning',$('results-body').querySelector('.save-warning').hidden&&!!w.localStorage.getItem('timesquest-save-retrytest')&&ev('memoryFallback.size===0'));
    check('no runtime errors during the session',errors.length===0);
  }finally{dom.window.close();}
  console.log(`${checks} session checks passed`);
}
main().catch(e=>{console.error(e);process.exit(1);});
