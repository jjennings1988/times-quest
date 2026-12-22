/* Family sharing: the same climbers on more than one device.
   Everything is encrypted here, with a key made from the family code. The server holds one sealed copy it cannot
   open, and never sees the code, a name or an answer. The save on this device is always the real one: play never
   waits for the network, and nothing here runs until a grown-up turns it on. */
(function(root){
  'use strict';
  const Merge=root.FamilyMerge||(typeof require==='function'?require('./family-merge'):null);
  const KEY='timesquest-family-sync',GEN='timesquest-family-sync-gen',PATH='/api/family-sync';
  const ALPHABET='0123456789ABCDEFGHJKMNPQRSTVWXYZ',MAGIC=[84,81,83,49],LIMIT=3e6;
  const enc=new TextEncoder(),dec=new TextDecoder();
  const problem=(code,message)=>Object.assign(new Error(message),{code});

  /* ---- the family code: 19 random characters and a check character ---- */
  const check=body=>{let n=7;for(const ch of body)n=(n*33+ALPHABET.indexOf(ch))%31;return ALPHABET[n];};
  function newCode(random=n=>root.crypto.getRandomValues(new Uint8Array(n))){const body=[...random(19)].map(v=>ALPHABET[v&31]).join('');return body+check(body);}
  /* Forgives spaces, dashes, lower case, and O or I or L typed for 0 or 1. */
  function readCode(text){
    const s=String(text||'').toUpperCase().replace(/[^0-9A-Z]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');
    return s.length===20&&[...s].every(ch=>ALPHABET.includes(ch))&&check(s.slice(0,19))===s[19]?s:null;
  }
  const showCode=code=>code.match(/.{5}/g).join('-');

  /* ---- sealing ---- */
  async function keys(code){
    const subtle=root.crypto?.subtle;if(!subtle)throw problem('browser','Sharing needs a newer browser.');
    const material=await subtle.importKey('raw',enc.encode(code),'HKDF',false,['deriveBits','deriveKey']);
    const made=info=>({name:'HKDF',hash:'SHA-256',salt:enc.encode('times-quest-family-v1'),info:enc.encode(info)});
    const bits=new Uint8Array(await subtle.deriveBits(made('door'),material,256));
    const token=btoa(String.fromCharCode(...bits)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    return {token,key:await subtle.deriveKey(made('seal'),material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])};
  }
  async function seal(value,key){
    const iv=root.crypto.getRandomValues(new Uint8Array(12)),head=new Uint8Array(MAGIC);
    const body=new Uint8Array(await root.crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:head},key,enc.encode(JSON.stringify(value))));
    const out=new Uint8Array(16+body.length);out.set(head);out.set(iv,4);out.set(body,16);
    if(out.length>LIMIT)throw problem('size','This family has more saved than sharing can hold. Please use a family backup file.');
    return out;
  }
  async function open(bytes,key){
    const b=new Uint8Array(bytes);
    if(b.length<33||MAGIC.some((v,i)=>b[i]!==v))throw problem('sealed','The shared copy could not be read.');
    try{return JSON.parse(dec.decode(await root.crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(4,16),additionalData:b.slice(0,4)},key,b.slice(16))));}
    catch(e){throw problem('sealed','The shared copy could not be read.');}
  }

  /* host: {storage, fetch, build, read(), validate(family), prepare(family), write(family), canApply(), changed(), now()}
       read      this device's climbers, freshly saved
       prepare   upgrades merged saves for this version, throwing if any cannot be
       write     replaces this device's climbers with a prepared family; returns a function that puts the old ones back */
  function create(host){
    const now=host.now||Date.now,store=host.storage;
    let meta=null,generation=null,busy=null,timer=0,live=null,sealing=null,lastTry=0;
    function reread(){
      try{const m=JSON.parse(store.getItem(KEY)||'null');meta=m&&m.v===1&&readCode(m.code)?m:null;}catch(e){meta=null;}
      return meta;
    }
    function load(){generation=store.getItem(GEN);return reread();}
    const remember=()=>store.setItem(KEY,JSON.stringify(meta));
    const secrets=async()=>{if(sealing?.code!==meta.code)sealing={code:meta.code,...await keys(meta.code)};return sealing;};
    async function call(method,{token,version,body}={}){
      const headers={};if(token)headers.Authorization='Bearer '+token;if(version)headers['X-Family-Version']=version;if(body)headers['Content-Type']='application/octet-stream';
      const stop=typeof AbortController==='function'?new AbortController():null,wait=setTimeout(()=>stop?.abort(),20000);
      let r;try{r=await host.fetch(PATH,{method,headers,body,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:stop?.signal});}
      catch(e){throw problem('offline','No connection. Progress is safe on this device and will match later.');}
      finally{clearTimeout(wait);}
      if(r.headers.get('X-Family-Sync')!=='1'||r.status===503)throw problem('closed','Sharing is not available right now. Progress is safe on this device.');
      if(r.status===429)throw problem('busy','Sharing is busy. It will try again soon.');
      return r;
    }
    /* Whether the server offers sharing at all. Asked only when a grown-up opens Parents. */
    async function available(){try{live=(await call('GET')).ok;}catch(e){live=e.code==='offline'?null:false;}return live;}
    async function fetchCopy(k){
      const r=await call('GET',k);
      if(r.status===404)return null;
      if(!r.ok)throw problem('server','Sharing had a problem. It will try again later.');
      const family=await open(await r.arrayBuffer(),k.key);
      if(!r.headers.get('X-Family-Version'))throw problem('server','Sharing had a problem. It will try again later.');
      if(family.build>host.build)throw problem('update','Another device has a newer Times Quest. Update this one, then match again.');
      host.validate(family);
      return {family,version:r.headers.get('X-Family-Version')};
    }
    const pack=(family,seq,seen,links)=>({v:1,build:host.build,seq,seen,links:links||{},profiles:family.profiles,saves:family.saves,removed:family.removed||[]});
    const mine=()=>{const f=host.read(),ids=f.profiles.map(p=>p.id);return {...f,removed:(meta.removed||[]).filter(id=>!ids.includes(id))};};
    /* Put a merged family on this device. The saves and the shared version we compare with change together or not at all. */
    function settle(family,seq){
      const before=store.getItem(KEY),ready=host.prepare(family),undo=host.write(ready);
      try{
        meta.base=host.read();meta.pending=null;meta.applied=seq;meta.removed=family.removed||[];remember();
        store.setItem(GEN,generation=String(seq)+'.'+Math.random().toString(36).slice(2,8));
      }catch(e){undo();if(before!==null)store.setItem(KEY,before);reread();throw problem('space','This device is too full to match progress.');}
      host.changed();
    }
    async function round(manual){
      // Another tab may have matched since: comparing with an old shared version would count progress twice.
      if(!reread()||meta.gone)return 'off';
      const k=await secrets();
      for(let attempt=0;attempt<5;attempt++){
        const got=await fetchCopy(k);
        if(!got){meta.gone=true;remember();throw problem('gone','The shared copy was deleted or has expired. Everything is still on this device.');}
        const R=got.family;
        // A store can briefly hand back an older copy. Merging with it would look like lost progress.
        if(R.seq<meta.seq){
          meta.staleSince=meta.staleSince||now();
          if(now()-meta.staleSince<864e5){remember();throw problem('stale','The newest copy is still on its way. It will match soon.');}
          meta.base=null; // A day later it is not coming. Start again from what both sides have, taking the larger of each.
        }
        meta.staleSince=null;
        const seen=R.seen?.[meta.device]||0;
        // Our last upload landed even though we never heard back.
        if(meta.pending&&seen>=meta.pending.n){meta.base=meta.pending.local;meta.sure=meta.pending.n;meta.pending=null;}
        // Our last upload was replaced by a device that had not read it. Compare with what that device did have.
        else if(seen<(meta.sure||0)){meta.base=meta.before&&meta.before.n===seen?meta.before.base:null;meta.sure=seen;}
        const L=mine(),M=Merge.family(meta.base,L,R),shared={profiles:R.profiles,saves:R.saves,removed:R.removed};
        let seq=R.seq,sent=false;
        if(!Merge.same(M,shared)){
          if(M.profiles.length>20)throw problem('size','Sharing holds up to 20 climbers.');
          const n=(meta.n||0)+1,next=pack(M,Math.max(R.seq,meta.seq)+1,{...R.seen,[meta.device]:n},R.links);
          const body=await seal(next,k.key);
          meta.n=n;meta.pending={n,local:L};remember();
          const r=await call('PUT',{token:k.token,version:got.version,body});
          if(r.status===412)continue; // Another device got there first. Read its copy and merge again.
          if(!r.ok)throw problem(r.status===413?'size':'server','Sharing had a problem. It will try again later.');
          seq=next.seq;sent=true;
        }
        const old=meta.base,was=seen;if(sent)meta.sure=meta.n;
        meta.seq=seq;meta.base=L;meta.pending=null;meta.lastOk=now();meta.error=null;remember();
        const apply=meta.applied!==seq&&(manual||host.canApply());
        // What was shared before this upload, in case another device overwrites it. Once applied, this device holds R too.
        meta.before=sent?{n:was,base:apply?shared:old}:null;remember();
        if(apply){
          // The child may have played while we were talking to the server.
          const current=mine();settle(Merge.family(L,current,M),seq);return 'matched';
        }
        return meta.applied===seq?'same':'waiting';
      }
      throw problem('busy','Another device is matching too. It will try again soon.');
    }
    async function guarded(work){
      if(busy)return busy;
      const run=async()=>{try{return await work();}finally{busy=null;}};
      const locks=root.navigator?.locks;
      busy=locks?.request?locks.request(KEY,{ifAvailable:true},held=>held?run():(busy=null,'elsewhere')):run();
      return busy;
    }
    /* Automatic matching never interrupts and never complains; Parents shows how it went. */
    async function match({manual=false}={}){
      if(!meta||meta.gone)return 'off';
      if(stale())return 'stale';
      if(!manual&&now()-lastTry<30000){nudge(30000);return 'soon';}
      lastTry=now();
      try{return await guarded(()=>round(manual));}
      catch(e){if(!e.code)e=problem('server','Sharing had a problem. It will try again later.');if(meta){meta.error={code:e.code,message:e.message,at:now()};try{remember();}catch(_){}}if(manual)throw e;return e.code;}
    }
    function nudge(delay=20000){if(!meta||meta.gone||timer)return;timer=setTimeout(()=>{timer=0;match();},delay);timer.unref?.();}
    /* Another tab changed the climbers on this device, so what this tab holds is out of date and must not be saved. */
    function stale(){try{return store.getItem(GEN)!==generation;}catch(e){return false;}}
    const begin=code=>({v:1,code,device:newCode().slice(0,10),n:0,sure:0,seq:0,applied:0,base:null,before:null,pending:null,removed:[]});
    async function start(){
      const before=meta;meta=begin(newCode());sealing=null;
      try{
        const k=await secrets(),L=mine();
        const r=await call('PUT',{token:k.token,version:'new',body:await seal(pack(L,1,{[meta.device]:1}),k.key)});
        if(!r.ok)throw problem('server','Sharing could not start. Please try again.');
        meta.n=meta.sure=1;meta.seq=meta.applied=1;meta.base=L;meta.lastOk=now();remember();return showCode(meta.code);
      }catch(e){meta=before;sealing=null;throw e;}
    }
    /* Look before joining: who is on the shared copy, and who is here. Changes nothing. */
    async function peek(text){
      const code=readCode(text);if(!code)throw problem('code','That code is not quite right. Check each letter and number.');
      const got=await fetchCopy(await keys(code));if(!got)throw problem('code','No family uses that code. Check it on the other device.');
      return {code,family:got.family,here:host.read()};
    }
    /* choices: {localId: 'keep' | 'drop' | remoteId}. A joined climber takes the shared climber's identity. */
    async function join(text,choices={}){
      const {code,family:R,here}=await peek(text),before=meta,L={profiles:[],saves:{},removed:[]},moves={},links={...R.links},taken=new Set();
      for(const p of here.profiles){
        const to=choices[p.id]??'keep',s=here.saves[p.id];
        if(to==='drop'){if(Object.keys(s.facts||{}).length)throw problem('choice','A climber with progress cannot be left out.');continue;}
        if(to!=='keep'&&to!==p.id){
          if(!R.saves[to]||taken.has(to)||here.saves[to])throw problem('choice','Each shared climber can be matched once.');
          taken.add(to);moves[p.id]=to;
          // Already joined once, but this device never heard: the shared climber holds this play, so do not add it again.
          const joined=links[p.id]===to;links[p.id]=to;
          R.saves[to]=joined?Merge.save(null,{...s,replacedAt:R.saves[to].replacedAt},R.saves[to]):Merge.save(null,s,R.saves[to],{apart:true});continue;
        }
        L.profiles.push(p);L.saves[p.id]=s;
      }
      const M=Merge.family(null,L,{...R,removed:(R.removed||[]).filter(id=>!L.saves[id])});
      if(M.profiles.length>20)throw problem('size','Sharing holds up to 20 climbers.');
      // Check that every climber opens before anything is replaced or sent.
      host.prepare(M);
      meta=begin(code);sealing=null;
      try{
        const k=await secrets(),got=await fetchCopy(k);
        if(!got||got.family.seq!==R.seq)throw problem('busy','Another device just matched. Please try again.');
        const r=await call('PUT',{token:k.token,version:got.version,body:await seal(pack(M,R.seq+1,{...R.seen,[meta.device]:1},links),k.key)});
        if(!r.ok)throw problem('busy','Another device just matched. Please try again.');
        meta.n=meta.sure=1;meta.seq=R.seq+1;meta.lastOk=now();settle(M,meta.seq);
        return {moves,count:M.profiles.length};
      }catch(e){meta=before;sealing=null;if(before)remember();else store.removeItem(KEY);throw e;}
    }
    function leave(){clearTimeout(timer);timer=0;meta=null;sealing=null;store.removeItem(KEY);}
    async function erase(){
      const k=await secrets(),r=await call('DELETE',k);
      if(!r.ok&&r.status!==404)throw problem('server','The online copy could not be deleted. Please try again.');
      leave();
    }
    /* A grown-up replaced this device's climbers; these ones were deliberately left out. */
    function removed(ids){if(!meta||!ids.length)return;meta.removed=[...new Set([...(meta.removed||[]),...ids])];remember();}
    const status=()=>meta?{on:true,gone:!!meta.gone,code:showCode(meta.code),lastOk:meta.lastOk||null,error:meta.error||null,waiting:meta.applied!==meta.seq}:{on:false,live};
    load();
    return {available,status,start,peek,join,match,nudge,leave,erase,removed,stale,load};
  }
  const api={create,newCode,readCode,showCode,keys,seal,open,KEY,GEN,PATH};
  root.FamilySync=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
