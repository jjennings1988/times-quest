/* The hand-drawn chart on the adventure map. The chart is painted once per
   device and version (in a worker where possible), cached, and then only its
   ink mask and living layer change as a child restores realms.
   Decorative: the realm nodes and route stay exactly where they were. */
(function(root){
  'use strict';
  const CP=root.ChartPaint,CL=root.ChartLandmarks,CLO=root.ChartLore,CB=root.ChartBake,CW=root.ChartWorld,CACHE='tq-chart';
  const season=()=>CP.seasonFor(new Date());
  const keyFor=scale=>`./chart-cache/v${CP.VERSION}/${season()}/${scale}/`;
  let el=null,glow=null,base={scale:0,loading:null},layerKey='',pending=null,raf=0,current=null;
  // Baking: the plain sheet's blobs, the landmarks the canvases now carry, and the landmarks wanted.
  let plain=null,bakedKey='',bakeWant=null,bakeRun=0,cssText=null;

  let available;
  function supported(){
    if(available!==undefined)return available;
    try{if(!root.createImageBitmap)return available=false;const c=document.createElement('canvas');return available=!!(c.getContext&&c.getContext('2d'));}catch(e){return available=false;}}
  const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  function ensureRoot(){
    if(el)return el;
    el=document.createElement('div');el.className='chart-root';
    // The sheet reaches up past the land into the blank margin above it; clouds and mist stay over the land.
    el.style.top=`${-CW.TOP/CW.H*100}%`;
    el.innerHTML=`<canvas class="chart-pencil"></canvas><canvas class="chart-ink"></canvas><div class="chart-prints" aria-hidden="true"></div><svg class="chart-live" viewBox="0 ${-CW.TOP} ${CW.W} ${CW.H+CW.TOP}" preserveAspectRatio="none" aria-hidden="true"></svg><div class="chart-area" style="top:${CW.TOP/(CW.H+CW.TOP)*100}%"><i class="chart-cloud c0"></i><i class="chart-cloud c1"></i><i class="chart-cloud c2"></i><i class="chart-mist m0"></i><i class="chart-mist m1"></i><i class="chart-mist m2"></i></div>`;
    return el;
  }

  /* ---------- the painted base, from cache or freshly drawn ---------- */
  async function fromCache(key){try{if(!root.caches)return null;const c=await caches.open(CACHE),[a,b]=await Promise.all([c.match(key+'ink.jpg'),c.match(key+'pencil.jpg')]);return a&&b?{ink:await a.blob(),pencil:await b.blob()}:null;}catch(e){return null;}}
  async function toCache(key,blobs){try{if(!root.caches)return;const c=await caches.open(CACHE);for(const req of await c.keys())if(!new URL(req.url).pathname.includes(`/chart-cache/v${CP.VERSION}/`))await c.delete(req);await c.put(key+'ink.jpg',new Response(blobs.ink,{headers:{'content-type':'image/jpeg'}}));await c.put(key+'pencil.jpg',new Response(blobs.pencil,{headers:{'content-type':'image/jpeg'}}));}catch(e){}}
  function inWorker(scale,valley=false){return new Promise((resolve,reject)=>{
    if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||!('convertToBlob' in OffscreenCanvas.prototype))return reject(new Error('no worker canvas'));
    let w;try{w=new Worker('chart-worker.js');}catch(e){return reject(e);}
    const done=fn=>v=>{w.terminate();fn(v);};
    w.onmessage=e=>e.data.ok?done(resolve)(e.data):done(reject)(new Error(e.data.error));
    w.onerror=e=>{e.preventDefault&&e.preventDefault();done(reject)(new Error(e.message||'worker failed'));};
    w.postMessage({id:1,scale,valley,season:season()});
  });}
  async function onMainThread(scale,valley=false){
    const sheet=valley?root.RiverChart:null,world=sheet?sheet.build():root.ChartWorld.build(),{w:W,h:H}=sheet?sheet.size(scale):CP.sheet(scale),ink=makeCanvas(W,H),ctx=ink.getContext('2d'),it=CP.paint(ctx,world,{...sheet?.paintOptions,scale,makeCanvas,season:season()});
    // Paint in short slices so taps and scrolling stay smooth.
    for(;;){const t=performance.now();let r;do r=it.next();while(!r.done&&performance.now()-t<12);if(r.done)break;await new Promise(res=>setTimeout(res,0));}
    const pencil=makeCanvas(W,H),pctx=pencil.getContext('2d'),dst=pctx.createImageData(W,H);CP.pencilize(ctx.getImageData(0,0,W,H),dst);pctx.putImageData(dst,0,0);
    const blob=(c,q)=>new Promise(res=>c.toBlob(res,'image/jpeg',q));
    const out={ink:await blob(ink,.9),pencil:await blob(pencil,.88)};ink.width=ink.height=pencil.width=pencil.height=1;return out;
  }
  function loadingChip(on){
    let chip=document.querySelector('.chart-loading');
    if(on&&!chip){chip=document.createElement('div');chip.className='chart-loading';chip.setAttribute('role','status');chip.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 3c-6 1-11 6-13 13l-2 5 5-2c7-2 12-7 13-13l-3 3" fill="none" stroke="#3b2a1c" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>The cartographer is drawing your map…</span>';(document.getElementById('screen-map')||document.body).appendChild(chip);}
    if(!on&&chip){chip.classList.add('done');setTimeout(()=>chip.remove(),600);}
  }
  async function loadBase(scale,owner){
    const key=keyFor(scale);let blobs=await fromCache(key),painted=false;
    if(owner!==el)return;
    if(!blobs){loadingChip(true);painted=true;try{blobs=await inWorker(scale);}catch(e){blobs=await onMainThread(scale);}toCache(key,blobs);}
    if(owner!==el)return;
    plain={ink:blobs.ink,pencil:blobs.pencil,scale};bakeRun++;
    const want=bakeWant,done=want&&CB?await fromCache(bakedKeyFor(scale,want.key)):null;
    if(owner!==el)return;
    await drawBlobs(done||blobs);
    if(owner!==el)return;
    bakedKey=done?want.key:'';setBaked(!!done);
    el.classList.add('ready');if(painted)loadingChip(false);
    return scale;
  }
  function ensureBase(host){
    const w=host.getBoundingClientRect().width||864,scale=CP.scaleFor(w,root.devicePixelRatio||1);
    if(base.scale>=scale||base.loading)return base.loading||Promise.resolve();
    const owner=el;
    base.loading=loadBase(scale,owner).then(s=>{if(el!==owner)return;base.scale=s;base.loading=null;if(pending)startGrow();bakeNow();}).catch(e=>{if(el!==owner)return;base.loading=null;loadingChip(false);console.warn('Chart',e);
      // Never leave an interactive map on blank paper after a canvas failure.
      available=false;
      if(owner?.isConnected&&typeof root.renderMap==='function')root.renderMap();});
    return base.loading;
  }

  async function drawBlobs(blobs){
    const owner=el;
    const[ink,pencil]=await Promise.all([createImageBitmap(blobs.ink),createImageBitmap(blobs.pencil)]);
    if(!owner||el!==owner){ink.close?.();pencil.close?.();return;}
    for(const[c,b]of[[el.querySelector('.chart-ink'),ink],[el.querySelector('.chart-pencil'),pencil]]){c.width=b.width;c.height=b.height;c.getContext('2d').drawImage(b,0,0);b.close&&b.close();}
  }

  /* ---------- baking the drawn landmarks into the paper ---------- */
  const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(Math.imul(h,33)^s.charCodeAt(i))>>>0;return h.toString(36);};
  const bakedKeyFor=(scale,key)=>`${keyFor(scale)}baked-${CB?CB.VERSION:0}-${key}/`;
  // Once the paper carries the drawing, the live layer shows only what moves and the lettering.
  function setBaked(on){const live=el&&el.querySelector('.chart-live');if(live)live.classList.toggle('baked',on);}
  function chartCSS(){if(cssText)return cssText;try{for(const sh of document.styleSheets)if(sh.href&&/map-chart\.css/.test(sh.href)){cssText=[...sh.cssRules].map(r=>r.cssText).join('\n');return cssText;}}catch(e){}return '';}
  async function keepBaked(key,scale,blobs){try{if(!root.caches)return;const c=await caches.open(CACHE),dir=new URL(keyFor(scale),location.href).pathname+'baked-';
    await c.put(key+'ink.jpg',new Response(blobs.ink,{headers:{'content-type':'image/jpeg'}}));await c.put(key+'pencil.jpg',new Response(blobs.pencil,{headers:{'content-type':'image/jpeg'}}));
    const mine=new URL(key,location.href).pathname;for(const req of await c.keys()){const p=new URL(req.url).pathname;if(p.startsWith(dir)&&!p.startsWith(mine))await c.delete(req);}}catch(e){}}
  async function bakeNow(){
    const want=bakeWant;if(!CB||!el||!want||!el.classList.contains('ready')||base.loading)return;
    const scale=base.scale;if(bakedKey===want.key){setBaked(true);return;}
    const run=++bakeRun,key=bakedKeyFor(scale,want.key),stale=()=>run!==bakeRun||!el;
    try{
      const hit=await fromCache(key);if(stale())return;
      if(hit){await drawBlobs(hit);if(stale())return;bakedKey=want.key;setBaked(true);return;}
      const css=chartCSS()||await fetch('map-chart.css').then(r=>r.text());if(stale())return;
      // Canvases that carry an older bake get their plain paper back first.
      if(bakedKey){const p=plain&&plain.scale===scale?plain:await fromCache(keyFor(scale));if(!p||stale())return;await drawBlobs(p);bakedKey='';if(stale())return;}
      const ink=el.querySelector('.chart-ink'),pencil=el.querySelector('.chart-pencil');
      if(!await CB.bake({ink,pencil,markup:want.markup,css,W:CW.W,H:CW.H,top:CW.TOP,scale,makeCanvas,cancelled:stale})||stale())return;
      bakedKey=want.key;setBaked(true);
      const blob=(c,q)=>new Promise(res=>c.toBlob(res,'image/jpeg',q)),out={ink:await blob(ink,.9),pencil:await blob(pencil,.88)};
      if(out.ink&&out.pencil)keepBaked(key,scale,out);
    }catch(e){if(!stale())setBaked(false);console.warn('Chart bake',e);}
  }

  // Landmark prints live only for this rendering session. A change to one
  // family replaces one small canvas, without repainting the country around it.
  const prints=new Map();
  let printRun=0,settle=0,needsPrint=false;
  function printLandmarks(r,data,fresh){
    if(!CB?.impression)return;
    const run=++printRun,cancelled=()=>run!==printRun||el!==r;
    clearTimeout(settle);
    const layer=r.querySelector('.chart-prints'),svg=r.querySelector('.chart-live');
    const defs=Array.from(svg.querySelectorAll('.cl-world>defs'),d=>d.outerHTML).join('');
    layer.replaceChildren();
    // A returning player warms the map behind the title screen. SVG bounds
    // are unavailable there, or if the player leaves during a print run.
    needsPrint=!r.getClientRects().length;
    if(needsPrint)return;
    const queue=[],revealing=[];
    function place(node,patch){
      const {canvas,x,y,W,H}=patch;
      const stage=node.getAttribute('class').match(/\bs[0-4]\b/)?.[0];
      canvas.className='chart-print '+(stage||'');
      canvas.dataset.print=node.getAttribute('class').split(' ')[1]||node.getAttribute('class');
      canvas.style.cssText=`left:${100*x/CW.W}%;top:${100*(y+CW.TOP)/(CW.H+CW.TOP)}%;width:${100*W/CW.W}%;height:${100*H/(CW.H+CW.TOP)}%`;
      layer.append(canvas);
      node.classList.add('printed');
    }
    const focus=r.closest('.map-world')?.querySelector('.here .atlas-stop')?.dataset.family;
    for(const node of svg.querySelectorAll('.cl-realm,.cl-camp,.atlas-observatory')){
      node.classList.remove('printed');
      const f=node.getAttribute('class').match(/\bcl-r(\d+)\b/)?.[1];
      const id=f??(node.classList.contains('cl-camp')?'camp':'peak');
      const key=f!=null?data.stages?.[f]|0:JSON.stringify(id==='camp'?data.camp:[data.lore?.allRestored,data.lore?.summitDone]);
      const saved=prints.get(id);
      const item={node,id,key,seed:f!=null?71+Number(f):id==='camp'?89:90};
      if(fresh[f])revealing.push(item);
      else if(saved&&saved.key===key)place(node,saved);
      else if(f&&f===focus)queue.unshift(item);
      else queue.push(item);
    }
    async function draw(items){
      for(const {id,node,key,seed} of items){
        if(cancelled())return;
        if(!r.getClientRects().length){needsPrint=true;return;}
        try{
          const patch=await CB.impression({node,defs,seed,makeCanvas,cancelled});
          if(cancelled())return;
          if(!patch)continue;
          prints.set(id,{...patch,key});place(node,patch);
        }catch(e){console.warn('Landmark print',id,e);}
      }
    }
    // Let the original masonry animation finish before replacing its strokes.
    if(revealing.length)settle=setTimeout(()=>draw(revealing),3100);
    draw(queue);
  }

  /* ---------- ink and the living layer ---------- */
  function readSeen(profile){try{return JSON.parse(localStorage.getItem('tq-chart-seen:'+profile)||'null');}catch(e){return null;}}
  function writeSeen(profile,stages){try{localStorage.setItem('tq-chart-seen:'+profile,JSON.stringify(stages));}catch(e){}}
  function setMask(url){const ink=el.querySelector('.chart-ink'),v=url?`url(${url})`:'none';ink.style.webkitMaskImage=v;ink.style.maskImage=v;}
  function applyMask(stages,all,grow){setMask(all?null:CL.maskURL(stages,makeCanvas,{grow}));}
  function startGrow(){
    const p=pending;if(!p||!el.classList.contains('ready'))return;pending=null;cancelAnimationFrame(raf);
    const wet=el.querySelector('.cl-wet'),k=CL.inkCircles(p.stages).find(c=>c.family===p.family);if(!k){applyMask(p.stages,p.all);return;}
    const t0=performance.now()+700,dur=2600;
    const frame=now=>{const t=Math.max(0,Math.min(1,(now-t0)/dur)),e=1-Math.pow(1-t,3),r=p.from+(k.r-p.from)*e;
      applyMask(p.stages,false,{family:p.family,from:p.from,t:e});
      if(wet){wet.setAttribute('cx',k.x);wet.setAttribute('cy',k.y);wet.setAttribute('r',t>0&&t<1?r*1.05:0);wet.style.opacity=String(1-t);}
      if(t<1)raf=requestAnimationFrame(frame);else applyMask(p.stages,p.all);};
    raf=requestAnimationFrame(frame);
  }
  function render(host,data){
    const r=ensureRoot();if(r.parentNode!==host)host.appendChild(r);current=data;
    // The night glow sits beside the chart, above the map's night darkening.
    if(!glow){glow=document.createElementNS('http://www.w3.org/2000/svg','svg');glow.setAttribute('class','chart-glow');glow.setAttribute('viewBox','0 0 864 1821');glow.setAttribute('preserveAspectRatio','none');glow.setAttribute('aria-hidden','true');}
    if(glow.previousSibling!==host)host.after(glow);glow.classList.toggle('on',data.sky!=='day');glow.classList.toggle('calm',!!data.calm);
    r.classList.toggle('night',data.sky!=='day');r.classList.toggle('calm',!!data.calm);r.dataset.marsh=String((data.stages||{})[0]|0);r.classList.toggle('pencil',!!data.pencil);
    const stages=data.stages||{},all=!!data.all,key=JSON.stringify([stages,all,data.profile,data.lore,data.camp,!!data.calm]);
    if(key!==layerKey){
      cancelAnimationFrame(raf);pending=null;
      layerKey=key;const seen=readSeen(data.profile),fresh={};let grow=null;
      if(seen&&!data.calm)for(const f of Object.keys(stages)){const was=seen[f]|0,now=stages[f]|0;if(now>was){fresh[f]=true;if(!grow||now>=3)grow={family:+f,from:CL.INK_RADIUS[was]||0};}}
      const land=CL.markup(null,stages,{fresh,all,camp:data.camp,calm:!!data.calm});
      r.querySelector('.chart-live').innerHTML=`<style>${CB?CB.LIVE_CSS:''}</style><g class="cl-world">${land}</g>`+(CLO?CLO.markup(data.lore):'');
      if(!bakeWant){
        const paper=CL.markup(null,{},{calm:true,paperOnly:true});
        bakeWant={key:hash(paper),markup:paper};
      }
      setBaked(!!bakedKey);bakeNow();
      glow.innerHTML=CL.glowMarkup(stages,root.ChartRealms?.glows);
      if(grow){applyMask(Object.assign({},stages,{[grow.family]:seen[grow.family]|0}),false);pending={...grow,stages,all};}
      else{pending=null;applyMask(stages,all);}
      printLandmarks(r,data,fresh);
      writeSeen(data.profile,stages);
    }else if(needsPrint){
      printLandmarks(r,data,{});
    }
    ensureBase(host);if(pending)startGrow();
  }
  // After zooming, draw the chart at a finer resolution if the map is now much larger.
  function refresh(){if(el&&el.parentNode)ensureBase(el.parentNode);}
  function release(){if(!el)return;
    printRun++;clearTimeout(settle);prints.clear();
    cancelAnimationFrame(raf);el.remove();el=null;document.querySelector('.chart-loading')?.remove();if(glow){glow.remove();glow=null;}base={scale:0,loading:null};layerKey='';pending=null;plain=null;bakedKey='';bakeWant=null;bakeRun++;}

  // The second sheet shares the painter and offline cache, never its profile-specific ink.
  async function riverPaper(scale){
    const key=keyFor(scale)+'river-1/';
    let blobs=await fromCache(key);
    if(!blobs){
      try{blobs=await inWorker(scale,true);}catch{blobs=await onMainThread(scale,true);}
      toCache(key,blobs);
    }
    return blobs;
  }
  const api={riverPaper,render,release,refresh,supported,keyFor,bakedKeyFor};
  root.MapChart=api;
})(typeof window!=='undefined'?window:globalThis);
