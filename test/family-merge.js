/* 0.58 Safe progress: two devices' play comes together without losing or doubling anything. */
const assert=require('node:assert/strict');
const M=require('../public/family-merge'),C=require('../public/camp-v2');
let checks=0;const check=(name,ok)=>{assert.ok(ok,name);checks++;};
const copy=v=>JSON.parse(JSON.stringify(v));
const fact=(o={})=>({c:0,w:0,streak:0,rating:0,slow:0,last:null,intervalDays:0,dueOn:null,reviewStreak:0,lapses:0,...o});
const base={v:8,savedAt:100,gems:50,streak:3,lastPlayed:'Mon Dec 07 2026',questDate:'Mon Dec 07 2026',questDone:true,settings:{sound:true,calm:false},
  facts:{'3*4':fact({c:5,w:1,rating:3,last:'2026-12-07',dueOn:'2026-12-09',intervalDays:2})},reviewHistory:[{day:'2026-12-07',key:'3*4',ok:true}],
  division:{v:1,facts:{}},journey:{routes:[0,1],days:['2026-12-07'],grants:{},pendingGems:0,lessons:{},readiness:{},onboardingDone:true},
  realms:{3:{trial:true,conquered:false,trailFacts:[1]},4:{trial:false,conquered:false}},realmRewardStars:{3:1,4:0},owned:['cat'],equipped:{buddy:'cat'},bought:{path:2},
  river:{v:1,seen:true,solved:0,pass:{step:4,trips:0},yard:{step:0,trips:0},mill:{step:0,trips:0}},campV2:C.fresh(),siegeWins:1};
const edit=(at,fn,from=base)=>{const s=copy(from);fn(s);s.savedAt=at;return s;};

// ---- one side changed ----
const l1=edit(200,s=>{s.gems=60;});
check('only this device played',M.same(M.save(base,l1,base),l1));
check('only the other device played',M.same(M.save(base,base,l1),l1));
check('merging a restored copy with itself changes nothing',M.same(M.save(null,l1,l1),l1));

// ---- both changed ----
const L=edit(300,s=>{s.gems=20;s.facts['3*4']=fact({c:7,w:1,rating:4,caught:true,last:'2026-12-08',dueOn:'2026-12-12',intervalDays:4});s.facts['2*6']=fact({c:1,rating:1,last:'2026-12-08'});
  s.realms[3].conquered=true;s.realms[3].conqueredDay='2026-12-08';s.realms[3].trailFacts=[1,2];s.realmRewardStars[3]=2;s.river.pass.step=9;s.river.pass.done=[3];s.settings.calm=true;s.bought.path=5;
  s.reviewHistory.push({day:'2026-12-08',key:'3*4',ok:true});s.lastPlayed='Tue Dec 08 2026';s.streak=4;s.journey.days.push('2026-12-08');s.owned.push('dog');});
const R=edit(400,s=>{s.gems=75;s.facts['3*4']=fact({c:6,w:2,rating:2,lapses:1,last:'2026-12-09',dueOn:'2026-12-10',intervalDays:1});s.facts['5*5']=fact({c:2,rating:2,last:'2026-12-09'});
  s.realms[4].trial=true;s.realms[3].trailFacts=[1,5];s.river.pass.step=7;s.river.pass.done=[4];s.settings.sound=false;s.bought.path=3;
  s.reviewHistory.push({day:'2026-12-09',key:'3*4',ok:false});s.lastPlayed='Wed Dec 09 2026';s.streak=1;s.journey.days.push('2026-12-09');});
