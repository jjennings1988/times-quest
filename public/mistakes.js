/* What a wrong answer says about the child's thinking. Pure: no browser or save side effects.
   diagnose(question, given) names the slip in one or two short sentences, or returns null
   when the answer does not match a pattern worth naming. */
(function(root){
  'use strict';
  const groups=(n,each)=>`${n} group${n===1?'':'s'} of ${each}`;
  function parse(q){
    const t=String(q?.text||'');let m;
    if((m=t.match(/^(\d+) × (\d+)$/)))return {kind:'multiply',g:+m[1],e:+m[2]};
    if((m=t.match(/^(\d+) ÷ (\d+)$/)))return {kind:'share',total:+m[1],g:+m[2]};
    if((m=t.match(/^(\d+) × \? = (\d+)$/)))return {kind:'share',total:+m[2],g:+m[1]};
    if(Number.isInteger(q?.a)&&Number.isInteger(q?.b))return {kind:'multiply',g:q.a,e:q.b};
    return null;
  }
  const reversed=n=>Number(String(n).split('').reverse().join(''));
  function diagnose(q,given){
    const p=parse(q),G=typeof given==='number'?given:parseInt(given,10);
    if(!p||!Number.isInteger(G)||G<0)return null;
    if(p.kind==='share'){
      if(!p.g||G*p.g===p.total)return null;
      const made=G*p.g;
      return {kind:made<p.total?'share-low':'share-high',text:`${groups(p.g,G)} make ${made}, not ${p.total}. Try a ${made<p.total?'bigger':'smaller'} number.`};
    }
    const {g,e}=p,ans=g*e;
    if(G===ans)return null;
    if(ans===0)return G===g||G===e?{kind:'zero',text:`With a zero there is nothing to count. ${groups(g,e)} is 0, not ${G}.`}:null;
    if(G===g+e)return {kind:'added',text:`${g} + ${e} is ${G}. Times is different: ${g} × ${e} means ${groups(g,e)}.`};
    if(ans>=10&&G>=10&&ans%11!==0&&G===reversed(ans))return {kind:'swapped',text:`You have the right digits in the wrong order. Swap them.`};
    if((g===10||e===10)&&G===ans/10)return {kind:'tens',text:`Ten groups of ${G} is ${G} ten${G===1?"":"s"}. That is bigger than ${G}.`};
    if(G===(g-1)*e)return {kind:'short',text:`${G} is ${groups(g-1,e)}. You need ${g}: add one more ${e}.`};
    if(G===g*(e-1))return {kind:'short',text:`${G} is ${groups(g,e-1)}. You need ${groups(g,e)}: add one more ${g}.`};
    if(G===(g+1)*e)return {kind:'over',text:`${G} is ${groups(g+1,e)}. That is one group too many: take one ${e} away.`};
    if(G===g*(e+1))return {kind:'over',text:`${G} is ${groups(g,e+1)}. You need ${groups(g,e)}: take one ${g} away.`};
    if(G>0&&G%e===0&&G/e<=12)return {kind:'neighbour',text:`${G} is ${groups(G/e,e)}. This one is ${groups(g,e)}.`};
    if(G>0&&G%g===0&&G/g<=12)return {kind:'neighbour',text:`${G} is ${groups(g,G/g)}. This one is ${groups(g,e)}.`};
    if(Math.abs(G-ans)<=2)return {kind:'near',text:`So close: ${G} is only ${Math.abs(G-ans)} away. Count the last group again.`};
    return null;
  }
  const api={diagnose,parse};
  root.Mistakes=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
