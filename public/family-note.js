/* The first thing a grown-up reads: three plain sentences. Pure text rules, no save side effects.
   answers: independent first tries [{ok, day, label, family}], newest last. */
(function(root){
  'use strict';
  const list=xs=>xs.length<2?xs.join(''):xs.slice(0,-1).join(', ')+' and '+xs.at(-1);
  function build({name='Your explorer',answers=[],secure=0,ask=[]}={}){
    const right=answers.filter(a=>a.ok).length,counts={};
    for(const a of answers)counts[a.family]=(counts[a.family]||0)+1;
    const top=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([f])=>f);
    const week=answers.length?`${name} answered ${right} of ${answers.length} question${answers.length===1?'':'s'} right first time without help this week, mostly ${list(top)}.`
      :`${name} has not answered any questions without help this week. Lessons and building still count as learning.`;
    const kept=secure?`${secure} fact${secure===1?' has':'s have'} stuck: still remembered after two weeks or more.`
      :'Nothing has been checked after a two-week gap yet. That takes a few visits spread over time.';
    const tonight=ask.length?`Ask at dinner: ${list(ask.slice(0,2).map(q=>'“What is '+q+'?”'))}`:'Ask at dinner: “What did you build or fix today?”';
    return {week,kept,tonight};
  }
  const api={build};
  root.FamilyNote=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