const m=M.save(base,L,R);
check('gems earned and spent on both sides all count',m.gems===20+75-50);
check('every answer counts once',m.facts['3*4'].c===8&&m.facts['3*4'].w===2&&m.facts['3*4'].lapses===1);
check('the schedule follows the newest answer',m.facts['3*4'].dueOn==='2026-12-10'&&m.facts['3*4'].rating===2);
check('a caught companion is never lost',m.facts['3*4'].caught===true);
check('new facts from both sides are kept',!!m.facts['2*6']&&!!m.facts['5*5']);
check('realms keep the furthest state',m.realms[3].conquered&&m.realms[3].conqueredDay==='2026-12-08'&&m.realms[4].trial&&m.realmRewardStars[3]===2);
check('trail facts join',[1,2,5].every(x=>m.realms[3].trailFacts.includes(x)));
check('the valley keeps the furthest step and every delivery',m.river.pass.step===9&&JSON.stringify(m.river.pass.done)==='[3,4]');
check('settings merge one by one',m.settings.calm===true&&m.settings.sound===false);
check('history is in order without repeats',m.reviewHistory.length===3&&m.reviewHistory[2].day==='2026-12-09');
check('tablet yesterday and phone today is a streak',m.streak===5&&m.lastPlayed==='Wed Dec 09 2026');
check('days, purchases and companions join',m.journey.days.length===3&&m.bought.path===6&&m.owned.includes('dog'));
check('it does not matter which device merges first',M.same(M.save(base,R,L).facts,m.facts)&&M.save(base,R,L).gems===m.gems);
check('two equal gains are two gains',M.save(base,edit(3,s=>{s.gems+=5;}),edit(4,s=>{s.gems+=5;})).gems===60);
check('gems never go below zero',M.save(base,edit(3,s=>{s.gems=0;}),edit(4,s=>{s.gems=10;})).gems===0);
const tie=(a,b)=>M.save(base,edit(5,s=>{Object.assign(s.facts['3*4'],{last:'2026-12-08',...a});}),edit(6,s=>{Object.assign(s.facts['3*4'],{last:'2026-12-08',...b});}));
check('same day: the more careful schedule wins',tie({dueOn:'2026-12-09'},{dueOn:'2026-12-15'}).facts['3*4'].dueOn==='2026-12-09'&&tie({dueOn:'2026-12-15'},{dueOn:'2026-12-09'}).facts['3*4'].dueOn==='2026-12-09');
check('removing something on one side holds',!M.save(base,edit(5,s=>{s.owned=[];}),edit(6,s=>{s.gems=51;})).owned.includes('cat'));

// ---- resets, copies without a base, and joining two climbers ----
const reset=edit(500,s=>{s.gems=0;s.facts={};s.replacedAt=500;});
check('a grown-up reset stands over older progress',M.save(base,L,reset).gems===0&&!Object.keys(M.save(base,L,reset).facts).length);
check('without a base nothing doubles',M.save(null,L,L).gems===20&&M.save(null,L,R).gems===75&&M.save(null,L,R).facts['3*4'].c===7&&!!M.save(null,L,R).facts['2*6']);
const joined=M.save(null,L,R,{apart:true});
check('two separate climbers add up',joined.gems===95&&joined.facts['3*4'].c===13&&!!joined.facts['5*5']);
check('joining ignores a reset on the climber being joined',M.save(null,{...copy(L),replacedAt:9},R,{apart:true}).gems===95&&M.save(null,{...copy(L),replacedAt:9},R,{apart:true}).replacedAt===undefined);

