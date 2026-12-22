/* Division in Parents: every fact from ÷2 to ÷12, read from division memory. Shows, never changes. */
const DivisionGrid=(()=>{
  'use strict';
  const D=DivisionMemory,N=[2,3,4,5,6,7,8,9,10,11,12];
  // A mark as well as a colour, so the grid reads without colour vision.
  const LEVELS=[['new','','Not met yet'],['seen','·','Only with pictures or help so far'],['tricky','!','Needs work: missed lately'],['growing','✓','Right on their own'],['solid','★','Still right after two weeks or more']];
  const list=xs=>xs.length<2?xs.join(''):xs.slice(0,-1).join(', ')+' and '+xs.at(-1);
  const fact=(d,q)=>state.division.facts[d+'/'+q];
  const level=(d,q)=>D.level(fact(d,q));
  function advice(){
    const all=N.flatMap(d=>N.map(q=>({d,q,l:level(d,q)}))),count=n=>all.filter(x=>x.l===n).length;
    if(!all.some(x=>x.l>1))return 'Nothing answered without help yet. The grid fills in as your explorer divides on their own.';
    const tricky=all.filter(x=>x.l===2),by=N.map(d=>[d,tricky.filter(x=>x.d===d).length]).sort((a,b)=>b[1]-a[1]);
    const lead=`${count(4)} solid · ${count(3)} right on their own · ${tricky.length} to work on.`;
    if(!tricky.length)return lead+' Nothing is tricky right now.';
    const focus=by[0][1]>=2&&by[0][1]>by[1][1]?` Dividing by ${by[0][0]} needs the most help.`:'';
    return lead+focus+` Try asking ${list(tricky.slice(0,3).map(x=>`${x.d*x.q} ÷ ${x.d}`))}. Missed facts also come back in warm-ups.`;
  }
  function card(){
    if(!state.river?.seen&&!Object.keys(state.division.facts).length)return '';
    let cells='<div class="hd">÷</div>'+N.map(q=>`<div class="hd">${q}</div>`).join('');
    for(const d of N)cells+=`<div class="hd">÷${d}</div>`+N.map(q=>{const [cls,mark,name]=LEVELS[level(d,q)];
      return `<button class="dg-cell dg-${cls}" onclick="DivisionGrid.open(${d},${q})" aria-label="${d*q} divided by ${d}: ${name}" title="${d*q} ÷ ${d}: ${name}">${mark}</button>`;}).join('');
    return `<div class="card"><h3>${icon('divide')} Division facts</h3><p>${advice()}</p><p class="dg-how">Rows are the number you divide by. Columns are the answer. Tap a square for its fact family. After High Pass’s first star, division also joins Practice and Fact Trail rounds.</p>
      <div class="dg-grid">${cells}</div><ul class="dg-key">${LEVELS.map(([cls,mark,name])=>`<li><i class="dg-cell dg-${cls}" aria-hidden="true">${mark}</i>${name}</li>`).join('')}</ul></div>`;
  }
  function open(d,q){
    const f=fact(d,q),l=level(d,q),wait=f?.due?-dayDistance(f.due):null,family=[`${q} × ${d} = ${d*q}`,`${d*q} ÷ ${d} = ${q}`,...(d===q?[]:[`${d*q} ÷ ${q} = ${d}`])];
    const n=(f?.helped||0)+(f?.modeled||0),next=wait===null?'':wait<=0?'It is due in the next warm-up.':`It comes back in ${wait} day${wait===1?'':'s'}.`;
    openQuestCard(`<section class="journey-card"><h2>${d*q} ÷ ${d} = ${q}</h2><p><b>${LEVELS[l][2]}.</b></p>
      <p>${f?.attempts?`${f.correct} of ${f.attempts} right without help. `:''}${n?`${n} time${n===1?'':'s'} with help or pictures. `:''}${next}</p>
      <ul class="pl-facts" aria-label="Fact family">${family.map((t,i)=>`<li${i===1?' class="this"':''}>${t}</li>`).join('')}</ul>
      <p>Ask: “What times ${d} makes ${d*q}?”</p><button class="btn gold" onclick="closeQuestCard()">Done</button></section>`);
  }
  return {card,open,advice};
})();
