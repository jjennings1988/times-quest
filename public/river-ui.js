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
  const rewards=['The crews dug a trail to the timber yard. Look for their tent on the map.','The logs reached Splitwheel! The millwrights have timber for the wheels.','Water flows down both channels again. Millie sent a second wheel design home!'];
  let host,paper,panel,view,selection,daylight,zoom,abort,mode,feedback,lastPaint;
  let receipt;
  const progress=()=>state.river;
  const calm=()=>state.settings.calm||prefersReducedMotion();
  const btn=(id,text,cls='')=>`<button class="${cls}" data-rv="${id}">${text}</button>`;
  const main=(id,label)=>btn(id,label,'rv-main');
  const speaker=t=>window.Narrator?.button(t)||'';
  function open(){
    if(!allConquered()){toast('Restore every realm to cross the pass.');return;}
    showScreen('screen-river');
  }
  function visitMill(){
    visitCamp();
    campV2Session?.openMill();
  }
  function visitPass(){
    open();
    if(host)choose(0);
  }
  function dispose(){
    if(!host)return;
    abort.abort();host.replaceChildren();host=paper=view=panel=null;
  }
  function mount(){
    dispose();
    if(!allConquered()){showScreen('screen-map');return;}
    MapChart.release();
    state.river=Q.normalize(state.river);
    const s=progress();
    abort=new AbortController();
    const {signal}=abort;
    host=$('screen-river');daylight=!state.campV2?.night;zoom=false;lastPaint='';
    selection=s.pass.active?0:s.work?Q.task(s).site:Q.current(s);
    receipt=null;
    host.innerHTML=`<header class="rv-bar"><button data-rv="leave" class="rv-back" aria-label="Return to Mount Twelve">‹ <span>Mount Twelve</span></button>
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
      if(e.key==='Escape')run(['pass','task','win'].includes(mode)?'map':'leave');
      else if(mode==='pass'&&!receipt&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat){
        const p=progress().pass;
        if(!p.help&&HighPass.task(p)?.kind==='solve'){
          const id=/^[0-9]$/.test(e.key)?'key'+e.key:e.key==='Backspace'?'erase':null;
          if(id){e.preventDefault();run('hp-'+id);}
        }
      }
    },{signal});
    window.addEventListener('resize',()=>locate(false),{signal});
    window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change',()=>{lastPaint='';refresh();},{signal});
    refreshSaveStatus();
    show(!s.seen?'intro':s.work?'resume':'map');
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
      b.setAttribute('aria-label',names[i]+(i<level?', restored':i===level&&i<3?', ready':', preview')+(b.classList.contains('rv-marked')?', your flag':''));
      if(i===0){
        b.querySelector('span').textContent=names[i]+' '+HighPassUI.stars(s.pass);
        b.setAttribute('aria-label',b.getAttribute('aria-label')+', '+HighPass.stars(s.pass)+' of 3 stars');
      }
    });
  }
  function handle(e){
    const button=e.target.closest('[data-rv]');
    if(button&&host.contains(button))run(button.dataset.rv);
  }
  function show(next,focus=true){
    mode=next;feedback='';Narrator.reset();
    host.classList.toggle('rv-solving',next==='task');
    host.classList.toggle('rv-expedition',next==='pass');
    if(next!=='pass')receipt=null;
    refresh();render();
    panel.scrollTop=0;
    if(focus)panel.querySelector('h2')?.focus({preventScroll:true});
  }
  function choose(i){
    selection=i;show('map');locate();
  }
  function pass(id){
    const s=progress(),p=s.pass,day=dateKey();
    if(id==='depot'&&HighPass.stars(p)>=2){
      visitCamp();campV2Session?.openDepot();return;
    }
    if(id==='start'||id==='continue'){
      receipt=null;s.seen=true;Q.begin(s,0,day);saveState();show('pass');return;
    }
    if(mode!=='pass'||receipt)return;
    const task=HighPass.task(p),practice=p.practice!=null;
    const result=Q.passAction(s,id,day);
    if(!result)return;
    if(['win','learn','restore','rest','master','trip'].includes(result)){
      receipt={task,practice,id:result};
      markExpedition('learn');
      state.journey.days=[...new Set([...state.journey.days,day])].sort().slice(-35);
      if(result==='restore'&&state.campV2)state.campV2=CampV2.awardLearning(state.campV2,0);
      if(['rest','master','trip'].includes(result)&&state.campV2?.depotStars)state.campV2.delivery=true;
      if(result==='trip'&&state.campV2?.millStyle&&!state.campV2.mills&&CampV2.validSave(state.campV2))
        state.campV2={...state.campV2,mills:1,revision:state.campV2.revision+1};
      saveState();
      if(result==='win')sfx.ok();else sfx.win();
      show('pass');return;
    }
    saveState();
    if(result==='help'||result==='retry'){show('pass');return;}
    click();
    const t=HighPass.task(p);
    if(!task.equal&&t.equal){show('pass');return;}
    const scroll=panel.scrollTop;
    if(result==='type'){
      panel.querySelector('output').textContent=p.entry||'?';
      panel.querySelector('[data-rv=hp-check]').disabled=!p.entry;
      return;
    }
    const table=panel.querySelector('.hp-table');
    const loads=panel.querySelectorAll('.hp-crates button b');
    const before=Array.from(loads,b=>Number(b.textContent));
    while(table.lastElementChild&&!table.lastElementChild.matches('.hp-guide'))table.lastElementChild.remove();
    table.insertAdjacentHTML('beforeend',HighPassUI.table(p,t));
    if(!calm())table.querySelectorAll('.hp-load').forEach((tray,i)=>{
      if(t.piles[i]>before[i])tray.querySelectorAll('g')[t.piles[i]-1]?.classList.add('hp-drop');
    });
    panel.scrollTop=scroll;
    const target=panel.querySelector('[data-rv="hp-'+id+'"]')||panel.querySelector('.hp-crates button');
    target?.focus({preventScroll:true});
  }
  function run(id){
    const s=progress();
    if(id==='leave'){showScreen('screen-map');return;}
    if(id==='mill'){visitMill();return;}
    if(id==='home'){visitCamp();return;}
    if(id==='retry'){mount();return;}
    if(id==='sky'){daylight=!daylight;refresh();return;}
    if(id==='zoom'){
      zoom=!zoom;paper.classList.toggle('rv-zoom',zoom);
      host.querySelector('[data-rv=zoom]').textContent=zoom?'Zoom −':'Zoom +';locate(false);return;
    }
    if(id==='look'){locate();return;}
    if(id.startsWith('pin')){choose(+id.slice(3));return;}
    if(selection===0&&id.startsWith('hp-')){pass(id.slice(3));return;}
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
    if(id==='begin'){
      s.seen=true;Q.begin(s,selection);saveState();show('task');locate(false);return;
    }
    if(mode!=='task'||!s.work)return;
    const p=Q.task(s);
    if(id.startsWith('answer')){
      const result=Q.check(s,+id.slice(6));
      if(result){
        markExpedition('learn');
        state.journey.days=[...new Set([...state.journey.days,dateKey()])].sort().slice(-35);
        if(result.step!==2&&state.campV2){
          if(result.firstWin)state.campV2=CampV2.awardLearning(state.campV2,0);
          // Return shipments reopen one mill order. Replays never stack supplies.
          else if(state.campV2.millStyle&&!state.campV2.mills&&CampV2.validSave(state.campV2))
            state.campV2={...state.campV2,mills:1,revision:state.campV2.revision+1};
        }
        saveState();sfx.win();
        show(p.step===2?'turn':'win');locate();
        return;
      }
      feedback=p.share?`Count just one ${p.unit}. There are ${p.groups} ${p.unit}s, with ${p.each} ${p.item} each.`:`Each ${p.unit} holds ${p.each}. Count the full ${p.unit}s. There are ${p.groups}.`;
      sayAuto(feedback);
    }else{
      const before=s.work.piles.join();
      Q.move(s,id.startsWith('pile')?+id.slice(4):id);
      if(s.work.piles.join()===before)return;
      feedback='';click();
    }
    saveState();
    const scroll=panel.scrollTop;
    render();
    panel.scrollTop=scroll;
    const target=panel.querySelector('[data-rv="'+id+'"]:not(:disabled)')||panel.querySelector('.rv-answers button, [data-rv=balance], [data-rv=clear]');
    target?.focus({preventScroll:true});
    target?.scrollIntoView?.({block:'nearest'});
  }
  function render(){
    const s=progress(),i=selection,level=Q.level(s);
    if(i===0&&mode!=='intro'){
      const placed=state.campV2?.objects?.some(o=>o.type==='depot');
      if(mode==='pass'){
        const lesson=HighPassUI.lesson(s.pass,receipt,placed);
        panel.innerHTML=lesson.html;sayAuto(lesson.spoken);
      }else panel.innerHTML=HighPassUI.card(s,dateKey(),placed);
      return;
    }
    const heading=(tag,title)=>`<small>${tag}</small><h2 tabindex="-1">${title}</h2>`;
    const words=t=>`<div class="rv-voice"><p>${t}</p>${speaker(t)}</div>`;
    const meter=`<div class="rv-meter">${[0,1,2].map(j=>`<i class="${j<level?'filled':''}"></i>`).join('')}<b>${level} of 3 restored</b></div>`;
    const tag=i>=3?'Beyond the fork · Preview':i<level?'Restored · Return trip':'Chapter one &nbsp; / &nbsp; Stop '+(i+1);
    const back=btn('map','Back to the river');
    const next=main('next',i>Q.current(s)?'Back to '+names[Q.current(s)]:'Find '+names[Q.current(s)]+' ↑');
    let body='',scene=i,spoken='';
    if(mode==='intro'){
      scene=-1;
      spoken='A light answered from the other side of Mount Twelve! Millie needs your help to bring water back to the valley.';
      body=heading('A letter from Millie','Beyond the mountains')+words(spoken)+main('start','Unfold the new map ↑');
    }else if(mode==='task'){
      const w=s.work,p=Q.task(s),remaining=p.total-Q.sum(w.piles);
      const equal=w.piles.every(x=>x===p.each);
      const balance=p.share&&Math.max(...w.piles)-Math.min(...w.piles)>1;
      const unit=p.share?p.item+' per '+p.unit:p.unit+'s';
      const tip=feedback||(equal?p.ask:balance?'One has more. Move one to a smaller group.':
        p.share&&remaining<p.groups?'Tap the smallest '+p.unit+' to finish sharing.':
        p.share?'Tap a '+p.unit+' or give one to each.':'Make one '+p.unit+' at a time.');
      spoken=equal?p.ask:p.prompt;
      const piles=w.piles.map((n,j)=>{
        if(!p.share&&!n)return '';
        const inside=A.tokens(p,n)+`<b>${p.share?(p.site===0?'Crew ':'Wheel ')+(j+1)+' · '+n:n+' '+p.item}</b>`;
        return p.share?`<button class="rv-pile" data-rv="pile${j}" aria-label="${p.unit} ${j+1}, ${n} ${p.item}. Add one" ${remaining&&n<8?'':'disabled'}>${inside}</button>`:`<div class="rv-pile">${inside}</div>`;
      }).join('');
      body=heading(p.share?'Equal shares':'Equal groups',names[i])+words(p.prompt)+
        `<div class="rv-model"><div class="rv-stock" role="status">${remaining?remaining+' '+p.item+' left':'All '+p.total+' used'}</div>
        <div class="rv-piles">${piles||'<em>Ready for the first '+p.unit+'</em>'}</div></div>
        <div class="rv-tip" role="status">${tip}</div>`;
      if(equal){
        body+=`<h3>${p.total} ÷ ${p.divisor} = ?</h3><div class="rv-answers">${p.choices.map(a=>btn('answer'+a,a)).join('')}</div><div class="rv-unit">${unit}</div>`;
      }else if(!p.share)body+=main('pack',p.step===1?'Tie '+p.each+' logs':'Fit '+p.each+' paddles');
      else if(balance)body+=main('balance','Move one across');
      else if(remaining>=p.groups)body+=main('deal','Give 1 to each '+p.unit);
      body+='<div class="rv-row">'+btn('clear','Start over')+btn('map','Save & map')+'</div>';
    }else if(mode==='turn'){
      const p=Q.task(s);
      spoken=`Each of the ${p.groups} wheels gets ${p.each} paddles. Now use the same ${p.total} paddles. How many wheels can we make with ${p.each} on each?`;
      body=heading('Two ways to divide · 1 of 2',p.total+' ÷ '+p.groups+' = '+p.each)+words(spoken)+main('begin','Turn it around →')+back;
    }else if(mode==='win'){
      const repeat=s.rounds[i]>1;
      const p=Q.problem([0,1,3][i],s.rounds[i]-1);
      spoken=p.share?p.each+' loaves for each crew.':p.groups+' '+p.unit+'s of '+p.each+' '+p.item+'.';
      body=heading(repeat?'Return trip complete':names[i]+' restored',p.total+' ÷ '+p.divisor+' = '+p.answer)+
        `<h3>${p.groups} × ${p.each} = ${p.total}</h3>`+
        words(spoken+' '+(repeat?(state.campV2?.millStyle?'Millie has a log order ready at home.':'There’s a fresh shipment for your next visit.'):rewards[i]))+
        (i===2||state.campV2?.millStyle?main('mill',state.campV2?.millStyle?'Visit my watermill':'Build the second wheel →'):level<3?next:'')+back;
    }else if(i<3&&i>Q.current(s)){
      body=heading('Further up the river',names[i])+words(!s.solved?'Earn two stars at High Pass to open the trail to Timber Yard.':'Restore '+names[Q.current(s)]+' first to open this part of the trail.')+next;
    }else if(i>=3){
      const bank=i===3?'pear':'slate';
      body=heading(tag,names[i])+words(stories[i])+
        (level===3&&i<=4?(s.bank===bank?'<strong>✓ Marked on your map</strong>':main(bank,'Mark this bank first'))+btn('mill','Visit Millie at home'):'')+
        next;
    }else{
      const resume=s.paused[i]||s.work&&Q.task(s).site===i;
      const home=i===2&&level===3;
      body=heading(tag,names[i])+words(resume?'Your supplies are right where you left them.':home?
        'Which bank would you visit first? Mark your favorite on the map. Both trails are previews.':
        i<level?'Another shipment is ready. Try a different amount.':stories[i]);
      if(home){
        body+=`<div class="rv-row">${btn('pear',(s.bank==='pear'?'✓ ':'')+'West · Pears')}${btn('slate',(s.bank==='slate'?'✓ ':'')+'East · Slate')}</div>`+
          main('mill',state.campV2?.millStyle?'Visit my watermill':'Build the second wheel →');
      }
      body+=btn('begin',resume?'Resume the puzzle':i<level?'Try a new shipment':['Share the bread','Bundle the logs','Repair the wheels'][i],home?'':'rv-main');
      if(i<Q.current(s))body+=btn('next','Continue to '+names[Q.current(s)]+' ↑');
    }
    panel.innerHTML=A.scene(scene,level>i||mode==='turn')+'<div class="rv-sheet">'+body+(mode==='task'?'':meter)+'</div>';
    if(spoken&&!feedback)sayAuto(spoken);
  }
  return {open,mount,dispose,visitMill,visitPass};
})();