// ---- Willowbrook ----
const own=(s,t)=>(s.inventory[t]||0)+s.objects.filter(o=>o.type===t).length;
const cl=copy(base),cr=copy(base);cl.savedAt=600;cr.savedAt=700;
let r=C.command(cl.campV2,{kind:'place',type:'path',x:2,y:7,r:0});check('test setup: left builds',r.ok);cl.campV2=r.save;cl.campV2.wood+=6;cl.campV2.inventory.pine=2;cl.campV2.land.push(C.content.zones.find(z=>!cl.campV2.land.includes(z.id)).id);
r=C.command(cr.campV2,{kind:'place',type:'fence',x:10,y:7,r:0});check('test setup: right builds',r.ok);cr.campV2=r.save;cr.campV2.wood-=3;cr.campV2.inventory.bench=1;
const v=M.save(base,cl,cr).campV2;
check('the merged village is valid',C.validSave(v));
check('the newest layout stands',v.objects.some(o=>o.type==='fence'&&o.x===10&&o.y===7)&&!v.objects.some(o=>o.x===2&&o.y===7));
for(const t of ['path','fence','pine','bench','tent','fire','gate','lantern'])check(`every ${t} is still owned`,own(v,t)===own(cl.campV2,t)+own(cr.campV2,t)-own(base.campV2,t));
check('wood and land come together',v.wood===10+6-3&&v.land.length===2);
check('one wallet',v.gems===M.save(base,cl,cr).gems);
const tent=C.catalog.tent.next;
if(tent){const up=copy(base);up.savedAt=600;const t=up.campV2.objects.find(o=>o.type==='tent');t.type=tent;const still=copy(cr);const u=M.save(base,up,still).campV2;
  check('something improved on the other device is improved here, once',own(u,tent)===1&&own(u,'tent')===0&&C.validSave(u));}
const broken=copy(cl);broken.campV2.gems=-5;broken.savedAt=900;check('a damaged village never replaces a sound one',C.validSave(M.save(base,broken,cr).campV2));
const none=edit(1,s=>{delete s.campV2;});none.campV2=null;const a=copy(none),b=copy(none);a.campV2=C.fresh();a.campV2.inventory.pine=1;a.savedAt=5;b.campV2=C.fresh();b.savedAt=6;
check('two new villages do not double the starting kit',own(M.save(none,a,b).campV2,'path')===own(C.fresh(),'path')&&own(M.save(none,a,b).campV2,'pine')===own(C.fresh(),'pine')+1);

// ---- the family ----
const P=(id,name)=>({id,name,avatar:1,created:5}),F=(saves,removed=[],names={})=>({profiles:Object.keys(saves).map(id=>P(id,names[id]||id)),saves,removed});
const FB=F({ada:base});
check('a climber added on each side: both stay',M.family(FB,F({ada:base,bo:l1}),F({ada:base,cy:l1})).profiles.length===3);
check('a missing climber comes back',M.family(FB,F({}),F({ada:base})).profiles.length===1);
check('a deliberate removal travels',M.family(FB,F({},['ada']),F({ada:base})).profiles.length===0&&M.family(FB,F({ada:base}),F({},['ada'])).profiles.length===0);
const kept=M.family(FB,F({ada:l1}),F({},['ada']));check('but not if they have played since',kept.profiles.length===1&&kept.removed.length===0);
check('a renamed climber keeps the new name',M.family(FB,F({ada:base},[],{ada:'Ada Lou'}),F({ada:l1})).profiles[0].name==='Ada Lou');

// ---- many devices, random play: nobody's work is lost or counted twice ----
let seed=11;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%n;};
for(let run=0;run<60;run++){
  let shared=copy(base),earned=base.gems,right=base.facts['3*4'].c,t=1000;const devices=[0,1,2].map(()=>({base:copy(base),state:copy(base)}));
  for(let i=0;i<40;i++){const d=devices[rnd(3)];
    if(rnd(3)){const g=rnd(5);d.state.gems+=g;earned+=g;d.state.facts['3*4'].c++;right++;d.state.savedAt=t++;}
    else{const next=M.save(d.base,d.state,shared);shared=copy(next);d.state=copy(next);d.base=copy(next);}}
  for(const d of [...devices,...devices]){const next=M.save(d.base,d.state,shared);shared=copy(next);d.state=copy(next);d.base=copy(next);}
  assert.ok(devices.every(d=>d.state.gems===earned&&d.state.facts['3*4'].c===right&&M.same(d.state,shared)),'random play '+run);
}
checks++;
console.log(`${checks} family merge checks passed`);
