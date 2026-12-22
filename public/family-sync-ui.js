/* Parents → Keep progress safe. The grown-up side of family sharing and backup reminders.
   Children only ever see a small dot on the Parents button, never words about sharing or saving. */
(function(){
  'use strict';
  const el=id=>document.getElementById(id),disk=()=>window.localStorage;
  const DAY=864e5;
  let sync=null,working=false,found=null;
  const parse=raw=>{const s=JSON.parse(raw);if(!s||!s.facts||!s.realms)throw Error('save');return s;};

  /* ---- what sharing needs from the app ---- */
  function read(){
    flushProfileSave();
    if(memoryFallback.size)throw Object.assign(Error('This device is too full to match progress.'),{code:'space'});
    const profiles=[],saves={};
    for(const p of profileBook.profiles){
      if(p.qa)continue;
      // An unreadable climber stops everything: sharing must never mistake damage for an empty save.
      let s;try{s=parse(disk().getItem(profileSaveKey(p.id)));}catch(e){throw Object.assign(Error(`${p.name}'s progress could not be read, so nothing was matched.`),{code:'read'});}
      profiles.push({id:p.id,name:p.name,avatar:Number(p.avatar)||0,created:Number(p.created)||0});saves[p.id]=s;
    }
    return {profiles,saves};
  }
  function validate(f){
    if(!f||f.v!==1||!Number.isInteger(f.seq)||!Array.isArray(f.profiles)||!f.saves)throw Object.assign(Error('The shared copy could not be read.'),{code:'sealed'});
    if(f.profiles.length)validateFamilyBackupBundle({format:FAMILY_BACKUP_FORMAT,version:FAMILY_BACKUP_VERSION,profileBook:{profiles:f.profiles},saves:f.saves});
  }
  function prepare(f){
    const held=state,saves={};
    try{for(const p of f.profiles){state=JSON.parse(JSON.stringify(f.saves[p.id]));migrateState();saves[p.id]=state;}}
    catch(e){throw Object.assign(Error('The shared copy could not be opened by this version.'),{code:'update'});}
    finally{state=held;}
    return {profiles:f.profiles.map(p=>profileRecord(p,saves[p.id])),saves};
  }
  function write(f){
    const store=disk(),keys=new Set([PROFILE_KEY,...profileBook.profiles.filter(p=>!p.qa).map(p=>profileSaveKey(p.id)),...f.profiles.map(p=>profileSaveKey(p.id))]);
    const old=new Map([...keys].map(k=>[k,store.getItem(k)])),was={book:profileBook,active:activeProfileId,state};
    const undo=()=>{for(const [k,v] of old)if(v===null)store.removeItem(k);for(const [k,v] of old)if(v!==null)store.setItem(k,v);profileBook=was.book;activeProfileId=was.active;state=was.state;};
    clearTimeout(saveTimer);
    try{
      const profiles=[...profileBook.profiles.filter(p=>p.qa),...f.profiles],stays=profiles.some(p=>p.id===activeProfileId);
      const active=stays?activeProfileId:found?.moves?.[activeProfileId]||f.profiles[0]?.id||profiles[0]?.id||null;
      for(const p of f.profiles)store.setItem(profileSaveKey(p.id),JSON.stringify(f.saves[p.id]));
      store.setItem(PROFILE_KEY,JSON.stringify({v:1,active,profiles}));
      for(const k of old.keys())if(k!==PROFILE_KEY&&!f.profiles.some(p=>profileSaveKey(p.id)===k))store.removeItem(k);
      profileBook={v:1,active,profiles};activeProfileId=active;
      if(f.saves[active])state=JSON.parse(JSON.stringify(f.saves[active]));
    }catch(e){undo();throw Object.assign(Error('This device is too full to match progress.'),{code:'space'});}
    return undo;
  }
  const showing=id=>el(id)?.classList.contains('active');
  const canApply=()=>(showing('screen-map')||showing('screen-title'))&&!el('card-modal').classList.contains('on')&&!el('profile-gate').classList.contains('on');
  function changed(){
    applyCalm();updateChips();
    if(showing('screen-title'))showTitle();
    else if(showing('screen-map')){renderMap();toast('Your adventure from the other device is here!');}
  }
  try{sync=FamilySync.create({storage:disk(),fetch:(...a)=>window.fetch(...a),build:Number(/\d+/.exec(document.querySelector('meta[name="app-build"]')?.content||'')?.[0])||0,read,validate,prepare,write,canApply,changed});}catch(e){}

  /* ---- backup reminder: by days of play, not by the calendar, so a holiday is not a nag ---- */
  function reminder(){
    if(!state||profileById()?.qa)return null;
    const s=sync?.status();if(s?.on&&!s.gone&&s.lastOk&&Date.now()-s.lastOk<14*DAY)return null;
    const days=state.journey?.days||[],last=state.lastBackupAt?dateKey(state.lastBackupAt):null,since=last?days.filter(d=>d>last).length:days.length;
    if(!last)return since>=3?'There is no backup yet. If this device is lost or its browser is cleared, the climb goes with it.':null;
    return since>=6?`The last backup is ${since} days of play old.`:null;
  }
  function mark(){const b=document.querySelector('#nav [data-s="screen-parent"]');if(b)b.classList.toggle('needs-grownup',!!reminder());}

  const ago=t=>{const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<2?'just now':m<60?`${m} minutes ago`:m<120?'an hour ago':m<1440?`${Math.round(m/60)} hours ago`:m<2880?'yesterday':`${Math.round(m/1440)} days ago`;};
  const button=(text,call,kind='')=>`<button class="btn small ${kind}" onclick="FamilyShare.${call}">${text}</button>`;
  function body(){
    const s=sync?.status()||{on:false,live:false},warn=reminder(),backup=button('Make a backup file','backup()',warn&&!s.on&&s.live!==true?'gold':'ghost dark');
    if(s.on&&s.gone)return `<p><b>Sharing has stopped.</b> The online copy was deleted from another device, or expired. Everything is still here.</p><div class="btn-row">${button('Start sharing again','restart()','gold')}${button('Turn off','leave()','ghost dark')}</div>`;
    if(s.on)return `<p><b>Shared with your other devices.</b> ${s.lastOk?`Last matched ${ago(s.lastOk)}.`:''}</p>${s.waiting?'<p>New progress has arrived. It will appear on the map.</p>':''}${s.error?`<p class="safe-warn">${escapeHtml(s.error.message)}</p>`:''}${warn?`<p class="safe-warn">${warn}</p>`:''}
      <div class="btn-row">${button('Match now','matchNow()','gold')}${button('Add another device','showCode()','ghost dark')}${button('Stop or delete','ending()','ghost dark')}</div>`;
    const local='<p>Progress is saved on this device only.</p>'+(warn?`<p class="safe-warn">${warn}</p>`:'');
    return s.live?`${local}<p>Sharing keeps the same climbers on more than one device, and brings them back if one is lost.</p><div class="btn-row">${button('Share between devices','offer()','gold')}${button('I have a family code','joinForm()','ghost dark')}${backup}</div>`:`${local}<div class="btn-row">${backup}</div>`;
  }
  const card=()=>`<section class="card safe-card" aria-label="Keep progress safe"><h3>${icon('backpack')} Keep progress safe</h3><div id="safe-body">${body()}</div><p id="safe-status" role="status" aria-live="polite"></p></section>`;
  function refresh(){if(!window.document)return;const b=el('safe-body');if(b)b.innerHTML=body();mark();}
  function opened(){refresh();if(sync&&!sync.status().on&&sync.status().live==null)sync.available().then(refresh);}

  /* ---- sheets ---- */
  const sheet=(title,html)=>openQuestCard(`<section class="journey-card share-sheet"><h2>${title}</h2>${html}<p id="share-status" role="status" aria-live="polite"></p></section>`);
  const tell=text=>{const s=el('card-modal').classList.contains('on')&&el('share-status')||el('safe-status');if(s)s.textContent=text;};
  async function run(label,work){
    if(working)return;working=true;tell(label);document.querySelectorAll('.share-sheet button').forEach(b=>b.disabled=true);
    try{return await work();}
    catch(e){tell(e.code?e.message:'Something went wrong. Nothing was changed.');}
    finally{working=false;document.querySelectorAll('.share-sheet button').forEach(b=>b.disabled=false);refresh();}
  }
  function offer(){
    sheet('Share between devices',`<p>Your climbers will match on every device where you type your family code.</p>
      <ul class="share-facts"><li><b>What goes online:</b> each climber’s nickname, picture, answers, realms and camp.</li><li><b>Who can read it:</b> only devices with your code. It is locked before it leaves this device, and Times Quest cannot open it.</li><li><b>Ending it:</b> delete the online copy at any time. It is also deleted after 13 months without changes.</li></ul>
      <div class="btn-row">${button('I’m the grown-up. Start sharing','start()','gold')}${button('Not now','close()','ghost dark')}</div>`);
  }
  const start=()=>run('Locking and saving…',async()=>{await sync.start();codeSheet(true);});
  function codeSheet(first){
    sheet(first?'Sharing is on':'Add another device',`<p>On the other device, open Parents, choose <b>I have a family code</b>, and type:</p><p class="family-code" id="family-code">${sync.status().code}</p>
      <p>Treat it like a house key. Anyone with it can see and change your climbers, and Times Quest cannot replace it if it is lost.</p>
      <div class="btn-row">${button('Copy code','copyCode()','gold')}${button('Done','close()','ghost dark')}</div>`);
  }
  async function copyCode(){try{await navigator.clipboard.writeText(sync.status().code);tell('Copied.');}catch(e){tell('Copy is not available here. Please write it down.');}}
  function joinForm(){
    found=null;
    sheet('Type your family code',`<form onsubmit="event.preventDefault();FamilyShare.look()"><label for="join-code">It is in Parents on the device that is already sharing.</label><input id="join-code" class="join-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="30" placeholder="XXXXX-XXXXX-XXXXX-XXXXX"><div class="btn-row"><button class="btn small gold" type="submit">Find my family</button>${button('Cancel','close()','ghost dark')}</div></form>`);
    setTimeout(()=>el('join-code')?.focus(),50);
  }
  const look=()=>run('Looking…',async()=>{
    const text=el('join-code').value,r=await sync.peek(text),there=r.family.profiles,taken=new Set();
    const lines=r.here.profiles.map((p,i)=>{
      const name=escapeHtml(p.name),played=Object.keys(r.here.saves[p.id].facts).length>0;
      if(there.some(t=>t.id===p.id))return `<li><b>${name}</b> is already shared. Both copies will be matched.</li>`;
      const twin=there.find(t=>!taken.has(t.id)&&t.name.trim().toLowerCase()===p.name.trim().toLowerCase());if(twin)taken.add(twin.id);
      const pick=twin?twin.id:played?'keep':'drop',opt=(v,label)=>`<option value="${escapeHtml(v)}" ${v===pick?'selected':''}>${label}</option>`;
      return `<li><label for="join-${i}"><b>${name}</b> on this device</label><select id="join-${i}" data-climber="${escapeHtml(p.id)}">${there.map(t=>opt(t.id,`is the same child as ${escapeHtml(t.name)}`)).join('')}${opt('keep','is another child. Share them too')}${played?'':opt('drop','has not played yet. Leave out')}</select></li>`;
    });
    found={text};
    sheet('Is this your family?',`<p>Found: <b>${there.map(p=>escapeHtml(p.name)).join(', ')||'no climbers yet'}</b></p>${lines.length?`<ul class="share-facts">${lines.join('')}</ul><p>Joining two into one child adds up their progress and cannot be undone. Make a backup file first if you are unsure.</p>`:''}
      <div class="btn-row">${button('Bring them together','join()','gold')}${button('Cancel','close()','ghost dark')}</div>`);
  });
  const join=()=>run('Matching…',async()=>{
    const choices=Object.fromEntries([...document.querySelectorAll('[data-climber]')].map(s=>[s.dataset.climber,s.value]));
    found.moves=Object.fromEntries(Object.entries(choices).filter(([,v])=>!['keep','drop'].includes(v)));
    const r=await sync.join(found.text,choices);
    for(const [from,to] of Object.entries(r.moves))try{const pics=disk().getItem('tq-postcards:'+from);if(pics){if(!disk().getItem('tq-postcards:'+to))disk().setItem('tq-postcards:'+to,pics);disk().removeItem('tq-postcards:'+from);}}catch(e){}
    found=null;renderParent();
    sheet('All together',`<p>${r.count} climber${r.count===1?' is':'s are'} on this device, and will match whenever it is online.</p><div class="btn-row">${button('Done','close()','gold')}</div>`);
  });
  const matchNow=()=>run('Matching…',async()=>{const was=sync.status().waiting,r=await sync.match({manual:true});if(r==='matched'){renderParent();tell(was?'New progress is on this device.':'Matched.');}else tell(r==='elsewhere'?'Another tab is matching.':'Everything matches.');});
  function ending(){
    sheet('Stop sharing',`<p>Your climbers stay on this device either way.</p><ul class="share-facts"><li><b>Stop here:</b> this device forgets the code. Other devices keep sharing.</li><li><b>Delete the online copy:</b> sharing ends on every device. Each one keeps its own climbers.</li></ul>
      <div class="btn-row">${button('Stop on this device','leave()','ghost dark')}${button('Delete the online copy','erase()','coral')}${button('Cancel','close()','ghost dark')}</div>`);
  }
  function leave(){sync.leave();closeQuestCard();refresh();if(sync.status().live==null)sync.available().then(refresh);}
  const erase=()=>{if(confirm('Delete the online copy for every device? This cannot be undone. Climbers stay on each device.'))run('Deleting…',async()=>{await sync.erase();closeQuestCard();toast('The online copy was deleted');});};
  function restart(){sync.leave();offer();}
  function backup(){const d=document.querySelector('[data-parent-panel="backup"]');if(!d)return;d.open=true;d.scrollIntoView({block:'start'});el('family-backup-pass')?.focus({preventScroll:true});}

  /* Anything about to be saved by an out-of-date tab would undo another tab's match. */
  let reloading=false;
  function stale(){if(!sync?.stale())return false;if(!reloading){reloading=true;try{location.reload();}catch(e){}}return true;}
  window.FamilyShare={card,opened,refresh,mark,reminder,stale,offer,start,showCode:()=>codeSheet(false),copyCode,joinForm,look,join,matchNow,ending,leave,erase,restart,backup,
    close:()=>closeQuestCard(),nudge:delay=>sync?.nudge(delay),removed:ids=>sync?.removed(ids),on:()=>!!sync?.status().on,arrived:()=>{mark();if(sync?.status().on&&sync.status().waiting)sync.nudge(1200);}};
  window.addEventListener('storage',e=>{if(e.key===FamilySync.GEN)stale();});
  window.addEventListener('online',()=>sync?.nudge(2000));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!stale())sync?.nudge(1500);});
})();
