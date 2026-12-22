/* Practice loads: short division rounds at each stop, and the check that opens the next one.
   A stop's trail opens when division has stuck, not when its steps are finished:
     two loads or more, on two different days, with 8 of the last 10 right first time without help.
   A load is eight questions. One leans on a multiplication fact; seven are the child's own.
   A missed fact is shown with pictures, comes back with pictures in the same load, and alone in the next.
   Pure rules: no browser or save side effects. */
(function(root){
  'use strict';
  const NEED={loads:2,days:2,last:10,right:8},KINDS=['family','story','bare','picture'],DAY=/^\d{4}-\d\d-\d\d$/;
  const stops=[
    {ask:['share'],goods:[['loaves','crew'],['logs','sled'],['lamps','tower'],['flags','team'],['logs','hut']]},
    {ask:['group'],goods:[['logs','raft'],['planks','stack'],['logs','bundle']]},
    {ask:['share','group'],goods:[['paddles','wheel'],['buckets','garden'],['sacks','barrow'],['sacks','cart'],['sacks','shelf']]}
  ];
  const whole=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max,key=(d,q)=>d+'/'+q,own=kind=>kind==='story'||kind==='bare';
  const parts=k=>{const m=/^(\d{1,2})\/(\d{1,2})$/.exec(k);return m&&whole(+m[1],2,10)&&whole(+m[2],2,10)?[+m[1],+m[2]]:null;};
  const recent=L=>L.tries.slice(-NEED.last),right=L=>recent(L).filter(t=>t.ok).length;
  const steady=L=>recent(L).length>=5&&right(L)/recent(L).length>=NEED.right/NEED.last;
  const ready=L=>L.rounds>=NEED.loads&&L.days.length>=NEED.days&&recent(L).length>=NEED.last&&right(L)>=NEED.right;
  /* open: the trail is clear. rest: enough for today. go: a load would help now. */
  function status(L,day){return L.open?'open':L.today?.day===day&&(L.today.n>=2||steady(L))?'rest':'go';}

  function item(raw,stop){
    if(!raw||!whole(raw.d,2,10)||!whole(raw.q,2,10)||!KINDS.includes(raw.kind)||!stops[stop].ask.includes(raw.ask)||!whole(raw.g,0,stops[stop].goods.length-1))return null;
    return {d:raw.d,q:raw.q,kind:raw.kind,ask:raw.ask,g:raw.g};
  }
  function normalize(raw,stop,open=false){
    const p=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{},count=n=>Number.isSafeInteger(n)&&n>0?n:0,days=xs=>Array.isArray(xs)?[...new Set(xs.filter(d=>typeof d==='string'&&DAY.test(d)))].sort().slice(-5):[];
    const L={open:p.open===true||open,rounds:count(p.rounds),days:days(p.days),tries:Array.isArray(p.tries)?p.tries.filter(t=>t&&typeof t.ok==='boolean'&&DAY.test(t.day)).map(t=>({ok:t.ok,day:t.day})).slice(-12):[],
      missed:Array.isArray(p.missed)?[...new Set(p.missed.filter(k=>typeof k==='string'&&parts(k)))].slice(-12):[],gentle:p.gentle===true,
      today:p.today&&DAY.test(p.today.day)&&count(p.today.n)?{day:p.today.day,n:p.today.n}:null,run:null};
    const r=p.run,queue=Array.isArray(r?.queue)?r.queue.map(x=>item(x,stop)):[];
    if(queue.length&&queue.length<=12&&queue.every(Boolean)&&whole(r.i,0,queue.length-1)){
      L.run={i:r.i,right:Math.min(count(r.right),7),queue};
      if(r.help===true)L.run.help=true;
      if(typeof r.entry==='string'&&/^\d{1,2}$/.test(r.entry))L.run.entry=r.entry;
    }
    return L;
  }

  /* Facts for one load: what was missed, what is due, then a fair spread. Every one can be worked out from a
     realm the child has restored, on one side or the other. */
  function facts(L,known,due,random){
    const can=(d,q)=>known.includes(d)||known.includes(q),out=[],used=new Set();
    const add=(d,q)=>{const k=key(d,q);if(out.length>=7||used.has(k)||!can(d,q))return false;used.add(k);out.push([d,q]);return true;};
    for(const k of L.missed.slice(-3).reverse())add(...parts(k));
    let n=0;for(const k of due){const p=parts(k);if(p&&n<2&&add(...p))n++;}
    const pool=[];for(let d=2;d<=10;d++)for(let q=2;q<=10;q++)if(can(d,q))pool.push([d,q]);
    for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
    // Twos and tens are quick wins, so only a couple of each; and no total twice while there is a choice.
    for(const strict of [true,false])for(const [d,q] of pool){
      const many=n=>out.filter(p=>p.includes(n)).length;
      if(strict&&(out.some(p=>p[0]*p[1]===d*q)||out.filter(p=>p[0]===d).length>1||(d===10||q===10)&&many(10)>1||(d===2||q===2)&&many(2)>1))continue;
      add(d,q);
    }
    return out;
  }
  function begin(L,stop,known,{due=[],random=Math.random}={}){
    if(L.run)return true;
    const f=facts(L,known,due,random);if(f.length<7)return false;
    const {ask,goods}=stops[stop],shift=Math.floor(random()*goods.length);
    // The first question leans on a fact family; its partner is asked alone a little later.
    const [d,q]=f[0],partner=d!==q&&!f.slice(1).some(p=>p[0]===q&&p[1]===d)?[q,d]:null,line=[f[1],f[2],f[3],partner||[d,q],f[4],f[5],f[6]];
    const kinds=['story','bare','story','bare','story','bare','story'];
    if(L.gentle)kinds[0]=kinds[1]='picture';
    L.run={i:0,right:0,queue:[[d,q],...line].map(([d,q],i)=>({d,q,kind:i?kinds[i-1]:'family',ask:ask[(i+shift)%ask.length],g:(i+shift)%goods.length}))};
    return true;
  }
  const plural=(n,word)=>n===1?word:word==='shelf'?'shelves':word+'s';
  function task(L,stop){
    const x=L.run?.queue[L.run.i];if(!x)return null;
    const [goods,unit]=stops[stop].goods[x.g],share=x.ask==='share',groups=share?x.d:x.q,each=share?x.q:x.d,total=x.d*x.q,units=n=>plural(n,unit);
    const prompt=x.kind==='family'?`You know ${x.q} × ${x.d} = ${total}. Use it to find ${total} ÷ ${x.d}.`:
      x.kind==='bare'?`What is ${total} ÷ ${x.d}?`:
      share?`Share ${total} ${goods} equally among ${groups} ${units(groups)}. How many ${goods} for each ${unit}?`:
      `We have ${total} ${goods}. Every ${unit} takes ${each}. How many ${units(2)} can we fill?`;
    return {i:L.run.i,count:L.run.queue.length,kind:x.kind,own:own(x.kind),ask:x.ask,groups,each,total,item:goods,unit,units,answer:x.q,divisor:x.d,piles:Array(groups).fill(each),equal:true,prompt};
  }
  function advance(L,stop,day){
    const r=L.run;delete r.help;delete r.entry;
    if(++r.i<r.queue.length)return null;
    const asked=r.queue.filter(x=>own(x.kind)).length;
    L.gentle=r.right<=asked/2;L.rounds++;L.run=null;
    L.days=[...new Set([...L.days,day])].sort().slice(-5);L.today={day,n:(L.today?.day===day?L.today.n:0)+1};
    const was=L.open;L.open=L.open||ready(L);
    return !was&&L.open?'opened':'round';
  }
  /* type | right | help | next, and when the load is finished: round | opened */
  function act(L,stop,action,day){
    const r=L.run,t=task(L,stop);if(!t||!DAY.test(day))return;
    if(r.help){
      if(action!=='retry')return;
      // The child's own question is over once it has been shown. One with support is simply tried again.
      if(t.own)return advance(L,stop,day)||'next';
      delete r.help;delete r.entry;return 'next';
    }
    if(/^key\d$/.test(action)){if((r.entry||'').length>=2)return;r.entry=(r.entry||'')+action.slice(3);return 'type';}
    if(action==='erase'){r.entry='';return 'type';}
    if(action!=='model'&&(action!=='check'||!r.entry))return;
    const ok=action==='check'&&Number(r.entry)===t.answer,k=key(t.divisor,t.answer);
    if(t.own)L.tries=[...L.tries,{ok,day}].slice(-12);
    if(ok){if(t.own){r.right++;L.missed=L.missed.filter(x=>x!==k);}return advance(L,stop,day)||'right';}
    if(action==='model')delete r.entry;
    if(t.own){
      L.missed=[...L.missed.filter(x=>x!==k),k].slice(-12);
      if(r.queue.length<11)r.queue.push({...r.queue[r.i],kind:'picture'});
    }
    r.help=true;return 'help';
  }
  /* What an answer says about division, in the same terms as the stops. */
  function evidence(before,action,result){
    if(!before||!result||!['check','model'].includes(action))return null;
    const e={divisor:before.divisor,quotient:before.answer,correct:result!=='help'};
    return action==='model'?{...e,helped:true}:before.own?e:result==='help'?null:{...e,modeled:true};
  }
  const api={NEED,normalize,status,begin,task,act,evidence,right,recent,ready};
  root.PracticeLoads=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
