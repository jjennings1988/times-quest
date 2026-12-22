/* 0.56 "Open the pass early": High Pass opens with ×2, ×5 and ×10, asks only what the child's restored
   realms can answer, and every later realm sends one delivery that divides by its own number. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const H=require('../public/high-pass'),Q=require('../public/river-quest');
let checks=0;
function check(name,condition){assert.ok(condition,name);checks++;}
const pause=()=>new Promise(r=>setTimeout(r,18));
const ORDER=[0,1,10,2,5,11,3,4,9,6,12,8,7];

async function main(){
  // ---- every question, for every point in the journey ----
  check('the pass needs all three opening realms',!H.isOpen([0,1,10,2])&&H.isOpen([0,1,10,2,5]));
  for(let n=5;n<=13;n++){
    const known=ORDER.slice(0,n).sort((a,b)=>a-b);let last='',repeats=0;
    for(let step=0;step<H.end;step++)for(let variant=0;variant<8;variant++){
      const p=H.normalize({step,known,variant}),t=H.task(p);
      assert(known.includes(t.groups)||known.includes(t.each),`${t.total} ÷ ${t.groups} needs an unknown fact with ${known}`);
      assert(t.each>=2&&t.each<=10&&t.total===t.groups*t.each&&!/undefined|NaN/.test(t.prompt),`step ${step}`);
      if(t.kind!=='solve')assert(t.piles.every(x=>x>=0&&x<=10)&&t.each<=9,`loads fit at step ${step}`);
      if(!variant){const key=t.total+'/'+t.groups;if(key===last&&t.kind!=='proof')repeats++;last=key;}
    }
    assert(repeats<=1,`neighbouring stops differ with ${known}`);checks++;
    for(const f of H.families.filter(f=>known.includes(f)))for(const practice of [0,1,2])for(let variant=0;variant<8;variant++){
      const t=H.task(H.normalize({step:6,known,special:f,practice,variant}));
      assert((t.groups===f||t.each===f)&&t.groups>=2&&t.groups<=12&&t.each>=2&&t.each<=12&&t.total===t.groups*t.each,`×${f} delivery`);
    }
  }
  check('a finished multiplication journey keeps the original numbers',H.task(H.normalize({step:9,known:ORDER})).total===24&&H.task(H.normalize({step:9})).total===24);
  check('the packing list always matches the load before it',[[0,1,2,5,10],ORDER].every(known=>[2,9].every(i=>H.task(H.normalize({step:i,known})).each===H.task(H.normalize({step:i+1,known})).each)));

  // ---- play the whole early pass, with a mistake at every solve ----
  const known=[0,1,2,5,10],reload=p=>H.normalize(JSON.parse(JSON.stringify(p)));
  let p=H.normalize(null),day='2026-12-21';H.begin(p,day,known);
  const load=()=>{let t;while((t=H.task(p)).left)assert(H.act(p,t.left>=t.groups&&Math.max(...t.piles)<10?'round':'pile'+t.piles.indexOf(Math.min(...t.piles)),day));
    while(!(t=H.task(p)).equal){H.act(p,'pile'+t.piles.indexOf(Math.max(...t.piles)),day);H.act(p,'pile'+t.piles.indexOf(Math.min(...t.piles)),day);}return t;};
  const answer=n=>{for(const d of String(n))H.act(p,'key'+d,day);return H.act(p,'check',day);};
  const deliver=(miss=false)=>{let t=load();if(t.kind!=='solve')return H.act(p,'answer'+t.each,day);
    if(miss){assert.equal(answer(t.each+1),'help');p=reload(p);H.act(p,'retry',day);const next=H.task(p);assert(next.total!==t.total,'fresh numbers after help');assert(known.includes(next.groups)||known.includes(next.each));t=next;}
    return answer(t.each);};
  const seen=[];for(let i=0;i<14;i++){assert.equal(p.step,i);seen.push(deliver(true));p=reload(p);}
  check('all fourteen deliveries can be finished with only ×2, ×5 and ×10',seen[5]==='learn'&&seen[13]==='restore'&&H.stars(p)===2);

  // ---- realm deliveries ----
  check('nothing waits before the first star',H.waitingFor(H.normalize({step:5}),ORDER).length===0&&!H.deliver(H.normalize({step:5,active:true}),3));
  check('each restored realm sends one',H.waitingFor(p,[0,1,2,5,10,11,3]).join()==='3,11'&&H.waitingFor(p,known).length===0);
  H.begin(p,day,[...known,11,3]);
  const mid=H.normalize({step:7,active:true,piles:[1,1,1],known});check('a load in progress is never replaced',!H.deliver(mid,3)&&mid.piles.length===3);
  check('a delivery starts',H.deliver(p,3)&&H.task(p).each===3);p=reload(p);check('and survives a reload',p.special===3&&p.practice===0);
  deliver.call(null);check('the second load divides by the realm’s number',H.task(p).groups===3);
  answer(H.task(p).each);check('three loads finish it',answer(H.task(p).each)==='trip'&&p.special===undefined&&p.practice===null);
  p=reload(p);check('it is not offered twice, and the journey stands where it was',H.waitingFor(p,[...known,11,3]).join()==='11'&&p.step===14&&H.stars(p)===2);
  check('damaged records are cleaned',(()=>{const x=H.normalize({step:3,special:3,practice:1,known:[2,5],done:['3',99]});return x.special===undefined&&x.practice===null&&!x.known&&!x.done;})());
  check('new realms change the numbers only between deliveries',(()=>{const x=H.normalize({step:2,known});H.begin(x,day,known);H.act(x,'pile0',day);H.act(x,'pile1',day);const before=H.task(x).total;H.begin(x,day,ORDER);const same=H.task(x).total===before&&!!x.piles;H.act(x,'reset',day);H.begin(x,day,ORDER);return same&&x.known.length===13;})());
  check('older kingdom saves are unchanged',JSON.stringify(Q.normalize({v:1,solved:4,bank:'pear',rounds:[3,2,1],pass:{step:15,variant:2}}).pass)===JSON.stringify({step:15,day:null,practice:null,active:false,variant:2,trips:0}));

  // ---- in the app ----
  const pub=path.join(__dirname,'../public'),source=fs.readFileSync(path.join(pub,'index.html'),'utf8').replace(/<script src="([^"]+\.js)"><\/script>/g,(_,name)=>`<script>${fs.readFileSync(path.join(pub,name),'utf8')}</script>`);
  const errors=[];
  const dom=new JSDOM(source,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://pass.test/',beforeParse(w){
    w.HTMLElement.prototype.scrollIntoView=()=>{};w.confirm=()=>true;w.addEventListener('error',e=>errors.push(e.message));
    const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>ctx,set:(t,k,v)=>(t[k]=v,true)});w.HTMLCanvasElement.prototype.getContext=()=>ctx;
    const original=w.setTimeout.bind(w);w.setTimeout=(fn,ms,...args)=>original(fn,Math.min(ms,4),...args);}});
  const w=dom.window,ev=s=>w.eval(s),$=id=>w.document.getElementById(id),panel=()=>w.document.querySelector('.rv-panel');
  await pause();
  const at=n=>ev(`quiz=null;state=defaultState();migrateState();state.journey.onboardingDone=true;for(const f of REALM_ORDER.slice(0,${n}))Object.assign(state.realms[f],{trial:true,conquered:true,conqueredDay:dateKey()});`);
  const tap=id=>{const b=panel().querySelector(`[data-rv="${id}"]`);assert(b,'missing '+id+' in '+panel().textContent.slice(0,120));b.click();};
  const send=()=>{const t=ev('HighPass.task(state.river.pass)');for(const d of String(t.each))tap('hp-key'+d);tap('hp-check');};
  try{
    at(4);w.renderMap();check('the tunnel is hidden before ×5',!$('journey-map-controls').querySelector('.pass-door')&&ev('nextAction().offer')!=='pass');
    ev('RiverJourney.open()');check('and cannot be forced',!$('screen-river').classList.contains('active'));
    at(5);w.renderMap();
    check('after High-Five Harbor a light appears on the mountain',ev('nextAction().label')==='A light on the mountain'&&!!$('journey-map-controls').querySelector('.pass-door'));
    check('it can wait',!$('continue-skip').hidden);w.skipDayOffer();check('and the realms continue',ev('nextAction().label')==='Learn the ×11s');
    ev("dayOffers().pass=false");w.doContinue();await pause();
    check('Pip’s letter welcomes an early traveller',$('screen-river').classList.contains('active')&&panel().textContent.includes('old tunnel')&&!panel().textContent.includes('Mount Twelve'));
    tap('start');check('the card promises only what is ahead',panel().textContent.includes('supply depot')&&!panel().textContent.includes('Timber Yard'));
    tap('hp-start');check('the first load uses a known fact',panel().textContent.includes('Share 15 loaves equally among 3 crews'));
    for(let i=0;i<5;i++)tap('hp-round');tap('hp-answer5');check('and the receipt says the same numbers',panel().textContent.includes('15 ÷ 3 = 5')&&panel().textContent.includes('The 3 tells us how many crews. The 5 tells us how many loaves'));
    w.showScreen('screen-map');check('having been there today, the button returns to the realms',ev('nextAction().offer')!=='pass');
    ev("state.journey.today=null;state.journey.dayOffers=null");check('tomorrow it offers to carry on',ev('nextAction().label')==='Continue at High Pass');
    ev("dayOffers().pass=true");w.showRealmList();check('the realm list has a door too',$('card-modal-body').textContent.includes('The Divided Kingdom'));w.closeQuestCard();

    // Trails beyond the pass wait for ×3 and ×4.
    at(6);ev("state.river=RiverQuest.normalize({v:1,seen:true,solved:1,pass:{step:14}});RiverJourney.open()");await pause();
    w.document.querySelector('[data-rv="pin1"]').click();check('Timber Yard explains what clears the snow',panel().textContent.includes('Triple Jungle and Squarestone Valley')&&!panel().querySelector('[data-rv="ws-start"]'));
    tap('leave');check('and leads back to the realms',$('screen-map').classList.contains('active'));
    at(8);ev("state.river=RiverQuest.normalize({v:1,seen:true,solved:1,pass:{step:17,day:dateKey(),done:[3,4,11]}});RiverJourney.open()");await pause();w.document.querySelector('[data-rv="pin1"]').click();
    check('with both realms restored it opens',!!panel().querySelector('[data-rv="ws-start"]'));

    // A realm's own delivery.
    at(7);ev("state.river=RiverQuest.normalize({v:1,seen:true,solved:1,pass:{step:14,done:[11]}});state.gems=10");
    check('Trio sends a delivery',ev('nextAction().label')==='Trio sent a delivery'&&ev('nextAction().sub').includes('×3'));
    w.doContinue();await pause();check('the button opens it directly',panel().textContent.includes('Trio’s delivery · ×3')&&panel().textContent.includes('1 of 3'));
    send();check('each load shows both facts',/(\d+) ÷ (\d+) = (\d+)/.test(panel().textContent));tap('hp-continue');send();tap('hp-continue');send();
    check('the last one thanks the child',panel().textContent.includes('Trio’s delivery is complete')&&ev('state.gems')===15);
    check('its facts are remembered and will come back',ev('Object.keys(state.division.facts).length')===3&&ev("Object.values(state.division.facts).every(f=>f.correct===1&&f.due)"));
    ev("state.journey.dayOffers=null");check('it is not offered again',!ev('nextAction().label').includes('Trio'));
    ev('state=JSON.parse(JSON.stringify(state));migrateState()');check('after a reload either',ev('state.river.pass.done.join()')==='3,11');

    // The depot works for an early camp.
    at(5);ev("state.river=RiverQuest.normalize({v:1,seen:true,solved:1,pass:{step:14}});state.campV2=createCamp()");w.visitCamp();await pause();
    check('two stars bring the depot to an early camp',ev('state.campV2.inventory.depot')===1&&ev('CampV2.validSave(state.campV2)'));w.showScreen('screen-map');
    // Everyone who already finished multiplication.
    at(13);check('finished travellers still climb first',ev('nextAction().offer')==='summit');ev("state.summitDone=true;state.river=RiverQuest.normalize({v:1,seen:true,solved:4,pass:{step:20},yard:{step:17},mill:{step:18}});state.campV2=createCamp();state.campV2.millStyle='tide'");
    check('and have eight realm deliveries waiting',ev('nextAction().label')==='Trio sent a delivery'&&ev('HighPass.waitingFor(state.river.pass,REALM_ORDER).length')===8);
    check('no runtime errors',errors.length===0);
  }finally{dom.window.close();}
  console.log(`${checks} early-pass checks passed`);
}
main().catch(e=>{console.error(e);process.exit(1);});
