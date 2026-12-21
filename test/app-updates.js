const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {JSDOM}=require('jsdom');
const {test}=require('node:test');
const read=name=>fs.readFileSync('public/'+name,'utf8');
const html=read('index.html'),worker=read('sw.js'),build=html.match(/name="app-build" content="(v\d+)"/)[1];
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('the app and worker advertise the same release and include the update code offline',()=>{
  assert.ok(worker.includes("const CACHE = 'times-quest-"+build+"'"));
  assert.ok(worker.split('const OPTIONAL')[0].includes("'./app-updates.js'"));
});

function session(t){
  const dom=new JSDOM(html,{url:'https://example.test/',pretendToBeVisual:true});
  t.after(()=>dom.window.close());
  const {document,Event,EventTarget}=dom.window;
  const $=id=>document.getElementById(id);
  const sw=new EventTarget(),reg=new EventTarget(),next=new EventTarget();
  const calls=[];
  reg.active={};reg.update=async()=>calls.push('check');
  sw.register=async(url,options)=>{assert.equal(options.updateViaCache,'none');return reg;};
  sw.ready=new Promise(()=>{});
  next.postMessage=msg=>calls.push(msg.type);
  const ctx={document,$,navigator:{serviceWorker:sw,onLine:true},quiz:null,campV2Session:null,
    memoryFallback:new Map(),flushProfileSave:async()=>calls.push('save'),toast:()=>{},
    window:{addEventListener:()=>{},location:{reload:()=>calls.push('reload')}},
    setTimeout:dom.window.setTimeout.bind(dom.window),clearTimeout:dom.window.clearTimeout.bind(dom.window)};
  const app=vm.runInNewContext(read('app-updates.js')+';AppUpdates',ctx);
  app.start();
  function screen(id){
    for(const el of document.querySelectorAll('.screen'))el.classList.toggle('active',el.id==='screen-'+id);
    if(id==='title')app.onTitle();
  }
  function install(){
    reg.installing=next;next.state='installing';reg.dispatchEvent(new Event('updatefound'));
    reg.installing=null;reg.waiting=next;next.state='installed';next.dispatchEvent(new Event('statechange'));
  }
  function activate(){
    sw.controller=next;reg.active=next;reg.waiting=null;sw.dispatchEvent(new Event('controllerchange'));
  }
  return {calls,screen,ctx,app,install,activate,wake:()=>document.dispatchEvent(new Event('visibilitychange'))};
}

test('a staged update saves before activation, then checks the screen again before reloading',async t=>{
  const s=session(t);
  s.screen('title');await s.app.checkOrApply();s.calls.length=0;
  s.install();await tick();assert.deepEqual(s.calls,['save','SKIP_WAITING']);
  s.screen('quiz');s.ctx.quiz={answer:'3'};s.activate();await tick();
  assert.ok(!s.calls.includes('reload'));
  s.ctx.quiz=null;s.screen('title');await tick();
  assert.deepEqual(s.calls,['save','SKIP_WAITING','save','reload']);
});

test('foreground checks do not restart camp, a lesson, an open profile form or a failed save',async t=>{
  const s=session(t);
  s.screen('camp-v2');s.ctx.campV2Session={};s.wake();await tick();
  assert.ok(s.calls.includes('check'));s.calls.length=0;
  s.install();await tick();s.ctx.campV2Session=null;
  s.screen('journey');await s.app.apply();assert.deepEqual(s.calls,[]);
  const gate=s.ctx.$('profile-gate');gate.classList.add('on');s.screen('title');await tick();
  assert.deepEqual(s.calls,[]);gate.classList.remove('on');
  s.ctx.memoryFallback.set('unwritten','save');s.screen('title');await tick();
  assert.deepEqual(s.calls,['save']);
  s.ctx.memoryFallback.clear();s.screen('parent');await s.app.checkOrApply();s.activate();await tick();
  assert.deepEqual(s.calls,['save','save','SKIP_WAITING','reload']);
});

test('a repair bypasses stale HTTP files, rejects mismatched builds and leaves saved data alone',async()=>{
  const events={},deleted=[],batches=[];
  let response=html,failed=false,work;
  const scope='https://example.test/';
  const ctx={self:{registration:{scope},addEventListener:(name,fn)=>events[name]=fn},
    Request,URL,fetch:async()=>new Response(response),
    caches:{open:async()=>({addAll:async files=>{if(failed)throw Error('interrupted');batches.push(files);}}),
      delete:async key=>deleted.push(key)}};
  vm.runInNewContext(worker,ctx);
  async function repair(){
    let reply;
    events.message({data:{type:'REPAIR_APP'},ports:[{postMessage:r=>reply=r}],waitUntil:p=>work=p});
    await work;return reply.ok;
  }
  response='older page';assert.equal(await repair(),false);assert.equal(batches.length,0);
  response=html;failed=true;assert.equal(await repair(),false);assert.deepEqual(deleted,[]);
  failed=false;assert.equal(await repair(),true);
  assert.deepEqual(deleted,['tq-chart']);assert.equal(batches.length,1);
  assert.ok(batches[0].every(req=>req.cache==='reload'&&req.url.startsWith(scope)));
  for(const file of ['index.html','app-updates.js','camp-v2-scene.js'])assert.ok(batches[0].some(req=>req.url===scope+file));
});
