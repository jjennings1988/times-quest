/* River journey. Never award multiplication mastery for using a model.
   Four solved problems restore three places. A new number set is used on return. */
(function(root){
  'use strict';
  const stops=[0,1,2,2], first=[0,1,2];
  const sets=[[[3,6],[4,6],[4,6]],[[3,4],[3,5],[3,6]],[[3,5],[5,4],[4,5]],[[3,7],[4,4],[3,4]]];
  function problem(step,round){
    const site=stops[step], [groups,each]=sets[round===0?0:1+(round-1)%3][site];
    const total=groups*each,share=step===0||step===2;
    const item=['loaves','logs','paddles'][site],unit=['crew','bundle','wheel'][site];
    const ask=share?'How many '+item+' per '+unit+'?':'How many '+unit+'s can you make?';
    const prompt=[
      'Three hungry crews are snowed in. Share '+total+' loaves equally among them.',
      'The rope fits '+each+' logs in a bundle. Pack all '+total+' logs for the mill.',
      'Millie needs '+groups+' matching wheels. Share '+total+' paddles equally among them.',
      'Turn it around! Use '+each+' paddles on each wheel until all '+total+' are fitted.'
    ][step];
    const answer=share?each:groups, divisor=share?groups:each;
    const choices=[answer,divisor===answer?answer-1:divisor,answer+1===divisor?answer-1:answer+1];
    const offset=(total+step+round)%3;
    return {step,site,share,groups,each,total,item,unit,prompt,ask,answer,divisor,choices:choices.slice(offset).concat(choices.slice(0,offset))};
  }
  function normalize(raw){
    const v=raw?.v===1?raw:{}, solved=Number.isInteger(v.solved)&&v.solved>=0&&v.solved<=4?v.solved:0;
    const rounds=first.map((s,i)=>Number.isSafeInteger(v.rounds?.[i])&&v.rounds[i]>0&&s<solved?v.rounds[i]:0);
    const bank=solved===4&&['pear','slate'].includes(v.bank)?v.bank:null;
    const save={v:1,seen:!!(v.seen||solved),solved,rounds,bank,work:null,paused:{}};
    function readWork(w){
      if(!w||!Number.isInteger(w.step)||w.step<0||w.step>=4||w.step>solved)return null;
      const p=problem(w.step,rounds[stops[w.step]]);
      if(Array.isArray(w.piles)&&w.piles.length===p.groups&&w.piles.every(x=>Number.isInteger(x)&&x>=0&&x<=(p.share?8:p.each)&&(p.share||x===0||x===p.each))&&sum(w.piles)<=p.total)
        return {step:w.step,piles:w.piles.slice(),help:!!w.help};
      return null;
    }
    save.work=readWork(v.work);
    for(const i of first){
      const w=readWork(v.paused?.[i]);
      if(w&&stops[w.step]===i&&stops[save.work?.step]!==i)save.paused[i]=w;
    }
    return save;
  }
  const sum=piles=>piles.reduce((a,b)=>a+b,0);
  const current=s=>Math.min(s.solved,2);
  const level=s=>s.solved===3?2:Math.min(3,s.solved);
  function begin(s,i){
    if(!Number.isInteger(i)||i<0||i>current(s))return;
    if(s.work&&stops[s.work.step]===i)return;
    if(s.work)s.paused[stops[s.work.step]]=s.work;
    const step=i===2&&s.solved===3?3:first[i];
    s.work=s.paused[i]||{step,piles:Array(problem(step,s.rounds[i]).groups).fill(0),help:false};
    delete s.paused[i];
  }
  const task=s=>s.work?problem(s.work.step,s.rounds[stops[s.work.step]]):null;
  function move(s,action){
    const p=task(s);if(!p)return;
    const piles=s.work.piles,left=p.total-sum(piles);
    if(action==='clear'){piles.fill(0);s.work.help=false;}
    if(action==='pack'&&!p.share&&left>=p.each)piles[piles.indexOf(0)]=p.each;
    if(!p.share)return;
    if(action==='deal'&&left>=p.groups&&Math.max(...piles)<8)piles.forEach((x,i)=>piles[i]=x+1);
    if(Number.isInteger(action)&&action>=0&&action<p.groups&&left&&piles[action]<8)piles[action]++;
    if(action==='balance'&&Math.max(...piles)-Math.min(...piles)>1){
      const high=piles.indexOf(Math.max(...piles)),low=piles.indexOf(Math.min(...piles));
      piles[high]--;piles[low]++;
    }
  }
  function check(s,answer){
    const p=task(s);
    if(!p||!s.work.piles.every(n=>n===p.each))return false;
    if(answer!==p.answer){s.work.help=true;return false;}
    const firstWin=p.step===s.solved;
    if(firstWin)s.solved++;
    if(p.step===2)s.work={step:3,piles:Array(p.groups).fill(0),help:false};
    else{
      s.rounds[p.site]++;
      const resume=Object.keys(s.paused).at(-1);
      s.work=s.paused[resume]||null;
      delete s.paused[resume];
    }
    return {firstWin,site:p.site,step:p.step};
  }
  const api={normalize,level,current,begin,task,move,check,sum,problem};
  root.RiverQuest=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
