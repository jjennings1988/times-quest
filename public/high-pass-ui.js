/* The route card, packing table and the guide's delivery receipt. */
const HighPassUI=(()=>{
  const H=HighPass,A=HighPassArt;
  const btn=(id,label,cls='',extra='')=>`<button class="${cls}" data-rv="${id}" ${extra}>${label}</button>`;
  const main=(id,label)=>btn(id,label,'rv-main');
  const stars=p=>'★'.repeat(H.stars(p))+'☆'.repeat(3-H.stars(p));
  const title=t=>`<h2 tabindex="-1">${t}</h2>`;
  const guide=t=>`<div class="hp-guide">${A.fox}<div><small>Pip · Pass keeper</small><p>${t}</p></div>${window.Narrator?.button(t)||''}</div>`;
  const depot=placed=>btn('hp-depot',placed?'Visit my supply depot':'Build my free depot ↗');
  /* pending: deliveries waiting from restored realms, as [{family, guide}]. early: Mount Twelve is still ahead. */
  function card(s,day,placed,{pending=[],early=false,practice=''}={}){
    const p=s.pass,n=H.stars(p),wait=H.waiting(p,day),resume=p.practice!=null||p.step>0&&![H.learn,H.restore,H.rest,H.end].includes(p.step);
    const desc=[
      'I’m Pip! My crews are snowed in. Help me share food and fuel so we can dig out.',
      'The crews are ready! Deliver supplies to clear the trail, rebuild the bridge and light the summit.',
      wait?'Your first patrol is done. Come back another day for the last three. The road is open!':'The road is open! Earn a golden roof for your depot with two patrols on different days.',
      'Your golden depot shines in Willowbrook. Want to take another sled of supplies up the pass?'
    ][n];
    const special=pending.length&&!resume?`<div class="hp-special"><p><b>${pending[0].guide} sent a delivery!</b> Three loads that use your ×${pending[0].family} facts.</p>${btn('hp-special'+pending[0].family,'Deliver for '+pending[0].guide,n===2&&wait||n===3?'rv-main':'')}</div>`:'';
    const label=resume?'Resume delivery':p.step===0?'Share the bread':n===1?'Rebuild the crossing':n===3||wait?'Practice a delivery':p.step===H.rest?'Finish the last patrol':'Start a patrol';
    const rows=[['Learn equal shares',Math.min(6,p.step)+'/6'],['Restore the pass',Math.max(0,Math.min(8,p.step-6))+'/8 · Depot'],['Return patrols',Math.max(0,p.step-14)+'/6 · Gold roof']];
    return `<div class="rv-sheet hp-card"><div class="hp-line">${title('High Pass')}<b aria-label="${n} of 3 stars">${stars(p)}</b></div>
      ${guide(desc)}<div class="hp-list">${rows.map(([label,count],i)=>`<div class="${n>i?'earned':n===i?'current':''}"><span>${n>i?'★':'☆'} ${label}</span><b>${count}</b></div>`).join('')}</div>
      ${practice}${special}${practice.includes('rv-main')?btn('hp-start',label):main('hp-start',label)}${s.solved?'<div class="rv-row">'+(n>=2?depot(placed):'')+(RiverQuest.current(s)?btn('next','Continue to '+RiverChart.names[RiverQuest.current(s)]+' ↑'):'')+'</div>':'<p class="hp-note">'+(early?'Two stars earn a supply depot for Willowbrook.':'Two stars, then some practice sleds, open Timber Yard.')+'</p>'}</div>`;
  }
  const receipts=[
    t=>`You divided! The ${t.groups} tells us how many crews. The ${t.each} tells us how many loaves each crew ate.`,
    t=>`Two loads of ${t.each} make ${t.total}. Multiplying checks our shares! Watch for bumps on the next bend.`,
    'The sleds are balanced. Can you prove you used every log?',
    'You checked division with multiplication! Try two deliveries on your own.',
    'Every digger has lunch. Just one more stop before the lookout.',
    'The lookout is glowing! Send eight loads to rebuild the crossing and earn a camp depot.',
    'The diggers cleared the snow. We need flags to mark the safe trail.',
    'Follow the red flags! Let’s light the path to the bridge.',
    'The first beacon is lit. Bring timber for the bridge.',
    'The first planks are down! Check the plan before we finish the deck.',
    'The bridge reaches the far bank. Add rails so the sleds can cross.',
    'The rails are up! Two deliveries left before the first crossing.',
    'The last shelter is stocked. Light the summit towers!',
    'The first sled made it across! Your supply depot brings wood and stone to Willowbrook.',
    'Breakfast delivered. The wood train is coming!',
    'The sleds are full. Signal the team across the valley.',
    'Patrol complete! Come back another day for three more deliveries and a golden depot roof.',
    'The firewood is home. Let’s help the next crew.',
    'Just one shipment left. Can you light every tower?',
    'Your golden roof and summit flag are ready! Look for them on your depot in Willowbrook.'
  ];
  function table(p,t,help){
    const {piles,left,groups,each,kind,equal,item,unit}=t;
    let tip='Tap a fuller '+unit+', then a smaller one to move one across.';
    if(p.source!=null)tip='Now tap where it should go. Tap the same one to cancel.';
    if(left)tip='Tap a '+unit+' to add one, or give one to every '+unit+'.';
    if(left&&left<groups)tip='Tap a smaller '+unit+' to finish sharing.';
    if(t.i===0&&left&&piles.every(x=>x===piles[0]))tip=piles[0]?
      'Each round gives 1 more to every crew. Keep going until the basket is empty.':
      'Give each crew one loaf at a time. Equal means everyone gets the same amount.';
    const loads=`<div class="hp-crates" style="--groups:${groups>6?Math.ceil(groups/2):groups}">${piles.map((num,j)=>{
      const content=A.load(item,num)+'<span>'+unit+' '+(j+1)+'</span><b>'+num+'</b>';
      return equal?'<div>'+content+'</div>':btn('hp-pile'+j,content,'',`aria-pressed="${p.source===j}" aria-label="${unit} ${j+1}, ${num} ${item}. ${left?'Add one':p.source==null?'Move from here':'Move here'}"`);
    }).join('')}</div>`;
    const eq=each+' '+item+' per '+unit+'. '+groups+' × '+each+' = '+t.total+'.';
    if(help)return loads+`<p class="hp-tip" role="status">Count one ${unit}. ${eq} So ${t.total} ÷ ${groups} = ${each}.</p>`+main('hp-retry',kind==='solve'?'Try fresh numbers →':'Try again');
    if(!equal)return `<div class="hp-board"><div class="hp-count" role="status">${left?left+' '+item+' left':p.source!=null?'Moving one from '+unit+' '+(p.source+1):'All packed · check the shares'}</div>${left?A.stock(item,left,t.total):''}${loads}</div>
      <p class="hp-tip">${tip}</p><div class="rv-row">${btn('hp-reset','Reset loads')}${left>=groups&&Math.max(...piles)<10?main('hp-round','Give 1 to each'):''}</div>`;
    const eqn=t.total+' ÷ '+groups+' = ';
    if(kind==='solve')return `<div class="hp-equation">${eqn}<output aria-live="polite">${p.entry||'?'}</output></div>
      <div class="hp-keys">${[1,2,3,4,5,6,7,8,9,0].map(n=>btn('hp-key'+n,n)).join('')}</div>
      <div class="rv-row">${btn('hp-model','Show me')}${btn('hp-erase','⌫','','aria-label="Erase answer"')}${btn('hp-check','Send','rv-main',p.entry?'':'disabled')}</div>`;
    const options=[each,groups===each?each-1:groups,groups===each+1?each-1:each+1],offset=(t.total+t.i)%3;
    const proof=kind==='proof';
    return loads+(proof?'':'<div class="hp-equation">'+eqn+'?</div>')+`<div class="rv-answers ${proof?'hp-proof':''}">${options.slice(offset).concat(options.slice(0,offset)).map(a=>btn('hp-answer'+a,proof?groups+' × '+a+' = '+groups*a:a)).join('')}</div>`;
  }
  function lesson(p,result,placed,guideName='',early=false){
    const t=result?.task||H.task(p),practice=result?.practice??(p.practice!=null);
    const stage=t.special!=null?guideName+'’s delivery · ×'+t.special:practice?'Practice':t.i<H.learn?'Equal shares':t.i<9?'Snow trail':t.i<12?'Footbridge':t.i<H.restore?'Summit lights':t.i<H.rest?'First patrol':'Last patrol';
    const start=practice||t.i>=H.restore?t.i>=H.rest?H.rest:H.restore:t.i>=H.learn?H.learn:0;
    const count=start===0?6:start===6?8:3;
    const n=t.i-start;
    const {each,groups,total,unit,item}=t;
    const milestone={learn:'First star earned!',restore:'High Pass restored!',rest:'First patrol complete',master:'High Pass mastered!',trip:'Supplies delivered!'};
    let body,spoken;
    if(result){
      const id=result.id;
      spoken=t.special!=null?(id==='trip'?`${guideName}’s delivery is complete! Your ×${t.special} facts can divide, too.`:`${groups} × ${each} = ${total}, so ${total} ÷ ${groups} = ${each}. Ready for the next load?`):practice?(id==='trip'?'Three practice deliveries complete. Thanks for helping the crews!':'Supplies delivered. Ready for the next load?'):typeof receipts[t.i]==='function'?receipts[t.i](t):early&&t.i===13?'The first sled made it across! Your supply depot brings wood and stone to Willowbrook.':receipts[t.i];
      body=title(milestone[id]||'Delivery complete!')+
        `<div class="hp-receipt"><b>${total} ÷ ${groups} = ${each}</b><span>${groups} × ${each} = ${total}</span><p>${each} ${item} per ${unit}</p></div>`+guide(spoken)+
        (id==='win'?main('hp-continue','Next delivery →'):id==='learn'?main('hp-continue','Start the repairs →'):
          (['restore','master','rest'].includes(id)?depot(placed):'')+(id==='restore'&&!state.river.loads[0].open?main('pl-start','Pack a practice sled →'):main('pin0','See High Pass')));
    }else{
      let message=t.prompt;
      if(p.help){
        message='Let’s check it with equal groups.';
        if(p.entry){
          const guess=Number(p.entry),used=guess*groups;
          message=guess===groups?'That’s how many '+unit+'s we have. How much goes in just one?':
            guess+' per '+unit+' would use '+used+' '+item+'. '+(used>total?'We only have '+total+'.':(total-used)+' would be left over.');
        }
      }
      spoken=message+(p.help?' '+each+' '+item+' per '+unit+'. '+groups+' times '+each+' equals '+total+'.':'');
      body=title(t.title)+guide(message)+table(p,t,p.help);
    }
    return {spoken,html:`<div class="hp-wrap"><div class="hp-land"><div class="hp-line">${btn('map','‹ Save & map')}<strong>High Pass</strong><b aria-label="${H.stars(p)} stars">${stars(p)}</b></div>
      ${A.view(p.step)}<div class="hp-route-track"><div class="hp-line"><span>${stage}</span><span>${n+1} of ${count}</span></div>
      <div class="hp-ticks">${Array.from({length:count},(_,i)=>'<i class="'+(i<n||i===n&&result?'done':i===n?'here':'')+'"></i>').join('')}</div></div></div>
      <div class="rv-sheet hp-table">${body}</div></div>`};
  }
  return {stars,card,lesson,table};
})();
