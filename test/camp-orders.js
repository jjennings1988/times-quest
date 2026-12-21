/* 0.53 "Built, not typed": a guardian's order is an exact garden bed planted in Willowbrook one row
   (one equal group) at a time, and a new explorer's first minute is Poof's 2 × 3 garden. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const C=require('../public/camp-v2');
let count=0;
const check=(name,value)=>{assert.ok(value,name);count++;};
const run=(s,cmd)=>{const r=C.command(s,cmd);assert.ok(r.ok,cmd.kind+': '+r.message);return r;};
const DAY='2026-11-14',N=20771;
const pause=()=>new Promise(r=>setTimeout(r,18));

async function main(){
  // ---- the rules ----
  {const s0=C.syncProgress(C.fresh(),6);
    check('an order names an exact bed',C.request(6,4).text==='Could you plant a garden bed with 6 rows of 4?'&&C.request(6).text.includes('6 rows')&&!C.request(6).text.includes('rows of'));
    let s=run(s0,{kind:'order-start',family:6,each:4,day:DAY}).save;const o=s.order,f=C.content.zones.find(z=>z.id==='fields');
    check('the bed is given a clear place in Willow Fields',o.rows===6&&o.cols===4&&C.content.inZone(f,o.x,o.y)&&C.content.inZone(f,o.x+3,o.y+5));
    check('the guardian brings enough seed plots, once',s.inventory.plot>=24&&run(s,{kind:'order-start',family:6,each:4,day:DAY}).save.inventory.plot===s.inventory.plot&&run(s,{kind:'order-start',family:6,each:4,day:DAY}).save.order.x===o.x);
    check('nothing is delivered before it is built',!C.requestMet(s,6,4)&&!C.command(s,{kind:'claim-request',family:6,each:4,day:DAY}).ok);
    const before=s.inventory.plot;s=run(s,{kind:'order-row'}).save;
    check('each tap plants one whole row: one group of 4',C.orderRows(s)===1&&s.inventory.plot===before-4&&s.objects.filter(p=>p.type==='plot'&&p.y===o.y).length>=4);
    for(let i=0;i<4;i++)s=run(s,{kind:'order-row'}).save;
    check('five rows are not yet the order',C.orderRows(s)===5&&!C.requestMet(s,6,4));
    const last=run(s,{kind:'order-row'});s=last.save;
    check('the sixth row completes a 6 × 4 array, and the child is asked to count it',C.orderRows(s)===6&&C.requestMet(s,6,4)&&/How many is that/.test(last.message)&&C.patterns(s).some(p=>p.rows===6&&p.cols===4));
    check('no more rows can be added',!C.command(s,{kind:'order-row'}).ok);
    const key=C.patterns(s).find(p=>p.rows===6&&p.cols===4).key,solved=run(s,{kind:'solve-pattern',key,answer:24,day:N});
    check('counting it records the fact 6 × 4 with the array visible',solved.reviewEvent.modeled&&solved.reviewEvent.a===6&&solved.reviewEvent.b===4&&solved.reviewEvent.correct&&solved.reviewEvent.firstTry);
    const g=solved.save.gems,claimed=run(solved.save,{kind:'claim-request',family:6,each:4,day:DAY}).save;
    check('delivering pays 10 gems once and closes the order',claimed.gems===g+10&&claimed.order===null&&!C.command(claimed,{kind:'claim-request',family:6,each:4,day:DAY}).ok&&C.validSave(claimed));
    const harvest=run(claimed,{kind:'harvest',key,day:N+1}).save;
    const packed=run(harvest,{kind:'pack-bed',key,day:N+1}).save;
    check('packing a harvest keeps the album and frees all 24 places',packed.inventory.plot===harvest.inventory.plot+24&&packed.objects.length===harvest.objects.length-24&&packed.gems===harvest.gems&&packed.factsBuilt.includes('plot:4x6')&&C.validSave(packed));
    check('a full backpack of placed items blocks an unfinishable order',!C.orderSpot({...s0,objects:Array(239)},2,2));
    check('a bed of the wrong shape does not fill the order',!C.requestMet(s,6,5)&&!C.requestMet(s,4,3)&&C.requestMet(s,4,6));
    check('a second order never joins the first bed',(()=>{const t=run(claimed,{kind:'order-start',family:3,each:5,day:'2026-11-15'}).save,p=t.order;let touch=false;for(const q of t.objects.filter(q=>q.type==='plot'))if(q.x>=p.x-1&&q.x<=p.x+5&&q.y>=p.y-1&&q.y<=p.y+3)touch=true;return !touch;})());
    check('a half-planted order survives leaving and returning',C.validSave(run(run(s0,{kind:'order-start',family:6,each:4,day:DAY}).save,{kind:'order-row'}).save));
    check('damaged orders fail validation; bad requests are refused',!C.validSave({...s0,order:{key:'x',x:999,y:0,rows:2,cols:2}})&&!C.validSave({...s0,order:{key:'x',x:1,y:1,rows:0,cols:2}})&&!C.validSave({...s0,order:[]})&&!C.command(s0,{kind:'order-start',family:1,each:3,day:DAY}).ok&&!C.command(s0,{kind:'order-start',family:6,each:40,day:DAY}).ok&&!C.command(s0,{kind:'order-row'}).ok);
    check('the older, looser requests still work',C.requestMet({...s0,objects:[...s0.objects,...[0,1,2].map(i=>({id:'p'+i,type:'plot',x:1+i,y:8,r:0}))]},1));}
  // A brand-new explorer has no fields trouble: the first garden goes in the home meadow if needed.
  {const s=C.freshExpedition(),r=C.command(C.syncProgress(s,0),{kind:'order-start',family:2,each:3,day:DAY,home:true});
    check('a new explorer’s first garden goes in the home clearing, straight away',r.ok&&r.save.order.rows===2&&r.save.order.cols===3&&r.save.inventory.plot>=6&&r.save.order.x>=0&&r.save.order.x<12&&r.save.order.y>=0&&r.save.order.y<10);}
  // Every order the app can make fits.
  {const s=C.syncProgress(C.fresh(),13);let ok=true;for(let f=2;f<=12;f++)for(const b of [2,3,4,5,6])if(!C.orderSpot(s,f,b))ok=false;check('every order from 2 × 2 to 12 × 6 has room in an empty field',ok);}

  // ---- in the app ----
  const pub=path.join(__dirname,'../public');
  const source=fs.readFileSync(path.join(pub,'index.html'),'utf8').replace(/<script src="([^"]+\.js)"><\/script>/g,(_,name)=>`<script>${fs.readFileSync(path.join(pub,name),'utf8')}</script>`);
  const errors=[];
  const dom=new JSDOM(source,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://orders.test/',beforeParse(w){w.HTMLElement.prototype.scrollIntoView=()=>{};w.confirm=()=>true;w.addEventListener('error',e=>errors.push(e.message));
    const original=w.setTimeout.bind(w);w.setTimeout=(fn,ms,...args)=>original(fn,Math.min(ms,4),...args);}});
  const w=dom.window,ev=s=>w.eval(s),$=id=>w.document.getElementById(id),host=()=>$('screen-camp-v2'),click=a=>host().querySelector(`[data-action="${a}"]`).click();
  await pause();
  try{
    ev('quiz=null;state=defaultState();migrateState();state.journey.openingEdition=true;');
    check('a brand-new explorer’s first order is Poof’s 2 × 3 garden',ev('JSON.stringify(campRequest())').includes('"first":true')&&ev('campRequest().family')===2&&ev('campRequest().each')===3&&ev('campRequest().name')==='Poof');
    check('the one button invites them to plant it',ev('nextAction().sub').includes('first garden'));
    w.startWelcome();check('the welcome leads with the garden, with Poof’s lesson one tap away',$('journey-body').textContent.includes('Plant my first garden')&&!!$('journey-body').querySelector('[onclick="beginLesson(0)"]'));
    $('journey-body').querySelector('.btn.gold').click();await pause();
    check('Willowbrook opens on the first garden',host().textContent.includes('Start with a garden')&&host().textContent.includes('2 rows of 3'));
    click('order-start');
    check('the order card shows 2 rows of 3 to plant',host().querySelector('.cv2-order h2').textContent==='2 rows of 3'&&host().querySelectorAll('.cv2-order .cv2-array-row.todo').length===2);
    click('order-row');check('one tap plants a row and says so',host().querySelector('.cv2-order [role="status"]').textContent.startsWith('1 row of 3 planted')&&host().querySelectorAll('.cv2-order .cv2-array-row.todo').length===1);
    click('order-row');
    check('the finished bed asks the child to count it',!!host().querySelector('#camp-pattern-answer')&&host().textContent.includes('2 rows of 3'));
    host().querySelector('#camp-pattern-answer').value='5';click('solve-pattern');
    check('a miscount is coached, not punished',host().textContent.includes('Skip-count')&&ev('state.campV2.requestsDone||[]').length===0);
    host().querySelector('#camp-pattern-answer').value='6';click('solve-pattern');
    check('the right count delivers the order and names the multiplication',host().textContent.includes('2 × 3 = 6')&&host().textContent.includes('That is multiplying')&&ev('state.campV2.requestsDone.length')===1&&ev('state.campV2.order')===null);
    check('the garden was planted in the world',ev("state.campV2.objects.filter(o=>o.type==='plot').length")===6&&ev('CampV2.validSave(state.campV2)'));
    click('first-next');await pause();
    check('then Poof’s lesson begins, and the first garden is never offered again',ev('state.journey.firstGarden')===true&&ev('state.journey.current.family')===0&&ev('campRequest()')===null);

    // A learner mid-journey gets an order from the family they are on, for a fact not yet secure.
    ev('quiz=null;state=defaultState();migrateState();state.journey.onboardingDone=true;for(const f of [0,1,10,2,5,11,3,4,9]){state.realms[f].conquered=true;state.realms[f].trial=true;}state.journey.lessons[6]={completed:true};');
    const r=ev('campRequest()');
    check('an order comes from the realm being learned, sized to plant',r.family===6&&[2,3,4,5,6].includes(r.each)&&r.name==='Buzz'&&!r.first);
    ev('for(const b of [2,3,4,5])state.facts[fkey(6,b)]={c:5,w:0,streak:5,rating:5,caught:true}');
    check('and asks for a fact that is not yet secure',ev('campRequest().each')===6);
    ev("markExpedition('learn')");check('the one button names the order',ev('nextAction().offer')==='build'&&ev('nextAction().sub').includes('Buzz needs 6 rows of 6'));
    w.visitCamp();await pause();
    check('Today at camp offers to build it',/data-action=\"order-start\">Build \$\{esc\(options\.request\.name\)\}’s order/.test(fs.readFileSync(path.join(pub,'camp-v2.js'),'utf8')));
    click('journal');
    check('the Journal shows the order with a way to build it',host().textContent.includes('Buzz asks')&&host().textContent.includes('6 rows of 6')&&!!host().querySelector('[data-action="order-start"]'));
    click('order-start');for(let i=0;i<6;i++)click('order-row');
    click('skip-pattern');click('journal');
    check('a planted but uncounted bed must be counted before it is delivered',!!host().querySelector('[data-action="order-count"]')&&!host().querySelector('[data-action="claim-request"]'));
    click('order-count');
    host().querySelector('#camp-pattern-answer').value='36';click('solve-pattern');
    check('building and counting 6 × 6 delivers it and records the fact',ev('state.campV2.requestsDone.length')===1&&ev('state.facts[fkey(6,6)].c')>=1&&host().querySelector('.cv2-announcement').textContent.includes('6 × 6 = 36'));
    ev('showScreen("screen-map");state=allAccessState();migrateState();visitBeacon()');
    check('the beacon view takes priority over kit news',host().querySelector('.cv2-announcement').textContent.includes('beacon')&&!host().querySelector('[data-action="arrivals-see"]'));
    click('journal');click('lanterns');host().querySelector('[data-light="bridge"]').click();
    check('a new build works right after visiting the summit beacon',ev("state.campV2.lanternSite==='bridge'&&CampV2.validSave(state.campV2)"));
    check('no runtime errors',errors.length===0);
  }finally{dom.window.close();}
  console.log(`${count} guardian order checks passed`);
}
main().catch(e=>{console.error(e);process.exit(1);});
