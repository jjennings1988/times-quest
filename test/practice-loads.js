/* 0.59 Practice loads: enough division alone, and a next stop that waits until it has stuck. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const P=require('../public/practice-loads'),Q=require('../public/river-quest'),M=require('../public/family-merge');
let checks=0;const check=(name,ok)=>{assert.ok(ok,name);checks++;};
const copy=v=>JSON.parse(JSON.stringify(v)),early=[0,1,10,2,5],all=[0,1,2,3,4,5,6,7,8,9,10,11,12];
let seed=3;const random=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
const answer=(L,s,n,day)=>{for(const ch of String(n))P.act(L,s,'key'+ch,day);return P.act(L,s,'check',day);};
/* Play one load. knows(task) decides whether the child gets a question right. */
function play(L,s,known,day,knows=()=>true){
  assert(P.begin(L,s,known,{random}));const seen=[];let g=0,r;
  while(L.run&&g++<60){const t=P.task(L,s);
    if(L.run.help){r=P.act(L,s,'retry',day);continue;}
    const again=seen.filter(x=>x.i===t.i).length;seen.push(t);
    r=answer(L,s,knows(t)||again?t.answer:t.answer===10?9:t.answer+1,day);}
  assert(g<60);return {seen,result:r};
}
async function main(){
  // ---- one load ----
  let L=P.normalize(null,0),one=play(L,0,early,'2026-12-01');
  check('eight questions, seven of them the child’s own',one.seen.length===8&&one.seen.filter(t=>t.own).length===7&&L.tries.length===7);
  check('it starts from a fact family, and asks the partner alone later',one.seen[0].kind==='family'&&one.seen.slice(1).some(t=>t.own&&t.divisor===one.seen[0].answer&&t.answer===one.seen[0].divisor)||one.seen[0].answer===one.seen[0].divisor);
  for(const [s,known] of [[0,early],[0,all],[1,[...early,11,3,4]],[2,all]])for(let n=0;n<60;n++){
    const l=P.normalize(null,s);P.begin(l,s,known,{random});
    const ts=l.run.queue.map((_,i)=>{l.run.i=i;return P.task(l,s);});
    assert(ts.every(t=>known.includes(t.divisor)||known.includes(t.answer)),'only facts a child can work out');
    assert(ts.every(t=>t.groups*t.each===t.total&&t.divisor*t.answer===t.total&&t.answer>=2&&t.answer<=10));
    assert(new Set(ts.map(t=>t.divisor+'/'+t.answer)).size===8||ts[0].divisor===ts[0].answer,'no question twice');
    assert(ts.filter(t=>t.divisor===10||t.answer===10).length<=4);
    assert(!ts.some(t=>/undefined|NaN/.test(t.prompt)));
    if(s<2)assert(ts.every(t=>t.ask===(s?'group':'share')));else assert(new Set(ts.map(t=>t.ask)).size===2,'the mill asks both');
    assert(JSON.stringify(P.normalize(copy(l),s))===JSON.stringify(l),'saved mid-load');
  }
  checks+=6;

  // ---- readiness ----
  check('one perfect day is not enough',!L.open&&P.status(L,'2026-12-01')==='rest'&&P.status(L,'2026-12-02')==='go');
  const fast=play(L,0,early,'2026-12-02');check('a child who knows it opens the trail on the second day, after two loads',fast.result==='opened'&&L.open&&L.rounds===2);
  L=P.normalize(null,0);play(L,0,early,'2026-12-01');play(L,0,early,'2026-12-01');play(L,0,early,'2026-12-01');check('three loads in one day do not',!L.open&&L.rounds===3);
  L=P.normalize(null,0);for(let d=1;d<=9;d++)play(L,0,early,'2026-12-0'+d,()=>false);
  check('a child who misses everything never gets pushed ahead',!L.open&&P.right(L)===0&&L.missed.length>0);
  const start=L.rounds;for(let d=10;d<=12&&!L.open;d++)play(L,0,early,'2026-12-'+d);check('and once it sticks, the trail opens soon after',L.open&&L.rounds-start<=2);
  let n=0;L=P.normalize(null,0);play(L,0,early,'2026-12-01',t=>!t.own||n++%7<5);n=0;play(L,0,early,'2026-12-02',t=>!t.own||n++%7<5);check('about seven in ten waits a little longer',!L.open&&P.right(L)<8);
  L=P.normalize(null,0);play(L,0,early,'2026-12-01',()=>false);check('a hard first load can be followed by one more, then rest',P.status(L,'2026-12-01')==='go');play(L,0,early,'2026-12-01',()=>false);check('two hard loads are plenty for a day',P.status(L,'2026-12-01')==='rest');

  // ---- help ----
  L=P.normalize(null,0);P.begin(L,0,early,{random});answer(L,0,P.task(L,0).answer,'2026-12-01');
  const miss=P.task(L,0),len=L.run.queue.length;check('a miss shows the answer with pictures',answer(L,0,miss.answer===9?8:9,'2026-12-01')==='help'&&L.run.help&&P.act(L,0,'key1','2026-12-01')===undefined);
  check('it comes back later in the same load, with pictures',L.run.queue.length===len+1&&L.run.queue.at(-1).kind==='picture'&&L.run.queue.at(-1).d===miss.divisor);
  P.act(L,0,'retry','2026-12-01');check('and the load moves on',P.task(L,0).i===2);
  while(L.run)L.run.help?P.act(L,0,'retry','2026-12-01'):answer(L,0,P.task(L,0).answer,'2026-12-01');
  check('answering the picture does not count as alone',L.tries.length===7&&P.right(L)===6);
  P.begin(L,0,early,{random});check('the next load includes the missed fact',L.missed.length===1&&L.run.queue.some(x=>x.d===miss.divisor&&x.q===miss.answer));
  L=P.normalize({gentle:true},0);P.begin(L,0,early,{random});check('after a hard load, the next begins with pictures',L.run.queue.filter(x=>x.kind==='picture').length===2);
  L=P.normalize(null,0);P.begin(L,0,early,{random});answer(L,0,P.task(L,0).answer,'2026-12-01');P.act(L,0,'model','2026-12-01');check('Show me is help, not a right answer',L.tries.length===1&&!L.tries[0].ok);
  const t={divisor:4,answer:6,own:true};
  check('what division memory is told',JSON.stringify([P.evidence(t,'check','right'),P.evidence(t,'check','help').correct,P.evidence(t,'model','help').helped,P.evidence({...t,own:false},'check','round').modeled,P.evidence(t,'retry','next')])===JSON.stringify([{divisor:4,quotient:6,correct:true},false,true,true,null]));
  check('due facts are packed too',(()=>{const l=P.normalize(null,0);P.begin(l,0,early,{random,due:['5/8','7/7']});return l.run.queue.some(x=>x.d===5&&x.q===8)&&!l.run.queue.some(x=>x.d===7&&x.q===7);})());
  check('damaged records are cleaned',JSON.stringify(P.normalize({open:'yes',rounds:-2,tries:[{ok:1}],missed:['0/3','x'],run:{i:9,queue:[{d:0}]}},1))===JSON.stringify(P.normalize(null,1)));

  // ---- the valley ----
  const s=Q.normalize({v:1,seen:true,loads:[],pass:{step:14}});
  check('two stars alone no longer open Timber Yard',s.solved===1&&Q.current(s)===0&&Q.begin(s,1,'2026-12-01')===false&&Q.practice(s,'2026-12-01').status==='go');
  s.loads[0].open=true;check('practice does',Q.current(s)===1&&Q.practice(s,'2026-12-01')===null);
  const old=Q.normalize({v:1,seen:true,solved:1,pass:{step:14},yard:{step:3}});check('a trail that was already open stays open',Q.current(old)===1&&old.loads[0].open&&!old.loads[1].open&&JSON.stringify(Q.normalize(copy(old)))===JSON.stringify(old));
  check('a finished valley is left in peace',Q.practice(Q.normalize({v:1,solved:4}),'2026-12-01')===null);
  check('no practice before two stars',Q.beginLoad(Q.normalize({v:1,pass:{step:6}}),0,early)===false);
  {const base={gems:0,savedAt:1,facts:{},realms:{},river:Q.normalize({v:1,seen:true,loads:[],pass:{step:14}})},a=copy(base),b=copy(base);play(a.river.loads[0],0,early,'2026-12-01');play(b.river.loads[0],0,early,'2026-12-02');a.savedAt=2;b.savedAt=3;
    const m=Q.normalize(M.save(base,a,b).river).loads[0];check('shared devices add their practice together',m.rounds===2&&m.days.length===2&&m.tries.length===12);}

  // ---- in the app ----
  const pub=path.join(__dirname,'../public'),source=fs.readFileSync(path.join(pub,'index.html'),'utf8').replace(/<script src="([^"]+\.js)"><\/script>/g,(_,name)=>`<script>${fs.readFileSync(path.join(pub,name),'utf8')}</script>`);
  const errors=[],dom=new JSDOM(source,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://loads.test/',beforeParse(w){
    w.HTMLElement.prototype.scrollIntoView=()=>{};w.confirm=()=>true;w.addEventListener('error',e=>errors.push(e.message));
    const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>ctx,set:(t,k,v)=>(t[k]=v,true)});w.HTMLCanvasElement.prototype.getContext=()=>ctx;}});
  const w=dom.window,ev=x=>w.eval(x),panel=()=>w.document.querySelector('.rv-panel');await new Promise(r=>setTimeout(r,40));
  const tap=id=>{const b=panel().querySelector(`[data-rv="${id}"]`);assert(b,'missing '+id+' in '+panel().textContent.slice(0,200));assert(!b.disabled,id+' disabled');b.click();};
  const at=(n,river)=>ev(`quiz=null;state=defaultState();migrateState();state.journey.onboardingDone=true;for(const f of REALM_ORDER.slice(0,${n}))Object.assign(state.realms[f],{trial:true,conquered:true,conqueredDay:dateKey()});state.river=RiverQuest.normalize(${JSON.stringify(river)});`);
  const finish=(i,right=true)=>{let g=0;while(ev(`!!state.river.loads[${i}].run`)&&g++<40){assert(!/undefined|NaN|\[object/.test(panel().textContent),panel().textContent);if(panel().querySelector('[data-rv="pl-retry"]')){tap('pl-retry');continue;}
    const n=ev(`PracticeLoads.task(state.river.loads[${i}],${i}).answer`);for(const ch of String(right?n:n===2?3:2))tap('pl-key'+ch);tap('pl-check');if(!right&&panel().querySelector('[data-rv="pl-retry"]')&&ev(`!PracticeLoads.task(state.river.loads[${i}],${i}).own`)){tap('pl-retry');right=true;}}};
  try{
    at(5,{v:1,seen:true,loads:[],pass:{step:13,active:true}});ev("RiverJourney.visitPass()");tap('hp-start');for(const ch of String(ev('HighPass.task(state.river.pass).each')))tap('hp-key'+ch);tap('hp-check');
    check('restoring the pass leads into practice',panel().textContent.includes('High Pass restored!')&&!!panel().querySelector('[data-rv="pl-start"]'));
    tap('map');check('the card says what opens the trail',/two different days/.test(panel().textContent)&&!panel().querySelector('[data-rv="next"]'));
    ev("state.journey.today=null;state.journey.dayOffers=null");check('the one button offers it',ev('nextAction().label')==='Pack a practice load at High Pass'&&ev('nextAction().offer')==='pass');
    tap('pl-start');const before=ev('state.gems');finish(0);
    check('a load ends with a score and a kind word',panel().textContent.includes('Load packed!')&&panel().textContent.includes('7 of 7')&&/another day/.test(panel().textContent)&&ev('state.gems')===before+4);
    check('answers enter division memory, never multiplication',ev("Object.values(state.division.facts).filter(f=>f.attempts).length")>=7&&ev('Object.keys(state.facts).length')===0);
    ev("state.journey.today=null;state.journey.dayOffers=null");check('it is not offered twice in a good day',!/practice/i.test(ev('nextAction().label')));
    ev("for(const L of state.river.loads){L.days=L.days.map(()=>'2026-01-01');if(L.today)L.today.day='2026-01-01';}state.river=RiverQuest.normalize(state.river)");
    check('the next day it is',ev('nextAction().label')==='Pack a practice load at High Pass');w.doContinue();tap('pl-start');tap('pl-key1');tap('map');
    ev("state=JSON.parse(JSON.stringify(state));migrateState();state.journey.today=null;state.journey.dayOffers=null");check('a half-packed load is saved',ev('nextAction().label')==='Finish my practice load at High Pass');w.doContinue();tap('pl-start');tap('pl-erase');finish(0);
    check('the second day opens the trail, and says what melts the last snow',panel().textContent.includes('Division is sticking!')&&panel().textContent.includes('×3 and ×4')&&!panel().querySelector('[data-rv="pin1"]')&&ev('RiverQuest.current(state.river)')===1);
    at(8,{v:1,seen:true,loads:[{open:true}],pass:{step:14},yard:{step:11}});ev('RiverJourney.visit(2)');check('the mill explains what opens it',/division is sticking/.test(panel().textContent)&&!panel().querySelector('[data-rv="ws-start"]'));
    ev('RiverJourney.visit(1)');tap('pl-start');finish(1,false);check('a hard load is met kindly',panel().textContent.includes('Load packed!')&&!/wrong|fail/i.test(panel().textContent));
    at(8,{v:1,seen:true,loads:[{rounds:1,days:['2026-01-01'],tries:Array.from({length:7},()=>({ok:true,day:'2026-01-01'}))}],pass:{step:14}});ev('RiverJourney.visit(0)');tap('pl-start');finish(0);tap('pin1');check('with those realms restored it leads straight to the yard',!!panel().querySelector('[data-rv="ws-start"]'));
    at(8,{v:1,seen:true,loads:[],pass:{step:14}});ev('RiverJourney.visit(0)');tap('pl-start');tap('pl-model');
    {const [d,q]=ev('(t=>[t.divisor,t.answer])(PracticeLoads.task(state.river.loads[0],0))'),facts=panel().querySelector('.pl-facts').textContent;check('help shows the whole fact family',[`${q} × ${d} = ${d*q}`,`${d*q} ÷ ${d} = ${q}`,`${d*q} ÷ ${q} = ${d}`].every(x=>facts.includes(x))&&panel().querySelectorAll('.hp-crates>div').length===d);}
    at(8,{v:1,seen:true,loads:[],pass:{step:14}});ev('RiverJourney.visit(0)');tap('pl-start');w.document.getElementById('screen-river').dispatchEvent(new w.KeyboardEvent('keydown',{key:'9',bubbles:true}));check('the keyboard works',panel().querySelector('output').textContent==='9');
    w.renderParent();check('Parents shows readiness',/Practice loads:.*High Pass: not started/.test(w.document.getElementById('parent-body').textContent.replace(/\s+/g,' ')));
    check('no runtime errors',errors.length===0);
  }finally{dom.window.close();}
  console.log(`${checks} practice-load checks passed`);
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
