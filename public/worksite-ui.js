/* Screens for the worksites beyond High Pass: the site card, the work table and the receipt.
   Same layout and classes as High Pass, so the whole valley feels like one place. */
const WorksiteUI=(()=>{
  const W=Worksite,A=WorksiteArt;
  const btn=(id,label,cls='',extra='')=>`<button class="${cls}" data-rv="${id}" ${extra}>${label}</button>`;
  const main=(id,label,extra='')=>btn(id,label,'rv-main',extra);
  const title=t=>`<h2 tabindex="-1">${t}</h2>`;
  const stars=(id,p)=>{const n=W.stars(id,p);return '★'.repeat(n)+'☆'.repeat(3-n);};
  const guide=(id,t)=>`<div class="hp-guide">${A.guides[id]}<div><small>${W.sites[id].guide} · ${W.sites[id].role}</small><p>${t}</p></div>${window.Narrator?.button(t)||''}</div>`;
  const words={
    yard:{
      card:['The logs are here, but nobody knows how many rafts we can build! Will you help me count by the bundle?',
        'You can count by the bundle! Let’s mend the crane, build a dock and launch the rafts.',
        'My rafts are on the river, so your depot gets twice the wood. Two more runs will earn my stone barge.',
        'The stone barge is yours! Fancy another float down the river?'],
      wait:'Good floating today! The next run leaves on another day.',
      rows:['Count by the bundle','Rebuild the yard','River runs'],prize:['','Bigger deliveries','Stone barge'],
      first:'Tie the first bundles',again:'Rebuild the yard',run:'Start a river run',
      stages:i=>i<5?'By the bundle':i<11?'Rebuild the yard':i<14?'First river run':'Last river run',
      receipts:[t=>`We knew how many in each bundle, and found how many bundles: ${t.groups}! That is dividing too.`,
        t=>`${t.groups} rafts of ${t.each} use all ${t.total} logs. Not one left over!`,
        t=>`Good catch! I counted one wrong. There are ${t.groups} bundles.`,
        t=>`${t.groups} × ${t.each} = ${t.total}. Multiplying checks my tally every time.`,
        ()=>'First star! Now the crane needs mending. Shall we?',
        ()=>'Up she goes! The crane can lift again.',()=>'A dry dock at last. No more wet boots!',
        t=>`Right again: ${t.groups} stacks. I should count twice.`,()=>'Those beams will hold a fine roof.',()=>'The sums match the roof. Now for the rafts!',
        ()=>'The rafts are on the river! Your depot in Willowbrook gets twice the wood from now on.',
        ()=>'Off they float. Two more to go this morning.',()=>'Millie will love these planks.',()=>'That is the first run done! Come back another day for the last one.',
        ()=>'Ten to a raft is easy counting, is it not?',()=>'Safe round the bend. One more!',()=>'The stone barge is yours! It brings extra stone with every delivery.']
    },
    mill:{
      card:['Both riverbanks are thirsty! Some days I share paddles out, some days I fit them by the wheel. Can you do both?',
        'You can ask both questions! Help me fill the gardens, move the flour and open the east gate.',
        'Both channels are flowing! Two more jobs will put a golden rim on your wheel at home.',
        'Your golden wheel shines in Willowbrook. There is always more to share at the mill.'],
      wait:'What a day’s work! Come back another day and we will finish the last channel.',
      rows:['Two ways to divide','Open both channels','Finishing touches'],prize:['','Second wheel','Golden wheel'],
      first:'Fit the first wheels',again:'Open the channels',run:'Start the next job',
      stages:i=>i<6?'Two ways to divide':i<12?'Both channels':i<15?'The new wheels':'The last channel',
      receipts:[t=>`We shared ${t.total} paddles among ${t.groups} wheels. Each wheel got ${t.each}.`,
        t=>`Same ${t.total} paddles, different question! With ${t.each} on each, we can build ${t.groups} wheels.`,
        ()=>'Yes! We knew how many on each wheel, so we were counting wheels.',()=>'Yes! We knew how many wheels, so we were sharing paddles.',
        t=>`${t.each} paddles for each wheel. Now ask it the other way.`,()=>'First star! You can ask division both ways. Let’s get the water moving.',
        ()=>'The west gardens are drinking already!',t=>`${t.groups} carts, all full. Same buckets, other question!`,
        ()=>'You read it carefully. That is half the work.',()=>'Flour for every village.',()=>'The loft is tidy again. Now, the east gate.',
        t=>`Water for ${t.groups} gardens in the east. Both channels are flowing! I sent the plans for a second wheel to Willowbrook.`,
        t=>`${t.each} paddles each. That is a big wheel!`,()=>'And its twin is ready too.',()=>'That is plenty for today. Come back another day for the last three.',
        ()=>'The cart is rolling.',()=>'The pears will be sweet this year.',()=>'The last channel is open! Look for the golden rim on your wheel in Willowbrook.']
    }
  };
  /* extra: what the page adds below the main button (bank flags, links home). */
  function card(id,p,day,extra='',practice=''){
    const site=W.sites[id],w=words[id],n=W.stars(id,p),wait=W.waiting(id,p,day),last=W.end(id);
    const resume=p.practice!=null||p.step>0&&![site.learn,site.restore,site.rest,last].includes(p.step);
    const label=resume?'Carry on':p.step===0?w.first:n===1?w.again:n===3||wait?'Practice a job':p.step===site.rest?'Finish the last three':w.run;
    const counts=[[Math.min(site.learn,p.step),site.learn],[Math.max(0,Math.min(site.restore,p.step)-site.learn),site.restore-site.learn],[Math.max(0,p.step-site.restore),last-site.restore]];
    const text=wait?w.wait:w.card[n];
    return {spoken:text,html:`<div class="rv-sheet hp-card"><div class="hp-line">${title(site.name)}<b aria-label="${n} of 3 stars">${stars(id,p)}</b></div>
      ${guide(id,text)}<div class="hp-list">${w.rows.map((row,i)=>`<div class="${n>i?'earned':n===i?'current':''}"><span>${n>i?'★':'☆'} ${row}</span><b>${counts[i].join('/')}${w.prize[i]?' · '+w.prize[i]:''}</b></div>`).join('')}</div>
      ${practice}${practice.includes('rv-main')?btn('ws-start',label):main('ws-start',label)}${extra}</div>`};
  }
  const receiptUnit=t=>t.ask==='share'?`${t.answer} ${t.item} for each ${t.unit}`:`${t.answer} ${t.units(t.answer)}`;
  /* One short sentence about the answer the child gave. */
  function slip(t,entry){
    if(t.kind==='which')return t.ask==='share'?`We already know there are ${t.groups} ${t.units(t.groups)}. We are looking for how many ${t.item} go on one.`:`We already know each ${t.unit} takes ${t.each}. We are looking for how many ${t.units(2)}.`;
    if(!entry)return 'Let’s check it with equal groups.';
    const n=Number(entry);
    if(t.kind==='spot'&&n===t.claim)return `That is what Bo said! Count the ${t.units(2)} one by one.`;
    if(t.ask==='share'){
      if(n===t.groups&&n!==t.each)return `That’s how many ${t.units(2)} we have. How much goes on just one?`;
      const used=n*t.groups;return `${n} on each ${t.unit} would use ${used} ${t.item}. ${used>t.total?`We only have ${t.total}.`:`${t.total-used} would be left over.`}`;
    }
    if(n===t.each&&n!==t.groups)return `That’s how many ${t.item} are in one ${t.unit}. How many ${t.units(2)} are there?`;
    const used=n*t.each;return `${n} ${t.units(n)} of ${t.each} would use ${used} ${t.item}. ${used>t.total?`We only have ${t.total}.`:`${t.total-used} would be left over.`}`;
  }
  const loads=(t,n=t.groups,button)=>`<div class="hp-crates" style="--groups:${t.groups>5?Math.ceil(t.groups/2):t.groups}">${Array.from({length:n},(_,j)=>{
    const has=t.piles[j],inside=A.load(t.item,has)+`<span>${t.unit} ${j+1}</span><b>${has}</b>`;return button?button(j,has,inside):`<div>${inside}</div>`;}).join('')}</div>`;
  function table(p,t){
    const eq=`${t.groups} × ${t.each} = ${t.total}`,sentence=`${t.total} ÷ ${t.divisor} = `;
    if(p.help)return loads(t)+`<p class="hp-tip" role="status">${t.kind==='which'?(t.ask==='share'?`${t.groups} ${t.units(t.groups)}, ${t.each} on each.`:`${t.each} on each makes ${t.groups} ${t.units(t.groups)}.`):t.ask==='share'?`Count one ${t.unit}: ${t.each}.`:`Count the ${t.units(2)}: ${t.groups}.`} ${eq}, so ${sentence}${t.answer}.</p>`+
      main('ws-retry',t.kind==='solve'?'Try fresh numbers →':'Try again');
    if(t.kind==='pack'&&!t.equal)return `<div class="hp-board"><div class="hp-count" role="status">${t.left} ${t.item} left</div>${A.stock(t.item,t.left,t.total)}${t.packed?loads(t,t.packed):`<p class="ws-empty">Ready for the first ${t.unit}</p>`}</div>
      <div class="rv-row">${btn('ws-reset','Start over')}${main('ws-pack',`${t.unit==='bundle'?'Tie':'Fill'} one ${t.unit} · ${t.each} ${t.item}`)}</div>`;
    if(t.kind==='deal'&&!t.equal){
      const tip=t.left?t.left<t.groups?`Tap a smaller ${t.unit} to finish sharing.`:`Tap a ${t.unit} to add one, or give one to every ${t.unit}.`:p.source!=null?'Now tap where it should go. Tap the same one to cancel.':`Tap a fuller ${t.unit}, then a smaller one to move one across.`;
      return `<div class="hp-board"><div class="hp-count" role="status">${t.left?`${t.left} ${t.item} left`:p.source!=null?`Moving one from ${t.unit} ${p.source+1}`:'All used · check the shares'}</div>${t.left?A.stock(t.item,t.left,t.total):''}
        ${loads(t,t.groups,(j,n,inside)=>btn('ws-pile'+j,inside,'',`aria-pressed="${p.source===j}" aria-label="${t.unit} ${j+1}, ${n} ${t.item}. ${t.left?'Add one':p.source==null?'Move from here':'Move here'}"`))}</div>
        <p class="hp-tip">${tip}</p><div class="rv-row">${btn('ws-reset','Start over')}${t.left>=t.groups&&Math.max(...t.piles)<10?main('ws-round','Give 1 to each'):''}</div>`;
    }
    if(t.kind==='which')return `${A.stock(t.item,t.total,t.total)}<div class="rv-answers hp-proof">${btn('ws-answershare',`How many ${t.item} for each ${t.unit}`)}${btn('ws-answergroup',`How many ${t.units(2)}`)}</div>`;
    if(t.kind==='solve')return `<div class="hp-equation">${sentence}<output aria-live="polite">${p.entry||'?'}</output></div><p class="hp-tip ws-unit">${t.ask==='share'?`${t.item} for each ${t.unit}`:t.units(2)}</p>
      <div class="hp-keys">${[1,2,3,4,5,6,7,8,9,0].map(n=>btn('ws-key'+n,n)).join('')}</div>
      <div class="rv-row">${btn('ws-model','Show me')}${btn('ws-erase','⌫','','aria-label="Erase answer"')}${main('ws-check','Send',p.entry?'':'disabled')}</div>`;
    const proof=t.kind==='proof';
    return loads(t)+(proof?'':`<div class="hp-equation">${sentence}?</div>`)+`<div class="rv-answers ${proof?'hp-proof':''}">${W.choices(t).map(n=>btn('ws-answer'+n,proof?`${n} × ${t.each} = ${n*t.each}`:n)).join('')}</div>`;
  }
  function lesson(id,p,result,extra=''){
    const site=W.sites[id],w=words[id],t=result?.task||W.task(id,p),practice=result?.practice??(p.practice!=null),last=W.end(id);
    const from=practice||t.i>=site.restore?t.i>=site.rest&&!practice?site.rest:site.restore:t.i>=site.learn?site.learn:0;
    const count=from===0?site.learn:from===site.learn?site.restore-site.learn:from===site.rest?last-site.rest:site.rest-site.restore,n=t.i-from;
    const banner={learn:'First star earned!',restore:`${site.name} restored!`,rest:'First three done!',master:`${site.name} mastered!`,trip:'Practice complete!'};
    let body,spoken;
    if(result){
      spoken=practice?(result.id==='trip'?`Three jobs done. Thank you from everyone at ${site.name}!`:'Sent! Ready for the next one?'):w.receipts[t.i](t);
      const done=['restore','rest','master','trip'].includes(result.id);
      body=title(banner[result.id]||(t.kind==='which'?'You found the question!':'Job done!'))+
        `<div class="hp-receipt"><b>${t.total} ÷ ${t.divisor} = ${t.answer}</b><span>${t.groups} × ${t.each} = ${t.total}</span><p>${receiptUnit(t)}</p></div>`+guide(id,spoken)+
        (done?extra+btn('map','See '+site.name):main('ws-continue',result.id==='learn'?w.again+' →':'Next job →'));
    }else{
      const message=p.help?slip(t,p.entry):t.prompt;spoken=message;
      body=title(t.title)+guide(id,message)+table(p,t);
    }
    return {spoken,html:`<div class="hp-wrap"><div class="hp-land"><div class="hp-line">${btn('map','‹ Save & map')}<strong>${site.name}</strong><b aria-label="${W.stars(id,p)} of 3 stars">${stars(id,p)}</b></div>
      ${A.view(id,p.step)}<div class="hp-route-track"><div class="hp-line"><span>${practice?'Practice':w.stages(t.i)}</span><span>${n+1} of ${count}</span></div>
      <div class="hp-ticks">${Array.from({length:count},(_,i)=>'<i class="'+(i<n||i===n&&result?'done':i===n?'here':'')+'"></i>').join('')}</div></div></div>
      <div class="rv-sheet hp-table">${body}</div></div>`};
  }
  return {stars,card,lesson,table,slip};
})();
