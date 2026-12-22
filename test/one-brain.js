/* 0.55 "One brain": division is remembered like multiplication, the one button never skips
   memory or the summit, and Parents opens on three plain sentences. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const D=require('../public/division-memory'),Note=require('../public/family-note'),H=require('../public/high-pass');
let checks=0;
function check(name,condition){assert.ok(condition,name);checks++;}
const pause=()=>new Promise(r=>setTimeout(r,18));

async function main(){
  // ---- memory rules ----
  const m=D.normalize(null),on=(day,correct=true,extra={})=>D.record(m,{divisor:3,quotient:8,correct,day,...extra});
  on('2026-12-01',true,{modeled:true});
  check('building with supplies is noted but not scheduled',m.facts['3/8'].modeled===1&&!m.facts['3/8'].due&&m.facts['3/8'].attempts===0);
  on('2026-12-01',true,{helped:true});check('help is noted but not scheduled',m.facts['3/8'].helped===1&&!m.facts['3/8'].due);
  let f=on('2026-12-01');check('the first answer without help comes back tomorrow',f.due==='2026-12-02'&&f.interval===1);
  f=on('2026-12-01');check('a second answer the same day does not stretch the gap',f.due==='2026-12-02');
  check('it is not due early',D.due(m,'2026-12-01').length===0&&D.due(m,'2026-12-02').length===1);
  for(const [day,next] of [['2026-12-02','2026-12-04'],['2026-12-04','2026-12-08'],['2026-12-08','2026-12-15'],['2026-12-15','2026-12-29']])check(`remembered on ${day} comes back on ${next}`,on(day).due===next);
  f=on('2026-12-29');check('a two-week recall counts as secure, across a new year',f.span===14&&D.summary(m,'2026-12-29').secure===1&&f.due==='2027-01-28');
  f=on('2027-01-28',false);check('a miss brings it back tomorrow',f.due==='2027-01-29'&&f.lapses===1&&D.weak(m).length===1&&D.summary(m,'2027-01-28').secure===0);
  D.record(m,{divisor:8,quotient:3,correct:true,day:'2027-01-28'});
  check('24 ÷ 3 and 24 ÷ 8 are remembered separately',Object.keys(m.facts).length===2&&D.question(D.due(m,'2027-01-29').find(e=>e.divisor===8)).text==='24 ÷ 8');
  check('impossible or out-of-range facts are ignored',D.record(m,{divisor:0,quotient:3,correct:true,day:'2027-01-28'})===null&&D.record(m,{divisor:3,quotient:13,correct:true,day:'2027-01-28'})===null&&D.record(m,{divisor:3,quotient:3,correct:true,day:'soon'})===null);
  check('a save round trip changes nothing',JSON.stringify(D.normalize(JSON.parse(JSON.stringify(m))))===JSON.stringify(m));
  check('damaged memory is cleaned, not fatal',JSON.stringify(D.normalize({v:1,facts:{'3/8':{attempts:-4,due:'x',recent:'no',interval:3},'0/4':{},'03/8':{},'__proto__x':{}}}).facts)===JSON.stringify({'3/8':{attempts:0,correct:0,helped:0,modeled:0,lapses:0,interval:0,due:null,last:null,span:0,ok:false,recent:[]}})&&Object.keys(D.normalize([]).facts).length===0);

  // ---- what a High Pass step says ----
  const solve={kind:'solve',equal:true,groups:4,each:3};
  check('a typed answer is the child’s own',JSON.stringify(H.evidence(solve,'check','win'))===JSON.stringify({divisor:4,quotient:3,correct:true})&&H.evidence(solve,'check','help').correct===false);
  check('“Show me” is help; typing and retrying say nothing',H.evidence(solve,'model','help').helped===true&&H.evidence(solve,'key3','type')===null&&H.evidence(solve,'retry','retry')===null);
  check('sharing out supplies is a model',H.evidence({kind:'deal',equal:true,groups:3,each:6},'answer6','win').modeled===true&&H.evidence({kind:'deal',equal:false,groups:3,each:6},'round','move')===null);

  // ---- the family note ----
  const n=Note.build({name:'Ada',answers:[{ok:true,family:'×6'},{ok:false,family:'×6'},{ok:true,family:'division'}],secure:1,ask:['6 × 7','24 ÷ 3','9 × 9']});
  check('three plain sentences',n.week==='Ada answered 2 of 3 questions right first time without help this week, mostly ×6 and division.'&&n.kept.startsWith('1 fact has stuck')&&n.tonight==='Ask at dinner: “What is 6 × 7?” and “What is 24 ÷ 3?”');
  const quiet=Note.build({name:'Ada'});check('a quiet week is not a telling-off',!/fail|behind|only/i.test(quiet.week+quiet.kept)&&quiet.tonight.includes('build or fix'));

  // ---- in the app ----
  const pub=path.join(__dirname,'../public'),source=fs.readFileSync(path.join(pub,'index.html'),'utf8').replace(/<script src="([^"]+\.js)"><\/script>/g,(_,name)=>`<script>${fs.readFileSync(path.join(pub,name),'utf8')}</script>`);
  const errors=[];
  const dom=new JSDOM(source,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://brain.test/',beforeParse(w){
    w.HTMLElement.prototype.scrollIntoView=()=>{};w.confirm=()=>true;w.addEventListener('error',e=>errors.push(e.message));
    const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>ctx,set:(t,k,v)=>(t[k]=v,true)});w.HTMLCanvasElement.prototype.getContext=()=>ctx;
    const original=w.setTimeout.bind(w);w.setTimeout=(fn,ms,...args)=>original(fn,Math.min(ms,4),...args);}});
  const w=dom.window,ev=s=>w.eval(s),$=id=>w.document.getElementById(id);
  await pause();
  const fresh=(all=false)=>ev(`quiz=null;state=defaultState();migrateState();state.journey.onboardingDone=true;${all?"for(const f of REALM_ORDER)Object.assign(state.realms[f],{trial:true,conquered:true,conqueredDay:dateKey()});":''}`);
  const type=async n=>{for(let i=0;i<3;i++)w.pressKey('back');for(const d of String(n))w.pressKey(d);w.pressKey('enter');await pause();await pause();};
  const due=(...ks)=>ks.forEach(k=>ev(`{const f=fact(${k});f.c=3;f.rating=3;f.dueOn='2000-01-01';f.intervalDays=2;}`));
  const share=(d,q)=>ev(`DivisionMemory.record(state.division,{divisor:${d},quotient:${q},correct:true,day:'2000-01-01'})`);
  try{
    check('boots cleanly',errors.length===0);
    // The one button, after every realm is restored.
    fresh(true);due('2,3','4,6','7,8');
    check('due facts come before the new kingdom',ev('nextAction().offer')==='review');
    ev('dayOffers().review=true');check('then Mount Twelve, not past it',ev('nextAction().offer')==='summit'&&ev('nextAction().icon')==='summit');
    w.renderMap();check('the summit can wait for another day',!$('continue-skip').hidden);w.skipDayOffer();
    check('and then the light beyond the mountain is offered',ev('nextAction().label')==='Beyond Mount Twelve');
    ev('migrateState()');check('that choice survives a reload',ev('nextAction().label')==='Beyond Mount Twelve');
    ev('state.summitDone=true;state.river.seen=true');check('the river continues where it was',ev('nextAction().label')==='Continue to High Pass');
    ev('RiverQuest.begin(state.river,0,dateKey())');check('a delivery in progress is offered',ev('nextAction().label')==='Continue at High Pass');
    ev("dayOffers().review=false");check('but memory still comes first',ev('nextAction().offer')==='review');ev("dayOffers().review=true");
    ev("state.river=RiverQuest.normalize({v:1,seen:true,solved:4,pass:{step:14}});state.campV2=createCamp();state.campV2.millStyle='tide'");
    check('High Pass’s third star is offered once the valley is restored',ev('nextAction().label')==='Earn my third star at High Pass'&&ev('nextAction().fn===RiverJourney.visitPass'));
    ev("state.river=RiverQuest.normalize({v:1,seen:true,solved:4,pass:{step:17,day:dateKey()}})");check('not on the day it cannot move forward',ev('nextAction().label')!=='Earn my third star at High Pass');
    ev("state.river=RiverQuest.normalize({v:1,seen:true,solved:4,pass:{step:17,day:'2000-01-01'}})");check('again the next day',ev('nextAction().label')==='Earn my third star at High Pass');
    ev("state.river=RiverQuest.normalize({v:1,seen:true,solved:4,pass:{step:20,day:'2000-01-01'}})");check('and never after it is earned',!ev('nextAction().label').includes('High Pass'));

    // Warm-ups mix both operations.
    fresh(true);due('2,3','4,6','7,8','6,9','8,8');share(3,8);
    const texts=()=>ev('dueReviews(4).map(q=>q.text)');
    check('a warm-up always includes a waiting division fact',texts().length===4&&texts().filter(t=>t==='24 ÷ 3').length===1);
    fresh(true);for(const [d,q] of [[2,5],[3,4],[5,6],[4,7],[3,9]])share(d,q);due('2,3');
    check('and a waiting multiplication fact',texts().length===4&&texts().filter(t=>t.includes('×')).length===1);
    check('division alone can fill the Remember step',ev("state.facts={};expeditionView().next")==='remember');
    w.startWarmup();check('the warm-up asks division as a story',ev('quiz.queue.length')===4&&ev('quiz.queue.every(q=>q.text.includes("÷")&&q.prompt.startsWith("Share "))'));
    const first=ev('quiz.queue[0]'),k=first.a+'/'+first.b;await type(first.ans);
    check('a remembered division fact waits longer next time',ev(`state.division.facts['${k}'].interval`)===2&&ev(`state.division.facts['${k}'].correct`)===2);
    const second=ev('quiz.queue[quiz.idx]'),k2=second.a+'/'+second.b;await type(second.ans+1);
    check('a miss brings it back tomorrow and is coached',ev(`state.division.facts['${k2}'].lapses`)===1&&$('hint-body').textContent.includes('groups of'));
    check('a saved warm-up is a valid round to resume',ev('LearningJourney.validResume(state.journey.resume)'));
    // Division never touches multiplication.
    fresh();ev("{const f=fact(6,7);f.c=5;f.rating=4;f.dueOn='2099-01-01';f.intervalDays=14;}");const before=ev('JSON.stringify(state.facts)');
    ev("startQuiz({mode:'practice',fams:[6],queue:[{a:6,b:7,text:'42 ÷ 6',ans:7},{a:6,b:7,text:'42 ÷ 7',ans:6}],timed:false,title:'Division'})");
    await type(5);
    check('missing 42 ÷ 6 does not forget 6 × 7',ev('JSON.stringify(state.facts)')===before&&ev("state.division.facts['6/7'].lapses")===1);
    w.dismissHint();await type(7);check('the corrected answer counts as helped',ev("state.division.facts['6/7'].helped")===1&&ev("state.division.facts['6/7'].correct")===0);
    await type(6);check('42 ÷ 7 is its own fact',ev("state.division.facts['7/6'].correct")===1);ev('quiz=null');
    // The mill at camp.
    w.recordCampReview({a:4,b:6,correct:true,firstTry:true,operation:'divide',activity:'mill'});check('Millie’s fair shares are division too',ev("state.division.facts['4/6'].correct")===1&&!ev("state.facts[fkey(4,6)]"));

    // High Pass, played through the real screen.
    fresh(true);ev('state.summitDone=true;state.river.seen=true;RiverJourney.open()');await pause();
    const tap=id=>{const b=w.document.querySelector(`.rv-panel [data-rv="${id}"]`);assert(b,'missing '+id);b.click();};
    ev('state.river.pass=HighPass.normalize({step:4,active:true})');ev('RiverJourney.mount()');await pause();
    tap('hp-start');tap('hp-key9');tap('hp-check');
    check('a wrong delivery is remembered as a miss',ev("state.division.facts['4/3'].lapses")===1);
    tap('hp-retry');const fresh2=ev('HighPass.task(state.river.pass)');for(const d of String(fresh2.each))tap('hp-key'+d);tap('hp-check');
    check('the next one, on fresh numbers, is their own',ev(`state.division.facts['4/${fresh2.each}'].correct`)===1&&fresh2.each!==3);
    ev("state.river.pass=HighPass.normalize({step:4,active:true});RiverJourney.mount()");await pause();tap('hp-start');tap('hp-model');
    check('“Show me” counts as help',ev("state.division.facts['4/3'].helped")===1);
    check('High Pass leaves multiplication alone',ev('Object.keys(state.facts).length')===0);
    check('tomorrow those facts are waiting',ev("DivisionMemory.due(state.division,addDays(dateKey(),1)).length")===2);

    // Last guardian → summit; summit → beyond.
    check('finishing the last guardian no longer points past the summit',/const crossing=allConquered\(\)&&!state\.river\?\.seen&&passed&&qz\.mode==='summit'&&state\.summitDone;/.test(source));

    // Parents.
    fresh(true);ev("for(let i=0;i<4;i++)LearningJourney.record(fact(6,7),{correct:i>0,day:dateKey()})");share(3,8);ev('state.river.seen=true');w.showScreen('screen-parent');
    const top=$('parent-body').firstElementChild;
    check('Parents opens on the note',top.classList.contains('family-note')&&top.textContent.includes('answered 3 of 4 questions right')&&top.textContent.includes('Ask at dinner'));
    const words=[...$('parent-body').children].filter(e=>e.tagName!=='DETAILS').map(e=>e.textContent).join(' ').trim().split(/\s+/).length;
    check('and shows little else until asked ('+words+' words)',words<170);
    check('learning detail and housekeeping are folded, not lost',['Retention across days','Fact heatmap','Family progress','Division memory'].every(t=>w.document.querySelector('[data-parent-group="learning"]').textContent.includes(t))&&['App updates','Device check','Advanced single-climber'].every(t=>w.document.querySelector('[data-parent-group="app"]').textContent.includes(t)));
    w.document.querySelector('[data-parent-group="learning"]').open=true;w.renderParent();check('an opened section stays open',w.document.querySelector('[data-parent-group="learning"]').open&&!w.document.querySelector('[data-parent-group="app"]').open);
    check('no runtime errors',errors.length===0);
  }finally{dom.window.close();}
  console.log(`${checks} one-brain checks passed`);
}
main().catch(e=>{console.error(e);process.exit(1);});
