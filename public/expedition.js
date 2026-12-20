/* Today's expedition: one short session with a visible finish line.
   Remember (a warm-up of facts from earlier days) → Learn (one adventure step) → Build (Willowbrook).
   Pure rules; the app records what happened and draws the result. Nothing here is ever lost or required. */
(function(root){
  'use strict';
  const STEPS=['remember','learn','build'];
  const LEARN_MODES=['lesson','learn','practice','trial','boss','fact-trail','readiness','placement','summit'];
  function normalize(value,day){
    const v=value&&typeof value==='object'&&value.day===day?value:{};
    return {day,remember:v.remember===true,learn:v.learn===true,build:v.build===true,skipRemember:v.skipRemember===true,keepLearning:v.keepLearning===true,cheered:v.cheered===true};
  }
  function mark(value,day,step){const t=normalize(value,day);if(STEPS.includes(step)||['skipRemember','keepLearning','cheered'].includes(step))t[step]=true;return t;}
  /* Which step a finished round counts for. A round the child left early counts for nothing. */
  const stepForMode=mode=>mode==='review'?'remember':LEARN_MODES.includes(mode)?'learn':null;
  /* due: facts ready to remember today. Fewer than three is not worth a warm-up, so the step is clear. */
  function view(value,day,{due=0}={}){
    const t=normalize(value,day);
    const remember=t.remember?'done':due<3?'clear':t.skipRemember?'skipped':'todo';
    const states={remember,learn:t.learn?'done':'todo',build:t.build?'done':'todo'};
    const open=id=>states[id]==='todo';
    const next=open('remember')?'remember':open('learn')?'learn':open('build')?'build':null;
    const steps=[
      {id:'remember',label:'Remember',note:remember==='done'?'Warm-up done':remember==='clear'?'Nothing to remember today':remember==='skipped'?'Skipped today':`${Math.min(4,due)} facts from earlier days`},
      {id:'learn',label:'Learn',note:t.learn?'Adventure step done':'One step on your adventure'},
      {id:'build',label:'Build',note:t.build?'Made something in Willowbrook':'Plant, decorate or upgrade at camp'}
    ].map(s=>({...s,state:states[s.id],current:s.id===next}));
    const complete=t.learn&&t.build&&remember!=='todo';
    return {steps,next,complete,cheer:complete&&!t.cheered,
      summary:complete?'Today’s expedition is complete':`Today’s expedition: step ${steps.filter(s=>s.state!=='clear').findIndex(s=>s.id===next)+1} of ${steps.filter(s=>s.state!=='clear').length}`};
  }
  const api={STEPS,normalize,mark,stepForMode,view};
  root.Expedition=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
