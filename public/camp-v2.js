/* Camp 2: renderer-independent commands + a lazy-loaded 3D woodland.
   No V1 inventory, coordinates, or currency are mutated by this experiment. */
(function (root) {
  'use strict';
  const COLS=12, ROWS=10, MAX_OBJECTS=240;
  const guide=root.CampGuide||(typeof require==='function'?require('./camp-guide'):null);
  const content=root.CampContent||(typeof require==='function'?require('./camp-content'):null);
  // Every blueprint, including homes, lives in camp-content.js (one owner for costs, gates and upgrade chains).
  const catalog=content.catalog;
  const sources=[{x:1,y:6},{x:10,y:6},{x:8,y:1}];
  const clone=value=>JSON.parse(JSON.stringify(value));
  const footprint=(type,rotation=0)=>{const d=catalog[type];return rotation%2?{w:d.h,h:d.w}:{w:d.w,h:d.h};};
  const inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<COLS&&y<ROWS;
  // Keep the same world target when orbiting or zooming a panned camera.
  function reframeCamera(view,changes){const angle=changes.angle??view.angle??0,zoom=Math.max(.55,Math.min(1.8,changes.zoom??view.zoom)),delta=angle-(view.angle||0),ratio=zoom/view.zoom,c=Math.cos(delta),n=Math.sin(delta);return {...view,x:ratio*(view.x*c-view.y/.7071*n),y:ratio*(view.x*.7071*n+view.y*c),angle,zoom};}
  const worldInside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=content.bounds.minX&&y>=content.bounds.minY&&x<=content.bounds.maxX&&y<=content.bounds.maxY;
  const river=x=>17+Math.sin(x*.21)*1.4;
  const bridge=z=>z>=3&&z<6;
  // A second, narrower footbridge crosses downstream between the fishing landing and the mill (0.49).
  const footbridge=z=>z>=17&&z<18;
  const water=(x,z)=>Math.abs(x-river(z))<1.65&&!bridge(z)&&!footbridge(z);
  function groundHeight(x,z){
    const distance=Math.abs(x-river(z));
    if(distance<2.5)return -.72+Math.min(1,distance/2.5)*.8;
    const outside=Math.max(0,-x,x-12,-z,z-10);
    return .08+Math.min(1,outside/4)*(.15+Math.sin(x*.38)*Math.cos(z*.32)*.2)+Math.max(0,-z-5)*.17;
  }
  const walkHeight=(x,z)=>(bridge(z)||footbridge(z))&&Math.abs(x-river(z))<3?.16:groundHeight(x,z);
  const discoveries=[
    {id:'bridge',name:'Willow Bridge',x:20,y:4,text:'A stream finds its way through the woods. So can you.'},
    {id:'stones',name:'Story Stones',x:-5,y:2,text:'Thirteen stones, thirteen realms. There is room for your story here.'},
    {id:'meadow',name:'Butterfly Meadow',x:7,y:16,text:'Small wings. Big journeys. Your buddy has found a quiet place.'}
  ];
  const forest=[];
  for(let z=-25;z<=44;z+=2)for(let x=-38;x<=85;x+=2){
    const n=Math.abs(Math.sin(x*127.1+z*311.7)*43758.5453)%1;
    if((x>=22&&x<=37&&z>=-2&&z<=9)||n<.32||(x>-3&&x<15&&z>-3&&z<13)||Math.abs(x-river(z))<3.4||bridge(z)||discoveries.some(p=>Math.hypot(x-p.x,z-p.y)<3)||Math.abs(x-7)<2&&z>9)continue;
    // Trees along the roads step aside (they stay in the list so older saves that cleared them remain valid).
    const tx=x+.2+n*.6,tz=z+.25,plot=content.zones.some(q=>q.need>0&&content.inZone(q,Math.floor(tx),Math.floor(tz))),nearTown=[-3,0,3].some(dx=>[-3,0,3].some(dz=>content.civic(Math.floor(tx)+dx,Math.floor(tz)+dz)));
    // At the village edge the wood opens into meadow: every other tree steps back (listed, so saves stay valid).
    forest.push({x:tx,z:tz,scale:.72+n*.58,kind:n>.72?'oak':'pine',roadside:content.roadNear(tx,tz)<1.3,edge:!plot&&nearTown&&(Math.abs(Math.sin(x*12.9+z*78.2)*43758.5)%1)<.55});
  }
  const treeKey=t=>`${Math.floor(t.x)},${Math.floor(t.z)}`;
  const openGround=(x,y)=>content.civic(x,y)||content.zones.some(z=>z.need===0&&content.inZone(z,x,y));
  const treePresent=(save,t)=>!t.roadside&&!t.edge&&!openGround(Math.floor(t.x),Math.floor(t.z))&&!(save.cleared||[]).includes(treeKey(t));
  const fixedBlocked=(x,z)=>content.groveFence(x,z)||content.town.some(o=>x>=o.x&&x<o.x+o.w&&z>=o.y&&z<o.y+o.h);
  const worldBlocked=(x,z)=>!worldInside(x,z)||water(x+.5,z+.5)||(!openGround(x,z)&&forest.some(t=>!t.roadside&&!t.edge&&Math.floor(t.x)===x&&Math.floor(t.z)===z))||fixedBlocked(x,z);
  const world={river,bridge,footbridge,water,groundHeight,walkHeight,discoveries,forest,inside:worldInside,blocked:worldBlocked,content,treeKey,treePresent};
  // One-fact village jobs: Mara's orders, Bram's baking and Millie's fair shares.
  const SINGLE=['order','bake','mill'],near=(e,id,r=2.5)=>{const p=content.locations.find(l=>l.id===id);return p&&Math.hypot(e.x-p.x,e.y-p.y)<=r;};
  const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  function fresh(){
    return {v:3,mastered:0,stone:0,fish:0,casts:3,tools:[],land:['homestead'],cleared:[],challenge:null,construction:null,qaProvision:0,worldId:'willowbrook-1',discoveries:[],revision:0,nextId:8,gems:120,wood:10,inventory:{path:8,deck:4,fence:6,gate:1,lantern:1},
      objects:[{id:'o1',type:'tent',x:3,y:2,r:0},{id:'o2',type:'fire',x:7,y:5,r:0},
        {id:'o3',type:'bench',x:4,y:6,r:0},{id:'o4',type:'pine',x:9,y:2,r:0},
        {id:'o5',type:'feeder',x:8,y:7,r:0},{id:'o6',type:'path',x:5,y:4,r:0},{id:'o7',type:'path',x:5,y:5,r:0}],
      explorer:{x:6,y:7},camera:{x:0,y:0,zoom:1},harvested:[],projects:[],quality:'standard',calm:false,night:false,visits:0};
  }
  function freshExpedition(){const s=fresh();s.gems=30;s.wood=6;s.objects=s.objects.filter(o=>['tent','fire'].includes(o.type));s.inventory={path:4,fence:4,gate:1};s.openingIntro=true;return s;}
  function validCamera(c){
    return !!c&&Number.isFinite(c.x)&&Number.isFinite(c.y)&&Number.isFinite(c.zoom)&&
      c.zoom>=.55&&c.zoom<=1.8&&(c.angle===undefined||Number.isFinite(c.angle));
  }
  function validSave(s){
    if(!s||![1,2,3].includes(s.v)||!Number.isInteger(s.revision)||!Number.isInteger(s.nextId)||s.nextId<1||!Array.isArray(s.objects)||s.objects.length>MAX_OBJECTS)return false;
    if(s.v>=2&&s.worldId!=='willowbrook-1')return false;
    if(!Number.isFinite(s.gems)||s.gems<0||!Number.isFinite(s.wood)||s.wood<0||!s.inventory||typeof s.inventory!=='object')return false;
    if(!s.explorer||!worldInside(s.explorer.x,s.explorer.y)||!validCamera(s.camera))return false;
    if(s.discoveries!==undefined&&(!Array.isArray(s.discoveries)||!s.discoveries.every(id=>discoveries.some(d=>d.id===id))))return false;
    if(s.summitBeacon!==undefined&&typeof s.summitBeacon!=='boolean')return false;
    if(s.lanternEarned!==undefined&&typeof s.lanternEarned!=='boolean')return false;
    if(s.millStyle!==undefined&&(!s.millEarned||!['cedar','tide'].includes(s.millStyle)))return false;
    if(s.lanternSite!==undefined&&(typeof s.lanternSite!=='string'||!s.lanternEarned||!Object.hasOwn(content.lanternSites,s.lanternSite)))return false;
    if(s.v===3){
      if(!['stone','fish','casts','mastered'].every(k=>Number.isInteger(s[k])&&s[k]>=0)||s.mastered>13||s.casts>3)return false;
      if(!Array.isArray(s.tools)||s.tools.some(t=>t!=='rod')||!Array.isArray(s.land)||s.land.some(id=>!content.zones.some(z=>z.id===id)))return false;
      if(!Array.isArray(s.cleared)||s.cleared.some(id=>!forest.some(t=>treeKey(t)===id)))return false;
      if(s.construction&&!s.objects.some(o=>o.id===s.construction.objectId))return false;
      if(s.challenge&&((s.challenge.kind==='land'&&!content.zones.some(z=>z.id===s.challenge.target))||(s.challenge.kind==='tree'&&!forest.some(t=>treeKey(t)===s.challenge.target))))return false;
      if(s.challenge&&(!['fish','stone','tree','land','order','bake','mill'].includes(s.challenge.kind)||!Array.isArray(s.challenge.questions)||!(SINGLE.includes(s.challenge.kind)?[1]:[2,3]).includes(s.challenge.questions.length)||!Number.isInteger(s.challenge.index)||s.challenge.index<0||s.challenge.index>=s.challenge.questions.length||s.challenge.questions.some(q=>!Number.isInteger(q.a)||!Number.isInteger(q.b)||q.a<0||q.a>12||q.b<0||q.b>12)))return false;
    }
    // Items parked for a later release stay valid in a backpack (kept, just not placeable yet).
    if(!Object.entries(s.inventory).every(([k,v])=>(catalog[k]||content.later?.[k])&&Number.isInteger(v)&&v>=0&&v<=10000))return false;
    for(const k of ['solved','factsBuilt','requestsDone'])if(s[k]!==undefined&&(!Array.isArray(s[k])||s[k].length>200||s[k].some(v=>typeof v!=='string'||v.length>40)))return false;
    if(s.campName!==undefined&&(typeof s.campName!=='string'||!validName(s.campName)))return false;
    if(s.orders!==undefined&&(!Number.isInteger(s.orders)||s.orders<0||s.orders>2))return false;
    const dayMap=v=>v===undefined||(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length<=200&&Object.values(v).every(d=>Number.isInteger(d)&&d>=0&&d<1e6));
    if(!dayMap(s.beds)||!dayMap(s.pickedBeds)||!dayMap(s.collected))return false;
    // Desire lines: how many days the child has walked each grass cell (0.50).
    if(s.worn!==undefined&&(!s.worn||typeof s.worn!=='object'||Array.isArray(s.worn)||Object.keys(s.worn).length>400||!Object.entries(s.worn).every(([k,n])=>/^-?\d{1,3},-?\d{1,3}$/.test(k)&&Number.isInteger(n)&&n>=1&&n<=30)))return false;
    // A guardian's order being built: where its garden bed stands and its shape (0.53).
    if(s.order!==undefined&&s.order!==null&&(typeof s.order!=='object'||Array.isArray(s.order)||typeof s.order.key!=='string'||s.order.key.length>24||!worldInside(s.order.x,s.order.y)||!['rows','cols'].every(k=>Number.isInteger(s.order[k])&&s.order[k]>=1&&s.order[k]<=12)))return false;
    if(s.todaySeen!==undefined&&(!Number.isInteger(s.todaySeen)||s.todaySeen<0))return false;
    for(const k of ['bakes','mills'])if(s[k]!==undefined&&(!Number.isInteger(s[k])||s[k]<0||s[k]>1))return false;
    if(s.kitsGranted!==undefined&&(!Array.isArray(s.kitsGranted)||s.kitsGranted.some(n=>!Number.isInteger(n)||n<1||n>13)))return false;
    if(s.arrivals!==undefined&&(!Array.isArray(s.arrivals)||s.arrivals.length>60||s.arrivals.some(a=>!a||!(catalog[a.type]||content.later?.[a.type])||!['kit','keepsake'].includes(a.kind))))return false;
    if(!Array.isArray(s.harvested)||!s.harvested.every(n=>Number.isInteger(n)&&n>=0&&n<sources.length)||!Array.isArray(s.projects))return false;
    const ids=new Set();
    for(const o of s.objects){if(!o||typeof o.id!=='string'||ids.has(o.id)||!catalog[o.type]||!worldInside(o.x,o.y)||!Number.isInteger(o.r)||o.r<0||o.r>3)return false;ids.add(o.id);}
    return s.objects.every(o=>!placementReason(s,o.type,o.x,o.y,o.r,o.id,false));
  }
  // A camp name: up to 24 letters, digits, spaces and simple punctuation.
  const validName=n=>typeof n==='string'&&n.trim().length>0&&n.length<=24&&/^[\p{L}\p{N} '’.!&-]+$/u.test(n);
  // When the village is redrawn in an update, a camp with something standing outside open land still opens:
  // those things go back into the backpack (and a wandering explorer comes home). Anything else damaged stays in recovery.
  function rehome(save){
    if(!save||typeof save!=='object'||validSave(save)||!Array.isArray(save.objects)||!save.inventory||typeof save.inventory!=='object')return null;
    const s=clone(save),returned=[];if(!s.explorer||!worldInside(s.explorer.x,s.explorer.y))s.explorer={x:6,y:7};
    if(!validCamera(s.camera))s.camera={x:0,y:0,zoom:1,angle:0};
    for(let guard=0;guard<260;guard++){const o=s.objects.find(o=>o&&catalog[o.type]&&placementReason(s,o.type,o.x,o.y,o.r||0,o.id,false));if(!o)break;s.objects=s.objects.filter(p=>p!==o);s.inventory[o.type]=(s.inventory[o.type]||0)+1;returned.push(o.type);if(s.construction?.objectId===o.id)s.construction=null;}
    if(!validSave(s))return null;return {save:{...s,revision:s.revision+1},returned};
  }
  // A zero product is fine. Sharing into zero stacks has no unique answer.
  function fairShare(q){return q.a===0?{a:q.b||2,b:0}:q;}
  function migrateSave(save){
    if(!validSave(save))return null;
    if(save.v===3){
      const c=save.challenge;
      if(c?.kind==='mill'&&c.questions[0].a===0)
        return {...save,challenge:{...c,questions:c.questions.map(fairShare),retry:false,feedback:false}};
      return save;
    }
    return {...clone(save),v:3,worldId:'willowbrook-1',mastered:0,stone:0,fish:0,casts:3,tools:[],land:[],cleared:[],challenge:null,construction:null,qaProvision:0,discoveries:save.discoveries||[],camera:{...save.camera,angle:save.camera.angle||0}};
  }
  function route(s,from,to){
    const occupied=new Set(),mark=(x,y)=>occupied.add(x+','+y);
    for(const t of forest)if(treePresent(s,t))mark(Math.floor(t.x),Math.floor(t.z));
    for(const p of sources)mark(p.x,p.y);
    const gb=content.grove;for(let x=gb.x;x<gb.x+gb.w;x++)for(let y=gb.y;y<gb.y+gb.h;y++)if(content.groveFence(x,y))mark(x,y);
    for(const o of [...content.town,...s.objects.filter(o=>catalog[o.type].layer==='solid'||o.type==='moat'&&!s.objects.some(b=>b.type==='drawbridge'&&b.x===o.x&&b.y===o.y))]){const size=o.w?o:footprint(o.type,o.r);for(let dx=0;dx<size.w;dx++)for(let dy=0;dy<size.h;dy++)mark(o.x+dx,o.y+dy);}
    const isBlocked=(x,y)=>!worldInside(x,y)||water(x+.5,y+.5)||occupied.has(x+','+y);
    const start={x:Math.round(from.x),y:Math.round(from.y)};
    if(isBlocked(to.x,to.y))return null;
    // Prefer the authored streets and woodland trail without preventing free exploration.
    const heap=[],distance=new Map([[start.x+','+start.y,0]]),parents=new Map();
    function push(p){heap.push(p);let i=heap.length-1;while(i){const j=(i-1)>>1;if(heap[j].cost<=p.cost)break;heap[i]=heap[j];i=j;}heap[i]=p;}
    function pop(){const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1].cost<heap[j].cost)j++;if(heap[j].cost>=last.cost)break;heap[i]=heap[j];i=j;}heap[i]=last;}return first;}
    push({...start,cost:0});
    while(heap.length){const p=pop(),pk=p.x+','+p.y;if(p.cost!==distance.get(pk))continue;
      if(p.x===to.x&&p.y===to.y){const out=[];let k=pk;while(parents.has(k)){const [x,y]=k.split(',').map(Number);out.unshift({x,y});k=parents.get(k);}return out;}
      for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){const x=p.x+dx,y=p.y+dy,k=x+','+y;if(isBlocked(x,y))continue;const cost=p.cost+(content.roadAt(x,y)?1:x>=57&&x<62?16:4);if(cost>=(distance.get(k)??Infinity))continue;distance.set(k,cost);parents.set(k,pk);push({x,y,cost});}
    }return null;
  }
  function entrances(o){const {w,h}=footprint(o.type,o.r);return [{x:o.x,y:o.y+h},{x:o.x+w,y:o.y},{x:o.x-1,y:o.y},{x:o.x,y:o.y-1}];}
  function placementReason(s,type,x,y,r=0,ignore=null,checkAccess=true){
    const d=catalog[type];if(!d)return 'Unknown item';
    const size=footprint(type,r),box={x,y,...size};
    if(overlaps(box,{x:-7,y:0,w:4,h:4}))return 'Leave the Story Stones as a shared garden';
    for(let dx=0;dx<size.w;dx++)for(let dy=0;dy<size.h;dy++)if(!buildable(s,x+dx,y+dy))return 'Keep the footprint on unlocked land; clear a parcel from the Journal';
    if(forest.some(t=>treePresent(s,t)&&overlaps(box,{x:Math.floor(t.x),y:Math.floor(t.z),w:1,h:1})))return 'Review to clear this tree first';
    if(s.objects.some(o=>o.id!==ignore&&((o.type==='moat'&&type!=='drawbridge'&&type!=='moat')||(type==='moat'&&o.type!=='drawbridge'&&o.type!=='moat'))&&overlaps(box,{...o,...footprint(o.type,o.r)})))return 'Use a drawbridge to cross a moat';
    if(sources.some(p=>overlaps(box,{...p,w:1,h:1})))return 'Leave the wood piles reachable';
    if(s.objects.some(o=>o.id!==ignore&&catalog[o.type].layer===d.layer&&overlaps(box,{...o,...footprint(o.type,o.r)})))return d.layer==='surface'?'A ground tile is already here':'Another object is in the way';
    // A garden bed and a building never share ground.
    if(type==='plot'&&s.objects.some(o=>o.id!==ignore&&catalog[o.type].layer==='solid'&&overlaps(box,{...o,...footprint(o.type,o.r)})))return 'Plant around buildings, not under them';
    if(d.layer==='solid'&&s.objects.some(o=>o.id!==ignore&&o.type==='plot'&&overlaps(box,{...o,w:1,h:1})))return 'Leave your garden bed clear';
    if(checkAccess&&(d.layer==='solid'||d.layer==='water')){
      const e=s.explorer||{x:6,y:7};if(overlaps(box,{x:Math.round(e.x),y:Math.round(e.y),w:1,h:1}))return 'Your explorer is standing here';
      const next={...s,objects:[...s.objects.filter(o=>o.id!==ignore),{id:'preview',type,x,y,r}]};
      for(const o of next.objects.filter(o=>catalog[o.type].action&&catalog[o.type].layer==='solid')){
        if(!entrances(o).some(p=>route(next,e,p)!==null))return 'Leave a walking route to each activity';
      }
    }return '';
  }
  const goals=[
    {id:'trail',name:'A little trail',text:'Place 5 stone paths or deck tiles.',target:5,progress:s=>s.objects.filter(o=>['path','deck'].includes(o.type)).length,reward:15},
    {id:'border',name:'A welcoming boundary',text:'Build 4 fences and leave a gate for visitors.',target:5,progress:s=>Math.min(4,s.objects.filter(o=>o.type==='fence').length)+Math.min(1,s.objects.filter(o=>o.type==='gate').length),reward:20},
    {id:'shelter',name:'Room to grow',text:'Upgrade your shelter to a Cabin Tent.',target:1,progress:s=>s.objects.some(o=>o.type==='cabin')?1:0,reward:25}
  ];
  function buildable(s,x,y){return inside(x,y)||content.zones.some(z=>z.need===0&&content.inZone(z,x,y))||(s.land||[]).some(id=>{const z=content.zones.find(z=>z.id===id);return z&&content.inZone(z,x,y);});}
  function unlockReason(s,type){const d=catalog[type];if(type==='depot'&&!s.inventory.depot)return 'Earn two stars at High Pass';if(d?.kitOnly&&!((s.inventory?.[type]||0)>0))return 'Restore this realm to earn its keepsake';return (s.mastered||0)<(d?.need||0)?'Complete '+d.need+' Realm Challenges to unlock this blueprint':'';}
  function syncProgress(save,mastered,tester=false){let s=migrateSave(save);if(!s)return save;s=clone(s);s.mastered=Math.max(s.mastered,Math.min(13,Math.max(0,Math.floor(mastered||0))));s=grantKits(s);for(const z of content.zones)if(z.need===0&&!s.land.includes(z.id))s.land.push(z.id);if(tester&&s.qaProvision!==2){s=provision(s);s.qaProvision=2;}if(tester)for(const z of content.zones)if(!s.land.includes(z.id))s.land.push(z.id);return s;}
  /* Each restored family's signature build arrives once as a ready-to-place kit (retroactive for earlier milestones). */
  function grantKits(save){const s=save,given=s.kitsGranted||(s.kitsGranted=[]);s.arrivals=s.arrivals||[];
    if(!s.orchardKit){s.orchardKit=1;for(const [type,count] of [['fruittree',1],['critterhome',1]]){s.inventory[type]=Math.min(10000,(s.inventory[type]||0)+count);s.arrivals.push({kind:'kit',type,count,milestone:0});}}
    if(!s.gardenKit){s.gardenKit=1;for(const [type,count] of [['plot',12],['deck',6]]){s.inventory[type]=Math.min(10000,(s.inventory[type]||0)+count);s.arrivals.push({kind:'kit',type,count,milestone:0});}}
    for(let n=1;n<=s.mastered;n++){if(given.includes(n))continue;given.push(n);for(const [type,count] of Object.entries(content.kits[n]||{})){if(!catalog[type])continue;s.inventory[type]=Math.min(10000,(s.inventory[type]||0)+count);s.arrivals.push({kind:'kit',type,count,milestone:n});}}
    s.arrivals=s.arrivals.slice(-60);return s;}
  /* A keepsake finds its own place in the trophy garden around the Story Stones; if no spot is free it waits in the backpack. */
  function autoPlace(save,type,preferred=0){if(!validSave(save)||!((save.inventory[type]||0)>0))return {save,placed:null};
    const spots=content.trophySpots,order=[...spots.slice(preferred),...spots.slice(0,preferred)];
    for(const [x,y] of order){const r=command(save,{kind:'place',type,x,y});if(r.ok){const s=r.save;s.arrivals=[...(s.arrivals||[]),{kind:'keepsake',type,x,y}].slice(-60);return {save:s,placed:{x,y}};}}
    const s=clone(save);s.arrivals=[...(s.arrivals||[]),{kind:'keepsake',type}].slice(-60);return {save:s,placed:null};}
  function provision(save){const s=clone(save);s.mastered=13;s.gems=Math.max(s.gems,99999);s.wood=Math.max(s.wood,9999);s.stone=Math.max(s.stone,9999);s.fish=Math.max(s.fish,99);s.casts=3;s.tools=['rod'];s.land=content.zones.map(z=>z.id);for(const [k,d] of Object.entries(catalog))if(k!=='depot')s.inventory[k]=Math.max(s.inventory[k]||0,d.w*d.h===1?200:5);return s;}
  function command(save,cmd,context={}){
    if(!validSave(save))return {ok:false,message:'This camp needs recovery. Open Camp help; your save has been kept.'};
    if(cmd.revision!==undefined&&cmd.revision!==save.revision)return {ok:false,message:'The camp changed. Please select the item again.'};
    const s=clone(migrateSave(save));let message='',reviewEvent=null,o=s.objects.find(o=>o.id===cmd.id),d=catalog[cmd.type];
    if(['place','move','upgrade'].includes(cmd.kind)){
      const type=cmd.kind==='upgrade'&&o?catalog[o.type].next:cmd.kind==='move'&&o?o.type:cmd.type;
      d=catalog[type];if(!d||((cmd.kind==='move'||cmd.kind==='upgrade')&&!o))return {ok:false,message:'Select an available object'};
      if(cmd.kind!=='move'&&!((s.inventory[type]||0)>0)&&unlockReason(s,type))return {ok:false,message:unlockReason(s,type)};
      if(s.order){
        const bed=s.order,margin=type==='plot'?1:0;
        const area={x:bed.x-margin,y:bed.y-margin,w:bed.cols+2*margin,h:bed.rows+2*margin};
        if(overlaps(area,{x:cmd.x,y:cmd.y,...footprint(type,cmd.r||0)})||o?.type==='plot'&&overlaps(area,{...o,w:1,h:1}))
          return {ok:false,message:'Finish your garden order first or choose another spot.'};
        const reserved=(bed.rows-orderRows(s))*bed.cols;
        if(!o&&s.objects.length+reserved>=MAX_OBJECTS)return {ok:false,message:'The remaining space is saved for your garden.'};
        if(type==='plot'&&!o&&s.inventory.plot<=reserved)return {ok:false,message:'These seeds are saved for your garden.'};
      }
      if(cmd.kind!=='move'&&s.construction)return {ok:false,message:'Finish the current building first'};
      const r=d.rotate?((Math.trunc(Number(cmd.r)||0)%4)+4)%4:0;
      const reason=placementReason(s,type,cmd.x,cmd.y,r,o&&o.id);if(reason)return {ok:false,message:reason};
      if(cmd.kind!=='move'){
        if((s.inventory[type]||0)>0)s.inventory[type]--;
        else {if(s.gems<d.price||s.wood<d.wood||s.stone<(d.stone||0))return {ok:false,message:`Needs ${d.price} gems and ${d.wood} wood and ${d.stone||0} stone. Practice earns gems; explore for wood.`};s.gems-=d.price;s.wood-=d.wood;s.stone-=d.stone||0;}
      }
      if(o){o.type=type;o.x=cmd.x;o.y=cmd.y;o.r=r;}else {let id;do{id=`o${s.nextId++}`;}while(s.objects.some(o=>o.id===id));s.objects.push({id,type,x:cmd.x,y:cmd.y,r});}
      if(cmd.kind!=='move'&&d.w*d.h>=4){const built=o||s.objects[s.objects.length-1];s.construction={objectId:built.id};}
      message=cmd.kind==='upgrade'?`${d.name} built!`:`${d.name} placed`;
    }else if(cmd.kind==='store'){
      if(!o)return {ok:false,message:'Select an object first'};
      if(s.order&&o.type==='plot'&&overlaps({...s.order,w:s.order.cols,h:s.order.rows},{...o,w:1,h:1}))return {ok:false,message:'Finish counting this order before storing its plots.'};
      if(s.construction?.objectId===o.id)s.construction=null;
      s.objects=s.objects.filter(i=>i.id!==o.id);s.inventory[o.type]=(s.inventory[o.type]||0)+1;message=`${catalog[o.type].name} is in your backpack`;
    }else if(cmd.kind==='unload'){
      if(!s.delivery||!o||o.type!=='depot'||o.id===s.construction?.objectId)return {ok:false,message:'Finish the depot and wait for a delivery.'};
      const load=depotLoad(s);s.delivery=false;s.wood+=load.wood;s.stone+=load.stone;
      message=`Pip delivered ${load.wood} wood and ${load.stone} stone!`;
    }else if(cmd.kind==='mill-wheel'){
      if(!s.millEarned||!['cedar','tide'].includes(cmd.style))return {ok:false,message:'Restore Splitwheel Mill to earn this wheel.'};
      if(s.millStyle===cmd.style)return {ok:false,message:'That wheel is already turning.'};
      s.millStyle=cmd.style;
      message='The second wheel is turning! Millie can now cut '+millPlanks(s)+' planks per order.';
    }else if(cmd.kind==='light-trail'){
      if(!s.lanternEarned||typeof cmd.site!=='string'||!Object.hasOwn(content.lanternSites,cmd.site))return {ok:false,message:'Help Sensei restore the courtyard first.'};
      if(s.lanternSite===cmd.site)return {ok:false,message:'Your lights are already here.'};
      s.lanternSite=cmd.site;
      message='Four lanterns now light '+content.lanternSites[cmd.site].name+'!';
    }else if(cmd.kind==='gather'){
      if(!sources[cmd.source]||s.harvested.includes(cmd.source))return {ok:false,message:'All gathered here. A learning round brings more fallen wood.'};
      s.harvested.push(cmd.source);s.wood+=3;message='+3 wood! Nothing was cut down.';
    }else if(cmd.kind==='finish-build'){
      if(!s.construction)return {ok:false,message:'Nothing to assemble'};s.construction=null;message='Built together. Make yourself at home!';
    }else if(cmd.kind==='paint'){
      if(!o)return {ok:false,message:'Select an object'};o.color=Number.isInteger(cmd.color)&&cmd.color>=0&&cmd.color<5?cmd.color:((o.color||0)+1)%5;message='A new colour, just for your camp.';
    }else if(cmd.kind==='refill'){
      if(!context.tester)return {ok:false,message:'Tester supplies are only for Summit Tester'};Object.assign(s,provision(s));message='Tester supplies refilled: gems, wood, stone, fish, rod, and building kit.';
    }else if(cmd.kind==='buy'){
      const offer=content.offers[cmd.offer];if(!offer)return {ok:false,message:'Choose a store item'};
      if(Math.hypot(s.explorer.x-26,s.explorer.y-4)>2)return {ok:false,message:'Visit the supply store across the bridge'};
      if(s.mastered<(offer.need||0))return {ok:false,message:'Complete '+offer.need+' Realm Challenges first'};
      if(offer.tool&&s.tools.includes(offer.tool))return {ok:false,message:'You already own a fishing rod'};
      if(s.gems<(offer.price||0)||s.wood<(offer.woodCost||0)||s.fish<(offer.fishCost||0))return {ok:false,message:'Not enough supplies for that trade'};
      s.gems+=(offer.gems||0)-(offer.price||0);s.wood+=(offer.wood||0)-(offer.woodCost||0);s.stone+=offer.stone||0;s.fish-=offer.fishCost||0;if(offer.tool)s.tools.push(offer.tool);message=offer.name+' added to your supplies.';
    }else if(cmd.kind==='start-activity'){
      if(s.challenge)return {ok:false,message:'Finish or leave your current review first'};
      const kind=cmd.activity,target=cmd.target;
      if(kind==='fish'){if(!s.tools.includes('rod'))return {ok:false,message:'Buy a fishing rod at the supply store'};if(s.casts<1)return {ok:false,message:'A learning adventure brings three more fishing trips'};if(Math.hypot(s.explorer.x-14,s.explorer.y-8)>2)return {ok:false,message:'Walk to the fishing dock first'};}
      else if(kind==='stone'){if(s.mastered<3)return {ok:false,message:'Restore 3 realms to open the river stone bar'};if(s.casts<1)return {ok:false,message:'A learning adventure brings three more river trips'};if(Math.hypot(s.explorer.x-14,s.explorer.y-8)>2)return {ok:false,message:'Walk to the river first'};}
      else if(kind==='bake'){if(!near(s.explorer,'bakery'))return {ok:false,message:'Visit Bram at the bakery'};if((s.bakes??1)<1)return {ok:false,message:'Bram bakes again after your next learning adventure'};}
      else if(kind==='mill'){if(!near(s.explorer,'mill'))return {ok:false,message:'Visit Millie at the watermill'};if((s.mills??1)<1)return {ok:false,message:'The wheel turns again after your next learning adventure'};}
      else if(kind==='order'){if(Math.hypot(s.explorer.x-26,s.explorer.y-4)>2)return {ok:false,message:'Visit Mara’s store across the bridge'};if((s.orders??2)<1)return {ok:false,message:'Mara has more orders after your next learning adventure'};}
      else if(kind==='tree'){const t=forest.find(t=>treeKey(t)===target);if(!t||!treePresent(s,t))return {ok:false,message:'That tree is already cleared'};if(Math.hypot(s.explorer.x-Math.floor(t.x),s.explorer.y-Math.floor(t.z))>2)return {ok:false,message:'Walk beside the tree first'};}
      else if(kind==='land'){const z=content.zones.find(z=>z.id===target);if(!z||s.land.includes(target))return {ok:false,message:'This parcel is already open'};if(s.mastered<z.need)return {ok:false,message:'Complete '+z.need+' Realm Challenges to open '+z.name};if(Math.hypot(s.explorer.x-z.x,s.explorer.y-z.y)>3)return {ok:false,message:'Walk to the parcel marker first'};}
      else return {ok:false,message:'Choose a woodland activity'};
      // An order is one fact as equal groups; Mara prefers crates that are neither empty nor missing.
      if(SINGLE.includes(kind)&&Array.isArray(cmd.questions)&&cmd.questions.length)cmd={...cmd,questions:[cmd.questions.find(q=>q&&q.a>0&&q.b>0)||cmd.questions[0]]};
      if(!Array.isArray(cmd.questions)||!(SINGLE.includes(kind)?[1]:[2,3]).includes(cmd.questions.length)||cmd.questions.some(q=>!Number.isInteger(q.a)||!Number.isInteger(q.b)||q.a<0||q.a>12||q.b<0||q.b>12))return {ok:false,message:'Review questions are unavailable'};
      s.challenge={kind,target:target||null,questions:cmd.questions.map(q=>kind==='mill'?fairShare({a:q.a,b:q.b}):{a:q.a,b:q.b}),index:0,retry:false,feedback:false};message=kind==='order'?'One order for Mara, at your pace. Mistakes are for learning.':kind==='bake'?'One baking order for Bram. Take your time.':kind==='mill'?'Share the logs fairly. Take your time.':(cmd.questions.length===2?'Two':'Three')+' review facts, at your pace. Mistakes are for learning.';
    }else if(cmd.kind==='solve-pattern'){
      const p=patterns(s).find(p=>p.key===cmd.key);if(!p||!mathable(p))return {ok:false,message:'That bed has changed. Build it again to count it.'};
      if(String(cmd.answer).trim()===''||!Number.isFinite(Number(cmd.answer)))return {ok:false,message:'Enter an answer'};
      const correct=Number(cmd.answer)===p.count;reviewEvent={a:p.rows,b:p.cols,correct,firstTry:s.patternTry!==p.key,activity:'array',modeled:true};
      if(!correct){s.patternTry=p.key;message=`Count it by rows: ${p.rows} rows of ${p.cols}. Try again.`;}
      else{s.patternTry=null;s.solved=[...(s.solved||[]).filter(k=>k!==p.key),p.key].slice(-60);if(p.type==='plot'&&Number.isInteger(cmd.day)){s.beds={...(s.beds||{}),[p.key]:cmd.day};if(s.pickedBeds)delete s.pickedBeds[p.key];}const fact=`${p.type}:${Math.min(p.rows,p.cols)}x${Math.max(p.rows,p.cols)}`;
        message=`${p.rows} × ${p.cols} = ${p.count}!`;if(!(s.factsBuilt||[]).includes(fact)){s.factsBuilt=[...(s.factsBuilt||[]),fact].slice(-200);s.gems+=3;message+=' A new fact for your camp · +3 gems';}}
    }else if(cmd.kind==='pack-bed'){
      const p=patterns(s).find(p=>p.key===cmd.key&&p.type==='plot'&&s.solved?.includes(p.key));
      if(!p||!Number.isInteger(cmd.day)||s.pickedBeds?.[p.key]!==cmd.day)return {ok:false,message:'Harvest this bed before packing it.'};
      if(s.order&&p.x===s.order.x&&p.y===s.order.y)return {ok:false,message:'Deliver this garden before packing it.'};
      if((s.inventory.plot||0)+p.count>10000)return {ok:false,message:'Make room in your backpack first.'};
      s.objects=s.objects.filter(o=>o.type!=='plot'||o.x<p.x||o.x>=p.x+p.cols||o.y<p.y||o.y>=p.y+p.rows);
      s.inventory.plot=(s.inventory.plot||0)+p.count;
      s.solved=s.solved.filter(key=>key!==p.key);delete s.pickedBeds[p.key];if(s.beds)delete s.beds[p.key];
      message=`${p.count} seed plots packed. Your fact stays in the album.`;
    }else if(cmd.kind==='harvest'){
      // Gather whatever is ready: one bed, one tree or hive, or everything at once.
      if(!Number.isInteger(cmd.day))return {ok:false,message:'Harvest needs today’s date'};const r=ready(s,cmd.day);let gems=0,beds=0,picks=0;
      for(const p of r.beds){if(cmd.key&&cmd.key!==p.key)continue;gems+=bedYield(p);beds++;s.pickedBeds={...(s.pickedBeds||{}),[p.key]:cmd.day};s.beds={...(s.beds||{}),[p.key]:cmd.day};}
      for(const o of r.daily){if(cmd.key&&cmd.key!==o.id)continue;gems+=catalog[o.type].daily;picks++;s.collected={...(s.collected||{}),[o.id]:cmd.day};}
      if(!beds&&!picks)return {ok:false,message:cmd.key?'Not ready yet. Come back tomorrow.':'Nothing is ready yet. Come back tomorrow.'};
      const one=r.daily.filter(o=>!cmd.key||cmd.key===o.id);const what=picks===1?`your ${catalog[one[0].type].name.toLowerCase()}`:`${picks} trees and hives`;
      s.gems+=gems;message=`Harvest! +${gems} gems`+(beds?` from ${beds} garden bed${beds>1?'s':''}`:'')+(picks?`${beds?' and':' from'} ${what}`:'')+'. More by tomorrow.';
    }else if(cmd.kind==='seen-today'){if(!Number.isInteger(cmd.day))return {ok:false,message:'Missing day'};s.todaySeen=cmd.day;message='Have a lovely day at camp.';
    }else if(cmd.kind==='order-start'){
      // Begin a guardian's order: choose its place and make sure there are enough seed plots (a gift, once per order).
      const f=cmd.family,each=cmd.each;if(!Number.isInteger(f)||f<2||f>12||!Number.isInteger(each)||each<2||each>12||typeof cmd.day!=='string'||cmd.day.length>12)return {ok:false,message:'Choose a guardian order'};
      const key=`${cmd.day}:${f}:${each}`;
      if(s.order&&s.order.key!==key)return {ok:false,message:'Finish the garden you started first.'};
      if(s.order?.key!==key){const spot=orderSpot(s,f,each,cmd.home===true,cmd.side);if(!spot)return {ok:false,message:'There is no room for this bed yet. Clear some space in Willow Fields.'};
        s.order={key,x:spot.x,y:spot.y,rows:f,cols:each,first:cmd.home===true};s.inventory.plot=Math.max(s.inventory.plot||0,f*each);}
      message=`${f} rows of ${each}: plant one row at a time.`;
    }else if(cmd.kind==='order-row'){
      const o=s.order;if(!o)return {ok:false,message:'Start a guardian order first'};const n=orderRows(s);if(n>=o.rows)return {ok:false,message:'Every row is planted. Count your bed!'};
      const y=o.y+n;for(let i=0;i<o.cols;i++){const x=o.x+i;if(s.objects.some(p=>p.type==='plot'&&p.x===x&&p.y===y))continue;
        const reason=placementReason(s,'plot',x,y,0);if(reason)return {ok:false,message:reason};if(!((s.inventory.plot||0)>0))return {ok:false,message:'No seed plots left in your backpack.'};
        s.inventory.plot--;let id;do{id=`o${s.nextId++}`;}while(s.objects.some(p=>p.id===id));s.objects.push({id,type:'plot',x,y,r:0});}
      message=n+1===o.rows?`All ${o.rows} rows are planted. How many is that?`:`${n+1} row${n?'s':''} of ${o.cols} planted.`;
    }else if(cmd.kind==='claim-request'){
      const f=cmd.family,key=`${cmd.day}:${f}`;if(!Number.isInteger(f)||f<0||f>12||typeof cmd.day!=='string'||cmd.day.length>12)return {ok:false,message:'Choose a guardian request'};
      if((s.requestsDone||[]).includes(key))return {ok:false,message:'Already delivered today. Thank you!'};
      if(!requestMet(s,f,cmd.each))return {ok:false,message:request(f,cmd.each).text};
      if(s.order&&s.order.key.startsWith(key+':'))s.order=null;
      s.requestsDone=[...(s.requestsDone||[]),key].slice(-60);s.gems+=10;message='Delivered! +10 gems and a very happy guardian.';
    }else if(cmd.kind==='rename'){
      const name=String(cmd.name??'').replace(/\s+/g,' ').trim();if(!validName(name))return {ok:false,message:'Choose a name of up to 24 letters and spaces'};s.campName=name;message=`Welcome to ${name}!`;
    }else if(cmd.kind==='cancel-activity'){s.challenge=null;message='You can come back to this activity.';
    }else if(cmd.kind==='answer-activity'){
      const c=s.challenge;if(!c)return {ok:false,message:'Start a review activity first'};const q=c.questions[c.index],correct=Number(cmd.answer)===(c.kind==='mill'?q.b:q.a*q.b);
      if(String(cmd.answer).trim()===''||!Number.isFinite(Number(cmd.answer)))return {ok:false,message:'Enter an answer'};
      reviewEvent={...q,correct,firstTry:!c.retry,operation:c.kind==='mill'?'divide':'multiply',activity:c.kind,modeled:['bake','order'].includes(c.kind)&&q.a*q.b>0};if(!correct){c.retry=true;c.feedback=true;message='Let’s build the groups together. Try this one again.';}
      else{c.index++;c.retry=false;c.feedback=false;message='That’s it!';if(c.index===c.questions.length){if(c.kind==='fish'){s.fish++;s.casts--;message='Fish caught! Trade it for gems or stone in town.';}else if(c.kind==='stone'){s.stone+=6;s.casts--;message='+6 river stones for your walls and cottage.';}else if(c.kind==='bake'){s.gems+=6;s.bakes=0;message='Fresh buns! Bram pays 6 gems.';}else if(c.kind==='mill'){const planks=millPlanks(s);s.wood+=planks;s.mills=0;message='Fair shares! Millie gives you '+planks+' planks of wood.';}else if(c.kind==='order'){s.gems+=5;s.wood+=2;s.orders=Math.max(0,(s.orders??2)-1);message='Order packed! Mara pays 5 gems and 2 wood.';}else if(c.kind==='tree'){s.cleared.push(c.target);s.wood+=6;message='+6 wood. This tree is cleared.';}else{const z=content.zones.find(z=>z.id===c.target);s.land.push(c.target);const t=forest.find(t=>content.inZone(z,Math.floor(t.x),Math.floor(t.z))&&treePresent(s,t));if(t)s.cleared.push(treeKey(t));s.wood+=6;message=z.name+' is now buildable! +6 wood. Keep or clear its remaining trees.';}s.challenge=null;}}
    }else return {ok:false,message:'Unknown camp action'};
    if(s.objects.length>MAX_OBJECTS)return {ok:false,message:'Store an object before adding more to this camp'};
    for(const g of goals)if(!s.projects.includes(g.id)&&g.progress(s)>=g.target){s.projects.push(g.id);s.gems+=g.reward;message+=` ${g.name} complete · +${g.reward} gems!`;}
    s.revision++;return {ok:true,save:s,message,reviewEvent};
  }
  /* ---------- building with math (0.41) ---------- */
  // Complete rectangles built from one kind of tile: seed plots make arrays, deck boards make areas.
  const PATTERN_TYPES=['plot','deck'];
  function patterns(save){const out=[];for(const type of PATTERN_TYPES){const cells=new Set(save.objects.filter(o=>o.type===type).map(o=>o.x+','+o.y)),seen=new Set();
      for(const k of cells){if(seen.has(k))continue;const stack=[k],comp=[];seen.add(k);while(stack.length){const c=stack.pop();comp.push(c);const [x,y]=c.split(',').map(Number);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=(x+dx)+','+(y+dy);if(cells.has(n)&&!seen.has(n)){seen.add(n);stack.push(n);}}}
        const xs=comp.map(c=>+c.split(',')[0]),ys=comp.map(c=>+c.split(',')[1]),x=Math.min(...xs),y=Math.min(...ys),cols=Math.max(...xs)-x+1,rows=Math.max(...ys)-y+1;
        if(comp.length===rows*cols&&comp.length>=3)out.push({type,x,y,rows,cols,count:rows*cols,key:`${type}:${x},${y}:${rows}x${cols}`});}}
    return out;}
  const mathable=p=>p.rows>=2&&p.cols>=2&&p.rows<=12&&p.cols<=12;
  // Each guardian asks for something shaped by its own family.
  // A guardian's order names an exact array: f rows (equal groups) of `each`. Without `each` it is the older, looser request.
  function request(f,each){if(f>=2&&Number.isInteger(each)&&each>=2&&each<=12)return {family:f,each,text:`Could you plant a garden bed with ${f} rows of ${each}?`};return f===0?{family:0,text:'Could you build a deck for resting, at least 2 by 2?'}:f===1?{family:1,text:'Could you plant one long row of at least 3 seed plots?'}:{family:f,text:`Could you plant a garden bed with ${f} rows?`};}
  function requestMet(save,f,each){const ps=patterns(save);if(f>=2&&Number.isInteger(each)&&each>=2)return ps.some(p=>p.type==='plot'&&((p.rows===f&&p.cols===each)||(p.rows===each&&p.cols===f)));return f===0?ps.some(p=>p.type==='deck'&&p.rows>=2&&p.cols>=2):f===1?ps.some(p=>p.type==='plot'&&Math.min(p.rows,p.cols)===1&&p.count>=3):ps.some(p=>p.type==='plot'&&((p.rows===f&&p.cols>=2)||(p.cols===f&&p.rows>=2)));}
  /* ---------- guardian orders (0.53): the maths is built in the world, one equal group at a time ---------- */
  // A free place for a bed of rows × cols with a clear border, so it never joins another bed: Willow Fields first, then the home meadow.
  function fitOrder(save,rows,cols){
    if(requestMet(save,rows,cols))return cols;
    for(let n=cols;n>=2;n--)if(orderSpot(save,rows,n))return n;
    return null;
  }
  function orderSpot(save,rows,cols,home=false,side='west'){
    if(save.objects.length+rows*cols>MAX_OBJECTS)return null;
    const plots=new Set(save.objects.filter(o=>o.type==='plot').map(o=>o.x+','+o.y)),f=content.zones.find(z=>z.id==='fields');
    const field=f&&buildable(save,f.x,f.y)?[{x:f.x,y:f.y,w:f.w,h:f.h}]:[],meadow=[{x:0,y:0,w:COLS,h:ROWS}],areas=home?[...meadow,...field]:[...field,...meadow];
    // Prefer a spot one step in from the edge; use the edge itself only when the bed needs the room.
    for(const inset of [1,0])for(const a of areas)for(let y=a.y+inset;y+rows<=a.y+a.h-inset;y++)for(let x=a.x+inset;x+cols<=a.x+a.w-inset;x++){let ok=true;
      const start=side==='east'?2*a.x+a.w-x-cols:x;
      for(let dy=-1;dy<=rows&&ok;dy++)for(let dx=-1;dx<=cols&&ok;dx++){const cx=start+dx,cy=y+dy,inner=dx>=0&&dy>=0&&dx<cols&&dy<rows;if(plots.has(cx+','+cy)||(inner&&placementReason(save,'plot',cx,cy,0,null,false)))ok=false;}
      if(ok)return {x:start,y};}
    return null;}
  // Rows of the order planted so far, counted from the top; a row counts only when it is whole.
  function orderRows(save){const o=save.order;if(!o)return 0;const plots=new Set(save.objects.filter(p=>p.type==='plot').map(p=>p.x+','+p.y));let n=0;
    while(n<o.rows&&Array.from({length:o.cols},(_,i)=>plots.has((o.x+i)+','+(o.y+n))).every(Boolean))n++;return n;}
  /* ---------- come back tomorrow (0.44) ---------- */
  // A counted bed blooms the day it is counted and is ready to harvest from the next day on; trees and hives give once a day.
  const bedYield=p=>Math.max(2,Math.round(p.count/4));
  function ready(save,day){const counted=patterns(save).filter(p=>p.type==='plot'&&(save.solved||[]).includes(p.key));
    return {beds:counted.filter(p=>day-((save.beds||{})[p.key]??-1)>=1),daily:save.objects.filter(o=>catalog[o.type]?.daily&&((save.collected||{})[o.id]??-1)<day)};}
  function awardLearning(save,gems){if(!validSave(save))return save;const s=clone(migrateSave(save));s.gems+=Math.max(0,Math.floor(Number(gems)||0));if(s.depotStars)s.delivery=true;s.harvested=[];s.casts=3;s.orders=2;s.bakes=1;s.mills=1;s.wood+=2;if(s.mastered>=3)s.stone+=4;s.revision++;return s;}

  /* Timber Yard's rafts double the wood at two stars; its stone barge doubles the stone at three.
     Splitwheel's golden wheel cuts more planks once a second wheel is built. */
  function depotLoad(s){return {wood:s.raft>=2?8:4,stone:s.raft>=3?4:2};}
  function millPlanks(s){return s.millStyle?s.millGold?12:8:5;}
  function syncValley(save,yard,mill){if(!validSave(save))return save;return {...save,raft:yard>=2?yard:0,millGold:mill>=3};}
  function syncDepot(save,stars){
    if(stars<2||!validSave(save))return save;
    const s=clone(save);
    if(!s.objects.some(o=>o.type==='depot'))s.inventory.depot=1;
    if(!s.depotStars)s.delivery=true;
    s.depotStars=stars;
    return s;
  }
  function mount(host,options){
    const {getSave,setSave,profileId,avatar,onExit,onPractice}=options;
    let paused=true,recovery=null,loadTimer=0;
    let s=migrateSave(getSave())||getSave();if(validSave(s)){s={...s,visits:(s.visits||0)+1};setSave(s);}
    let pattern=null,requestTold=false;const skippedPatterns=new Set();const today=Number.isInteger(options.today)?options.today:null;
    let disposed=false,mode='explore',panel=s.openingIntro?'welcome':null,selected=null,preview=null,undo=null,undoStack=[],pendingActivity=null;
    if(!s.openingIntro&&today!==null&&s.todaySeen!==today&&validSave(s))panel='today';
    let trip=[];const wornThisVisit=new Set();let explorer={...(s.explorer||{x:6,y:7})},pet={x:explorer.x+.6,y:explorer.y+.5},walking=[],onArrive=null,activity='',activityUntil=0,seated=null;
    let camera={x:0,y:0,zoom:1,...s.camera},width=0,height=0,raf=0,last=0,dirty=true,pointers=new Map(),gesture=null;
    const abort=new AbortController(),signal=abort.signal;let scene=null,petTrail=[],heading=0,building=null,category='all',selectedGuardian=null;const guardians=options.guardians||[];const metrics={frames:0,total:0,worst:0};
    const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const ico={explore:'⌖',build:'⚒',bag:'▣',journal:'☷',home:'⌂',back:'‹',rotate:'↻',undo:'↶'};
    try{
    host.innerHTML=`<div class="cv2-shell"><canvas class="cv2-world" role="img" aria-label="Your living camp. Use the camp object list for accessible building."></canvas><div class="cv2-top"><header class="cv2-header"><button data-action="adventure" aria-label="Back to Adventure">‹</button><img class="cv2-profile-portrait" src="${esc(avatar)}" alt="Your selected explorer"><div class="cv2-brand"><small>YOUR WOODLAND HOME</small><h1>${esc(s.campName||'Willowbrook Camp')}</h1></div><button class="cv2-help" data-action="help" aria-label="Camp help">?</button><div class="cv2-purse" aria-label="Camp supplies"></div></header><div class="cv2-recovery-banner" role="status"></div></div><div class="cv2-play-space"><div class="cv2-camera"><button data-action="zoom-in" aria-label="Zoom in">+</button><button data-action="zoom-out" aria-label="Zoom out">−</button><button data-action="home" aria-label="Center camp">⌂</button><button data-action="orbit-left" aria-label="Rotate camera left">↶</button><button data-action="orbit-right" aria-label="Rotate camera right">↷</button></div><div class="cv2-world-notes"><div class="cv2-land-legend" aria-label="Land grid key"><span>Open land</span><span>Future land</span></div><div class="cv2-hint"></div><div class="cv2-announcement" role="status" aria-live="polite"></div></div><div class="cv2-overlay"></div></div><nav class="cv2-dock" aria-label="Camp tools">${[['explore','Explore'],['build','Build'],['bag','Backpack'],['journal','Journal']].map(([k,n])=>`<button data-action="${k}"><span aria-hidden="true">${ico[k]}</span>${n}</button>`).join('')}</nav></div>`;
    const canvas=host.querySelector('canvas'),overlay=host.querySelector('.cv2-overlay');host.classList.add('cv2-three');canvas.setAttribute('aria-label','3D woodland camp. Tap to walk, drag to pan. Backpack offers accessible object controls.');
    const motionQuery=root.matchMedia?.('(prefers-reduced-motion: reduce)');
    const calm=()=>s.calm||options.reducedMotion()||motionQuery?.matches;
    function point(x,y,z=0){return scene?scene.project(x,y,z):{x:width/2,y:height*.45};}
    function cell(px,py){return scene?scene.cell(px,py):{x:-99,y:-99};}
    function tell(text){host.querySelector('.cv2-announcement').textContent=text;}
    function recoveryMarkup(){return '<section class="cv2-card cv2-tray" aria-label="Camp help"><h2>'+ (recovery?'Let’s reopen your woodland':'Camp help')+'</h2><p>Restarting the view keeps your buildings, supplies and learning progress. Low power uses fewer graphics resources.</p><div class="cv2-recovery-actions"><button data-action="restart">Restart camp</button><button data-action="restart-low">Restart in low power</button><button data-action="reload">Reload app</button><button data-action="bag">Use Backpack controls</button><button data-action="adventure">Back to adventure</button><button data-action="close">Close help</button></div>'+ (recovery?'<details><summary>Technical details</summary><pre>'+esc(JSON.stringify(recovery,null,2))+'</pre></details>':'')+'</section>';}
    function recoveryBanner(){const el=host.querySelector('.cv2-recovery-banner');el.innerHTML=recovery?'<span>'+ (recovery.code==='loading-timeout'?'The woodland took too long to open.':recovery.code==='context-lost'?'The graphics view paused.':'3D is unavailable right now.')+'</span><button data-action="help">Fix camp</button>':'';}
    function fail(code,error){if(disposed)return;clearTimeout(loadTimer);cancelAnimationFrame(raf);raf=0;paused=true;walking=[];onArrive=null;building=null;pointers.clear();gesture=null;recovery={code,detail:String(error?.message||error||code).slice(0,300),time:new Date().toISOString(),quality:s.quality,objects:s.objects.length};options.onDiagnostic?.(recovery);if(code!=='context-lost'){const old=scene;scene=null;try{old?.dispose();}catch{}}host.classList.add('cv2-no-webgl');canvas.setAttribute('aria-label','Camp graphics paused. Use Camp help to restart, or use Backpack controls.');if(!['welcome','order','first-done','pattern'].includes(panel))panel='bag';recoveryBanner();ui();tell('Your saved camp is safe. Open Fix camp to restart the graphics.');}
    function commit(next){if(disposed||options.currentProfileId()!==profileId)return false;s=next;setSave(next);dirty=true;return true;}
    function persistView(){if(disposed)return;if(!validCamera(camera))camera={...s.camera};commit({...s,camera:{...camera},explorer:{x:Math.round(explorer.x),y:Math.round(explorer.y)}});}
    function act(cmd){explorer={x:Math.round(explorer.x),y:Math.round(explorer.y)};persistView();const before=clone(s),r=command(s,{...cmd,revision:s.revision},{tester:options.tester});if(!r.ok){tell(r.message);return false;}if(!commit(r.save))return false;if(cmd.kind==='finish-build'){if(undoStack.length)undoStack[undoStack.length-1].revision=s.revision;}else if(['place','move','upgrade','store','paint','pack-bed'].includes(cmd.kind)){undoStack.push({before,revision:s.revision});undoStack=undoStack.slice(-12);}else undoStack=[];undo=undoStack[undoStack.length-1]||null;preview=null;selected=null;walking=[];onArrive=null;seated=null;building=null;activity='';if(r.reviewEvent)options.onReview?.(r.reviewEvent);
      if(['place','move','paint','upgrade','order-row','claim-request','harvest','light-trail','mill-wheel'].includes(cmd.kind))options.onBuild?.();
      if(cmd.kind==='claim-request'&&options.request?.first)options.onGardenDelivered?.();
      if(['place','upgrade'].includes(cmd.kind)){const f=footprint(s.objects.find(o=>o.x===cmd.x&&o.y===cmd.y)?.type||cmd.type||'path',cmd.r||0);scene?.celebrate?.(cmd.x+f.w/2,cmd.y+f.h/2);options.onSound?.('build');}
      else if((cmd.kind==='solve-pattern'&&r.reviewEvent?.correct)||cmd.kind==='claim-request')options.onSound?.('fact');
      else if(cmd.kind==='answer-activity'&&r.reviewEvent?.correct&&!s.challenge)options.onSound?.('coin');
      tell(r.message);ui();return true;}
    function focusedPanel(){return !!panel;}
    function thumb(type){let picture;try{picture=!paused&&scene?.thumbnail(type);}catch(error){options.onDiagnostic?.({code:'thumbnail',detail:String(error.message||error).slice(0,300)});}if(picture)return '<img class="cv2-thumb model-preview" src="'+picture+'" alt="" aria-hidden="true">';const icons={tent:'⛺',canvas:'⛺',cabin:'⌂',fire:'♨',bench:'▰',lantern:'✧',path:'▱',deck:'▤',pine:'♠',feeder:'⌂',fence:'╫',gate:'⊓'};return '<span class="cv2-thumb modeled '+type+'" aria-hidden="true">'+(icons[type]||'⌂')+'</span>';}
    function choose(type,id=null,upgrade=false){if(width<600)camera.zoom=Math.max(1.4,camera.zoom);const o=s.objects.find(o=>o.id===id);mode='build';panel=null;selected=id;walking=[];onArrive=null;seated=null;explorer={x:Math.round(explorer.x),y:Math.round(explorer.y)};persistView();const center=scene?.cell(width*.5,height*.36),near={x:explorer.x-2,y:explorer.y-2},start=center&&buildable(s,center.x,center.y)?center:buildable(s,near.x,near.y)?near:{x:Math.min(COLS-3,Math.max(0,near.x)),y:Math.min(ROWS-3,Math.max(0,near.y))};preview={type,id,upgrade,x:o?o.x:start.x,y:o?o.y:start.y,r:o?o.r:0,brush:!id&&!!catalog[type].connect};scene?.focus(preview.x+1,preview.y+1,camera,true);ui();dirty=true;}
    function ui(){
      host.classList.toggle('cv2-calm',calm());
      // The land key only matters while building or viewing land; exploring keeps the world clear.
      host.classList.toggle('cv2-show-land',!!building||panel==='build'||panel==='land'||panel==='upgrades');
      const title=host.querySelector('.cv2-brand h1');if(title)title.textContent=s.campName||'Willowbrook Camp';
      const status=host.querySelector('.cv2-brand small');if(status){const h=homeStatus();status.textContent=h.text;status.title=h.text;}
      const sky=host.querySelector('.cv2-sky');if(sky){sky.textContent=s.night?'☀':'☾';sky.setAttribute('aria-pressed',String(!!s.night));sky.setAttribute('aria-label',s.night?'Switch to the morning sky':'Switch to the moonlit sky');}
      host.querySelector('.cv2-purse').innerHTML=`<strong>💎 ${s.gems}</strong><small>Wood ${s.wood} · Stone ${s.stone} · Fish ${s.fish}</small>`;
      host.classList.toggle('cv2-mode-build',mode==='build'||!!preview);
      host.querySelectorAll('.cv2-dock button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.action===(panel||mode))));
      host.querySelector('.cv2-hint').textContent=preview?(preview.brush?'Build brush · tap squares to place · drag to pan':'Tap ground to preview. Confirm when it fits.'):(s.visits||0)>3?'':mode==='explore'?'Tap to walk · drag to pan · pinch to zoom':'Tap an object to edit, or choose something to build';
      let html='';
      if(panel==='help')html=recoveryMarkup();
      else if(s.challenge){const c=s.challenge,q=c.questions[c.index];html='<section class="cv2-card cv2-review" aria-label="Woodland review"><small>'+({fish:'FISHING',stone:'RIVER STONES',tree:'TREE CLEARING',land:'NEW LAND',order:'MARA’S ORDER',bake:'HONEYCRUST BAKERY',mill:'WILLOW WATERMILL'}[c.kind])+' · '+c.index+'/'+c.questions.length+' complete · No timer</small>'+(['order','bake','mill'].includes(c.kind)?jobPrompt(c.kind,q):'<h2>'+q.a+' × '+q.b+' = ?</h2>')+'<label for="camp-review-answer">Your answer</label><div class="cv2-review-entry"><input id="camp-review-answer" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="Review answer"><button class="primary" data-action="answer-review">Check answer</button></div>'+ (c.feedback?'<p>Let’s see the groups. Your completed steps are safe.</p>'+root.MathVisuals.render(q.a,q.b):(c.kind==='order'?'<p>Mara pays 5 gems and 2 wood. Take the time you need.</p>':c.kind==='bake'?'<p>Bram pays 6 gems. Take the time you need.</p>':c.kind==='mill'?'<p>Millie gives '+(millPlanks(s))+' wood. Take the time you need.</p>':'<p>Two review facts earn useful supplies. Take the time you need.</p>'))+'<button data-action="leave-review">Leave activity</button></section>';}
      else if(panel==='lanterns')html=lanternPanel();
      else if(panel==='depot')html=`<section class="cv2-card cv2-tray"><div class="cv2-tray-title"><div><small>HIGH PASS · ${s.depotStars===3?'GOLDEN ROOF':'SUPPLY ROUTE'}</small><h2>Pip’s deliveries</h2></div><button data-action="close" aria-label="Close depot">×</button></div>
        <p>${s.delivery?'A sled has arrived from the pass!':'Finish a learning adventure or a patrol to bring another sled.'} Room for one delivery at a time.</p>
        <div class="cv2-actions">${s.delivery?'<button class="primary" data-action="unload">Unload '+depotLoad(s).wood+' wood + '+depotLoad(s).stone+' stone</button>':''}${options.onPass?'<button data-action="pass">Visit High Pass ↑</button>':''}</div></section>`;
      else if(panel==='land')html=guide.land(s,content);
      else if(panel==='upgrades')html=guide.upgrades(s,catalog,thumb,unlockReason,options.goalMarkup?.()||'');
      else if(panel==='welcome')html=options.request?.first?firstWelcome():guide.welcome(s);
      else if(panel==='order')html=orderMarkup();
      else if(panel==='first-done')html=firstDoneMarkup();
      else if(!beaconView&&!panel&&!preview&&!selected&&!pendingActivity&&(s.arrivals||[]).some(a=>catalog[a.type]))html=arrivalsMarkup();
      else if(panel==='pattern')html=patternMarkup()||(panel=null,'');
      else if(panel==='today')html=todayMarkup();
      else if(panel==='postcard')html=postcardMarkup();
      else if(panel==='travel')html=`<section class="cv2-card cv2-tray" aria-label="Where to?"><div class="cv2-tray-title"><div><small>THE CAMP SIGNPOST</small><h2>Where to?</h2></div><button data-action="close" aria-label="Close">×</button></div><div class="cv2-object-list">${content.locations.map(p=>`<button data-location="${p.id}">${esc(p.name)}<small>Hop straight there</small></button>`).join('')}</div></section>`;
      else if(preview?.brush){const d=catalog[preview.type],reason=placementReason(s,preview.type,preview.x,preview.y,preview.r);html=`<section class="cv2-card cv2-brush" aria-label="Continuous ${esc(d.name)} building"><div class="cv2-tray-title"><div><small>BUILD BRUSH · TAP TO PLACE</small><h2>${d.name}</h2></div><button data-action="cancel">Done</button></div><p>${s.inventory[preview.type]>0?s.inventory[preview.type]+' in backpack':`💎 ${d.price} · ${d.wood} wood${d.stone?' · '+d.stone+' stone':''}`} · each square</p><p class="${!preview.lastPlaced&&reason?'invalid':'valid'}">${preview.lastPlaced?'Placed! Tap another square.':reason||'Ready to place.'}</p>${['plot','fruittree','beehive'].includes(preview.type)&&!content.inZone(content.zones.find(z=>z.id==='fields'),preview.x,preview.y)?'<button class="cv2-fields" data-action="to-fields">🌾 Plant in Willow Fields: more room</button>':''}<div class="cv2-nudges">${[['nudge-n','↑','Move north'],['nudge-w','←','Move west'],['nudge-s','↓','Move south'],['nudge-e','→','Move east']].map(([a,t,l])=>`<button data-action="${a}" aria-label="${l}">${t}</button>`).join('')}<button data-action="rotate" aria-label="Rotate object" ${d.rotate?'':'disabled'}>↻</button></div><div class="cv2-actions"><button data-action="undo" ${undo&&undo.revision===s.revision?'':'disabled'}>Undo last piece</button><button data-action="confirm" class="primary" ${reason?'disabled':''}>Place here</button></div></section>`;}
      else if(preview){const d=catalog[preview.type],reason=placementReason(s,preview.type,preview.x,preview.y,preview.r,preview.id)||((preview.upgrade||!preview.id)&&!(s.inventory[preview.type]>0)?unlockReason(s,preview.type):'');
        html=`<section class="cv2-card cv2-placement" aria-label="Place ${esc(d.name)}"><div class="cv2-card-heading">${thumb(preview.type)}<div><small>${preview.upgrade?'UPGRADE':preview.id?'MOVE':'BUILD'}</small><h2>${esc(d.name)}</h2><p class="${reason?'invalid':'valid'}">${reason?'⊘ '+reason:'✓ Clear space'}</p>${roomMakers(preview).length&&reason==='Another object is in the way'?`<button class="cv2-make-room" data-action="make-room">Make room · move ${roomMakers(preview).length} decoration${roomMakers(preview).length===1?'':'s'} to your Backpack</button>`:''}<p>${preview.id&&!preview.upgrade?'Moving is free':(s.inventory[preview.type]||0)>0?'From your backpack · no cost':`💎 ${d.price} · ${d.wood} wood${d.stone?' · '+d.stone+' stone':''}`}</p></div></div>${['plot','fruittree','beehive'].includes(preview.type)&&!content.inZone(content.zones.find(z=>z.id==='fields'),preview.x,preview.y)?'<button class="cv2-fields" data-action="to-fields">🌾 Plant in Willow Fields: more room</button>':''}<div class="cv2-nudges" aria-label="Adjust placement">${[['nudge-n','↑','Move north'],['nudge-w','←','Move west'],['nudge-s','↓','Move south'],['nudge-e','→','Move east']].map(([a,t,l])=>`<button data-action="${a}" aria-label="${l}">${t}</button>`).join('')}<button data-action="rotate" ${d.rotate?'':'disabled'} aria-label="Rotate object">↻</button></div><div class="cv2-actions"><button data-action="cancel">Cancel</button><button class="primary" data-action="confirm" ${reason?'disabled':''}>${preview.upgrade?'Build upgrade':preview.id?'Move here':'Place here'}</button></div></section>`;
      }else if(panel==='sanctuary'||panel==='guardian'){
        const resident=guardians.find(g=>g.family===selectedGuardian);
        html='<section class="cv2-card cv2-tray" aria-label="Guardian Grove"><div class="cv2-tray-title"><div><small>FRIENDS FROM YOUR ADVENTURES</small><h2>'+ (panel==='guardian'&&resident?esc(resident.name):'Guardian Grove')+'</h2></div><button data-action="close" aria-label="Close camp panel">×</button></div>';
        if(panel==='guardian'&&resident){html+='<p>The ×'+resident.family+' guardian has a home here because you won their realm battle. Stop by to celebrate or practise together.</p><div class="cv2-actions"><button data-action="guardian-practice" class="primary">Practise ×'+resident.family+' together</button><button data-location="sanctuary">All guardians</button></div>';}
        else html+='<p>'+guardians.filter(g=>g.defeated).length+'/13 guardians welcomed. Win a realm battle to bring its guardian home. No cages, and no rewards lost when you are away.</p><div class="cv2-guardian-list">'+guardians.map(g=>'<button data-guardian="'+g.family+'" '+(g.defeated?'':'disabled')+'><span class="cv2-family-medal" style="background:'+esc(g.color)+'">×'+g.family+'</span><span>'+esc(g.name)+'<small>'+(g.defeated?'Visit in the grove':'Win this realm battle')+'</small></span></button>').join('')+'</div>';
        html+='</section>';
      }else if(panel==='place-info'){html=placeMarkup(selectedGuardian);
      }else if(panel==='goal-supplies'){
        html='<section class="cv2-card cv2-tray" aria-label="Supplies for my project"><div class="cv2-tray-title"><h2>One step closer to your project</h2><button data-action="close" aria-label="Close camp panel">×</button></div>'+ (options.goalMarkup?.()||'')+'<p>Learning adventures earn gems and refresh these fallen wood piles. The store trades earned gems or fish for supplies.</p><div class="cv2-object-list">'+sources.map((p,i)=>'<button data-source="'+i+'" '+(s.harvested.includes(i)?'disabled':'')+'>'+(s.harvested.includes(i)?'Already gathered':'Gather 3 wood')+'<small>Wood pile '+(i+1)+'</small></button>').join('')+'<button data-location="store">Visit the supply store<small>Fishing rods and fish trades</small></button><button data-action="practice">Earn supplies in a learning adventure</button></div></section>';
      }else if(panel==='river'){html='<section class="cv2-card cv2-tray" aria-label="River trip"><div class="cv2-tray-title"><div><small>WILLOWBROOK RIVER · '+s.casts+' TRIPS LEFT</small><h2>What will you gather?</h2></div><button data-action="close" aria-label="Close camp panel">×</button></div><p>Each trip is two review facts. A learning adventure brings three more trips.</p><div class="cv2-object-list"><button data-river="fish" '+(s.tools.includes('rod')&&s.casts>0?'':'disabled')+'>Go fishing<small>'+(s.tools.includes('rod')?'1 fish · trade for stone or gems':'Needs a fishing rod from the store')+'</small></button><button data-river="stone" '+(s.casts>0?'':'disabled')+'>Collect river stones<small>+6 stone</small></button></div></section>';}
      else if(panel==='store'){
        html='<section class="cv2-card cv2-tray" aria-label="Camp supply store"><div class="cv2-tray-title"><div><small>WILLOWBROOK VILLAGE</small><h2>Mara’s Supply Store</h2></div><button data-action="close" aria-label="Close camp panel">×</button></div>'+villagerSays('store')+'<p>Wood comes from your land and stone from the river. Trade fish here, or buy tools with gems.</p><div class="cv2-object-list"><button data-order="1" '+((s.orders??2)>0?'':'disabled')+'>Pack today’s order<small>'+((s.orders??2)>0?(s.orders??2)+' left · pays 5 gems + 2 wood':'More orders after your next learning adventure')+'</small></button>'+Object.entries(content.offers).map(([id,o])=>'<button data-buy="'+id+'" '+(o.tool&&s.tools.includes(o.tool)?'disabled':'')+'>'+o.name+'<small>'+(o.tool&&s.tools.includes(o.tool)?'Owned':o.fishCost?'1 fish':o.price+' gems'+(o.woodCost?' + '+o.woodCost+' wood':'')+(o.need?' · '+o.need+' Realm Challenges':''))+'</small></button>').join('')+'</div></section>';
      }else if(focusedPanel()){
        html=`<section class="cv2-card cv2-tray" aria-label="${panel==='build'?'Build catalogue':panel==='bag'?'Backpack and objects':'Camp journal'}"><div class="cv2-tray-title"><div><small>${panel==='journal'?'YOUR NEXT LITTLE ADVENTURE':'MAKE IT YOURS'}</small><h2>${panel==='build'?'What will you build?':panel==='bag'?'Your camp backpack':'Camp journal'}</h2></div><button data-action="close" aria-label="Close camp panel">×</button></div>`;
        // Land and home upgrades live with building and planning, keeping the first view clear.
        if(panel==='build'||panel==='journal')html+='<div class="cv2-panel-links"><button data-action="land">My land</button><button data-action="upgrades">Home upgrades</button>'+(panel==='journal'?'<button data-action="help">Camp help</button>':'')+'</div>';
        if(panel==='build'||panel==='bag'){
          if(panel==='build')html+='<div class="cv2-categories">'+[['all','All'],['home','Homes'],['wall','Defenses'],['path','Paths'],['nature','Nature']].map(([id,label])=>'<button data-category="'+id+'" aria-pressed="'+(category===id)+'">'+label+'</button>').join('')+'</div>';
          html+=`<p class="cv2-sub">${panel==='build'?'Gems build. Fallen wood helps. Moving things is always free.':'Stored items are free to place. Select an object below to move or use it.'}</p><div class="cv2-catalogue">`;
          for(const [type,d] of Object.entries(catalog).filter(([type,d])=>panel==='bag'?(s.inventory[type]||0)>0:d.kitOnly?(s.inventory[type]||0)>0&&(category==='all'||category==='nature'):category==='all'||category==='wall'&&(d.connect==='wall'||['tower','moat','drawbridge'].includes(type))||category==='path'&&(d.connect==='path'||type==='deck')||category==='home'&&(d.w*d.h>=4&&type!=='pine')||category==='nature'&&['plot','pine','feeder','flowerbed','well','stonewell','fire','bench','lantern'].includes(type))){const locked=unlockReason(s,type)&&!(s.inventory[type]>0);html+=`<button data-type="${type}" ${locked?'disabled':''}>${thumb(type)}<strong>${d.name}</strong><small>${locked?'🔒 '+d.need+' Realm Challenges':s.inventory[type]>0?`${s.inventory[type]} in backpack`:`💎 ${d.price}${d.wood?' · '+d.wood+' wood':''}${d.stone?' · '+d.stone+' stone':''}`}</small></button>`;}
          html+='</div>';
          if(panel==='bag')html+=`<h3>In your clearing</h3><div class="cv2-object-list">${s.objects.map(o=>`<button data-select="${esc(o.id)}">${catalog[o.type].name}<small>${placeName(o.x,o.y)}</small></button>`).join('')}</div>`;
        }else{
          if(s.summitBeacon)html+='<button class="cv2-trail-link" data-action="beacon">Visit my summit beacon</button>';
          if(s.depotStars)html+='<button class="cv2-trail-link" data-action="find-depot">High Pass Supply Depot<small>'+(s.inventory.depot?'Place your free kit':s.delivery?'A sled is waiting':'Check the route')+'</small></button>';
          if(s.millEarned)html+='<button class="cv2-trail-link" data-action="mill-view">Willow Watermill<small>'+(s.millStyle?'Visit your twin wheels':'Build a second wheel · free')+'</small></button>';
          if(s.lanternEarned)html+=`<button class="cv2-trail-link" data-action="lanterns">Sensei’s Lantern Trail<small>${s.lanternSite?'Visit '+content.lanternSites[s.lanternSite].name:'Choose a home for four lights'}</small></button>`;
          html+='<h3>Today</h3>'+requestMarkup()+'<h3>My projects</h3>'+(options.goalMarkup?.()||'')+'<h3>Places</h3>';
          html+='<div class="cv2-destinations">'+content.locations.filter(p=>!['store','fish'].includes(p.id)).map(p=>'<button data-location="'+p.id+'">'+p.name+'<small>'+ (p.id==='sanctuary'?guardians.filter(g=>g.defeated).length+'/13 guardians welcomed':'Walk there with your buddy')+'</small></button>').join('')+'</div><div class="cv2-object-list"><button data-location="store">Visit the supply store<small>Across Willow Bridge</small></button><button data-location="fish">Go fishing<small>'+(s.tools.includes('rod')?s.casts+' catches before your next learning adventure':'Buy a rod in town · 2 Realm Challenges')+'</small></button></div><h3>Your camp journey · '+s.mastered+'/13 Realm Challenges</h3><p>'+ (content.milestones[s.mastered]?'Next: '+content.milestones[s.mastered]:'Your fortress toolkit is complete. Build your own way.')+'</p><h3>More room to build</h3><div class="cv2-object-list">'+content.zones.map(z=>'<button data-land="'+z.id+'" '+(s.mastered<z.need?'disabled':'')+'>'+z.name+'<small>'+(s.land.includes(z.id)?'Open · '+z.w+' × '+z.h:s.mastered<z.need?'Unlock: '+z.need+' families':'Review 2 facts to open '+z.w+' × '+z.h)+'</small></button>').join('')+'</div><h3>Forest trees</h3><div class="cv2-object-list">'+forest.filter(t=>treePresent(s,t)&&worldInside(Math.floor(t.x),Math.floor(t.z))).sort((a,b)=>Math.hypot(a.x-explorer.x,a.z-explorer.y)-Math.hypot(b.x-explorer.x,b.z-explorer.y)).slice(0,6).map(t=>'<button data-tree="'+treeKey(t)+'">Clear a tree · +6 wood<small>'+placeName(Math.floor(t.x),Math.floor(t.z))+' · two review facts'+(buildable(s,Math.floor(t.x),Math.floor(t.z))?'':' · land stays locked')+'</small></button>').join('')+'</div>'+(options.tester?'<button data-action="refill">Refill Summit Tester supplies</button>':'');
          html+='<h3>Your expedition team</h3><p>Your friendships are permanent. These companions also join your learning adventures.</p><div class="cv2-team">'+(options.companions||[]).map(friend=>'<button data-companion="'+esc(friend.key)+'"><img src="'+esc(friend.art)+'" alt=""><span>'+esc(friend.name)+'</span></button>').join('')+'</div>'+(!(options.companions||[]).length?'<p>Add a caught creature from the Field Guide to your team.</p>':'');
          html+=`<h3>Beyond the clearing</h3><div class="cv2-object-list">${discoveries.map(d=>`<button data-discovery="${d.id}">${(s.discoveries||[]).includes(d.id)?'✓ ':'◇ '}${d.name}<small>Walk there with your buddy</small></button>`).join('')}</div>`;
          html+=goals.map(g=>`<div class="cv2-goal"><span>${s.projects.includes(g.id)?'✓':'◇'}</span><div><strong>${g.name}</strong><p>${g.text}</p><progress max="${g.target}" value="${Math.min(g.target,g.progress(s))}" aria-label="${g.name}"></progress><small>${s.projects.includes(g.id)?'Completed':`${Math.min(g.target,g.progress(s))}/${g.target} · reward ${g.reward} gems`}</small></div></div>`).join('');
          html+=`<h3>Fallen wood</h3><div class="cv2-object-list">${sources.map((p,i)=>`<button data-source="${i}" ${s.harvested.includes(i)?'disabled':''}>${s.harvested.includes(i)?'Gathered':'Gather 3 wood'}<small>Wood pile ${i+1}</small></button>`).join('')}</div><div class="cv2-note"><strong>A place to return to, at your pace.</strong><p>Your starting kit is yours to keep. Open Upgrades to see how your home can grow. A finished learning round earns camp gems and brings more fallen wood. Your earlier camp collection is preserved in Parents. Fences are for creative play; nothing attacks or damages this clearing.</p></div><button class="primary" data-action="practice">A short learning adventure →</button><div class="cv2-settings"><button data-action="calm" aria-pressed="${!!s.calm}">Gentle motion: ${s.calm?'on':'off'}</button><button data-action="quality" aria-pressed="${s.quality==='low'}">Low power: ${s.quality==='low'?'on':'off'}</button><button data-action="night" aria-pressed="${!!s.night}">${s.night?'Moonlit':'Morning'} scenery</button>${options.onToggleSound?`<button data-action="sounds" aria-pressed="${!!options.soundOn?.()}">Camp sounds: ${options.soundOn?.()?'on':'off'}</button>`:''}</div><h3>Make it yours</h3><div class="cv2-name"><label for="camp-name">Name your camp</label><div class="cv2-review-entry"><input id="camp-name" maxlength="24" autocomplete="off" value="${esc(s.campName||'')}" placeholder="Willowbrook Camp"><button data-action="rename">Save name</button></div></div><button class="primary" data-action="postcard">Take a postcard of my camp</button>`;
        }html+='</section>';
      }else if(pendingActivity){const p=pendingActivity,z=p.kind==='land'?content.zones.find(z=>z.id===p.target):null;html=`<section class="cv2-card cv2-offer" aria-label="${p.kind==='land'?'Open new land':'Clear a tree'}"><small>${p.kind==='land'?'NEW LAND':'TREE CLEARING'} · NO TIMER</small><h2>${p.kind==='land'?'Open '+esc(z?.name||'this land')+'?':'Clear this tree?'}</h2><p>${p.kind==='land'?(s.mastered<(z?.need||0)?'Restore '+z.need+' realms to open this land.':'Two review facts open it for building, and bring 6 wood.'):'Two review facts clear it and bring 6 wood. Trees you keep stay part of your world.'}</p><div class="cv2-actions"><button data-action="decline-activity">Not now</button>${p.kind==='land'&&s.mastered<(z?.need||0)?'':`<button class="primary" data-action="confirm-activity">${p.kind==='land'?'Open it':'Clear it'}</button>`}</div></section>`;
      }else if(selected){const o=s.objects.find(o=>o.id===selected);if(o){const d=catalog[o.type];html=`<section class="cv2-card cv2-selection" aria-label="Selected ${d.name}"><div class="cv2-card-heading">${thumb(o.type)}<div><small>YOUR CAMP</small><h2>${d.name}</h2><p>${placeName(o.x,o.y)}</p></div><button data-action="close" aria-label="Close selection">×</button></div><div class="cv2-actions">${bedButton(o)}${d.action?`<button class="primary" data-action="use">${d.action}</button>`:''}<button data-action="move">Move</button>${d.connect?'<button data-action="build-more">Build more</button>':''}<button data-action="store">Store</button><div class="cv2-swatches" role="group" aria-label="Choose a colour">${SWATCHES.map((c,i)=>`<button data-paint="${i}" style="--swatch:${c[0]}" aria-label="${c[1]}" aria-pressed="${(o.color||0)===i}"></button>`).join('')}</div>${d.benefit?`<p>${d.benefit}</p>`:''}${d.next?`<button data-action="upgrade" ${unlockReason(s,d.next)&&!(s.inventory[d.next]>0)?'disabled':''}>${s.inventory[d.next]>0?'Use renovation kit · free':unlockReason(s,d.next)?'Unlock at '+catalog[d.next].need+' Realm Challenges':'Upgrade · 💎 '+catalog[d.next].price+' / '+catalog[d.next].wood+' wood'+(catalog[d.next].stone?' / '+catalog[d.next].stone+' stone':'')}</button>`:''}</div></section>`;}}
      if(!html)html=`<div class="cv2-idle"><span>${activity||'Your next adventure starts here.'}</span><button data-action="undo" ${undo&&undo.revision===s.revision?'':'disabled'} aria-label="Undo last camp action">↶ Undo</button></div>`;
      if(s.construction)html+='<div class="cv2-build-status">'+(building?'Assembling your new building…':'Your explorer will assemble this building.')+' <button data-action="finish-build">Finish now</button></div>';
      overlay.innerHTML=html;dirty=true;
    }
    /* Children see places, not grid coordinates. */
    function placeName(x,y){if(x>=0&&x<COLS&&y>=0&&y<ROWS)return 'In your clearing';const z=content.zones.find(z=>content.inZone(z,x,y));return z?z.name:'In the woods';}
    /* Decorations in the way of a growing home can be set aside for free (each step can be undone). Homes are never moved automatically. */
    function roomMakers(p){if(!p)return [];const size=footprint(p.type,p.r),box={x:p.x,y:p.y,...size},layer=catalog[p.type].layer;const hits=s.objects.filter(o=>o.id!==p.id&&catalog[o.type].layer===layer&&overlaps(box,{...o,...footprint(o.type,o.r)}));return hits.length&&hits.every(o=>!HOMES.includes(o.type)&&s.construction?.objectId!==o.id)?hits:[];}
    /* Show a whole building: zoom out enough for its footprint, then centre it. */
    function frameObject(o){const f=footprint(o.type,o.r),size=Math.max(f.w,f.h),fit=size>=4?.95:size===3?1.1:1.35;if(camera.zoom>fit)camera=reframeCamera(camera,{zoom:fit});scene?.focus(o.x+f.w/2,o.y+f.h/2,camera,true);dirty=true;}
    /* One line in the header: your home now, and exactly what the next renovation needs. */
    /* News from the adventure: kits that arrived in the backpack and keepsakes that found a place by the Story Stones. */
    function arrivalsMarkup(){const list=(s.arrivals||[]).filter(a=>catalog[a.type]),kits=list.filter(a=>a.kind==='kit'),keeps=list.filter(a=>a.kind==='keepsake'),placed=keeps.filter(a=>Number.isInteger(a.x));
      const row=a=>`<li>${thumb(a.type)}<span><strong>${esc(catalog[a.type].name)}${a.count>1?' × '+a.count:''}</strong><small>${a.kind==='kit'?'Ready to place, free':Number.isInteger(a.x)?'Now standing by the Story Stones':'Waiting in your backpack'}</small></span></li>`;
      return `<section class="cv2-card cv2-arrivals" aria-label="New at camp"><div class="cv2-tray-title"><small>FROM YOUR ADVENTURES</small><button data-action="arrivals-ok" aria-label="Close">×</button></div><h2>${kits.length?'New things for your camp!':'A keepsake came home'}</h2><p>${kits.length?'Every realm you restore sends something to build. Kits are free to place.':'Restored realms send a keepsake to the Story Stones.'}</p><ul class="cv2-arrival-list">${list.slice(-12).map(row).join('')}</ul><div class="cv2-actions">${placed.length?'<button data-action="arrivals-see">See the Story Stones</button>':''}${kits.length?'<button data-action="arrivals-bag" class="primary">Open my backpack</button>':'<button data-action="arrivals-ok" class="primary">Lovely!</button>'}</div></section>`;}
    /* Building with math: a finished rectangle of seed plots or deck boards asks to be counted. */
    function checkPatterns(){if(s.challenge||panel)return;const p=patterns(s).sort((a,b)=>Number(b.x===s.order?.x&&b.y===s.order?.y)-Number(a.x===s.order?.x&&a.y===s.order?.y)).find(p=>mathable(p)&&!(s.solved||[]).includes(p.key)&&!skippedPatterns.has(p.key));if(p){pattern=p.key;panel='pattern';}
      const r=options.request;if(!requestTold&&r&&!orderOpen()&&requestMet(s,r.family,r.each)&&!(s.requestsDone||[]).includes(r.day+':'+r.family)){requestTold=true;tell(r.name+' would love that! Open Journal to show them.');}}
    function patternMarkup(){const p=patterns(s).find(p=>p.key===pattern);if(!p)return '';const plot=p.type==='plot',tried=s.patternTry===p.key,noun=plot?'seed plots':'deck squares';
      const grid=`<div class="cv2-array ${p.type}" aria-hidden="true">${Array.from({length:p.rows},(_,r)=>`<div class="cv2-array-row">${'<i></i>'.repeat(p.cols)}${tried?`<b>${r===p.rows-1?'?':(r+1)*p.cols}</b>`:''}</div>`).join('')}</div>`;
      return `<section class="cv2-card cv2-pattern" aria-label="Count what you built"><small>${plot?'YOUR GARDEN IS AN ARRAY':'YOUR DECK HAS AN AREA'}</small><h2>${p.rows} rows of ${p.cols}</h2>${grid}<p>${tried?'Skip-count down the rows: '+Array.from({length:p.rows-1},(_,r)=>(r+1)*p.cols).join(', ')+', … what comes next?':`How many ${noun} did you build?`}</p><div class="cv2-review-entry"><input id="camp-pattern-answer" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="How many ${noun}"><button class="primary" data-action="solve-pattern">Check</button></div><button data-action="skip-pattern">Not now</button></section>`;}
    function orderPrompt(q){const crates=Array.from({length:q.a},()=>`<span class="cv2-crate">${'<i></i>'.repeat(q.b)}</span>`).join('');
      return `<h2>${q.a} crates of ${q.b}</h2><p>Mara needs ${q.a} crate${q.a===1?'':'s'} with ${q.b} apple${q.b===1?'':'s'} in each. How many apples is that?</p>${q.a>0&&q.b>0&&q.a*q.b<=144?`<div class="cv2-crates" aria-hidden="true">${crates}</div>`:''}`;}
    /* A guardian's order, built in the world: each tap plants one row (one equal group), with a running skip-count. */
    const orderOpen=()=>{const r=options.request;return !!(r&&!r.noSpace&&r.family>=2&&Number.isInteger(r.each)&&!(s.requestsDone||[]).includes(r.day+':'+r.family));};
    function orderMarkup(){const r=options.request,o=s.order;if(!r||!o)return '';const n=orderRows(s),left=o.rows-n;
      const grid=`<div class="cv2-array plot" aria-hidden="true">${Array.from({length:o.rows},(_,i)=>`<div class="cv2-array-row${i<n?'':' todo'}">${'<i></i>'.repeat(o.cols)}${i<n&&i<o.rows-1?`<b>${(i+1)*o.cols}</b>`:''}</div>`).join('')}</div>`;
      return `<section class="cv2-card cv2-pattern cv2-order" aria-label="${esc(r.name)}’s order"><small>${esc(r.name).toUpperCase()}’S ORDER</small><h2>${o.rows} rows of ${o.cols}</h2>${grid}<p role="status">${n?`${n} row${n>1?'s':''} of ${o.cols} planted${n<o.rows?`: ${Array.from({length:n},(_,i)=>(i+1)*o.cols).join(', ')}.`:'.'}`:`Each row is one group of ${o.cols}. Plant ${o.rows} rows.`}</p>${left?`<button class="primary" data-action="order-row">Plant a row of ${o.cols}</button><button data-action="close">Later</button>`:'<button class="primary" data-action="order-count">Count my bed</button>'}</section>`;}
    function firstWelcome(){return `<section class="cv2-card cv2-welcome" aria-label="Your first garden"><small>WELCOME TO WILLOWBROOK</small><h2>Start with a garden</h2><p>This clearing is yours. ${esc(options.request.name)} would love a little garden here: <b>2 rows of 3</b> seed plots.</p><p>Choose where your garden will grow.</p><div class="cv2-actions"><button class="primary" data-action="order-start">Tent side</button><button data-action="order-start" data-side="east">River side</button></div><button data-action="close">Explore on my own</button></section>`;}
    function firstDoneMarkup(){return `<section class="cv2-card cv2-pattern" aria-label="You multiplied"><small>YOUR FIRST GARDEN</small><h2>2 × 3 = 6</h2><div class="cv2-array plot" aria-hidden="true">${'<div class="cv2-array-row"><i></i><i></i><i></i></div>'.repeat(2)}</div><p>2 rows of 3 make 6. That is multiplying: equal groups, counted together. Your garden will bloom by tomorrow.</p><p>${esc(options.request.name)} has a mystery for you in Zero Marsh.</p><button class="primary" data-action="first-next">Meet ${esc(options.request.name)}</button><button data-action="close">Stay and build</button></section>`;}
    function startOrder(side){const r=options.request;if(!orderOpen())return;if(panel==='welcome')commit({...s,openingIntro:false});if(!act({kind:'order-start',family:r.family,each:r.each,day:r.day,home:!!r.first,side}))return;
      const o=s.order,mid=o.y+Math.min(o.rows-1,1),stand=[{x:o.x-1,y:mid},{x:o.x+o.cols,y:mid},{x:o.x+1,y:o.y+o.rows},{x:o.x+1,y:o.y-1}].find(p=>route(s,p,p)!==null)||{...explorer};mode='explore';explorer={...stand};pet={x:stand.x-.5,y:stand.y+.4};walking=[];camera={...camera,zoom:Math.max(1.2,camera.zoom)};scene?.focus(o.x+o.cols/2,o.y+o.rows/2,camera,true);persistView();panel='order';ui();}
    function requestMarkup(){const r=options.request;if(!r||!Number.isInteger(r.family))return '';
      if(r.noSpace)return '<p>There is no room for another bed yet. Harvest a garden, then select a plot to pack the whole bed. Your album stays safe.</p>';
      const q=request(r.family,r.each),done=(s.requestsDone||[]).includes(r.day+':'+r.family),met=requestMet(s,r.family,r.each);
      return `<section class="cv2-request"><small>TODAY’S GUARDIAN REQUEST</small><h3>${esc(r.name)} asks:</h3><p>“${esc(q.text)}”</p>${done?'<p class="cv2-done">✓ Delivered. Thank you!</p>':met&&orderOpen()&&patterns(s).some(p=>p.type==='plot'&&mathable(p)&&!(s.solved||[]).includes(p.key)&&((p.rows===r.family&&p.cols===r.each)||(p.rows===r.each&&p.cols===r.family)))?'<button class="primary" data-action="order-count">Count my bed</button><p class="cv2-sub">Every row is planted. Count it to deliver the order.</p>':met?'<button class="primary" data-action="claim-request">Show '+esc(r.name)+' · +10 gems</button>':orderOpen()?`<button class="primary" data-action="order-start">${s.order&&orderRows(s)?'Keep planting':'Build it with '+esc(r.name)}</button><p class="cv2-sub">${esc(r.name)} brings the seed plots. You plant the rows.</p>`:'<p class="cv2-sub">Build it anywhere on your land. Seed plots and decks are in Build.</p>'}</section>`;}
    /* A postcard of the camp: the current view, framed on paper without player names. */
    let postcard=null;
    function makePostcard(){const shot=scene?.snapshot?.();if(!shot)return Promise.resolve(null);return new Promise(resolve=>{const img=new Image();img.onload=()=>{const W=1200,H=820,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
      g.fillStyle='#f1e4c6';g.fillRect(0,0,W,H);for(let i=0;i<2600;i++){g.fillStyle=`rgba(${Math.random()<.5?'120,90,50':'255,250,235'},${.04+Math.random()*.08})`;g.fillRect(Math.random()*W,Math.random()*H,1.5,1.5);}
      const bx=48,by=48,bw=W-96,bh=560,r=Math.max(bw/img.width,bh/img.height),sw=bw/r,sh=bh/r;g.fillStyle='#fffaf0';g.fillRect(bx-10,by-10,bw+20,bh+20);g.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,bx,by,bw,bh);g.strokeStyle='#3b2a1c';g.lineWidth=2;g.strokeRect(bx,by,bw,bh);
      g.fillStyle='#3b2a1c';g.font='italic 52px Georgia, serif';g.fillText('Greetings from Willowbrook!',bx,by+bh+86,bw-220);
      g.font='26px Georgia, serif';g.fillStyle='#5a4430';g.fillText(new Date().toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'})+' · '+(options.season||'summer')+' · '+('my camp'),bx,by+bh+132,bw-220);
      const sx=W-190,sy=by+bh+38;g.fillStyle='#fffaf0';g.fillRect(sx,sy,130,150);g.setLineDash([6,5]);g.strokeStyle='#8b6a44';g.strokeRect(sx+6,sy+6,118,138);g.setLineDash([]);g.fillStyle='#2f6a4a';g.beginPath();g.moveTo(sx+65,sy+26);g.lineTo(sx+100,sy+104);g.lineTo(sx+30,sy+104);g.closePath();g.fill();g.fillStyle='#6b4a2e';g.fillRect(sx+59,sy+104,12,18);g.fillStyle='#3b2a1c';g.font='bold 18px Georgia, serif';g.fillText('×12',sx+44,sy+140);
      const t=document.createElement('canvas');t.width=360;t.height=246;t.getContext('2d').drawImage(c,0,0,360,246);try{options.savePostcard?.(t.toDataURL('image/jpeg',.7));}catch{}
      resolve(c.toDataURL('image/jpeg',.88));};img.onerror=()=>resolve(null);img.src=shot;});}
    function postcardMarkup(){if(!postcard)return '<section class="cv2-card cv2-tray" aria-label="Postcard"><h2>Developing your postcard…</h2></section>';
      return `<section class="cv2-card cv2-tray cv2-postcard" aria-label="Your camp postcard"><div class="cv2-tray-title"><div><small>A POSTCARD FROM CAMP</small><h2>Greetings from ${esc(s.campName||'Willowbrook Camp')}!</h2></div><button data-action="close" aria-label="Close postcard">×</button></div><img src="${postcard}" alt="A postcard picture of your camp"><div class="cv2-actions">${navigator.canShare?'<button class="primary" data-action="share-postcard">Share picture</button>':''}<a class="cv2-button" download="Willowbrook postcard.jpg" href="${postcard}">Save picture</a></div></section>`;}
    /* The village (0.43): each place has its person, a line for today, and a job. */
    function villagerSays(id){const v=(content.villagers||[]).find(v=>v.place===id);if(!v)return '';const line=v.lines[((options.today||0)+v.id.length)%v.lines.length];return `<p class="cv2-says"><strong>${esc(v.name)} the ${esc(v.role)}:</strong> “${esc(line)}”</p>`;}
    function libraryMarkup(){const facts=new Set((s.factsBuilt||[]).map(f=>f.split(':')[1]));const cells=[];for(let a=2;a<=12;a++)for(let b=a;b<=12;b++)cells.push(`<span class="${facts.has(a+'x'+b)?'got':''}">${a}×${b}</span>`);const cards=options.postcards?.()||[];
      return `<h3>Your fact garden album · ${facts.size}/66</h3><p>Every garden bed or deck you count is written in here.</p><div class="cv2-album" aria-label="${facts.size} of 66 facts built">${cells.join('')}</div><h3>Postcards on the wall</h3>${cards.length?`<div class="cv2-postcards">${cards.map(u=>`<img src="${u}" alt="A postcard of your camp">`).join('')}</div>`:'<p>Take a postcard from the Journal and Wren will pin it up here.</p>'}`;}
    function placeMarkup(id){const place=content.locations.find(p=>p.id===id);let body='';
      if(id==='bakery')body=`<p>Warm bread, honey buns, and one baking order each learning adventure.</p><div class="cv2-object-list"><button data-job="bake" ${(s.bakes??1)>0?'':'disabled'}>Bake today’s trays<small>${(s.bakes??1)>0?'Bram pays 6 gems':'Bram bakes again after your next learning adventure'}</small></button></div>`;
      else if(id==='mill'){
        const wheel=(style,title)=>`<button data-wheel="${style}" aria-pressed="${s.millStyle===style}" ${s.millStyle===style?'disabled':''}>${s.millStyle===style?'✓ ':''}${title}</button>`;
        body=(s.millEarned?`<p>${s.millStyle?'Two working wheels · '+millPlanks(s)+' wood per order':'Your Splitwheel blueprint! Build a second wheel for free. Earn 8 wood per order instead of 5.'}</p>
          <div class="cv2-wheel">${wheel('cedar','Sunset cedar')}${wheel('tide','River blue')}</div>`:'<p>The wheel saws logs into planks, shared out fairly.</p>')+
          `<div class="cv2-object-list"><button data-job="mill" ${(s.mills??1)>0?'':'disabled'}>Share out the logs<small>${(s.mills??1)>0?'Millie gives '+millPlanks(s)+' wood':'Return after a learning adventure'}</small></button>
          ${options.onRiver?`<button data-action="river-quest">The Divided Kingdom ↑<small>${options.riverBank==='pear'?'Flag at Pearmain Bank':options.riverBank==='slate'?'Flag at Slate Bank':s.millStyle?'Try another shipment':'Follow the river'}</small></button>`:''}</div>`;
      }
      else if(id==='library')body=libraryMarkup();
      else if(id==='inn')body=`<h3>The notice board</h3>${requestMarkup()||'<p>No guardian requests yet. Restore a realm and its guardian will write to you here.</p>'}<ul class="cv2-notices">${options.visitorName?`<li>${esc(options.visitorName)} is visiting the Story Stones today.</li>`:''}<li>Mara has ${s.orders??2} order${(s.orders??2)===1?'':'s'} to pack.</li><li>Bram ${(s.bakes??1)>0?'has a baking order':'has finished baking'}; Millie ${(s.mills??1)>0?'has logs to share':'is resting'}.</li></ul>`;
      else if(id==='workshop')body=`<p>Tink can show you the next shape of every home. To repaint something, tap it in your camp and choose a colour.</p><button class="primary" data-action="upgrades">See home upgrades</button>`;
      else body=`<p>${({market:'A market of striped awnings, handmade supplies and neighbours.',gardens:'A quiet garden for every explorer. Follow the rose walk and find the fountain.'})[id]||'There is more to discover here.'}</p><button data-location="store">Visit Mara’s store</button>`;
      return `<section class="cv2-card cv2-tray" aria-label="${esc(place?.name||'Willowbrook')}"><div class="cv2-tray-title"><div><small>WILLOWBROOK VILLAGE</small><h2>${esc(place?.name||'Willowbrook')}</h2></div><button data-action="close" aria-label="Close">×</button></div>${villagerSays(id)}${body}</section>`;}
    function jobPrompt(kind,q){if(kind==='order')return orderPrompt(q);
      if(kind==='bake')return `<h2>${q.a} trays of ${q.b}</h2><p>Bram needs ${q.a} tray${q.a===1?'':'s'} with ${q.b} bun${q.b===1?'':'s'} on each. How many buns is that?</p>${q.a*q.b<=144&&q.a>0&&q.b>0?`<div class="cv2-crates" aria-hidden="true">${Array.from({length:q.a},()=>`<span class="cv2-crate cv2-tray-buns">${'<i></i>'.repeat(q.b)}</span>`).join('')}</div>`:''}`;
      return `<h2>${q.a*q.b} logs, ${q.a} stacks</h2><p>Millie has ${q.a*q.b} logs to share into ${q.a} equal stack${q.a===1?'':'s'}. How many logs go in each stack?</p>`;}
    /* Come back tomorrow (0.47): what is ready today, and whose cottage is whose. */
    const friends=()=>options.friends||[];
    function cottageLine(o){const i=s.objects.filter(x=>x.type==='critterhome').sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true})).findIndex(x=>x.id===o.id),f=friends()[i];return f?`${f.name} lives here, and comes home to rest.`:'Waiting for a friend. Restore a realm and its guardian can move in.';}
    function bedFor(o){if(o.type!=='plot'||today===null)return null;const p=patterns(s).find(p=>p.type==='plot'&&(s.solved||[]).includes(p.key)&&o.x>=p.x&&o.x<p.x+p.cols&&o.y>=p.y&&o.y<p.y+p.rows);return p?{p,ripe:today-((s.beds||{})[p.key]??-1)>=1}:null;}
    function bedButton(o){const b=bedFor(o);if(!b)return '';if(s.pickedBeds?.[b.p.key]===today)return `<button data-action="pack-bed" data-key="${esc(b.p.key)}">Pack all ${b.p.count} plots · keep album credit</button>`;return b.ripe?`<button class="primary" data-action="harvest-bed" data-key="${esc(b.p.key)}">Harvest this bed · +${bedYield(b.p)} gems</button>`:'<p class="cv2-sub">Growing nicely. Ready to harvest tomorrow.</p>';}
    function todayMarkup(){const r=ready(s,today),gems=r.beds.reduce((n,p)=>n+bedYield(p),0)+r.daily.reduce((n,o)=>n+catalog[o.type].daily,0),items=[],req=options.request?request(options.request.family,options.request.each):null,reqDone=options.request&&(s.requestsDone||[]).includes(options.request.day+':'+options.request.family);
      if(r.beds.length||r.daily.length)items.push(`🌱 Ready to harvest: ${[r.beds.length?r.beds.length+' garden bed'+(r.beds.length>1?'s':''):'',r.daily.length?r.daily.length+(r.daily.length>1?' trees and hives':(r.daily[0].type==='beehive'?' beehive':' apple tree')):''].filter(Boolean).join(' and ')} (+${gems} gems)`);
      if(s.lanternSite){const site=content.lanternSites[s.lanternSite];items.push(`${site.visitor} followed your four lanterns at ${site.name}. Visit the lights in Journal.`);}
      else if(s.lanternEarned)items.push('Four lanterns from Sensei are waiting in Journal.');
      if(options.visitorName)items.push(`${esc(options.visitorName)} is visiting the Story Stones.`);
      if(req&&!reqDone&&!options.request.noSpace)items.push(`${esc(options.request.name)} asks: “${esc(req.text)}”`);
      items.push(`Mara has ${s.orders??2} order${(s.orders??2)===1?'':'s'}; Bram ${(s.bakes??1)>0?'has a baking order':'has finished baking'}; Millie ${(s.mills??1)>0?'has logs to share':'is resting'}.`);
      const counted=patterns(s).some(p=>p.type==='plot'&&(s.solved||[]).includes(p.key)),idea=!counted?'Plant a garden bed of seed plots, then count it.':(s.inventory.fruittree||0)>0?'Plant your apple tree: it gives apples every day.':(s.inventory.critterhome||0)>0?'Build a Creature Cottage for a friend.':'Take a postcard of your camp for the library wall.';
      return `<section class="cv2-card cv2-today" aria-label="Today at camp"><small>A NEW DAY IN WILLOWBROOK</small><h2>Today at camp</h2><ul class="cv2-notices">${items.map(i=>`<li>${i}</li>`).join('')}<li>💡 ${idea}</li></ul><div class="cv2-actions">${r.beds.length||r.daily.length?'<button class="primary" data-action="harvest-all">Harvest everything</button>':''}${orderOpen()?`<button class="primary" data-action="order-start">Build ${esc(options.request.name)}’s order</button>`:''}<button data-action="today-ok"${r.beds.length||r.daily.length||orderOpen()?'':' class="primary"'}>Let’s go</button></div></section>`;}
    function homeStatus(){const order=HOMES;let best=null;for(const o of s.objects)if(order.includes(o.type)&&(!best||order.indexOf(o.type)>order.indexOf(best.type)))best=o;if(!best)return {text:'YOUR WOODLAND HOME'};const d=catalog[best.type],next=d.next&&catalog[d.next];if(!next)return {text:'YOUR '+d.name.toUpperCase()+' · FULLY GROWN'};const kit=(s.inventory[d.next]||0)>0,needs=[];const realms=Math.max(0,(next.need||0)-s.mastered);if(realms)needs.push(realms+' realm'+(realms===1?'':'s'));if(!kit){if(s.gems<next.price)needs.push((next.price-s.gems)+' gems');if(s.wood<(next.wood||0))needs.push((next.wood-s.wood)+' wood');if(s.stone<(next.stone||0))needs.push((next.stone-s.stone)+' stone');}return {text:'YOUR '+d.name.toUpperCase()+' · NEXT: '+next.name.toUpperCase()+(needs.length?' · NEEDS '+needs.join(', ').toUpperCase():' · READY')};}
    function offerActivity(kind,target){pendingActivity={kind,target};selected=null;panel=null;ui();}
    /* Any tap during a walk arrives straight away. */
    function skipWalk(){if(!walking.length)return;const last=walking[walking.length-1];explorer={x:Math.round(last.x),y:Math.round(last.y)};pet={x:explorer.x+.35,y:explorer.y+.3};walking=[];petTrail=[];scene?.focus(explorer.x+.5,explorer.y+.5,camera);tell(activity||'');arrive();ui();dirty=true;}
    function travel(target,done,text,instant=false){const path=route(s,explorer,target);if(path===null){tell('No clear walking route. Move an object or add an opening.');return;}mode='explore';seated=null;petTrail=[];walking=path;onArrive=done||null;activity=text||'Exploring with your buddy';tell(activity+(path.length>10&&!instant&&!calm()?' · tap anywhere to arrive now':''));activityUntil=0;panel=null;selected=null;pendingActivity=null;trip=path.slice();if(calm()||instant){const short=!calm()&&path.length>6,land=short?path[path.length-5]:target;explorer={...land};pet={x:land.x+.35,y:land.y+.3};walking=short?path.slice(-4):[];if(!short)trip=[];else trip=path.slice(-4);scene?.focus(target.x+.5,target.y+.5,camera);if(!walking.length)arrive();}else if(!path.length)arrive();ui();dirty=true;}
    // A hop lands a few steps short of the destination, so you always walk up to it and see it arrive.
    // Grass wears into a trail where the child walks: each cell counts once a visit, and shows after a few days.
    function wear(cells){if(!cells.length||options.currentProfileId()!==profileId)return;const worn={...(s.worn||{})};let changed=false;for(const p of cells){const k=p.x+','+p.y;if(content.roadAt(p.x,p.y)||wornThisVisit.has(k)||!worldInside(p.x,p.y))continue;wornThisVisit.add(k);worn[k]=Math.min(30,(worn[k]||0)+1);changed=true;}if(!changed)return;const keys=Object.keys(worn);if(keys.length>400)keys.sort((a,b)=>worn[a]-worn[b]).slice(0,keys.length-400).forEach(k=>delete worn[k]);commit({...s,worn});}
    function placeOf(x,y){if(content.inZone(content.grove,x,y))return 'grove';const f=content.zones.find(z=>z.id==='fields');if(f&&x>=f.x-2&&x<f.x+f.w+2&&y>=f.y-2&&y<f.y+f.h+2)return 'fields';if(Math.abs(x+.5-river(y+.5))<5)return 'river';if(x>=20&&x<50&&y>=-9&&y<24)return 'village';return 'camp';}
    function arrive(){const done=onArrive;onArrive=null;wear(trip);trip=[];options.onPlace?.(placeOf(Math.round(explorer.x),Math.round(explorer.y)));if(done)done();for(const d of discoveries)if(Math.hypot(explorer.x-d.x,explorer.y-d.y)<2&&!(s.discoveries||[]).includes(d.id)){commit({...s,discoveries:[...(s.discoveries||[]),d.id],revision:s.revision+1});activity=d.text;tell(`Discovered ${d.name}. ${d.text}`);}persistView();activityUntil=performance.now()+7000;ui();}
    const HOMES=['tent','trailtent','canvas','cabin','lodge','stonehome','keep'];
    const SWATCHES=[['#52877e','Forest green'],['#ac715e','Clay red'],['#8e84a5','Heather purple'],['#bd9858','Honey gold'],['#53788b','Lake blue']];let movingIn=null;
    /* A finished home gets a small moving-in moment: the explorer and buddy walk in and settle. */
    function finishAndMoveIn(){const id=s.construction?.objectId;act({kind:'finish-build'});const home=s.objects.find(o=>o.id===id&&HOMES.includes(o.type));if(home&&!s.construction){movingIn=home.id;useObject(home);}}
    function useObject(o){
      if(o.type==='depot'){panel='depot';ui();return;}
      // Apple trees and hives give once a day; a cottage is a companion's home.
      if(catalog[o.type].daily||o.type==='critterhome'){const to=entrances(o).find(p=>route(s,explorer,p)!==null),done=()=>{scene?.focus(o.x+.5,o.y+.5,camera,true);if(catalog[o.type].daily)act({kind:'harvest',key:o.id,day:today});else{tell(cottageLine(o));ui();}};if(to)travel(to,done,'Visiting the '+catalog[o.type].name.toLowerCase());else done();return;}
const targets=catalog[o.type].layer==='surface'?[{x:o.x,y:o.y}]:entrances(o);const to=targets.find(p=>route(s,explorer,p)!==null);if(!to){tell('Leave an open route beside this object.');return;}const d=catalog[o.type];travel(to,()=>{scene?.focus(o.x+d.w/2,o.y+d.h/2,camera,true);if(['bench','tent','trailtent','canvas','cabin','lodge','stonehome','keep'].includes(o.type))seated=o;activity=HOMES.includes(o.type)?(o.id===movingIn?'Moving-in day! Your buddy explores every corner of your new '+catalog[o.type].name.toLowerCase()+'.':'Your buddy settles beside you. A little home, made by you.'):o.type==='bench'?'A good seat. A very good dog.':o.type==='feeder'?'A small bird stops by to say hello.':o.type==='fire'?'Warm paws, warm stories.':'A quiet moment at home.';tell(activity);},`Walking to ${d.name.toLowerCase()}`);}
    function lanternPanel(){
      const site=content.lanternSites[s.lanternSite];
      const choices=Object.entries(content.lanternSites).filter(([key])=>key!==s.lanternSite);
      return `<section class="cv2-card cv2-trail" aria-label="Sensei’s Lantern Trail">
        <div class="cv2-tray-title"><div><small>THE ×9 COURTYARD</small><h2>Sensei’s Lantern Trail</h2></div><button data-action="close" aria-label="Close">×</button></div>
        <p>${site?`<strong>${site.name} · ${site.visitor}</strong><br>“${site.note}”`:'Nine racks light the temple. The tenth is yours. Where will these four lanterns shine?'}</p>
        <div class="cv2-actions">${site?'<button class="primary" data-action="close">Explore here</button>':''}
        ${choices.map(([key,place])=>`<button data-light="${key}">${site?'Move to ':''}${place.name}</button>`).join('')}</div>
        <small>Move your lights anytime from Journal.</small>
      </section>`;
    }
    function focusLanterns(){
      const site=content.lanternSites[s.lanternSite];if(!site||!scene)return;
      camera=reframeCamera(camera,{zoom:1.8,angle:-1.92});
      scene.focus(site.x,site.z,camera,true);persistView();dirty=true;
    }
    let beaconView=false,groveView=false,millView=false,depotView=false;
    function openDepot(){
      if(disposed||!s.depotStars)return;
      if(s.challenge||s.construction){tell('Finish your current activity first. Your depot is saved in the Journal.');return;}
      if(!scene&&!recovery){depotView=true;return;}
      depotView=false;
      const o=s.objects.find(o=>o.type==='depot');
      if(o){selected=o.id;preview=null;frameObject(o);useObject(o);return;}
      choose('depot');
      const spot=fitDepot();
      if(spot){Object.assign(preview,spot);scene?.focus(spot.x+1,spot.y+1,camera,true);ui();}
      tell('A free kit from High Pass. Pick a spot for your supply depot!');
    }
    function fitDepot(){
      for(let y=0;y<ROWS-1;y++)for(let x=0;x<COLS-1;x++){
        if(!placementReason(s,'depot',x,y,0))return {x,y};
      }
    }
    function openMill(){
      if(disposed||recovery)return;
      millView=true;
      if(s.challenge){tell('Finish or leave this activity to visit Millie.');return;}
      if(!scene)return;
      camera=reframeCamera(camera,{zoom:1.8,angle:-1.98});
      mode='explore';panel='place-info';selectedGuardian='mill';selected=preview=null;
      walking=[];trip=[];onArrive=null;seated=null;
      const loc=content.locations.find(l=>l.id==='mill');
      explorer={x:loc.x,y:loc.y};pet={x:loc.x+.45,y:loc.y+.45};
      scene.focus(19.6,14.25,camera,true);
      if(height<550&&width>=600){camera.x-=width*.23;camera.y+=height*.12;}
      else if(height<760)camera.y-=Math.min(38,height*.05);
      persistView();dirty=true;ui();tell('Welcome to Willow Watermill.');
    }
    function openBeacon(){
      if(disposed||!s.summitBeacon||s.challenge||recovery)return;
      panel=null;preview=null;selected=null;walking=[];onArrive=null;beaconView=true;
      camera=reframeCamera(camera,{zoom:1.8,angle:.55});scene?.focus(-5,1,camera);dirty=true;
      tell('Your beacon shines above the Story Stones. All thirteen guardians can see it!');ui();
    }
    function openLanterns(){
      if(disposed||!s.lanternEarned||s.challenge||recovery)return;
      beaconView=false;groveView=false;panel='lanterns';preview=null;selected=null;walking=[];onArrive=null;
      focusLanterns();ui();
    }
    function dispatch(e){const b=e.target.closest('button');if(!b||b.disabled)return;
      beaconView=false;groveView=false;
      if(b.dataset.action!=='answer-review'&&b.dataset.action!=='leave-review')millView=false;
      if(b.dataset.action==='river-quest'){options.onRiver?.();return;}
      if(b.dataset.action==='pass'){options.onPass?.();return;}
      if(b.dataset.action==='find-depot'){openDepot();return;}
      if(b.dataset.action==='unload'){act({kind:'unload',id:selected});ui();return;}
      if(b.dataset.action==='mill-view'){openMill();return;}
      if(b.dataset.wheel&&selectedGuardian==='mill'&&panel==='place-info'){
        if(act({kind:'mill-wheel',style:b.dataset.wheel})){
          openMill();scene?.celebrate?.(19,14);options.onSound?.('build');
        }
        return;
      }
      if(b.dataset.action==='beacon'){openBeacon();return;}
      if(b.dataset.action==='lanterns'){openLanterns();return;}
      if(b.dataset.light&&panel==='lanterns'){
        if(act({kind:'light-trail',site:b.dataset.light})){
          const site=content.lanternSites[s.lanternSite];
          focusLanterns();scene?.celebrate?.(site.x,site.z);options.onSound?.('build');ui();
        }
        return;
      }
      if(b.dataset.companion){const friend=(options.companions||[]).find(f=>f.key===b.dataset.companion);if(friend){persistView();options.onCompanion?.(friend.a,friend.b);}return;}
      if(b.dataset.guardian!==undefined){visitGuardian(Number(b.dataset.guardian));return;}
      if(b.dataset.category){category=b.dataset.category;ui();return;}
      if(b.dataset.buy){act({kind:'buy',offer:b.dataset.buy});panel='store';ui();return;}
      if(b.dataset.order){panel=null;startWoodland('order');return;}
      if(b.dataset.job){panel=null;startWoodland(b.dataset.job);return;}
      if(b.dataset.location){visitLocation(b.dataset.location,true);return;}
      if(b.dataset.river){panel=null;startWoodland(b.dataset.river==='stone'?'stone':'fish');return;}
      if(b.dataset.tree){startWoodland('tree',b.dataset.tree);return;}
      if(b.dataset.land){startWoodland('land',b.dataset.land);return;}
      if(b.dataset.discovery){const d=discoveries.find(d=>d.id===b.dataset.discovery);if(d)travel({x:d.x,y:d.y},null,`Exploring ${d.name}`);return;}
      if(b.dataset.source!==undefined){gather(Number(b.dataset.source));return;}
      if(b.dataset.type){choose(b.dataset.type);return;}
      if(b.dataset.select){selected=b.dataset.select;panel=null;const item=s.objects.find(o=>o.id===selected);if(item)frameObject(item);ui();host.querySelector('[data-action="move"]')?.focus();return;}
      const a=b.dataset.action,o=s.objects.find(o=>o.id===selected);
      if(a==='make-room'&&preview){const keep=preview,movers=roomMakers(preview);for(const m of movers)act({kind:'store',id:m.id});preview=keep;tell(movers.length+' decoration'+(movers.length===1?'':'s')+' moved to your Backpack. Undo brings them back.');ui();return;}
      if(a==='confirm-activity'&&pendingActivity){const p=pendingActivity;pendingActivity=null;startWoodland(p.kind,p.target);return;}
      if(a==='decline-activity'){pendingActivity=null;ui();return;}
      if(a==='help'){panel='help';ui();return;}
      if(a==='dismiss-slow'){const el=host.querySelector('.cv2-recovery-banner');if(el)el.innerHTML='';return;}
      if(a==='restart'||a==='restart-low'){persistView();options.onRestart?.(a==='restart-low');return;}
      if(a==='reload'){persistView();options.onReload?.();return;}
      if(a==='adventure'){persistView();onExit('screen-map');return;}
      if(a==='practice'){persistView();onPractice();return;}
      if(a==='order-start'){if(panel==='today'&&today!==null)commit({...s,todaySeen:today});startOrder(b.dataset.side);return;}
      if(a==='order-row'){if(act({kind:'order-row'})){panel='order';if(s.order&&orderRows(s)>=s.order.rows){panel=null;checkPatterns();}}ui();return;}
      if(a==='order-count'){skippedPatterns.clear();panel=null;checkPatterns();ui();return;}
      if(a==='first-next'){persistView();options.onFirstGarden?.();return;}
      if(a==='answer-review'){const answer=host.querySelector('#camp-review-answer')?.value;act({kind:'answer-activity',answer});if(millView&&!s.challenge)openMill();host.querySelector('#camp-review-answer')?.focus();return;}
      if(a==='leave-review'){act({kind:'cancel-activity'});if(millView)openMill();return;}
      if(a==='finish-build'){finishAndMoveIn();return;}
      if(a==='paint'&&o){act({kind:'paint',id:o.id});return;}
      if(b.dataset.paint!==undefined&&o){const id=o.id;act({kind:'paint',id,color:Number(b.dataset.paint)});selected=id;ui();return;}
      if(a==='refill'){act({kind:'refill'});return;}
      if(a==='guardian-practice'){const g=guardians.find(g=>g.family===selectedGuardian);if(g?.defeated){persistView();onPractice(g.family);}return;}
      if(a==='cozy'){const tent=s.objects.find(o=>o.type==='tent');commit({...s,openingIntro:false});if(tent)choose('trailtent',tent.id,true);else choose('trailtent');return;}

      if(a==='today-ok'||a==='harvest-all'){if(a==='harvest-all')act({kind:'harvest',day:today});if(today!==null)commit({...s,todaySeen:today});panel=null;ui();return;}
      if(a==='to-fields'&&preview){const f=content.zones.find(z=>z.id==='fields'),p=content.locations.find(l=>l.id==='fields');explorer={x:p.x,y:p.y};pet={x:p.x+.4,y:p.y+.3};walking=[];preview={...preview,x:f.x+1,y:f.y+1,lastPlaced:false};camera={...camera,zoom:Math.max(1.2,camera.zoom)};scene?.focus(f.x+4,f.y+2.5,camera,true);persistView();tell('Welcome to Willow Fields: plenty of room to grow.');ui();return;}
      if(a==='pack-bed'){
        if(act({kind:'pack-bed',key:b.dataset.key,day:today})&&options.request?.noSpace){
          const r=options.request,n=fitOrder(s,r.family,r.each);if(n)options.request={...r,each:n,noSpace:false};
        }
        ui();return;
      }
      if(a==='harvest-bed'){act({kind:'harvest',key:b.dataset.key,day:today});ui();return;}
      if(a==='solve-pattern'&&pattern){const before=s.gems,key=pattern,v=host.querySelector('#camp-pattern-answer')?.value??'';if(act({kind:'solve-pattern',key,answer:v,day:today})){if((s.solved||[]).includes(key)){pattern=null;panel=null;
        // Counting the bed a guardian ordered delivers it there and then.
        const r=options.request;if(orderOpen()&&requestMet(s,r.family,r.each)&&act({kind:'claim-request',family:r.family,each:r.each,day:r.day})){tell(`${r.family} × ${r.each} = ${r.family*r.each}! ${r.name}’s order is delivered · +${s.gems-before} gems${s.gems-before===13?' (10 delivery + 3 new fact)':''}`);if(r.first)panel='first-done';}
        if(!panel)checkPatterns();}else panel='pattern';}ui();host.querySelector('#camp-pattern-answer')?.focus();return;}
      if(a==='skip-pattern'){if(pattern)skippedPatterns.add(pattern);pattern=null;panel=null;ui();return;}
      if(a==='claim-request'&&options.request){act({kind:'claim-request',family:options.request.family,each:options.request.each,day:options.request.day});panel='journal';ui();return;}
      if(a==='rename'){const v=host.querySelector('#camp-name')?.value??'';if(act({kind:'rename',name:v}))panel='journal';ui();return;}
      if(a==='sounds'){options.onToggleSound?.();ui();return;}
      if(a==='postcard'){panel='postcard';postcard=null;ui();makePostcard().then(url=>{if(disposed)return;postcard=url;if(!url){panel=null;tell('The camera needs the 3D view. Try again when your camp is showing.');}ui();});return;}
      if(a==='share-postcard'&&postcard){fetch(postcard).then(r=>r.blob()).then(b=>{const file=new File([b],'camp-postcard.jpg',{type:'image/jpeg'});return navigator.canShare?.({files:[file]})?navigator.share({files:[file],title:'Willowbrook Camp'}):null;}).catch(()=>{});return;}
      if(a==='arrivals-ok'||a==='arrivals-bag'||a==='arrivals-see'){commit({...s,arrivals:[]});panel=a==='arrivals-bag'?'bag':null;if(a==='arrivals-see'){camera={...camera,zoom:Math.max(1.3,camera.zoom)};scene?.focus(-5,2,camera,true);persistView();}dirty=true;ui();return;}
      if(a==='orbit-left'||a==='orbit-right'){camera=reframeCamera(camera,{angle:(camera.angle||0)+(a==='orbit-left'?-1:1)*Math.PI/4});persistView();dirty=true;return;}
      if(a==='home'){camera={x:0,y:0,zoom:1,angle:0};persistView();dirty=true;return;}
      if(a==='zoom-in'||a==='zoom-out'){camera=reframeCamera(camera,{zoom:camera.zoom*(a==='zoom-in'?1.16:1/1.16)});persistView();dirty=true;return;}
      if(a==='calm'||a==='quality'||a==='night'){commit({...s,[a==='quality'?'quality':a]:a==='quality'?(s.quality==='low'?'standard':'low'):!s[a]});resize();ui();return;}
      if(a==='undo'){if(undo&&undo.revision===s.revision){const previous=undo.before;previous.revision=s.revision+1;previous.camera={...camera};walking=[];onArrive=null;seated=null;building=null;activity='';explorer={...previous.explorer};pet={x:explorer.x+.5,y:explorer.y+.3};commit(previous);undoStack.pop();if(undoStack.length)undoStack[undoStack.length-1].revision=s.revision;undo=undoStack[undoStack.length-1]||null;if(preview)preview.lastPlaced=false;tell(undo?`Undone. ${undoStack.length} more step${undoStack.length===1?'':'s'} can be undone.`:'Last action undone, including supplies and project rewards.');}ui();return;}
      if(a==='close'||a==='cancel'){if(panel==='welcome')commit({...s,openingIntro:false});const brushed=!!preview?.brush;if(brushed)mode='explore';preview=null;selected=null;panel=null;if(brushed)checkPatterns();ui();host.querySelector(`[data-action="${mode}"]`)?.focus();return;}
      if(['explore','build','bag','journal','land','upgrades'].includes(a)){if((s.arrivals||[]).length)commit({...s,arrivals:[]});preview=null;selected=null;if(a==='explore'){mode='explore';panel=null;}else{mode=a==='build'?'build':mode;panel=panel===a?null:a;}ui();return;}
      if(a==='build-more'&&o){choose(o.type);preview.x=o.x;preview.y=o.y;preview.lastPlaced=true;scene?.focus(o.x+.5,o.y+.5,camera,true);ui();return;}
      if(a==='move'&&o){choose(o.type,o.id);return;}
      if(a==='store'&&o){act({kind:'store',id:o.id});return;}
      if(a==='upgrade'&&o&&catalog[o.type].next){choose(catalog[o.type].next,o.id,true);return;}
      if(a==='use'&&o){useObject(o);return;}
      if(preview){if(a==='rotate'&&catalog[preview.type].rotate)preview.r=(preview.r+1)%4;
        if(a?.startsWith('nudge-')){preview.lastPlaced=false;const [dx,dy]={'nudge-n':[0,-1],'nudge-s':[0,1],'nudge-w':[-1,0],'nudge-e':[1,0]}[a];preview.x=Math.max(content.bounds.minX,Math.min(content.bounds.maxX,preview.x+dx));preview.y=Math.max(content.bounds.minY,Math.min(content.bounds.maxY,preview.y+dy));}
        if(a==='confirm'){placePreview();return;}ui();host.querySelector(`[data-action="${a}"]`)?.focus();}
    }
    host.addEventListener('click',e=>{try{dispatch(e);}catch(error){fail('interaction',error);}},{signal});
    function visitLocation(id,instant=false){const place=content.locations.find(p=>p.id===id);if(!place)return;travel({x:place.x,y:place.y},()=>{scene?.focus(place.x+.5,place.y+.5,camera,true);if(id==='store'){panel='store';ui();}else if(id==='fish'){if(s.mastered>=3&&!s.challenge){panel='river';ui();}else startWoodland('fish');}else{if(id==='sanctuary')scene?.greet?.();panel=id==='sanctuary'?'sanctuary':'place-info';selectedGuardian=id;ui();}},(instant?'Hopping to ':'Walking to ')+place.name,instant);}
    function visitGuardian(family){const g=guardians.find(g=>g.family===family),pad=content.guardianPads.find(p=>p.family===family);if(!g?.defeated||!pad){tell('Win this realm battle to welcome its guardian.');return;}travel({x:pad.x,y:pad.y+1},()=>{selectedGuardian=family;panel='guardian';if(width<600)camera.zoom=Math.max(1.6,camera.zoom);scene?.focus(pad.x+.5,pad.y+.5,camera,true);ui();},'Visiting '+g.name);}
    function startWoodland(kind,target){if(kind==='land'&&s.land.includes(target)){const z=content.zones.find(z=>z.id===target),spots=[];for(let x=z.x;x<z.x+z.w;x++)for(let y=z.y;y<z.y+z.h;y++)spots.push({x,y});const point=spots.sort((a,b)=>Math.hypot(a.x-z.x-z.w/2,a.y-z.y-z.h/2)-Math.hypot(b.x-z.x-z.w/2,b.y-z.y-z.h/2)).find(p=>route(s,explorer,p)!==null);if(point)travel(point,()=>{mode='build';scene?.focus(z.x+z.w/2,z.y+z.h/2,camera,true);ui();},'Exploring '+z.name);else tell('Leave a route into this parcel.');return;}if(s.challenge){ui();return;}const begin=()=>{act({kind:'start-activity',activity:kind,target,questions:options.reviewQuestions?.()||[]});host.querySelector('#camp-review-answer')?.focus();};if(['fish','stone','order','bake','mill'].includes(kind)){begin();return;}const z=content.zones.find(z=>z.id===target),t=forest.find(t=>treeKey(t)===target);const point=kind==='land'?z:t?{x:Math.floor(t.x),y:Math.floor(t.z)}:null;if(!point)return;const spots=[];for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)if(Math.hypot(dx,dy)<=2)spots.push({x:point.x+dx,y:point.y+dy});const near=spots.sort((a,b)=>Math.hypot(a.x-explorer.x,a.y-explorer.y)-Math.hypot(b.x-explorer.x,b.y-explorer.y)).find(p=>route(s,explorer,p)!==null);if(near)travel(near,begin,kind==='land'?'Opening '+z.name:'Walking to a forest tree');else tell('Leave a route to this part of the woods.');}
    function resumeBuild(){if(!s.construction||building||walking.length||s.challenge)return;const o=s.objects.find(o=>o.id===s.construction.objectId);if(!o)return;const near=entrances(o).find(p=>route(s,explorer,p)!==null);if(!near){tell('Leave a route to your building, or choose Finish now.');return;}if(calm()){finishAndMoveIn();return;}travel(near,()=>{building={id:o.id,started:performance.now()};heading=Math.atan2(o.x-explorer.x,o.y-explorer.y);activity='Building '+catalog[o.type].name;ui();},'Carrying supplies to '+catalog[o.type].name);}
    function gather(index){const source=sources[index];if(!source)return;const to=entrances({...source,type:'lantern',r:0}).find(p=>route(s,explorer,p)!==null);if(to)travel(to,()=>act({kind:'gather',source:index}),'Gathering fallen wood');else tell('Leave an opening so you can reach the wood.');}
    function placePreview(){const p={...preview};if(act({kind:p.upgrade?'upgrade':p.id?'move':'place',...p})){if(p.brush)preview={...p,lastPlaced:true};else checkPatterns();}ui();return;}
    function tap(px,py){if(paused)return;if(s.challenge)return;if(walking.length){skipWalk();return;}if(pendingActivity){pendingActivity=null;ui();return;}if(focusedPanel()){panel=null;ui();return;}const p=cell(px,py);if(preview){preview.x=p.x;preview.y=p.y;preview.lastPlaced=false;if(preview.brush)placePreview();else ui();return;}
      const hit=scene?.pick(px,py);
      if(hit?.guardian!==undefined){visitGuardian(hit.guardian);return;}
      if(hit?.location==='signpost'){panel='travel';selected=null;ui();return;}
      if(hit?.location){visitLocation(hit.location);return;}
      // Reviews never start from a stray tap: the child confirms first.
      if(hit?.tree){offerActivity('tree',hit.tree);return;}
      if(hit?.land){if(s.land.includes(hit.land))startWoodland('land',hit.land);else offerActivity('land',hit.land);return;}
      if(hit?.discovery){const d=discoveries.find(d=>d.id===hit.discovery);if(d)travel({x:d.x,y:d.y},null,`Exploring ${d.name}`);return;}
      if(hit?.source!==undefined){gather(hit.source);return;}
      if(hit?.id){selected=hit.id;ui();return;}
      const ground=s.objects.find(o=>catalog[o.type].layer==='surface'&&o.x===p.x&&o.y===p.y);if(mode==='build'&&ground){selected=ground.id;ui();return;}
      if(mode==='explore'&&worldInside(p.x,p.y))travel(p);else{selected=null;ui();}
    }
    canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1)gesture={x:e.clientX,y:e.clientY,cx:camera.x,cy:camera.y,moved:false};if(pointers.size===2){const [a,b]=[...pointers.values()];gesture={pinch:Math.hypot(a.x-b.x,a.y-b.y),zoom:camera.zoom,moved:true};}},{signal});
    canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2&&gesture?.pinch){const [a,b]=[...pointers.values()];camera=reframeCamera(camera,{zoom:gesture.zoom*Math.hypot(a.x-b.x,a.y-b.y)/gesture.pinch});}else if(pointers.size===1&&gesture&&!gesture.pinch){const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.hypot(dx,dy)>8)gesture.moved=true;if(gesture.moved){camera.x=gesture.cx+dx;camera.y=gesture.cy+dy;}}dirty=true;},{signal});
    function endPointer(e,cancel=false){if(!pointers.has(e.pointerId))return;const wasTap=!cancel&&pointers.size===1&&gesture&&!gesture.moved;pointers.delete(e.pointerId);if(wasTap){const r=canvas.getBoundingClientRect();tap(e.clientX-r.left,e.clientY-r.top);}if(!pointers.size){gesture=null;persistView();}else gesture={moved:true,pinch:true};}
    canvas.addEventListener('pointerup',e=>endPointer(e),{signal});canvas.addEventListener('pointercancel',e=>endPointer(e,true),{signal});
    canvas.addEventListener('wheel',e=>{e.preventDefault();camera=reframeCamera(camera,{zoom:camera.zoom*(e.deltaY>0?.93:1.07)});persistView();dirty=true;},{passive:false,signal});
    host.addEventListener('keydown',e=>{if(s.challenge&&e.key==='Enter'&&e.target.id==='camp-review-answer'){e.preventDefault();host.querySelector('[data-action="answer-review"]')?.click();return;}if(e.key==='Escape'){preview=null;panel=null;selected=null;ui();return;}if(!preview)return;const keys={ArrowUp:'nudge-n',ArrowDown:'nudge-s',ArrowLeft:'nudge-w',ArrowRight:'nudge-e',r:'rotate'};if(keys[e.key]){e.preventDefault();host.querySelector(`[data-action="${keys[e.key]}"]`)?.click();}},{signal});
    function resizeUnsafe(){const oldScale=width&&height?Math.min(height/19,width/18):0;width=host.clientWidth||root.innerWidth;height=host.clientHeight||root.innerHeight;if(oldScale){const ratio=Math.min(height/19,width/18)/oldScale;camera.x*=ratio;camera.y*=ratio;}scene?.resize(width,height,s.quality);dirty=true;}
    function resize(){try{resizeUnsafe();}catch(error){fail('resize',error);}}
    /* Frame pacing is measured on the child's own device. A slow camp is offered low power once; nothing changes without a tap. */
    const frameTimes=[];let lastFrame=0,slowOffered=false;
    function samplePace(t){
      const d=lastFrame?t-lastFrame:0;lastFrame=t;if(d<=0||d>1000)return;
      frameTimes.push(d);if(frameTimes.length>240)frameTimes.shift();
      if(frameTimes.length%60===0){const sorted=[...frameTimes].sort((a,b)=>a-b),median=sorted[Math.floor(sorted.length/2)],p95=sorted[Math.floor(sorted.length*.95)];
        root.CampPerf={median:Math.round(median*10)/10,p95:Math.round(p95*10)/10,samples:frameTimes.length,quality:s.quality||'standard',at:new Date().toISOString()};
        if(!slowOffered&&frameTimes.length>=180&&median>40&&s.quality!=='low'){slowOffered=true;const el=host.querySelector('.cv2-recovery-banner');if(el&&!recovery)el.innerHTML='<span>Willowbrook is running slowly on this device. Low power keeps it smooth and keeps everything you built.</span><button data-action="restart-low">Use low power</button><button data-action="dismiss-slow">Not now</button>';}}
    }
    function frame(t){if(disposed||paused){raf=0;lastFrame=0;return;}raf=requestAnimationFrame(frame);samplePace(t);try{frameWorld(t);}catch(error){fail('render',error);}}
    function frameWorld(t){if(document.hidden){last=t;return;}const gap=s.quality==='low'?33:16;if(t-last<gap)return;const dt=Math.min(.05,(t-last)/1000||.016);last=t;
      if(s.construction&&!s.challenge&&!panel)resumeBuild();if(building&&performance.now()-building.started>3500)finishAndMoveIn();
      if(walking.length){const dest=walking[0],dx=dest.x-explorer.x,dy=dest.y-explorer.y,len=Math.hypot(dx,dy),step=dt*2.8;heading=Math.atan2(dx,dy);if(calm()||len<step){explorer={...dest};walking.shift();if(!walking.length)arrive();}else{explorer.x+=dx/len*step;explorer.y+=dy/len*step;}petTrail.push({...explorer});if(petTrail.length>10)pet=petTrail.shift();if(calm())pet={...explorer};scene?.follow(explorer,camera);dirty=true;}
      if(activityUntil&&t>activityUntil){activity='';activityUntil=0;seated=null;ui();}
      if(scene&&(dirty||!calm())){const started=performance.now();scene.render({save:s,camera,explorer,pet,heading,walking:walking.length>0,seated,preview:preview?.lastPlaced?null:preview,selected,mode,calm:calm(),activity,building:building?{id:building.id,progress:Math.min(1,(t-building.started)/3500)}:null},t);const elapsed=performance.now()-started;metrics.frames++;metrics.total+=elapsed;metrics.worst=Math.max(metrics.worst,elapsed);if(metrics.frames%60===0){canvas.dataset.submitMs=(metrics.total/metrics.frames).toFixed(1);canvas.dataset.drawCalls=String(scene.stats().calls);canvas.dataset.triangles=String(scene.stats().triangles);canvas.dataset.geometries=String(scene.stats().geometries);canvas.dataset.textures=String(scene.stats().textures);}dirty=false;}
    }
    root.addEventListener('resize',resize,{signal});document.addEventListener('visibilitychange',()=>{if(document.hidden)persistView();dirty=true;},{signal});
    tell('Opening the woodland…');
    loadTimer=setTimeout(()=>fail('loading-timeout','No world loaded within 15 seconds. Try again or reload while online.'),15000);
    (options.loadScene?options.loadScene():import('./camp-v2-scene.js')).then(module=>{
      if(disposed||recovery)return;
      scene=module.createScene(canvas,{today,patterns,riverBank:options.riverBank,friends:options.friends||[],season:options.season||'summer',catalog,footprint,sources,world,avatar,guardians,placementReason,ownerName:options.ownerName||'',visitor:options.visitor??null,goldRealms:options.goldRealms||[],lowPower:s.quality==='low',
        onContextRestored:()=>{if(disposed||!scene||!paused)return;paused=false;recovery=null;raf=requestAnimationFrame(frame);host.classList.remove('cv2-no-webgl');canvas.setAttribute('aria-label','3D woodland camp. Tap to walk, drag to pan. Backpack offers accessible object controls.');dirty=true;recoveryBanner();ui();tell('Your woodland is ready again.');},
        onContextLost:()=>fail('context-lost','The browser released its WebGL graphics context. This can happen after backgrounding or under memory pressure.')});
      if(recovery){scene?.dispose();scene=null;return;}
      clearTimeout(loadTimer);paused=false;resize();if(panel==='lanterns')focusLanterns();ui();if(!paused&&!raf)raf=requestAnimationFrame(frame);
      if(navigator.serviceWorker)navigator.serviceWorker.ready.then(reg=>{if(!disposed)reg.active?.postMessage({type:'CACHE_CAMP_3D'});}).catch(()=>{});
      options.onPlace?.(placeOf(Math.round(explorer.x),Math.round(explorer.y)));
      if(depotView)openDepot();
      else if(millView)openMill();
      else if(beaconView)openBeacon();
      else if(groveView)visitLocation('sanctuary',true);
      else if(!recovery&&panel!=='lanterns')tell(options.notice||(options.visitorName?options.visitorName+(calm()?' came to visit the Story Stones today!':' is walking over from the Guardian Grove to visit the Story Stones!'):'Welcome to Willowbrook. Your clearing is part of a bigger world.'));
    }).catch(error=>fail('world-load',error));
    resize();ui();raf=requestAnimationFrame(frame);
    return {openDepot,openMill,openBeacon,openLanterns,openGrove(){if(disposed||s.challenge)return;groveView=true;if(scene)visitLocation('sanctuary',true);},openGoal(type){if(disposed||!root.CampGoals?.valid(catalog,type))return;const g=root.CampGoals.view(catalog,s,type);if(g.placed){selected=g.placed.id;panel=null;frameObject(g.placed);ui();}else if(g.ready&&!s.construction){choose(type,g.predecessor?.id||null,!!g.predecessor);}else{panel=g.remaining||s.construction?'journal':'goal-supplies';preview=null;selected=null;ui();tell(s.construction?'Finish your current construction first.':g.remaining?'Complete '+g.remaining+' more Realm Challenges for this blueprint.':'Gather fallen wood, earn gems in learning adventures, or collect river stones.');}},dispose(){if(disposed)return;persistView();disposed=true;clearTimeout(loadTimer);abort.abort();cancelAnimationFrame(raf);try{scene?.dispose();}catch{};scene=null;host.classList.remove('cv2-three','cv2-no-webgl');host.innerHTML='';}};
    }catch(error){disposed=true;clearTimeout(loadTimer);abort.abort();cancelAnimationFrame(raf);try{scene?.dispose();}catch{}throw error;}
  }
  root.CampV2={syncValley,depotLoad,millPlanks,syncDepot,fitOrder,orderSpot,orderRows,rehome,reframeCamera,content,buildable,unlockReason,syncProgress,grantKits,autoPlace,patterns,mathable,request,requestMet,ready,bedYield,world,catalog,COLS,ROWS,sources,fresh,freshExpedition,validSave,migrateSave,footprint,placementReason,route,command,awardLearning,mount};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.CampV2;
})(typeof window!=='undefined'?window:globalThis);
