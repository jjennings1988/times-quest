const assert=require('node:assert/strict');
const fs=require('node:fs');
const Q=require('../public/river-quest');
const camp=require('../public/camp-v2');
require('../public/chart-world');
require('../public/chart-paint');
require('../public/river-chart');

const reload=s=>Q.normalize(JSON.parse(JSON.stringify(s)));
let s=Q.normalize(null);
assert.equal(Q.level(s),0);
assert.deepEqual(Q.normalize({v:1,solved:5,bank:'bad',work:{step:3,piles:[6,6,6,6]}}),s);
Q.begin(s,2);
assert.equal(s.work,null);
const H=require('../public/high-pass');
let day='2026-09-09';
const action=id=>Q.passAction(s,id,day);
s=reload({...s,work:{step:0,piles:[2,1,0]}});
assert.deepEqual(s.pass.piles,[2,1,0]);
assert.equal(Q.check(s,6),false);
assert.equal(action('answer6'),undefined);
assert.equal(Q.normalize({v:1,work:{step:0,piles:[8,8,8]}}).pass.piles,undefined);
action('reset');
function shipment(){
  let p=H.task(s.pass);
  if(p.kind==='solve'){
    action('key'+p.each);
    return action('check');
  }
  while(p.left){
    action('round');
    s=reload(s);
    p=H.task(s.pass);
  }
  while(!p.equal){
    action('pile'+p.piles.indexOf(Math.max(...p.piles)));
    action('pile'+p.piles.indexOf(Math.min(...p.piles)));
    s=reload(s);
    p=H.task(s.pass);
  }
  assert.equal(action('answer99'),'help');
  assert.equal(action('retry'),'retry');
  return action('answer'+p.each);
}
Q.begin(s,0,day);
for(let i=0;i<17;i++){
  assert.equal(Q.current(s),i<14?0:1);
  if(i===14)Q.begin(s,0,day);
  assert.equal(s.pass.step,i);
  if(i===4||i===15){
    const t=H.task(s.pass);
    action('key0');assert.equal(action('check'),'help');
    s=reload(s);
    assert.equal(action('key'+t.each),undefined);
    action('retry');
    assert.notEqual(H.task(s.pass).each,t.each);
    assert.equal(s.pass.step,i);
  }
  assert.equal(shipment(),({5:'learn',13:'restore',16:'rest'})[i]||'win');
  s=reload(s);
  assert.equal(H.stars(s.pass),i<5?0:i<13?1:2);
}
assert(H.waiting(s.pass,day));
Q.begin(s,0,day);
assert.equal(s.pass.practice,0);
shipment();shipment();assert.equal(shipment(),'trip');
assert.equal(s.pass.step,17);
day='2026-09-10';
Q.begin(s,0,day);
shipment();shipment();assert.equal(shipment(),'master');
assert.equal(H.stars(reload(s).pass),3);
assert.equal(s.solved,1);
assert.equal(s.rounds[0],2);
const legacy=reload({v:1,solved:4,bank:'slate',rounds:[3,2,1]});
assert.equal(legacy.bank,'slate');
assert.equal(H.stars(legacy.pass),0);
assert.equal(Q.current(legacy),2);
for(let round=0;round<5;round++){
  for(const step of [1,2,3]){
    const site=Math.min(step,2);
    Q.begin(s,site);
    const p=Q.task(s);
    assert.equal(p.step,step);
    assert.equal(p.total,p.divisor*p.answer);
    assert.equal(new Set(p.choices).size,3);
    assert(p.choices.includes(p.answer));
    if(round===0)assert.equal(p.answer,[6,4,6,4][step]);
    if(step===3){
      const related=Q.problem(2,round);
      assert.equal(related.total,p.total);
      assert.equal(related.answer,p.divisor);
    }
    for(let n=0;n<(p.share?p.each:p.groups);n++){
      Q.move(s,p.share?'deal':'pack');
      s=reload(s);
      assert.equal(Q.sum(s.work.piles),(n+1)*p.divisor);
    }
    const solved=s.solved;
    assert.equal(Q.check(s,-1),false);
    assert.equal(s.solved,solved);
    assert(s.work.help);
    const r=Q.check(s,p.answer);
    assert.equal(r.firstWin,round===0);
    assert.equal(Q.level(s),round===0?[1,2,2,3][step]:3);
    s=reload(s);
  }
}
assert.deepEqual(s.rounds,[2,5,5]);
assert.equal(reload({...s,bank:'slate'}).bank,'slate');
assert.equal(reload({...s,bank:'other'}).bank,null);
// Switching between sites and coming back tomorrow preserves each arrangement.
const detour=reload({...s,bank:'pear'});
Q.begin(detour,1);Q.move(detour,'pack');
const logs=detour.work.piles.slice();
Q.begin(detour,0,day);
Q.passAction(detour,'model',day);
Q.begin(detour,2);Q.move(detour,'deal');
const loaded=reload(detour);
assert.equal(loaded.bank,'pear');
Q.begin(loaded,1);
assert.deepEqual(loaded.work.piles,logs);
Q.begin(loaded,0,day);
assert(loaded.pass.help);
assert.deepEqual(loaded.paused[2].piles,detour.work.piles);
assert.deepEqual(reload({...s,paused:{0:{step:2,piles:[]},5:detour.work}}).paused,{});
// An incomplete bundle is a grouping problem, never an uneven sharing problem.
for(let r=0;r<4;r++){
  const trip=Q.normalize({v:1,solved:4,rounds:[r,r,r]});
  Q.begin(trip,2);
  for(let i=0;i<8;i++)Q.move(trip,0);
  while(Math.max(...trip.work.piles)-Math.min(...trip.work.piles)>1)Q.move(trip,'balance');
  const p=Q.task(trip);
  while(Q.sum(trip.work.piles)<p.total)Q.move(trip,trip.work.piles.indexOf(Math.min(...trip.work.piles)));
  assert(Q.check(trip,p.answer));
  Q.move(trip,'pack');
  assert.equal(Q.sum(trip.work.piles),p.each);
}
let c=camp.syncProgress(camp.fresh(),13);
assert.equal(camp.syncDepot(c,1).inventory.depot,undefined);
let d=camp.syncDepot(camp.syncDepot(c,2),2);
assert.equal(d.inventory.depot,1);
const buildDepot={kind:'place',type:'depot',x:0,y:0};
assert(!camp.command(c,buildDepot).ok);
const placed=camp.command(d,buildDepot);
assert(placed.ok,placed.message);
const id=placed.save.construction.objectId;
const unload={kind:'unload',id};
assert(!camp.command(placed.save,unload).ok);
d=camp.command(placed.save,{kind:'finish-build'}).save;
assert.equal(camp.syncDepot(d,3).inventory.depot,0);
assert(!camp.command(d,{...buildDepot,x:2}).ok);
d=camp.command(d,unload).save;
assert.equal(d.wood,c.wood+4);
assert.equal(d.stone,c.stone+2);
assert(!camp.command(camp.syncDepot(d,3),unload).ok);
d=camp.command(d,{kind:'store',id}).save;
d=camp.syncDepot(d,3);
assert.equal(d.inventory.depot,1);
assert.equal(d.delivery,false);
assert.equal(camp.awardLearning(d,0).delivery,true);
const build={kind:'mill-wheel',style:'tide'};
assert(!camp.command(c,build).ok);
c.millEarned=true;
assert(!camp.command(c,{...build,style:'bad'}).ok);
const wheel=camp.command(c,build);
assert(wheel.ok);
assert.equal(wheel.save.gems,c.gems);
assert.equal(wheel.save.wood,c.wood);
assert.deepEqual(wheel.save.objects,c.objects);
assert(!camp.command(wheel.save,build).ok);
c=camp.migrateSave(JSON.parse(JSON.stringify(wheel.save)));
assert.equal(c.millStyle,'tide');
c.explorer={x:23,y:13};
const order=camp.command(c,{kind:'start-activity',activity:'mill',questions:[{a:4,b:6}]});
assert(order.ok);
const paid=camp.command(order.save,{kind:'answer-activity',answer:6});
assert(paid.ok);
assert.equal(paid.save.wood,c.wood+8);
assert(!camp.command(paid.save,{kind:'answer-activity',answer:6}).ok);
assert.equal(camp.command(paid.save,{...build,style:'cedar'}).save.mills,0);
const river=RiverChart.build();
assert.equal(river.NODES.length,8);
assert.equal(river.ROUTE.length,9);
assert.equal(ChartWorld.NODES.length,14);
assert.equal(ChartWorld.TOP,400);
assert(river.crossings.length>0);
const sw=fs.readFileSync('public/sw.js','utf8');
for(const name of ['river-chart.js','river-quest.js','river-art.js','river-ui.js','river.css','high-pass.js','high-pass-ui.js','high-pass-art.js','high-pass.css'])assert(sw.includes('./'+name));
console.log('River quest, replay, saves, valley and twin mill passed');
