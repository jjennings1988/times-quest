/* 0.57 "Finish the first valley": Timber Yard (how many groups?) and Splitwheel (both questions) as full
   three-star worksites on one shared engine. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const W=require('../public/worksite'),Q=require('../public/river-quest'),C=require('../public/camp-v2');
let checks=0;
function check(name,condition){assert.ok(condition,name);checks++;}
const pause=()=>new Promise(r=>setTimeout(r,18));

/* The move a careful child would make next. */
function next(id,p){
  const t=W.task(id,p);
  if(p.help)return 'retry';
  if(t.kind==='pack'&&!t.equal)return 'pack';
  if(t.kind==='deal'&&!t.equal)return t.left>=t.groups&&Math.max(...t.piles)<10?'round':'pile'+t.piles.indexOf(t.left||p.source!=null?Math.min(...t.piles):Math.max(...t.piles));
  if(t.kind==='solve')return (p.entry||'')===String(t.answer)?'check':'key'+String(t.answer)[(p.entry||'').length];
  return t.kind==='which'?'answer'+t.ask:'answer'+t.answer;
}
async function main(){
  // ---- every question at both sites, with every set of fresh numbers ----
  const known=[2,3,4,5,10];
  for(const id of ['yard','mill']){
    const site=W.sites[id];let asks=new Set();
    for(let step=0;step<W.end(id);step++)for(let variant=0;variant<8;variant++){
      const t=W.task(id,W.normalize(id,{step,variant}));if(variant)assert(t.total===t.groups*t.each);
      assert(t.total===t.divisor*t.answer&&t.divisor===(t.ask==='share'?t.groups:t.each),id+step);
      assert(known.includes(t.groups)||known.includes(t.each),`${id} step ${step}: ${t.total} ÷ ${t.divisor} is out of reach`);
      assert(t.groups>=2&&t.groups<=9&&t.each>=2&&t.each<=10&&!/undefined|NaN|NaNs/.test(t.prompt));asks.add(t.ask);
      if(['pack','spot','proof','deal'].includes(t.kind)){const c=W.choices(t);assert(c.length===3&&new Set(c).size===3&&c.includes(t.answer)&&c.every(n=>n>0),`${id} ${step} choices ${c}`);if(t.kind==='spot')assert(c.includes(t.claim)&&t.claim!==t.answer);}
    }
    check(`${site.name}: every question is within reach and has one right answer`,true);
    check(`${site.name}: three stars are in order`,site.learn<site.restore&&site.restore<site.rest&&site.rest<W.end(id));
    check(`${site.name}: patrols are all typed answers`,site.route.slice(site.restore).every(r=>r[1]==='solve'));
    check(`${site.name}: ${id==='yard'?'asks only how many groups':'asks both questions'}`,id==='yard'?[...asks].join()==='group':asks.size===2);
  }
  {const pairs=W.sites.mill.route;let same=0;for(let i=1;i<pairs.length;i++)if(pairs[i][2]!==pairs[i-1][2]&&pairs[i][3]*pairs[i][4]===pairs[i-1][3]*pairs[i-1][4])same++;check('Splitwheel asks both questions of the same total again and again',same>=8);}

  // ---- play both sites end to end, reloading after every move, with a mistake at every step ----
  for(const id of ['yard','mill']){
    let p=W.normalize(id,null),day='2026-12-21';W.begin(id,p,day);const results=[];let guard=0,misses=0,missed=-1;
    while(p.step<W.end(id)&&guard++<900){
      if(W.waiting(id,p,day)){assert.equal(W.act(id,p,'key1',day),undefined);day='2026-12-22';W.begin(id,p,day);assert.equal(p.practice,null);}
      const t=W.task(id,p);
      if(t.equal&&missed!==p.step&&!p.help){
        missed=p.step;misses++;let r;
        if(t.kind==='solve'){W.act(id,p,'key'+(t.answer===1?2:1),day);r=W.act(id,p,'check',day);}else r=W.act(id,p,t.kind==='which'?'answer'+(t.ask==='share'?'group':'share'):'answer'+W.choices(t).find(n=>n!==t.answer),day);
        assert.equal(r,'help',id+' '+p.step);p=W.normalize(id,JSON.parse(JSON.stringify(p)));assert(p.help,'help survives a reload');
        const before=W.task(id,p).total;W.act(id,p,'retry',day);if(t.kind==='solve')assert.notEqual(W.task(id,p).total,before);continue;
      }
      const move=next(id,p),r=W.act(id,p,move,day);assert(r,`${id} step ${p.step} stuck on ${move}`);
      if(['win','learn','restore','rest','master'].includes(r))results.push(r);
      p=W.normalize(id,JSON.parse(JSON.stringify(p)));
    }
    check(`${W.sites[id].name} can be finished, mistakes and all`,p.step===W.end(id)&&W.stars(id,p)===3&&misses===W.end(id));
    check('stars arrive once each, the third on a second day',['learn','restore','rest','master'].every(k=>results.filter(r=>r===k).length===1)&&day==='2026-12-22');
    W.begin(id,p,day);check('mastered sites offer fresh practice',p.practice===0&&W.task(id,p).kind==='solve');
    for(let g=0;g<20&&p.practice!=null;g++)W.act(id,p,next(id,p),day);check('three practice jobs, and nothing is lost',p.trips===1&&p.step===W.end(id));
  }
  {const p=W.normalize('mill',{step:0,active:true});for(const m of ['pile0','pile0','pile0'])W.act('mill',p,m,'d');for(let n=0;n<12;n++)W.act('mill',p,W.task('mill',p).piles[1]<10?'pile1':'pile2','d');for(let n=0;n<9&&W.task('mill',p).left;n++)W.act('mill',p,'pile2','d');
    check('an unfair share is not accepted',!W.task('mill',p).equal&&W.act('mill',p,'answer6','d')===undefined);
    W.act('mill',p,'pile1','d');W.act('mill',p,'pile2','d');const t=W.task('mill',p);check('and can be repaired one at a time',t.piles[1]===9&&t.piles[2]===6&&t.piles.reduce((a,b)=>a+b)===18);}
  check('nothing can be answered before the bundles are tied',W.act('yard',W.normalize('yard',{step:0,active:true}),'answer4','d')===undefined);
  check('damaged records are cleaned',JSON.stringify(W.normalize('yard',{step:99,piles:'x',packed:50,practice:7,entry:'abc',variant:-2}))===JSON.stringify(W.normalize('yard',null)));

  // ---- memory ----
  const solve=W.task('yard',W.normalize('yard',{step:4}));
  check('a typed grouping answer is remembered as its own fact',JSON.stringify(W.evidence(solve,'check','win'))===JSON.stringify({divisor:3,quotient:6,correct:true}));
  check('counting bundles is a model; choosing the question is not a fact',W.evidence(W.task('yard',W.normalize('yard',{step:3})),'answer5','win').modeled&&W.evidence(W.task('mill',W.normalize('mill',{step:2})),'answergroup','win')===null);

  // ---- older saves ----
  const old=(solved,extra={})=>Q.normalize({v:1,seen:true,solved,rounds:[1,1,1],paused:{},...extra});
  check('a restored yard keeps two stars',Q.starsAt(old(2),1)===2&&Q.current(old(2))===2);
  check('half a mill starts the mill, with the yard kept',old(3).solved===2&&Q.starsAt(old(3),2)===0&&Q.level(old(3))===2);
  check('a finished valley stays finished',old(4,{bank:'pear'}).solved===4&&Q.level(old(4))===3&&old(4,{bank:'pear'}).bank==='pear'&&Q.starsAt(old(4),2)===2);
  check('and a save round trip changes nothing',[0,1,2,3,4].every(n=>JSON.stringify(Q.normalize(JSON.parse(JSON.stringify(old(n)))))===JSON.stringify(old(n))));
  {const s=Q.normalize({v:1,seen:true,pass:{step:14},yard:{step:11},mill:{step:11,active:true,entry:'5'}});check('two stars at the mill restore the valley',Q.act(s,2,'check','2026-12-21')==='restore'&&s.solved===4&&s.mill.active===false);}

  // ---- camp ----
  {let c=C.syncDepot(C.syncProgress(C.fresh(),8),2);const load=(y,m=0)=>C.depotLoad(C.syncValley(c,y,m));
    check('rafts double the wood, the barge doubles the stone',JSON.stringify([load(0),load(1),load(2),load(3)])===JSON.stringify([{wood:4,stone:2},{wood:4,stone:2},{wood:8,stone:2},{wood:8,stone:4}]));
    const m={...C.syncValley(c,3,3),millEarned:true};check('the golden wheel needs a second wheel first',C.millPlanks(m)===5&&C.millPlanks({...m,millStyle:'tide'})===12&&C.millPlanks({...C.syncValley(m,3,2),millStyle:'tide'})===8);
    check('camp saves stay valid',C.validSave({...m,millStyle:'tide'})&&C.validSave(C.migrateSave(JSON.parse(JSON.stringify(m)))));}

  // ---- in the app ----
  const pub=path.join(__dirname,'../public'),source=fs.readFileSync(path.join(pub,'index.html'),'utf8').replace(/<script src="([^"]+\.js)"><\/script>/g,(_,name)=>`<script>${fs.readFileSync(path.join(pub,name),'utf8')}</script>`);
  const errors=[],dom=new JSDOM(source,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://work.test/',beforeParse(w){
    w.HTMLElement.prototype.scrollIntoView=()=>{};w.confirm=()=>true;w.addEventListener('error',e=>errors.push(e.message));
    const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>ctx,set:(t,k,v)=>(t[k]=v,true)});w.HTMLCanvasElement.prototype.getContext=()=>ctx;
    const original=w.setTimeout.bind(w);w.setTimeout=(fn,ms,...args)=>original(fn,Math.min(ms,4),...args);}});
  const w=dom.window,ev=s=>w.eval(s),panel=()=>w.document.querySelector('.rv-panel');
  await pause();
  const at=(n,river)=>ev(`quiz=null;state=defaultState();migrateState();state.journey.onboardingDone=true;for(const f of REALM_ORDER.slice(0,${n}))Object.assign(state.realms[f],{trial:true,conquered:true,conqueredDay:dateKey()});state.river=RiverQuest.normalize(${JSON.stringify(river)});`);
  const tap=id=>{const b=panel().querySelector(`[data-rv="${id}"]`);assert(b,'missing '+id+' in '+panel().textContent.slice(0,160));assert(!b.disabled,id+' is disabled');b.click();};
  try{
    at(8,{v:1,seen:true,solved:1,pass:{step:14,done:[3,4,11]}});
    check('early travellers are led on to the yard once ×3 and ×4 are restored',ev('(dayOffers(),state.river.pass.day=dateKey(),state.river.pass.step=17,nextAction().label)')==='Continue to Timber Yard');
    w.doContinue();await pause();check('straight to its card',panel().textContent.includes('Bo · Raft builder')&&panel().textContent.includes('0/5'));
    // Play the whole yard and mill through the real buttons.
    for(const [i,id] of [[1,'yard'],[2,'mill']]){
      if(i===2){check('the yard leads into practice first',!!panel().querySelector('[data-rv="pl-start"]'));ev('state.river.loads[1].open=true');tap('map');tap('next');check('and then on to the mill',panel().textContent.includes('Millie · Mill keeper'));}
      tap('ws-start');let g=0;
      while(ev(`Worksite.stars('${id}',state.river.${id})`)<2&&g++<400){
        const cont=panel().querySelector('[data-rv="ws-continue"]');if(cont){assert(!/undefined|NaN|\[object/.test(panel().textContent),panel().textContent);cont.click();continue;}
        assert(!/undefined|NaN|\[object/.test(panel().textContent),panel().textContent);
        tap('ws-'+next(id,JSON.parse(ev(`JSON.stringify(state.river.${id})`))));
      }
      check(`${id}: two stars through the real screen`,ev(`Worksite.stars('${id}',state.river.${id})`)===2&&panel().textContent.includes('restored!'));
    }
    check('the valley is restored',ev('state.river.solved')===4&&!!panel().querySelector('[data-rv="mill"]'));
    check('every typed answer entered division memory',ev("Object.values(state.division.facts).filter(f=>f.attempts).length")>=10&&ev('Object.keys(state.facts).length')===0);
    check('and will come back as warm-ups',ev("DivisionMemory.due(state.division,addDays(dateKey(),1)).length")>=10);
    tap('map');check('banks can be flagged from the mill',!!panel().querySelector('[data-rv="pear"]'));tap('pear');check('the flag is kept',ev('state.river.bank')==='pear');
    // Mistakes are explained in the terms of the question.
    ev("state.river=RiverQuest.normalize({v:1,seen:true,solved:1,pass:{step:14},yard:{step:4}});RiverJourney.visit(1)");await pause();tap('ws-start');tap('ws-key3');tap('ws-check');
    check('naming the bundle size is caught',panel().textContent.includes('That’s how many logs are in one bundle'));tap('ws-retry');
    ev("state.river=RiverQuest.normalize({v:1,seen:true,solved:1,pass:{step:14},yard:{step:4}});RiverJourney.visit(1)");await pause();tap('ws-start');w.document.getElementById('screen-river').dispatchEvent(new w.KeyboardEvent('keydown',{key:'8',bubbles:true}));tap('ws-check');
    check('too many is worked through, from the keyboard too',panel().textContent.includes('8 bundles of 3 would use 24 logs. We only have 18.'));
    ev("state.river=RiverQuest.normalize({v:1,seen:true,solved:2,pass:{step:14},mill:{step:2}});RiverJourney.visit(2)");await pause();tap('ws-start');tap('ws-answershare');
    check('choosing the wrong question is explained',panel().textContent.includes('We already know each wheel takes 5'));
    // The one button, third stars, and grown-ups.
    at(13,{v:1,seen:true,solved:4,pass:{step:20,done:[3,4,6,7,8,9,11,12]},yard:{step:11},mill:{step:15,day:'2000-01-01'}});ev("state.summitDone=true;state.campV2=createCamp();state.campV2.millEarned=true;state.campV2.millStyle='tide'");
    check('third stars are offered in order',ev('nextAction().label')==='Earn my third star at Timber Yard');ev("state.river.yard=Worksite.normalize('yard',{step:14,day:dateKey()})");
    check('a stop resting until tomorrow is passed over',ev('nextAction().label')==='Earn my third star at Splitwheel Mill');ev("state.river.mill=Worksite.normalize('mill',{step:18})");
    check('and then the button moves on',!ev('nextAction().label').includes('third star'));
    w.renderParent();check('grown-ups see all three stops and what each teaches',w.document.getElementById('parent-body').textContent.includes('Splitwheel 3/3')&&w.document.getElementById('parent-body').textContent.includes('how many groups?'));
    w.visitCamp();await pause();check('the golden wheel reaches camp',ev('state.campV2.millGold')===true&&ev('CampV2.millPlanks(state.campV2)')===12&&ev('CampV2.validSave(state.campV2)'));
    check('no runtime errors',errors.length===0);
  }finally{dom.window.close();}
  console.log(`${checks} worksite checks passed`);
}
main().catch(e=>{console.error(e);process.exit(1);});
