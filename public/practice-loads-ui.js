/* The practice load on screen, and its place on each stop's card. Same table as the rest of the valley. */
const PracticeLoadsUI=(()=>{
  const P=PracticeLoads;
  const who=[{name:'High Pass',guide:'Pip · Pass keeper',load:'sled'},{name:'Timber Yard',guide:'Bo · Raft builder',load:'raft'},{name:'Splitwheel Mill',guide:'Millie · Mill keeper',load:'cart'}];
  const face=i=>i?WorksiteArt.guides[RiverQuest.works[i]]:HighPassArt.fox;
  const crate=(i,item,n)=>i?WorksiteArt.load(item,n):HighPassArt.load(item,n);
  const btn=(id,label,cls='',extra='')=>`<button class="${cls}" data-rv="${id}" ${extra}>${label}</button>`;
  const main=(id,label,extra='')=>btn(id,label,'rv-main',extra);
  const guide=(i,t)=>`<div class="hp-guide">${face(i)}<div><small>${who[i].guide}</small><p>${t}</p></div>${window.Narrator?.button(t)||''}</div>`;
  const trail=i=>i<2?'the trail to '+who[i+1].name:'your division badge';
  const snow='Your ×3 and ×4 realms will melt the last snow on the trail to Timber Yard.';
  /* Ten places: right first time, needed a hand, still to come. */
  function meter(L){
    const xs=P.recent(L),label=`${P.right(L)} of the last ${xs.length} right first time. ${L.days.length} of ${P.NEED.days} days.`;
    return `<div class="pl-meter" role="img" aria-label="${label}">${Array.from({length:P.NEED.last},(_,i)=>`<i class="${xs[i]?xs[i].ok?'ok':'hand':''}"></i>`).join('')}</div><p class="pl-count">${xs.length?`${P.right(L)} of the last ${xs.length} right first time · `:''}day ${Math.min(P.NEED.days,L.days.length)} of ${P.NEED.days}</p>`;
  }
  /* On a stop's card, once it has two stars. */
  function block(L,i,day,onward=true){
    if(L.run)return `<div class="hp-special"><p><b>Practice ${who[i].load}.</b> Your load is saved.</p>${main('pl-start','Carry on packing')}</div>`;
    const s=P.status(L,day);
    if(s==='open')return `<div class="hp-special"><p><b>✓ Division is sticking!</b> ${i<2?onward?`The trail to ${who[i+1].name} is open.`:snow:'You can share and group on your own.'}</p>${btn('pl-start','Pack another practice '+who[i].load)}</div>`;
    const text=s==='rest'?(P.right(L)/Math.max(1,P.recent(L).length)>=.8?`Strong packing today! One more on another day opens ${trail(i)}.`:`That is plenty for today. We will carry on another day.`):
      L.rounds?`Each practice ${who[i].load} helps division stick. ${P.NEED.right} right out of 10 opens ${trail(i)}.`:`Quick questions to help division stick. Come on two different days to open ${trail(i)}.`;
    return `<div class="hp-special"><p><b>Practice ${who[i].load}s.</b> ${text}</p>${meter(L)}${s==='rest'?btn('pl-start','Practice more anyway'):main('pl-start','Pack a practice '+who[i].load)}</div>`;
  }
  const crates=(i,t)=>`<div class="hp-crates" style="--groups:${t.groups>5?Math.ceil(t.groups/2):t.groups}">${t.piles.map((n,j)=>`<div>${crate(i,t.item,n)}<span>${t.unit} ${j+1}</span><b>${n}</b></div>`).join('')}</div>`;
  const plain=t=>`${t.total} ÷ ${t.divisor} = `;
  /* One multiplication fact and the two divisions that live inside it. */
  const family=t=>`<ul class="pl-facts" aria-label="Fact family"><li>${t.answer} × ${t.divisor} = ${t.total}</li><li class="this">${plain(t)}${t.answer}</li>${t.answer===t.divisor?'':`<li>${t.total} ÷ ${t.answer} = ${t.divisor}</li>`}</ul>`;
  function table(L,i,t){
    if(L.run.help)return crates(i,t)+`<p class="hp-tip" role="status">${t.ask==='share'?`Count one ${t.unit}: ${t.each}.`:`Count the ${t.units(2)}: ${t.groups}.`} </p>${family(t)}`+main('pl-retry',t.own?'Got it. Next →':'Try it again');
    return (t.kind==='picture'?crates(i,t):t.kind==='family'?`<div class="pl-family" aria-hidden="true"><b>${t.total}</b><span>${t.answer} × ${t.divisor}</span></div>`:'')+
      `<div class="hp-equation">${plain(t)}<output aria-live="polite">${L.run.entry||'?'}</output></div>
      <div class="hp-keys">${[1,2,3,4,5,6,7,8,9,0].map(n=>btn('pl-key'+n,n)).join('')}</div>
      <div class="rv-row">${btn('pl-model','Show me')}${btn('pl-erase','⌫','','aria-label="Erase answer"')}${main('pl-check','Send',L.run.entry?'':'disabled')}</div>`;
  }
  /* done: {id, right, asked} when a load has just finished. cheer: the question just answered. */
  function lesson(L,i,day,{done=null,cheer='',onward=false}={}){
    const t=P.task(L,i),river=state.river,stop=i?river[RiverQuest.works[i]]:river.pass;
    const view=i?WorksiteArt.view(RiverQuest.works[i],stop.step):HighPassArt.view(stop.step),count=done?8:t.count,at=done?count:t.i;
    let body,spoken;
    if(done){
      const s=P.status(L,day),good=done.right>=done.asked*.8;
      spoken=done.id==='opened'?(i<2?onward?`You did it! Division is sticking, and ${trail(i)} is open.`:`You did it! ${snow}`:'You did it! You can share, you can group, and you know which is which.'):
        s==='open'?'Another load packed. Division is staying strong!':
        s==='rest'?(good?`Strong packing! One more ${who[i].load} on another day opens ${trail(i)}.`:'That was hard work, and it helps. Rest now. We will use more pictures next time.'):
        good?'Lovely packing. Ready for another?':L.missed.length?'Good practice! The next load starts with the tricky ones, so they get easier.':'Good practice! Shall we pack another?';
      body=`<h2 tabindex="-1">${done.id==='opened'?i<2?onward?'The trail is open!':'Division is sticking!':'Division badge earned!':'Load packed!'}</h2><div class="hp-receipt"><b>${done.right} of ${done.asked}</b><p>right first time, on your own</p></div>${guide(i,spoken)}${L.open?'':meter(L)}`+
        (done.id==='opened'&&onward?main('pin'+(i+1),`Follow the trail to ${who[i+1].name} ↑`):s==='go'?main('pl-start','Pack another →'):'')+btn('map','See '+who[i].name);
    }else{
      const message=L.run.help?(L.run.entry?WorksiteUI.slip(t,L.run.entry):'Let’s look at it with equal groups.'):t.prompt;
      spoken=message;
      body=`<h2 tabindex="-1">${L.run.help?'Let’s look together':t.kind==='family'?'Use a fact you know':t.kind==='picture'?'With pictures':'On your own'}</h2>${cheer&&!L.run.help?`<p class="pl-cheer" role="status">✓ ${cheer}</p>`:''}${guide(i,message)}${table(L,i,t)}`;
    }
    return {spoken,html:`<div class="hp-wrap"><div class="hp-land"><div class="hp-line">${btn('map','‹ Save & map')}<strong>${who[i].name}</strong></div>${view}
      <div class="hp-route-track"><div class="hp-line"><span>Practice ${who[i].load}</span><span>${done?'Packed':`${at+1} of ${count}`}</span></div><div class="hp-ticks">${Array.from({length:count},(_,n)=>`<i class="${n<at?'done':n===at?'here':''}"></i>`).join('')}</div></div></div>
      <div class="rv-sheet hp-table">${body}</div></div>`};
  }
  return {block,lesson};
})();
