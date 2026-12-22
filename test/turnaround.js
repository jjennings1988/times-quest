/* 0.61 Division inside the realms' own rounds. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom'),D=require('../public/division-memory'),T=require('../public/turnaround');
let checks=0;const check=(name,ok)=>{assert.ok(ok,name);checks++;};
async function main(){
  const m=D.normalize(null),facts=[0,1,2,3,4,5,6,7].map(b=>[6,b]);
  for(let i=0;i<200;i++){const qs=T.pick(m,facts,3);assert(qs.length===3&&qs.every(q=>q.a*q.b===parseInt(q.text)&&q.ans===q.b&&q.a>1&&q.b>1)&&new Set(qs.map(q=>[q.a,q.b].sort().join())).size===3);}
  check('two to twelve only, each fact once',true);
  D.record(m,{divisor:7,quotient:6,correct:false,day:'2026-01-01'});check('a missed fact comes first',T.pick(m,facts,1,{day:'2026-01-01'})[0].text==='42 ÷ 7');
  check('nothing known, nothing asked',T.pick(m,[[6,0],[6,1]],2).length===0);
  check('the prompt leans on multiplication',T.question(6,7).prompt==='Turn it around. What times 6 makes 42?');

  const pub=path.join(__dirname,'../public'),source=fs.readFileSync(path.join(pub,'index.html'),'utf8').replace(/<script src="([^"]+\.js)"><\/script>/g,(_,name)=>`<script>${fs.readFileSync(path.join(pub,name),'utf8')}</script>`);
  const errors=[],dom=new JSDOM(source,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://turn.test/',beforeParse(w){w.HTMLElement.prototype.scrollIntoView=()=>{};w.addEventListener('error',e=>errors.push(e.message));const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>ctx,set:(t,k,v)=>(t[k]=v,true)});w.HTMLCanvasElement.prototype.getContext=()=>ctx;const o=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>o(f,Math.min(ms,3),...a);}});
  const w=dom.window,ev=s=>w.eval(s),pause=(n=15)=>new Promise(r=>setTimeout(r,n)),$=id=>w.document.getElementById(id);await pause(40);
  const setup=(step,trail)=>ev(`quiz=null;state=defaultState();migrateState();state.journey.onboardingDone=true;for(const f of REALM_ORDER.slice(0,9))Object.assign(state.realms[f],{trial:true,conquered:true,conqueredDay:'2026-01-01'});state.realms[6]={...state.realms[6],trial:true,conquered:true,conqueredDay:'2026-01-01',trailFacts:${JSON.stringify(trail)}};state.river=RiverQuest.normalize({v:1,seen:true,loads:[],pass:{step:${step}}})`);
  const texts=()=>ev('JSON.stringify(quiz.queue.map(q=>q.text))'),division=()=>JSON.parse(texts()).filter(t=>t.includes('÷')).length;
  const type=async n=>{for(const c of String(n))w.pressKey(c);w.pressKey('enter');await pause();};
  try{
    setup(5,[2,3,4,5,7]);w.startFactTrail(6);check('no division before sharing is taught',division()===0&&ev('quiz.queue.length')===5);
    setup(6,[2,3,4,5,7]);w.startFactTrail(6);check('two turnarounds end a trail round',ev('quiz.queue.length')===7&&ev("quiz.queue.slice(5).every(q=>q.turn&&[2,3,4,5,7].includes(q.a===6?q.b:q.a))"));
    for(let i=0;i<5;i++)await type(ev('quiz.queue[quiz.idx].ans'));
    check('five facts checked',ev('factTrailProgress(6).count')===10&&$('question-context').textContent.includes('Turn it around'));
    const mult=ev('JSON.stringify(state.facts)'),d=JSON.parse(ev('JSON.stringify(quiz.queue[5])'));
    await type(d.ans===2?3:2);check('a miss says the star is safe',$('hint-body').textContent.includes('Your star does not depend on it')&&ev('quiz.wrong')===1);
    w.dismissHint();await type(d.ans);await type(ev('quiz.queue[quiz.idx].ans'));
    check('the trail and multiplication are untouched',ev('factTrailProgress(6).count')===10&&ev('JSON.stringify(state.facts)')===mult);
    check('division memory learned from both',ev(`state.division.facts['${d.a}/${d.b}'].lapses`)===1&&ev("Object.values(state.division.facts).filter(f=>f.correct).length")===1);
    check('the results say so',$('results-body').textContent.includes('5 new facts checked!')&&$('results-body').textContent.includes('turned 1 fact into division'));
    // ÷6 in an almost finished trail cannot check the last fact.
    setup(6,[0,1,2,3,4,5,6,7,8,9,10,11]);w.startFactTrail(6);await type(1);w.dismissHint();await type(72);while(ev('!!quiz'))await type(ev('quiz.queue[quiz.idx].ans'));
    check('division never earns the third star',ev('factTrailProgress(6).count')===12);
    setup(6,[]);w.startPractice(6);check('practice waits for facts they know',division()===0);
    setup(6,[2,3,4,5]);w.startPractice(6);const n=ev('quiz.queue.length');check('then uses two, in a round of the same length',division()===2&&n===ev('roundLen()')+3);
    ev("quiz=null;for(let b=2;b<9;b++)fact(6,b).rating=4");w.startMixedMayhem();check('Mixed Mayhem mixes in three',division()===3&&ev('quiz.queue.length')===ev('roundLen()'));
    for(let i=0;i<20;i++){ev('quiz=null');w.startBoss(6);assert(ev('quiz.mode')==='boss'&&division()===0);}
    ev('quiz=null;challengeReady=()=>true');w.startTrial(6);check('challenges and encounters stay multiplication',ev('quiz.mode')==='trial'&&division()===0);
    ev('quiz=null');w.startFactTrail(6);ev('checkpointRound();state=JSON.parse(JSON.stringify(state));migrateState();quiz=null');w.resumeRound();check('a saved round keeps its turnarounds',ev('quiz.queue.filter(q=>q.turn).length')===2);ev('quiz=null');
    check('no runtime errors',errors.length===0);
  }finally{w.close();}
  console.log(`${checks} turnaround checks passed`);
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
