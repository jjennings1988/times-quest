/* Turnarounds: a realm's own facts asked as division. 6 × 7 = 42 comes back as 42 ÷ 6 or 42 ÷ 7.
   Only multiplication the child already knows is turned around. Pure: no browser or save side effects. */
(function(root){
  'use strict';
  const D=root.DivisionMemory||require('./division-memory');
  // Missed first, then new, then right lately, then solid.
  const rank={2:0,0:1,1:1,3:2,4:3};
  function question(divisor,quotient){
    const total=divisor*quotient;
    return {a:divisor,b:quotient,text:`${total} ÷ ${divisor}`,ans:quotient,turn:true,prompt:`Turn it around. What times ${divisor} makes ${total}?`};
  }
  /* facts: [[a,b],…] the child knows as a × b. Each is used once, in one direction. */
  function pick(memory,facts,count,{day='',random=Math.random}={}){
    const all=[];
    for(const [a,b] of facts)if([a,b].every(n=>Number.isInteger(n)&&n>=2&&n<=12))for(const [d,q] of a===b?[[a,b]]:[[a,b],[b,a]]){
      const f=memory.facts[d+'/'+q];
      all.push({d,q,fact:Math.min(a,b)+'×'+Math.max(a,b),order:f?.due&&f.due<=day?0:rank[D.level(f)],tie:random()});
    }
    const used=new Set(),out=[];
    for(const x of all.sort((x,y)=>x.order-y.order||x.tie-y.tie))if(out.length<count&&!used.has(x.fact)){used.add(x.fact);out.push(question(x.d,x.q));}
    return out;
  }
  const api={pick,question};
  root.Turnaround=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
