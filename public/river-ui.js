/* Beyond Mount Twelve — one map and one changing activity panel. */
const RiverJourney=(()=>{
  'use strict';
  const Q=RiverQuest,C=RiverChart,A=RiverArt;
  const {names,sites,margin,height}=C;
  const stories=[
    'The pass is buried in snow. Three crews are waiting for bread before they can dig through.',
    'The crews made it! Tie the logs into bundles so they can float down to Millie.',
    'Both riverbanks need water. Help Millie rebuild the wheels that feed the two canals.',
    'An orchard hides behind the old press. Imagine a fruit cart rolling home to your mill.',
    'Beyond the pine trees, a crane lifts blue stone. Imagine a slate landing by your mill.',
    'Two rivers meet beneath a lifting bridge. A ferry waits for the first passengers.',
    'Nine arches carry water high above the valley. Can you spot the little farms below?',
    'The river reaches the Glass Sea. What do you think lies beyond those islands?'
  ];
  let host,paper,panel,view,selection,daylight,zoom,abort,mode,lastPaint;
  let receipt,packed,cheer='';
  const progress=()=>state.river;
  const calm=()=>state.settings.calm||prefersReducedMotion();
  const btn=(id,text,cls='')=>`<button class="${cls}" data-rv="${id}">${text}</button>`;
  const main=(id,label)=>btn(id,label,'rv-main');
  const speaker=t=>window.Narrator?.button(t)||'';
  const known=()=>REALM_ORDER.filter(f=>state.realms[f].conquered);
  const early=()=>!allConquered();
  // Timber Yard and Splitwheel share by threes and fours, so those two realms clear their trail.
  const valleyOpen=()=>[3,4].every(f=>state.realms[f].conquered);
  const petName=f=>REALMS[f].petName.split(' ')[0];
  const pending=()=>HighPass.waitingFor(progress().pass,known()).map(family=>({family,guide:petName(family)}));
  function open(){
    if(!HighPass.isOpen(known())){toast('Restore Ten City, Double River and High-Five Harbor to find the tunnel.');return;}
    dayOffers().pass=true;
    showScreen('screen-river');
  }
  /* The work table on screen: whose rules, whose button prefix. */
  function table(){
    const s=progress();
    if(selection===0)return {p:s.pass,task:()=>HighPass.task(s.pass),prefix:'hp-',evidence:HighPass.evidence};
    const id=Q.works[selection];return {id,p:s[id],task:()=>Worksite.task(id,s[id]),prefix:'ws-',evidence:Worksite.evidence};
  }
  function visit(i){open();if(host)choose(i);}
  function visitMill(){
    visitCamp();
    campV2Session?.openMill();
  }
  const visitPass=()=>visit(0);
  /* Straight to a restored realm's delivery; a load already on the table is finished first. */
  function deliver(family){
    visitPass();
    if(host)pass('special'+family);
  }
  function dispose(){
    if(!host)return;
    abort.abort();host.replaceChildren();host=paper=view=panel=null;
  }
  function mount(){
    dispose();
    if(!HighPass.isOpen(known())){showScreen('screen-map');return;}
    MapChart.release();
    state.river=Q.normalize(state.river);
    const s=progress();
    abort=new AbortController();
    const {signal}=abort;
    host=$('screen-river');daylight=!state.campV2?.night;zoom=false;lastPaint='';
    selection=Q.active(s)??Q.current(s);
    receipt=null;
    host.innerHTML=`<header class="rv-bar"><button data-rv="leave" class="rv-back" aria-label="Return to the ${early()?'realm map':'Mount Twelve map'}">‹ <span>${early()?'Realms':'Mount Twelve'}</span></button>
      <h1 tabindex="-1"><small>THE NORTHERN ATLAS &nbsp; · &nbsp; II</small>The Divided Kingdom</h1>
      ${btn('home','Camp ↗')}</header>
      ${saveWarningMarkup()}
      <div class="rv-content">
        <div class="rv-atlas">
          <div class="rv-view" aria-label="Scroll along the river" tabindex="0">
            <div class="rv-paper">
              <div class="rv-land"><img alt=""><img alt="" class="rv-ink"><canvas aria-hidden="true"></canvas></div>
              <svg class="rv-life" viewBox="0 -${margin} 864 ${height}" aria-hidden="true"></svg>
              ${sites.map(({x,y},i)=>`<button class="rv-pin" data-rv="pin${i}" style="left:${100*x/864}%;top:${100*(y+6+margin)/height}%"><i></i><span>${names[i]}</span></button>`).join('')}
            </div>
          </div>
          <div class="rv-tools">${btn('look','◎ Find')}${btn('zoom','Zoom +')}${btn('sky','Dusk')}</div>
          <div class="rv-loading" role="status">Drawing the northern valley…</div>
        </div>
        <section class="rv-panel" aria-label="River adventure"></section>
      </div>`;
    paper=host.querySelector('.rv-paper');view=host.querySelector('.rv-view');panel=host.querySelector('.rv-panel');
    const scale=innerWidth<=550?1:1.5;
    Object.assign(paper.querySelector('canvas'),{width:C.size(scale).w,height:C.size(scale).h});
    host.addEventListener('click',handle,{signal});
    host.addEventListener('keydown',e=>{
      if(e.key==='Escape')run(['pass','work','load'].includes(mode)?'map':'leave');
      else if(mode==='load'&&!packed&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat){
        const id=/^[0-9]$/.test(e.key)?'key'+e.key:e.key==='Backspace'?'erase':null;
        if(id){e.preventDefault();run('pl-'+id);}
      }
      else if(['pass','work'].includes(mode)&&!receipt&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat){
        const {p,task,prefix}=table();
        if(!p.help&&task()?.kind==='solve'){
          const id=/^[0-9]$/.test(e.key)?'key'+e.key:e.key==='Backspace'?'erase':null;
          if(id){e.preventDefault();run(prefix+id);}
        }
      }
    },{signal});
    window.addEventListener('resize',()=>locate(false),{signal});
    window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change',()=>{lastPaint='';refresh();},{signal});
    refreshSaveStatus();
    show(!s.seen?'intro':'map');
    locate(false);host.querySelector('h1').focus({preventScroll:true});
    paintPaper(scale,signal);
  }
  async function paintPaper(scale,signal){
    const loading=host.querySelector('.rv-loading');
    try{
      const data=await MapChart.riverPaper(scale);
      if(signal.aborted)return;
      await Promise.all([...paper.querySelectorAll('img')].map(async(img,i)=>{
        const url=URL.createObjectURL(i?data.ink:data.pencil);
        try{img.src=url;await img.decode();}finally{URL.revokeObjectURL(url);}
      }));
      if(!signal.aborted){paper.classList.add('rv-drawn');loading.remove();}
    }catch{
      if(!signal.aborted)loading.innerHTML=btn('retry','Redraw the valley');
    }
  }
  function locate(smooth=true){
    if(!view)return;
    const {x,y}=sites[selection],w=paper.offsetWidth,h=paper.offsetHeight;
    // Centre the whole fork at normal zoom so both directions stay in sight.
    const fork=!zoom&&selection>=2&&selection<=4;
    const centre=fork?432:x;
    const above=selection===2&&fork?Math.min(view.clientHeight-52,Math.max(view.clientHeight*.49,h*(y-sites[4].y)/height+12)):view.clientHeight*.49;
    view.scrollTo?.({top:h*(y+margin)/height-above,left:w*centre/864-view.clientWidth/2,behavior:smooth&&!calm()?'smooth':'instant'});
  }
  function refresh(){
    const s=progress(),level=Q.level(s),key=[s.bank,level,daylight,calm()].join('/');
    if(lastPaint!==key){
      lastPaint=key;
      const ink=paper.querySelector('.rv-ink');
      const areas=sites.slice(0,level).map(({x,y},i)=>`radial-gradient(circle at ${100*x/864}% ${100*(y+margin)/height}%,black ${i===0?11:9}%,transparent ${i===0?21:18}%)`);
      ink.style.opacity=areas.length?1:0;
      ink.style.maskImage=ink.style.webkitMaskImage=areas.join(',');
      paper.classList.toggle('rv-dusk',!daylight);
      paper.querySelector('svg').innerHTML=C.decorate(paper.querySelector('canvas'),level,calm(),!daylight,s.bank);
      host.querySelector('[data-rv=sky]').textContent=daylight?'Dusk':'Dawn';
    }
    paper.querySelectorAll('.rv-pin').forEach((b,i)=>{
      b.setAttribute('aria-pressed',i===selection);
      b.classList.toggle('done',i<level);
      b.classList.toggle('rv-marked',i===3&&s.bank==='pear'||i===4&&s.bank==='slate');
      b.querySelector('i').textContent=i<level?'✓':i===3?'W':i===4?'E':i>=5?'✧':i+1;
      b.setAttribute('aria-label',names[i]+(i<level?', restored':i===Q.current(s)&&i<3?', ready':', preview')+(b.classList.contains('rv-marked')?', your flag':''));
      if(i<3){
        const n=Q.starsAt(s,i);
        b.querySelector('span').textContent=names[i]+' '+'★'.repeat(n)+'☆'.repeat(3-n);
        b.setAttribute('aria-label',b.getAttribute('aria-label')+', '+n+' of 3 stars');
      }
    });
  }
  function handle(e){
    const button=e.target.closest('[data-rv]');
    if(button&&host.contains(button))run(button.dataset.rv);
  }
  function show(next,focus=true){
    mode=next;Narrator.reset();
    host.classList.toggle('rv-expedition',['pass','work','load'].includes(next));
    if(next!=='pass'&&next!=='work')receipt=null;
    if(next!=='load'){packed=null;cheer='';}
    refresh();render();
    panel.scrollTop=0;
    if(focus)panel.querySelector('h2')?.focus({preventScroll:true});
  }
  function choose(i){
    selection=i;show('map');locate();
  }
  /* Division has its own memory, so what is learned here comes back in later warm-ups. */
  function remember(event){if(event)DivisionMemory.record(state.division,{...event,day:dateKey()});}
  function pass(id){
    const s=progress(),{p,task:read,evidence}=table(),site=selection,day=dateKey(),screen=site===0?'pass':'work';
    if(id==='depot'&&HighPass.stars(s.pass)>=2){
      visitCamp();campV2Session?.openDepot();return;
    }
    if(id==='start'||id==='continue'){
      if(site>0&&!valleyOpen())return;
      if(Q.begin(s,site,day,known())===false)return;
      receipt=null;s.seen=true;saveState();show(screen);return;
    }
    if(id.startsWith('special')&&site===0){
      if(!known().includes(+id.slice(7)))return;
      receipt=null;s.seen=true;
      if(!HighPass.deliver(p,+id.slice(7)))Q.begin(s,0,day,known());
      saveState();show('pass');return;
    }
    if(mode!==screen||receipt)return;
    const task=read(),practice=p.practice!=null;
    const result=Q.act(s,site,id,day);
    if(!result)return;
    remember(evidence(task,id,result));
    if(['win','learn','restore','rest','master','trip'].includes(result)){
      receipt={task,practice,id:result};
      markExpedition('learn');
      state.journey.days=[...new Set([...state.journey.days,day])].sort().slice(-35);
      if(result==='restore'&&state.campV2)state.campV2=CampV2.awardLearning(state.campV2,0);
      if(['rest','master','trip'].includes(result)&&state.campV2?.depotStars)state.campV2.delivery=true;
      if(result==='trip'&&task.special!=null)state.gems+=5;
      if(['rest','master','trip'].includes(result)&&state.campV2?.millStyle&&!state.campV2.mills&&CampV2.validSave(state.campV2))
        state.campV2={...state.campV2,mills:1,revision:state.campV2.revision+1};
      saveState();
      if(result==='win')sfx.ok();else sfx.win();
      show(screen);return;
    }
    saveState();
    if(result==='help'||result==='retry'){show(screen);return;}
    click();
    const t=read();
    if(!task.equal&&t.equal){show(screen);return;}
    const scroll=panel.scrollTop;
    if(result==='type'){
      panel.querySelector('output').textContent=p.entry||'?';
      panel.querySelector('[data-rv='+(site===0?'hp':'ws')+'-check]').disabled=!p.entry;
      return;
    }
    const sheet=panel.querySelector('.hp-table');
    const before=task.piles||[];
    while(sheet.lastElementChild&&!sheet.lastElementChild.matches('.hp-guide'))sheet.lastElementChild.remove();
    sheet.insertAdjacentHTML('beforeend',site===0?HighPassUI.table(p,t):WorksiteUI.table(p,t));
    if(!calm()){
      const trays=sheet.querySelectorAll('.hp-load');
      if(t.kind==='pack')trays[trays.length-1]?.classList.add('hp-drop');
      else trays.forEach((tray,i)=>{if(t.piles[i]>before[i])tray.querySelectorAll('g')[t.piles[i]-1]?.classList.add('hp-drop');});
    }
    panel.scrollTop=scroll;
    const prefix=site===0?'hp-':'ws-',target=panel.querySelector('[data-rv="'+prefix+id+'"]')||panel.querySelector('.hp-crates button, .hp-table .rv-main');
    target?.focus({preventScroll:true});
  }
  /* A practice load: quick questions, one after another, with a pause only when something needs a look. */
  function load(id){
    const s=progress(),L=s.loads[selection],site=selection,day=dateKey();
    if(id==='start'){
      const due=DivisionMemory.due(state.division,day).map(e=>e.key);
      if(!Q.beginLoad(s,site,known(),{due}))return;
      packed=null;cheer='';s.seen=true;saveState();show('load');return;
    }
    if(mode!=='load'||packed)return;
    const task=PracticeLoads.task(L,site),run=L.run,asked=run?.queue.filter(x=>x.kind==='story'||x.kind==='bare').length;
    const result=PracticeLoads.act(L,site,id,day);
    if(!result)return;
    // act() returns 'right' or a finished load for a correct answer; 'help' otherwise.
    remember(PracticeLoads.evidence(task,id,result));
    if(result==='type'){
      saveState();click();
      panel.querySelector('output').textContent=L.run.entry||'?';
      panel.querySelector('[data-rv=pl-check]').disabled=!L.run.entry;return;
    }
    cheer=id==='check'&&result!=='help'?`${task.total} ÷ ${task.divisor} = ${task.answer}`:'';
    if(result==='round'||result==='opened'){
      packed={id:result,right:run.right,asked};
      markExpedition('learn');
      state.journey.days=[...new Set([...state.journey.days,day])].sort().slice(-35);
      // Two loads a day pay gems, so practice is worth doing and not worth farming.
      if(L.today.n<=2)state.gems+=4;
      if(result==='opened')confetti(50);
      sfx.win();
    }else if(result==='right')sfx.ok();
    saveState();show('load');
  }
  function run(id){
    const s=progress();
    if(id==='leave'){showScreen('screen-map');return;}
    if(id==='mill'){visitMill();return;}
    if(id==='hp-home'){visitCamp();campV2Session?.openDepot();return;}
    if(id==='home'){visitCamp();return;}
    if(id==='retry'){mount();return;}
    if(id==='sky'){daylight=!daylight;refresh();return;}
    if(id==='zoom'){
      zoom=!zoom;paper.classList.toggle('rv-zoom',zoom);
      host.querySelector('[data-rv=zoom]').textContent=zoom?'Zoom −':'Zoom +';locate(false);return;
    }
    if(id==='look'){locate();return;}
    if(id.startsWith('pin')){choose(+id.slice(3));return;}
    if(id.startsWith('pl-')&&selection<3){load(id.slice(3));return;}
    if(id.startsWith(selection===0?'hp-':'ws-')&&selection<3){pass(id.slice(3));return;}
    if(id==='start'||id==='map'||id==='next'){
      if(id==='start'&&!calm()){
        paper.classList.add('rv-unfold');
        paper.addEventListener('animationend',()=>paper?.classList.remove('rv-unfold'),{once:true});
      }
      if(!s.seen){s.seen=true;saveState();sfx.ok();}
      choose(id==='map'?selection:Q.current(s));return;
    }
    if(id==='pear'||id==='slate'){
      if(s.solved!==4)return;
      s.bank=id;saveState();sfx.ok();choose(id==='pear'?3:4);return;
    }
  }
  function render(){
    const s=progress(),i=selection,level=Q.level(s);
    if(mode==='load'){
      const lesson=PracticeLoadsUI.lesson(s.loads[i],i,dateKey(),{done:packed,cheer,onward:i<2&&valleyOpen()});
      panel.innerHTML=lesson.html;sayAuto(lesson.spoken);return;
    }
    const practice=i<3&&Q.starsAt(s,i)>=2&&i<=Q.current(s)?PracticeLoadsUI.block(s.loads[i],i,dateKey(),valleyOpen()):'';
    if(i===0&&mode!=='intro'){
      const placed=state.campV2?.objects?.some(o=>o.type==='depot');
      if(mode==='pass'){
        const lesson=HighPassUI.lesson(s.pass,receipt,placed,petName(receipt?.task?.special??s.pass.special??2),early()&&!valleyOpen());
        panel.innerHTML=lesson.html;sayAuto(lesson.spoken);
      }else panel.innerHTML=HighPassUI.card(s,dateKey(),placed,{pending:pending(),early:early()&&!valleyOpen(),practice});
      return;
    }
    // Timber Yard and Splitwheel share one template; only what they earn differs.
    if((i===1||i===2)&&mode!=='intro'&&valleyOpen()&&i<=Q.current(s)){
      const id=Q.works[i],p=s[id],n=Q.starsAt(s,i);
      const home=i===2&&n>=2?main('mill',state.campV2?.millStyle?'Visit my watermill':'Build the second wheel →'):i===1&&n>=2?btn('hp-home','Visit my supply depot'):'';
      if(mode==='work'){
        const next=i===1&&receipt?.id==='restore'&&!s.loads[1].open?main('pl-start','Pack a practice raft →'):'';
        const lesson=WorksiteUI.lesson(id,p,receipt,home+next);
        panel.innerHTML=lesson.html;sayAuto(lesson.spoken);return;
      }
      const flags=i===2&&level===3?`<p class="hp-note">Which bank would you visit first? Both are previews.</p><div class="rv-row">${btn('pear',(s.bank==='pear'?'✓ ':'')+'West · Pears')}${btn('slate',(s.bank==='slate'?'✓ ':'')+'East · Slate')}</div>`:'';
      const onward=i<Q.current(s)?btn('next','Continue to '+names[Q.current(s)]+' ↑'):'';
      const note=n<2?`<p class="hp-note">${i===1?'Two stars bring twice the wood to your depot. Then practice rafts open the mill.':'Two stars earn a second wheel for Willowbrook.'}</p>`:'';
      const card=WorksiteUI.card(id,p,dateKey(),home+flags+onward+note,practice);
      panel.innerHTML=card.html;return;
    }
    const heading=(tag,title)=>`<small>${tag}</small><h2 tabindex="-1">${title}</h2>`;
    const words=t=>`<div class="rv-voice"><p>${t}</p>${speaker(t)}</div>`;
    const meter=`<div class="rv-meter">${[0,1,2].map(j=>`<i class="${j<level?'filled':''}"></i>`).join('')}<b>${level} of 3 restored</b></div>`;
    const tag=i>=3?'Beyond the fork · Preview':'Chapter one &nbsp; / &nbsp; Stop '+(i+1);
    const next=main('next',i>Q.current(s)?'Back to '+names[Q.current(s)]:'Find '+names[Q.current(s)]+' ↑');
    let body='',scene=i,spoken='';
    if(mode==='intro'){
      scene=-1;
      spoken=early()?'A fox with a lantern found an old tunnel under the mountains! Her name is Pip, and her crews are snowed in at High Pass. Can you help them share their supplies?':'A light answered from the other side of Mount Twelve! Millie needs your help to bring water back to the valley.';
      body=heading(early()?'A light in the snow':'A letter from Millie',early()?'Through the old tunnel':'Beyond the mountains')+words(spoken)+main('start','Unfold the new map ↑');
    }else if((i===1||i===2)&&!valleyOpen()){
      spoken='Snow still blocks this trail. Restore Triple Jungle and Squarestone Valley, and your ×3 and ×4 facts will clear it.';
      body=heading('Further up the river',names[i])+words(spoken)+main('leave','Back to the realms')+btn('pin0','See High Pass');
    }else if(i<3&&i>Q.current(s)){
      body=heading('Further up the river',names[i])+words(Q.starsAt(s,Q.current(s))>=2?'This trail opens when division is sticking. Pack practice loads at '+names[Q.current(s)]+' on two different days.':'Earn two stars at '+names[Q.current(s)]+', then pack some practice loads, to open this part of the trail.')+next;
    }else if(i>=3){
      const bank=i===3?'pear':'slate';
      body=heading(tag,names[i])+words(stories[i])+
        (level===3&&i<=4?(s.bank===bank?'<strong>✓ Marked on your map</strong>':main(bank,'Mark this bank first'))+btn('mill','Visit Millie at home'):'')+
        next;
    }
    panel.innerHTML=A.scene(scene,level>i)+'<div class="rv-sheet">'+body+meter+'</div>';
    if(spoken)sayAuto(spoken);
  }
  return {deliver,visit,open,mount,dispose,visitMill,visitPass};
})();
