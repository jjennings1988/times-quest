function nineLanterns(each){
  return each?Array.from({length:each},()=>'<svg viewBox="0 0 18 25" aria-hidden="true"><path d="M9 0v4M4 5h10M4 21h10" stroke="#ffe8a3" stroke-width="2"/><path d="M4 6Q0 13 4 20H14Q18 13 14 6Z" fill="#eaa348" stroke="#6c3827"/><path d="M7 7Q4 13 7 19H11Q14 13 11 7Z" fill="#ffe7a0"/><path d="M9 22v3" stroke="#efb964"/></svg>').join(''):'<span class="nine-empty">Empty</span>';
}
// The same lantern artwork carries the strategy from the lesson into the courtyard.
function lanternProblem(each,transfer=false){
  return {a:9,b:each,text:`9 × ${each}`,ans:9*each,strategyUsed:!transfer,encounter:transfer?'transfer':'lantern',
    prompt:transfer?`Now picture nine racks of ${each}. How many lights?`:
      `Ten racks of ${each}. Set one aside for Willowbrook. How many lights stay here?`};
}
function lanternModel(q){
  const moved=Number.isInteger(q.rack),n=q.b;
  const racks=Array.from({length:10},(_,i)=>{
    const away=i===q.rack;
    return `<button type="button" class="${n>4&&!away?'many':''}" data-rack="${i}" aria-pressed="${away}" aria-label="${away?'Return':'Set aside'} rack ${i+1} of ${n}" onclick="moveLanternRack(${i})">${away?'↶':nineLanterns(n)}</button>`;
  }).join('');
  return `<div class="trail-workshop" id="encounter-model">
    <div class="trail-racks">${racks}</div>
    <div class="trail-dock" role="status"><strong>${moved?10*n+' − '+n+' = ?':'10 × '+n+' = '+10*n}</strong><span>${moved?(n===4?'Willowbrook':'Set aside')+' · '+n+' lights':'Tap a rack or drag it here'}</span></div>
  </div>`;
}
function moveLanternRack(i){
  const q=quiz?.queue[quiz.idx];if(!q||quiz.locked||q.encounter!=='lantern'||!Number.isInteger(i)||i<0||i>9)return;
  q.rack=q.rack===i?null:i;q.strategyUsed=true;
  checkpointRound();saveState();renderEncounter(q);
  $('encounter-task').querySelector('[data-rack="'+i+'"]')?.focus({preventScroll:true});
  sayAuto(q.rack===null?'Ten racks again.':`One whole group of ${q.b} goes to Willowbrook. What is ${10*q.b} minus ${q.b}?`);
}
function bindLanternDrag(host){
  const racks=host.querySelector('.trail-racks');
  racks.onpointerdown=e=>{
    const button=e.target.closest('[data-rack]');
    if(!button||!e.isPrimary||e.button!==0)return;
    button.setPointerCapture(e.pointerId);
    const dock=host.querySelector('.trail-dock');
    const reset=()=>{button.style.transform='';button.classList.remove('carried');dock.classList.remove('ready');button.onpointermove=button.onpointerup=button.onpointercancel=null;};
    const over=ev=>{const r=dock.getBoundingClientRect();return ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom;};
    let dragged=false;
    button.onpointermove=ev=>{
      const dx=ev.clientX-e.clientX,dy=ev.clientY-e.clientY;
      if(Math.hypot(dx,dy)<8&&!dragged)return;
      dragged=true;button.classList.add('carried');button.style.transform=`translate(${dx}px,${dy}px)`;dock.classList.toggle('ready',over(ev));
    };
    button.onpointercancel=reset;
    button.onpointerup=ev=>{
      reset();if(!dragged)return;
      if(over(ev))moveLanternRack(Number(button.dataset.rack));
      else {const stopClick=click=>click.stopImmediatePropagation();button.addEventListener('click',stopClick,{once:true,capture:true});setTimeout(()=>button.removeEventListener('click',stopClick,true),0);}
    };
  };
}
function renderNineLesson(){
  const current=state.journey.current,s=NineLesson.normalize(current.nine,current.chapter);current.nine=s;
  const c=NineLesson.counts(s),removed=s.removed!==null,feedback=current.nineFeedback||s.feedback||'';
  $('screen-journey').style.backgroundImage="url('art/battle/bg-battle-x9-portrait.webp')";
  const heading=['Move a whole group','Predict, then check','Now pick your own number'][s.stage];
  const instruction=s.stage===0?'Ten racks each hold four lanterns. Move one full rack to storage for Willowbrook. The other nine light the courtyard.':s.stage===1?`Now each rack holds ${s.each} lanterns. Choose the plan and predict, then move one whole rack.`:s.chosen?`Move one whole rack of ${s.each} to storage, then find the total on nine racks.`:'Pick how many lanterns go on each rack. Then move one rack and find the total.';
  const hide=s.stage>0&&!s.solved,equation=removed?(hide?`ten racks − ${s.each} = ?`:`${c.before} − ${s.each} = ${c.left}`):(hide?`10 × ${s.each} = ?`:`10 × ${s.each} = ${c.before}`);
  const ask=s.stage===1&&!s.planned?NineLesson.PLAN.q:s.stage===1&&!s.predicted?`Ten racks each hold ${s.each}. How many lanterns are on all ten racks?`:s.stage===0&&removed&&!s.reason?'What did you remove?':'';
  const spoken=feedback?feedback+(ask?' '+ask:''):ask?instruction+' '+ask:instruction;
  let controls='';
  if(s.stage===0)controls=removed?`<fieldset class="nine-choices"><legend>What did you remove?</legend><button onclick="nineAction('reason','one')">Just one lantern</button><button onclick="nineAction('reason','group')">One whole group of 4</button></fieldset><button class="btn gold" onclick="nineAction('next')" ${s.reason?'':'disabled'}>Try a new amount →</button>`:'<p class="nine-invitation">Choose a rack above. Every rack holds the same amount.</p>';
  if(s.stage===1)controls=!s.planned?`<fieldset class="nine-choices strategy-plan"><legend><small>PLAN</small>${NineLesson.PLAN.q}</legend>`+NineLesson.PLAN.options.map((t,i)=>`<button onclick="nineAction('plan',${i})">${t}</button>`).join('')+'</fieldset>':!s.predicted?`<fieldset class="nine-choices"><legend>Ten racks each hold ${s.each}. How many lanterns are on all ten racks?</legend>`+[10+s.each,9*s.each,10*s.each].sort((a,b)=>a-b).map(n=>`<button onclick="nineAction('predict',${n})">${n}</button>`).join('')+'</fieldset>':!removed?'<p class="nine-invitation">Tap any rack to move its whole group to storage.</p>':s.solved?'<button class="btn gold" onclick="nineAction(\'next\')">Explore another amount →</button>':'<form class="nine-answer" onsubmit="event.preventDefault();nineAnswer()"><label for="nine-total">How many lanterns remain on nine racks?</label><div><input id="nine-total" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off"><button type="submit">Check my idea</button></div></form>';
  if(s.stage===2)controls=!s.chosen?'':!removed?'<p class="nine-invitation">Tap any rack to move its whole group to storage.</p>':s.solved?'<p class="nine-discovery">Nine times any amount is ten times that amount, minus one whole group.</p><button class="btn gold" onclick="startGuardianTry()">Try four new problems</button>':'<form class="nine-answer" onsubmit="event.preventDefault();nineAnswer()"><label for="nine-total">How many lanterns remain on nine racks?</label><div><input id="nine-total" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off"><button type="submit">Check my idea</button></div></form>';
  if(s.stage===0&&!removed&&strategySiblingDone(9))controls+=`<button class="btn secondary strategy-quick" onclick="nineAction('quick')">I did a trick like this in ${escapeHtml(strategySiblingDone(9))} · skip ahead</button>`;
  if(s.stage===0&&!removed)controls+='<button class="btn ghost strategy-skip" onclick="startGuardianTry(true)">I already know this trick · show me four problems</button>';
  $('journey-body').innerHTML=`<div class="guardian-chapter nine-chapter"><div class="nine-nav"><button onclick="saveState();showScreen('screen-map')" aria-label="Save lesson and return to map">← Map</button><span>Explore at your own pace</span></div><div class="strategy-scene-band" aria-hidden="true">${paintedRealmScene(9,'lesson',s.stage/2)}</div><div class="nine-heading"><img src="art/realm/pet-9.png" alt="Sensei the Owl"><div><small>${GuardianChapters.chapters[9].title} · ×9</small><h1>${heading}</h1></div>${sayBtn([instruction,ask,feedback].filter(Boolean).join(' '))}</div><section class="journey-card nine-card"><p>${instruction}</p>${s.stage===2?`<label class="nine-amount" for="nine-each">Lanterns on each rack <select id="nine-each" onchange="nineAction('each',Number(this.value))">${s.chosen?'':'<option value="" selected disabled>Pick</option>'}${Array.from({length:13},(_,n)=>`${''}<option value="${n}" ${s.chosen&&n===s.each?'selected':''}>${n}</option>`).join('')}</select></label>`:''}<div class="nine-workshop" aria-label="Lantern courtyard"><div class="nine-equation" aria-live="polite">${equation}</div><div class="nine-racks" aria-label="Ten rack positions">${Array.from({length:10},(_,i)=>`<button class="nine-rack ${s.removed===i?'stored':''}" onclick="nineAction('rack',${i})" aria-label="${s.removed===i?'Bring rack '+(i+1)+' back from storage':'Move rack '+(i+1)+' with '+s.each+' lanterns to storage'}" aria-pressed="${s.removed===i}" ${(s.stage===1&&!s.predicted)||(s.stage===2&&!s.chosen)?'disabled':''}><span class="nine-lanterns">${s.removed===i?'<span class="nine-rack-space">In storage ↘</span>':nineLanterns(s.each)}</span><small>Rack ${i+1}</small></button>`).join('')}</div><div class="nine-storage"><div><strong>Storage · ${removed?'1 whole rack':'no racks'}</strong><span>${removed?s.each+' lanterns moved together':'Every lantern is still in the courtyard'}</span></div>${removed?`<button class="nine-stored-rack" onclick="nineAction('rack',${s.removed})" aria-label="Return the stored rack"><span class="nine-lanterns">${nineLanterns(s.each)}</span><small>Put back ↗</small></button>`:''}</div><p class="nine-count">${c.groups} equal groups ${hide?(removed?'remain. Find their total.':`of ${s.each}.`):`× ${s.each} = ${c.left} lanterns in the courtyard`}</p></div><p id="nine-feedback" class="nine-feedback" role="status" tabindex="-1">${escapeHtml(feedback)}</p>${controls}<button class="btn ghost" onclick="saveState();showScreen('screen-map')">Save and explore</button></section></div>`;
  sayAuto(spoken);
}
function nineAction(action,value){
  const current=state.journey.current;if(current?.family!==9||current.stage!=='see')return;
  const focus=document.activeElement?.getAttribute('onclick'),s=NineLesson.change(current.nine,action,value);
  current.nineFeedback=s.feedback;current.nine=s;saveState();renderNineLesson();
  if(action==='each')$('nine-each')?.focus({preventScroll:true});
  else if(action==='next'||action==='quick'){$('journey-body').querySelector('h1').setAttribute('tabindex','-1');$('journey-body').querySelector('h1').focus({preventScroll:true});$('screen-journey').scrollTop=0;}
  else {const target=[...$('journey-body').querySelectorAll('button')].find(b=>b.getAttribute('onclick')===focus&&!b.disabled);(target||$('nine-feedback'))?.focus({preventScroll:true});}
}
function nineAnswer(){const input=$('nine-total'),text=input?.value.trim();if(!/^\d{1,3}$/.test(text||'')){input?.focus();return;}nineAction('total',Number(text));if($('nine-total'))$('nine-total').focus({preventScroll:true});}
