/* 0.58 Safe progress: sealing, the server shelf, unreliable networks, and two real copies of the app. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const S=require('../public/family-sync'),M=require('../public/family-merge');
// Each pretend device is its own computer, so they must not share this process's tab locks.
Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});
let checks=0;const check=(name,ok)=>{assert.ok(ok,name);checks++;};
const copy=v=>JSON.parse(JSON.stringify(v)),pause=(n=15)=>new Promise(r=>setTimeout(r,n));
const fails=async(work,code)=>{try{await work();return false;}catch(e){return e.code===code;}};
const memory=()=>{const m=new Map();return {m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>void m.set(k,String(v)),removeItem:k=>void m.delete(k)};};

(async()=>{
  const {handleFamilySync,memoryStore,LIMIT}=await import('../netlify/lib/family-store.mjs');
  const {sweep}=await import('../netlify/lib/family-sweep.mjs');
  // ---- the code ----
  const code=S.newCode();
  check('a code is 20 characters in four groups',/^([0-9A-HJKMNP-TV-Z]{5}-){3}[0-9A-HJKMNP-TV-Z]{5}$/.test(S.showCode(code)));
  check('typing is forgiven',S.readCode(' '+S.showCode(code).toLowerCase().replace(/0/g,'o').replace(/1/g,'l')+' ')===code);
  let caught=0,tried=0;for(let i=0;i<20;i++)for(const ch of '7KZ')if(code[i]!==ch){tried++;if(!S.readCode(code.slice(0,i)+ch+code.slice(i+1)))caught++;}
  check('a mistyped character is nearly always noticed',caught/tried>.9&&!S.readCode('hello'));
  const k=await S.keys(code),sealed=await S.seal({name:'Ada'},k.key);
  check('sealed copies open again, and never repeat',(await S.open(sealed,k.key)).name==='Ada'&&Buffer.compare(Buffer.from(sealed),Buffer.from(await S.seal({name:'Ada'},k.key)))!==0);
  check('nothing readable leaves the device',!Buffer.from(sealed).toString('latin1').includes('Ada'));
  const bent=sealed.slice();bent[20]^=1;check('a changed copy or another code is refused',await fails(()=>S.open(bent,k.key),'sealed')&&await fails(async()=>S.open(sealed,(await S.keys(S.newCode())).key),'sealed'));

  // ---- the server ----
  const shelf=memoryStore(),ask=(method,o={},on=true)=>handleFamilySync(new Request('http://x/api/family-sync',{method,headers:{...(o.token?{authorization:'Bearer '+o.token}:{}),...(o.version?{'x-family-version':o.version}:{}),...o.headers},body:o.body}),{store:shelf,on});
  check('switched off, it holds nothing but still deletes',(await ask('GET',{},false)).status===503&&(await ask('PUT',{token:k.token,version:'new',body:sealed},false)).status===503&&(await ask('DELETE',{token:k.token},false)).status===204);
  check('switched on, it says so',(await ask('GET')).status===204);
  check('it needs a token',(await ask('PUT',{version:'new',body:sealed})).status===401&&(await ask('GET',{token:'short'})).status===401);
  check('other websites are refused',(await ask('GET',{token:k.token,headers:{'sec-fetch-site':'cross-site'}})).status===403);
  check('unknown family',(await ask('GET',{token:k.token})).status===404);
  check('only sealed copies, of a sensible size, with a version',(await ask('PUT',{token:k.token,version:'new',body:'{"name":"Ada","facts":{},"realms":{}}'})).status===400&&(await ask('PUT',{token:k.token,version:'new',body:new Uint8Array(LIMIT+1)})).status===413&&(await ask('PUT',{token:k.token,body:sealed})).status===428);
  check('a copy is created once',(await ask('PUT',{token:k.token,version:'new',body:sealed})).status===204&&(await ask('PUT',{token:k.token,version:'new',body:sealed})).status===412);
  const version=(await ask('GET',{token:k.token})).headers.get('x-family-version');
  check('an out-of-date write is refused',(await ask('PUT',{token:k.token,version,body:sealed})).status===204&&(await ask('PUT',{token:k.token,version,body:sealed})).status===412);
  check('the shelf holds neither the code nor the token',![...shelf.shelf.keys()].some(x=>x.includes(code)||x.includes(k.token)));
  check('answers are never cached',(await ask('GET',{token:k.token})).headers.get('cache-control')==='no-store');
  const gone=[],now=Date.now(),blobs={list:async function*(){yield {blobs:['family/old','family/new','family/odd'].map(key=>({key}))};},getMetadata:async key=>({metadata:{saved:{'family/old':now-401*864e5,'family/new':now-9e8}[key]}}),delete:async key=>gone.push(key)};
  check('only copies unused for thirteen months are swept',await sweep(blobs,now)===1&&gone[0]==='family/old');

  // ---- the engine, with small pretend devices ----
  const server=memoryStore();
  function device(saves,{build=134}={}){
    const d={saves:copy(saves),storage:memory(),safe:true,drop:0,offline:false,old:null,calls:0,clock:1e6};
    d.fetch=async(url,o)=>{d.calls++;if(d.offline)throw Error('offline');
      const r=d.old&&o.method==='GET'?d.old.clone():await handleFamilySync(new Request('http://x'+url,{method:o.method,headers:o.headers,body:o.body}),{store:server,on:true});
      if(d.hook){const h=d.hook;d.hook=null;await h();}
      if(o.method==='PUT'&&d.drop){d.drop--;throw Error('lost');}return r;};
    d.sync=S.create({storage:d.storage,fetch:d.fetch,build,now:()=>d.clock+=60000,validate(){},canApply:()=>d.safe,changed(){},
      read:()=>({profiles:Object.keys(d.saves).map(id=>({id,name:id,avatar:0,created:1})),saves:copy(d.saves)}),
      prepare:f=>f,write:f=>{const was=d.saves;d.saves=copy(f.saves);return ()=>{d.saves=was;};}});
    d.play=(gems,id='ada')=>{const s=d.saves[id];s.gems+=gems;s.savedAt=(s.savedAt||0)+1;};
    return d;
  }
  const child=(gems=10)=>({gems,savedAt:1,facts:{'2*3':{c:1,w:0,last:'2026-12-01'}},realms:{}});
  const A=device({ada:child()});const family=await A.sync.start();
  const B=device({});check('a second device finds the family first',(await B.sync.peek(family)).family.profiles[0].id==='ada'&&!B.sync.status().on);
  await B.sync.join(family);check('joining brings the climbers',B.saves.ada.gems===10);
  A.play(5);B.play(7);await A.sync.match();await B.sync.match();await A.sync.match();
  check('both devices hold both plays',A.saves.ada.gems===22&&B.saves.ada.gems===22);
  const quiet=server.shelf.values().next().value.version;await A.sync.match();await B.sync.match();
  check('with nothing new, nothing is sent',server.shelf.values().next().value.version===quiet);
  A.play(3);A.drop=1;check('an upload whose answer is lost',await A.sync.match()==='offline');A.play(2);await A.sync.match();await B.sync.match();
  check('is counted once, not twice',A.saves.ada.gems===27&&B.saves.ada.gems===27);
  A.play(1);A.drop=1;await A.sync.match();await B.sync.match();B.play(4);await B.sync.match();A.play(1);await A.sync.match();await B.sync.match();
  check('even if the other device wrote in between',A.saves.ada.gems===33&&B.saves.ada.gems===33);
  A.play(10);B.play(100);A.hook=()=>B.sync.match();await A.sync.match();await B.sync.match();
  check('two devices matching at the same moment',A.saves.ada.gems===143&&B.saves.ada.gems===143);
  B.play(1);await B.sync.match();A.safe=false;A.play(2);check('nothing changes under a child who is playing',await A.sync.match()==='waiting'&&A.saves.ada.gems===145&&A.sync.status().waiting);
  A.play(4);await A.sync.match();A.safe=true;check('and it all arrives at the next safe moment',await A.sync.match()==='matched'&&A.saves.ada.gems===150);await B.sync.match();check('on both',B.saves.ada.gems===150);
  const door=await S.keys(S.readCode(family)),early=await handleFamilySync(new Request('http://x/api/family-sync',{headers:{authorization:'Bearer '+door.token}}),{store:server,on:true});
  A.play(5);await A.sync.match();A.old=early;check('an older copy from the server is ignored',await A.sync.match()==='stale'&&A.saves.ada.gems===155);A.old=null;await A.sync.match();check('and matching carries on',A.saves.ada.gems===155);
  await B.sync.match();A.offline=true;A.play(1);check('offline play is safe',await A.sync.match()==='offline'&&A.saves.ada.gems===156&&/safe/.test(A.sync.status().error.message));A.offline=false;await A.sync.match();check('and matches later',!A.sync.status().error);
  const again=S.create({storage:A.storage,fetch:A.fetch,build:134,read:()=>({profiles:[{id:'ada',name:'ada'}],saves:copy(A.saves)}),validate(){},prepare:f=>f,write:()=>()=>{},canApply:()=>true,changed(){}});
  check('sharing survives a restart',again.status().on&&again.status().code===family);
  const full=device({});await full.sync.join(family);full.storage.setItem=(key,v)=>{if(key===S.GEN)throw Error('quota');full.storage.m.set(key,String(v));};B.play(1);await B.sync.match();const held=full.saves.ada.gems;
  check('a full device keeps its own save whole',await full.sync.match()==='space'&&full.saves.ada.gems===held);
  const newer=device({},{build:140});await newer.sync.join(family);newer.play(1);await newer.sync.match();
  check('an older version waits for its update',await fails(()=>B.sync.match({manual:true}),'update'));
  const wrong=S.newCode();check('wrong codes are explained',await fails(()=>B.sync.peek('nope'),'code')&&await fails(()=>B.sync.peek(wrong),'code'));
  await newer.sync.erase();check('deleting ends sharing everywhere and keeps every climber',server.shelf.size===0&&await A.sync.match()==='gone'&&A.saves.ada.gems>=156&&A.sync.status().gone);
  await A.sync.match();check('a deleted copy is never put back by itself',server.shelf.size===0);
  // Storage that breaks its promises: writes that vanish but claim to land, and two writers both told "yes".
  {
    const real=memoryStore();let lie=false;const shaky={...real,shelf:real.shelf,write:async(key,body,v)=>lie?true:real.write(key,body,v.fresh?v:{version:real.shelf.get(key)?.version})};
    const mk=saves=>{const d=device(saves);const inner=d.fetch;d.fetch=null;d.sync=S.create({storage:d.storage,build:134,now:()=>d.clock+=60000,validate(){},canApply:()=>d.safe,changed(){},
      fetch:async(url,o)=>{const r=await handleFamilySync(new Request('http://x'+url,{method:o.method,headers:o.headers,body:o.body}),{store:shaky,on:true});if(d.hook&&o.method==='GET'){const h=d.hook;d.hook=null;await h();}return r;},
      read:()=>({profiles:Object.keys(d.saves).map(id=>({id,name:id,avatar:0,created:1})),saves:copy(d.saves)}),prepare:f=>f,write:f=>{const was=d.saves;d.saves=copy(f.saves);return ()=>{d.saves=was;};}});return d;};
    const X=mk({ada:child(0)}),cx=await X.sync.start(),Y=mk({});await Y.sync.join(cx);
    lie=true;X.play(5);check('a write that vanished is not believed',await X.sync.match()==='server');lie=false;await X.sync.match();await Y.sync.match();check('and is sent again, once',X.saves.ada.gems===5&&Y.saves.ada.gems===5);
    // Y reads, X writes and is told yes, then Y overwrites X without having seen it.
    X.play(10);Y.play(100);Y.hook=()=>X.sync.match();await Y.sync.match();check('test setup: X was overwritten',X.saves.ada.gems===15);
    X.play(1);await X.sync.match();await Y.sync.match();await X.sync.match();check('an overwritten upload is put back, once',X.saves.ada.gems===116&&Y.saves.ada.gems===116);
    X.safe=false;X.play(10);Y.play(100);Y.hook=()=>X.sync.match();await Y.sync.match();X.safe=true;await X.sync.match();await Y.sync.match();check('also when the child was playing',X.saves.ada.gems===226&&Y.saves.ada.gems===226);
  }
  // Joining the same child, and a separate one.
  const C1=device({ada:child(10)}),code2=await C1.sync.start(),C2=device({a2:child(4),bo:child(1),empty:{gems:0,facts:{},realms:{}}});
  check('a climber with progress cannot be dropped',await fails(()=>C2.sync.join(code2,{a2:'drop'}),'choice')&&!!C2.saves.a2&&!C2.sync.status().on);
  await C2.sync.join(code2,{a2:'ada',empty:'drop'});await C1.sync.match();
  check('the same child becomes one, a sibling comes along',JSON.stringify(Object.keys(C1.saves).sort())==='["ada","bo"]'&&C1.saves.ada.gems===14&&C1.saves.ada.facts['2*3'].c===2&&!C2.saves.a2);
  const E1=device({ada:child(10)}),codeE=await E1.sync.start(),E2=device({me:child(4)});E2.drop=1;
  check('joining when the answer is lost changes nothing here',await fails(()=>E2.sync.join(codeE,{me:'ada'}),'offline')&&!!E2.saves.me&&!E2.sync.status().on);
  await E2.sync.join(codeE,{me:'ada'});await E1.sync.match();check('trying again does not add the child twice',E2.saves.ada.gems===14&&E1.saves.ada.gems===14&&E1.saves.ada.facts['2*3'].c===2);
  const place=[...server.shelf.keys()].pop(),kept={...server.shelf.get(place)};E1.play(5);await E1.sync.match();server.shelf.set(place,kept);
  await E1.sync.match();E1.clock+=2*864e5;await E1.sync.match();await E2.sync.match();check('a copy that truly went backwards heals without losing play',E1.saves.ada.gems===19&&E2.saves.ada.gems===19&&!E1.sync.status().error);
  // Three devices, a poor connection, and random timing.
  let seed=5;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;};
  const D=[device({ada:child(0)}),device({}),device({})],code3=await D[0].sync.start();let earned=0;await D[1].sync.join(code3);await D[2].sync.join(code3);
  for(let i=0;i<150;i++){const d=D[rnd(3)];d.safe=rnd(4)>0;d.offline=rnd(6)===0;if(rnd(5)===0)d.drop=1;if(rnd(2)){const g=1+rnd(4);d.play(g);earned+=g;}else await d.sync.match();d.offline=false;}
  for(const d of [...D,...D]){d.safe=true;d.drop=0;d.offline=false;await d.sync.match();}
  check('150 random moments: not a gem lost or doubled',D.every(d=>d.saves.ada.gems===earned));

  // ---- two real copies of the app ----
  const pub=path.join(__dirname,'../public'),source=fs.readFileSync(path.join(pub,'index.html'),'utf8').replace(/<script src="([^"]+\.js)"><\/script>/g,(_,name)=>`<script>${fs.readFileSync(path.join(pub,name),'utf8')}</script>`);
  const web=memoryStore();let on=true;
  async function app(keep){
    const dom=new JSDOM(source,{runScripts:'dangerously',url:'https://times.test/',pretendToBeVisual:true,beforeParse(w){
      w.scrollTo=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){}});w.confirm=()=>true;w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:(t,p)=>p in t?t[p]:()=>new Proxy({},{get:()=>()=>{}}),set:(t,p,v)=>(t[p]=v,true)});
      Object.defineProperty(w,'crypto',{value:globalThis.crypto,configurable:true});w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;w.Uint8Array=Uint8Array;w.ArrayBuffer=ArrayBuffer;
      w.fetch=(url,o={})=>url==='/api/family-sync'?handleFamilySync(new Request('http://x'+url,{method:o.method,headers:o.headers,body:o.body}),{store:web,on}):Promise.reject(Error('offline'));
      for(const [key,v] of keep||[])w.localStorage.setItem(key,v);
    }});
    const w=dom.window;await pause(60);const run=x=>w.eval(x);return {w,run,$:id=>w.document.getElementById(id),text:id=>w.document.getElementById(id).textContent};
  }
  async function climber(a,name){a.run('renderProfileGate("create")');a.$('profile-name').value=name;await a.run('createProfile()');await pause();a.run("state.journey.onboardingDone=true;closeQuestCard&&closeQuestCard();showScreen('screen-map')");}
  const parents=async a=>{a.run("parentUnlocked=true;showScreen('screen-parent')");await pause(30);};
  const P1=await app();await climber(P1,'Ada');
  P1.run("Object.assign(fact(3,4),{c:4,rating:4,last:dateKey(),dueOn:addDays(dateKey(),2)});state.gems=40;saveState()");await parents(P1);
  check('Parents offers sharing in plain words',/Keep progress safe/.test(P1.text('parent-body'))&&/Share between devices/.test(P1.text('safe-body')));
  const order=[...P1.$('parent-body').children].slice(0,3).map(e=>e.className);check('it sits right under the family note',/family-note/.test(order[0])&&/safe-card/.test(order[1]));
  P1.run('FamilyShare.offer()');check('what goes online is said before it starts',/nickname/.test(P1.text('card-modal-body'))&&/cannot open it/.test(P1.text('card-modal-body'))&&web.shelf.size===0);
  await P1.run('FamilyShare.start()');const shown=P1.text('family-code');check('the code appears',!!S.readCode(shown)&&web.shelf.size===1);
  const P2=await app();await climber(P2,'ada');P2.run("Object.assign(fact(2,6),{c:3,rating:2,last:dateKey(),dueOn:dateKey()});state.gems=5;saveState();localStorage.setItem('tq-postcards:'+activeProfileId,'[\"p\"]')");await climber(P2,'Bo');await parents(P2);
  P2.run('FamilyShare.joinForm()');P2.$('join-code').value=shown.toLowerCase();await P2.run('FamilyShare.look()');
  const picks=[...P2.w.document.querySelectorAll('[data-climber]')];check('the same name is suggested as the same child; an empty climber is left out',picks.length===2&&picks[0].value===P1.run('activeProfileId')&&picks[1].value==='drop');
  await P2.run('FamilyShare.join()');
  check('joined into one Ada with both sets of facts',P2.run('profileBook.profiles.length')===1&&P2.run("state.facts['3*4'].c")===4&&P2.run("state.facts['2*6'].c")===3&&P2.run('state.gems')===45);
  check('postcards follow the climber',P2.w.localStorage.getItem('tq-postcards:'+P2.run('activeProfileId'))==='["p"]');
  P1.run('closeQuestCard()');await P1.run('FamilyShare.matchNow()');check('and the first device has them too',P1.run("state.facts['2*6'].c")===3&&P1.run('state.gems')===45);
  P1.run('state.gems+=5;saveState()');await P1.run('FamilyShare.matchNow()');P2.run("closeQuestCard();parentUnlocked=true;showScreen('screen-parent')");await P2.run('FamilyShare.matchNow()');
  check('later play travels',P2.run('state.gems')===50);
  await P2.run('FamilyShare.matchNow()');check('and Match now says how it went',P2.text('safe-status')==='Everything matches.');
  const before=[...web.shelf.values()][0].version;for(const a of [P1,P2,P1,P2]){a.run("showScreen('screen-map')");await a.run('flushProfileSave()');await a.run('FamilyShare.matchNow()');}
  check('two open devices do not echo each other',[...web.shelf.values()][0].version===before);
  P1.w.localStorage.setItem(S.GEN,'other-tab');P1.run('state.gems=1');await P1.run('flushProfileSave()');
  check('an out-of-date tab cannot save over a match',JSON.parse(P1.w.localStorage.getItem('timesquest-save-'+P1.run('activeProfileId'))).gems===50);
  await P2.run('FamilyShare.leave()');check('stopping here keeps the climbers',P2.run('state.gems')===50&&/this device only/.test(P2.text('safe-body'))&&!P2.w.localStorage.getItem(S.KEY));
  on=false;const P3=await app();await climber(P3,'Cy');await parents(P3);await pause(30);check('switched off, sharing is not offered but backups are',!/Share between/.test(P3.text('safe-body'))&&/backup file/.test(P3.text('safe-body')));
  P3.run("state.journey.days=['2026-12-01','2026-12-02']");check('no reminder in the first days',P3.run('FamilyShare.reminder()')===null);
  P3.run("state.journey.days=['2026-12-01','2026-12-02','2026-12-03'];FamilyShare.mark()");check('then one plain reminder and a quiet dot',/no backup yet/.test(P3.run('FamilyShare.reminder()'))&&!!P3.w.document.querySelector('#nav .needs-grownup'));
  P3.run("state.lastBackupAt='2026-12-03T12:00:00.000Z';FamilyShare.mark()");check('a backup clears it',P3.run('FamilyShare.reminder()')===null&&!P3.w.document.querySelector('#nav .needs-grownup'));
  const sw=fs.readFileSync(path.join(pub,'sw.js'),'utf8');check('the offline cache never touches sharing',/startsWith\('\/api\/'\)\)return/.test(sw)&&['family-merge','family-sync','family-sync-ui'].every(f=>sw.includes(`'./${f}.js'`)));
  for(const a of [P1,P2,P3])a.w.close();
  console.log(`${checks} family sync checks passed`);process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
