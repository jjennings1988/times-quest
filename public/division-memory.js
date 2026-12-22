/* What a child remembers about division. Pure: no browser or save side effects.
   24 ÷ 3 = 8 and 24 ÷ 8 = 3 are remembered separately, and neither changes multiplication
   mastery. Only an answer given without help or a model is scheduled to come back. */
(function(root){
  'use strict';
  const INTERVALS=[1,2,4,7,14,30,60];
  const DAY=/^\d{4}-\d\d-\d\d$/;
  const whole=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
  const fits=(divisor,quotient)=>whole(divisor,1,12)&&whole(quotient,0,12);
  const key=(divisor,quotient)=>divisor+'/'+quotient;
  const stamp=day=>Date.UTC(+day.slice(0,4),+day.slice(5,7)-1,+day.slice(8,10));
  const gap=(from,to)=>Math.round((stamp(to)-stamp(from))/864e5);
  const later=(day,n)=>new Date(stamp(day)+n*864e5).toISOString().slice(0,10);
  const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
  const date=d=>typeof d==='string'&&DAY.test(d)?d:null;
  function clean(f){
    return {attempts:count(f?.attempts),correct:Math.min(count(f?.correct),count(f?.attempts)),helped:count(f?.helped),modeled:count(f?.modeled),
      lapses:count(f?.lapses),interval:INTERVALS.includes(f?.interval)?f.interval:0,due:date(f?.due),last:date(f?.last),span:count(f?.span),ok:f?.ok===true,
      recent:Array.isArray(f?.recent)?f.recent.filter(r=>r&&typeof r.ok==='boolean'&&date(r.day)).map(r=>({ok:r.ok,day:r.day})).slice(-8):[]};
  }
  function normalize(raw){
    const facts={};
    if(raw?.v===1&&raw.facts&&typeof raw.facts==='object'&&!Array.isArray(raw.facts))for(const [k,f] of Object.entries(raw.facts)){
      const m=/^(\d{1,2})\/(\d{1,2})$/.exec(k);
      if(m&&fits(+m[1],+m[2])&&key(+m[1],+m[2])===k)facts[k]=clean(f);
    }
    return {v:1,facts};
  }
  /* event: {divisor, quotient, correct, helped?, modeled?, day}. Returns the updated fact, or null when it is not one we track. */
  function record(memory,{divisor,quotient,correct,helped=false,modeled=false,day}){
    if(!fits(divisor,quotient)||!date(day))return null;
    const k=key(divisor,quotient),f=memory.facts[k]=clean(memory.facts[k]);
    if(helped){f.helped++;return f;}
    if(modeled){f.modeled++;return f;}
    const previous=f.last,wasDue=!f.due||f.due<=day;
    f.attempts++;if(correct)f.correct++;
    f.recent=[...f.recent,{ok:!!correct,day}].slice(-8);f.last=day;
    if(!correct){f.interval=1;f.due=later(day,1);f.span=0;f.ok=false;f.lapses++;return f;}
    // A second answer on the same day, or one before it is due, does not stretch the gap.
    if(previous===day||(!wasDue&&f.interval))return f;
    f.ok=true;f.span=previous?Math.max(0,gap(previous,day)):0;
    f.interval=INTERVALS[Math.min(INTERVALS.indexOf(f.interval)+1,INTERVALS.length-1)];
    f.due=later(day,f.interval);
    return f;
  }
  function entry(k,f){const [divisor,quotient]=k.split('/').map(Number);return {key:k,divisor,quotient,total:divisor*quotient,fact:f};}
  function due(memory,day){
    return Object.entries(memory.facts).filter(([,f])=>f.due&&f.due<=day)
      .map(([k,f])=>({...entry(k,f),priority:gap(f.due,day)*14+f.lapses*4+12-f.interval*.08})).sort((a,b)=>b.priority-a.priority);
  }
  /* Facts missed in one of the last three tries on their own. */
  function weak(memory){return Object.entries(memory.facts).filter(([,f])=>f.recent.slice(-3).some(r=>!r.ok)).sort((a,b)=>b[1].lapses-a[1].lapses).map(([k,f])=>entry(k,f));}
  /* 0 not met, 1 only with help or pictures, 2 missed lately, 3 right alone, 4 still right after two weeks. */
  function level(f){
    if(!f?.attempts)return f&&(f.helped||f.modeled)?1:0;
    return f.ok&&f.span>=14?4:f.recent.slice(-3).some(r=>!r.ok)?2:3;
  }
  function summary(memory,day){
    const all=Object.values(memory.facts),tried=all.filter(f=>f.attempts);
    return {met:all.length,tried:tried.length,due:all.filter(f=>f.due&&f.due<=day).length,secure:tried.filter(f=>f.span>=14&&f.ok).length,
      attempts:tried.reduce((n,f)=>n+f.attempts,0),correct:tried.reduce((n,f)=>n+f.correct,0)};
  }
  const question=({divisor,quotient})=>({a:divisor,b:quotient,text:`${divisor*quotient} ÷ ${divisor}`,ans:quotient,
    prompt:`Share ${divisor*quotient} equally into ${divisor} group${divisor===1?'':'s'}. How many in each?`});
  const api={normalize,record,due,weak,level,summary,question,INTERVALS};
  root.DivisionMemory=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
