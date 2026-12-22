/* Worksites of the Divided Kingdom beyond High Pass. One engine, driven by a route of steps, so a new stop
   is mostly content. Two questions live here:
     share  total ÷ groups = each   (how many in one?)
     group  total ÷ each = groups   (how many groups?)
   A step counts only when its delivery is finished. Pure rules: no browser or save side effects. */
(function(root){
  'use strict';
  /* Step: [title, kind, ask, groups, each, item, unit]
     deal  hand out supplies    pack  fill one group at a time    spot  find a worker's slip
     proof read the matching multiplication    which  decide what is being asked    solve  type it alone */
  const sites={
    yard:{name:'Timber Yard',guide:'Bo',role:'Raft builder',learn:5,restore:11,rest:14,route:[
      ['The first bundles','pack','group',4,3,'logs','bundle'],
      ['Load a raft','pack','group',3,5,'logs','raft'],
      ['Bo loses count','spot','group',5,4,'logs','bundle'],
      ['Check the tally','proof','group',5,4,'logs','bundle'],
      ['Rope for the crew','solve','group',6,3,'logs','bundle'],
      // The yard comes back to life.
      ['Mend the crane','pack','group',6,4,'planks','stack'],
      ['A dock to stand on','solve','group',7,3,'planks','stack'],
      ['One stack too many','spot','group',6,5,'planks','stack'],
      ['Beams for the roof','solve','group',8,4,'logs','bundle'],
      ['Check the roof','proof','group',8,4,'logs','bundle'],
      ['Launch the rafts','solve','group',7,5,'logs','raft'],
      // Two runs down the river, on different days.
      ['Morning float','solve','group',9,3,'logs','raft'],
      ['Planks for the mill','solve','group',8,5,'planks','stack'],
      ['Tie them tight','solve','group',9,4,'logs','bundle'],
      ['Ten to a raft','solve','group',6,10,'logs','raft'],
      ['Round the bend','solve','group',7,4,'planks','stack'],
      ['The last float','solve','group',9,5,'logs','raft']
    ]},
    mill:{name:'Splitwheel Mill',guide:'Millie',role:'Mill keeper',learn:6,restore:12,rest:15,route:[
      ['Paddles for the wheels','deal','share',3,6,'paddles','wheel'],
      ['Turn it around','pack','group',3,6,'paddles','wheel'],
      ['What are we looking for?','which','group',4,5,'paddles','wheel'],
      ['Read it again','which','share',4,5,'paddles','wheel'],
      ['Share them out','solve','share',4,6,'paddles','wheel'],
      ['Fit them together','solve','group',4,6,'paddles','wheel'],
      // Same total, two questions, all the way along both channels.
      ['Water for the west','deal','share',4,7,'buckets','garden'],
      ['Buckets by the cart','solve','group',4,7,'buckets','cart'],
      ['Which question is it?','which','share',5,6,'sacks','barrow'],
      ['Flour for the villages','solve','share',5,6,'sacks','barrow'],
      ['Grain in the loft','solve','share',5,8,'sacks','shelf'],
      ['Open the east gate','solve','group',5,8,'buckets','garden'],
      ['A new water wheel','solve','share',3,9,'paddles','wheel'],
      ['And its twin','solve','group',3,9,'paddles','wheel'],
      ['Baker’s flour','solve','share',4,9,'sacks','barrow'],
      ['Sacks on the cart','solve','group',4,9,'sacks','cart'],
      ['Orchard buckets','solve','share',5,7,'buckets','garden'],
      ['The last channel','solve','group',5,7,'buckets','garden']
    ]}
  };
  // Threes, fours and fives are restored before this trail opens, so every number stays within reach.
  const known=[2,3,4,5,10],kinds=['deal','pack'];
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  const end=id=>sites[id].route.length;
  const stars=(id,p)=>+(p.step>=sites[id].learn)+(p.step>=sites[id].restore)+(p.step>=end(id));
  const waiting=(id,p,day)=>p.step===sites[id].rest&&day<=p.day;
  const index=(id,p)=>p.practice!=null?sites[id].restore+p.practice:p.step;
  const plural=(n,word)=>n===1?word:word==='shelf'?'shelves':word+'s';
  function task(id,p){
    const i=index(id,p),row=sites[id].route[i];
    if(!row)return null;
    let [title,kind,ask,groups,each,item,unit]=row;
    if(p.variant){
      // Fresh numbers change the answer and keep the question. One side always stays a fact the child has met.
      const full=[2,3,4,5,6,7,8,9],pool=ask==='share'?full:known.includes(each)?full:known.filter(n=>n<10);
      const at=pool.indexOf(ask==='share'?each:groups),next=pool[(Math.max(0,at)+p.variant)%pool.length];
      if(ask==='share')each=next;else groups=next;
    }
    const total=groups*each,answer=ask==='share'?each:groups,divisor=ask==='share'?groups:each;
    const piles=kind==='deal'?p.piles||Array(groups).fill(0):Array(groups).fill(each),packed=kind==='pack'?p.packed||0:groups;
    const left=kind==='deal'?total-sum(piles):kind==='pack'?total-packed*each:0;
    const equal=kind==='deal'?piles.every(n=>n===each):packed===groups,claim=groups>5?groups+1:groups-1;
    const units=n=>plural(n,unit);
    const prompt=
      kind==='spot'?`Bo tied ${total} ${item} with ${each} in each ${unit}. He says he made ${claim} ${units(claim)}. How many did he really make?`:
      kind==='proof'?`Which multiplication shows ${groups} ${units(groups)} of ${each} ${item}?`:
      kind==='which'?(ask==='share'?`${total} ${item} go onto ${groups} ${units(groups)}, the same on each. What do we need to find?`:`We have ${total} ${item}. Every ${unit} takes ${each}. What do we need to find?`):
      ask==='share'?`Share ${total} ${item} equally among ${groups} ${units(groups)}. How many ${item} for each ${unit}?`:
      kind==='pack'&&!equal?`Put ${each} ${item} in every ${unit}. Keep going until all ${total} are used.`:
      `We have ${total} ${item}. Every ${unit} takes ${each}. How many ${units(2)} can we fill?`;
    return {i,title,kind,ask,groups,each,total,item,unit,units,answer,divisor,piles,packed,left,equal,claim,prompt};
  }
  function choices(t){
    const other=t.answer===t.divisor?t.answer-1:t.divisor;
    const near=t.kind==='spot'?t.claim:t.answer+1===other?t.answer-1:t.answer+1;
    const all=[...new Set([t.answer,other===near?t.answer+2:other,near])],turn=(t.total+t.i)%all.length;
    return all.slice(turn).concat(all.slice(0,turn));
  }
  function normalize(id,raw,floor=0){
    const site=sites[id],p=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{},last=end(id);
    const step=Math.max(floor,Number.isInteger(p.step)&&p.step>=0&&p.step<=last?p.step:0);
    const day=step>=site.rest&&typeof p.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(p.day)?p.day:null;
    const s={step,day,practice:[site.rest,last].includes(step)&&[0,1,2].includes(p.practice)?p.practice:null,active:p.active===true,
      variant:Number.isInteger(p.variant)&&p.variant>=0&&p.variant<=7?p.variant:0,trips:Number.isSafeInteger(p.trips)&&p.trips>0?p.trips:0};
    const t=task(id,s);if(!t||step!==p.step)return s;
    if(t.kind==='deal'&&Array.isArray(p.piles)&&p.piles.length===t.groups&&p.piles.every(n=>Number.isInteger(n)&&n>=0&&n<=10)&&sum(p.piles)<=t.total)s.piles=p.piles.slice();
    if(t.kind==='pack'&&Number.isInteger(p.packed)&&p.packed>0&&p.packed<=t.groups)s.packed=p.packed;
    if(p.help&&task(id,s).equal)s.help=true;
    if(t.kind==='solve'&&typeof p.entry==='string'&&/^\d{1,2}$/.test(p.entry))s.entry=p.entry;
    return s;
  }
  function begin(id,p,day){
    p.active=true;
    if(p.practice==null&&(p.step===end(id)||waiting(id,p,day))){p.practice=0;p.variant=1+p.trips%7;}
  }
  function reset(p){for(const k of ['piles','packed','source','help','entry'])delete p[k];}
  function act(id,p,action,day){
    if(!p.active||p.practice==null&&waiting(id,p,day))return;
    const t=task(id,p),site=sites[id];if(!t)return;
    if(p.help){
      if(action!=='retry')return;
      delete p.help;delete p.entry;
      if(t.kind==='solve')for(let n=0;n<8;n++){p.variant=(p.variant+1)%8;if(task(id,p).answer!==t.answer)break;}
      return 'retry';
    }
    if(action==='reset'){reset(p);return 'move';}
    if(!t.equal){
      if(t.kind==='pack'){if(action!=='pack')return;p.packed=t.packed+1;return 'move';}
      const piles=t.piles.slice();
      if(action==='round'){if(t.left<t.groups||Math.max(...piles)>=10)return;p.piles=piles.map(n=>n+1);delete p.source;return 'move';}
      const m=/^pile(\d)$/.exec(action),j=m?+m[1]:-1;if(j<0||j>=t.groups)return;
      if(t.left){if(piles[j]<10)piles[j]++;}
      else if(p.source==null){if(!piles[j])return;p.source=j;}
      else{if(piles[j]<10){piles[p.source]--;piles[j]++;}delete p.source;}
      p.piles=piles;return 'move';
    }
    let right;
    if(t.kind==='solve'){
      if(action==='model'){p.help=true;return 'help';}
      if(/^key\d$/.test(action)){if((p.entry||'').length>=2)return;p.entry=(p.entry||'')+action.slice(3);return 'type';}
      if(action==='erase'){p.entry='';return 'type';}
      if(action!=='check'||!p.entry)return;
      right=Number(p.entry)===t.answer;
    }else if(t.kind==='which'){
      if(!['answershare','answergroup'].includes(action))return;
      right=action==='answer'+t.ask;
    }else{
      if(!/^answer\d+$/.test(action))return;
      right=+action.slice(6)===t.answer;if(!right)p.entry=action.slice(6);
    }
    if(!right){p.help=true;return 'help';}
    reset(p);p.variant=0;
    if(p.practice!=null){
      if(++p.practice===3){p.practice=null;p.trips++;return 'trip';}
      p.variant=1+p.trips%7;return 'win';
    }
    p.step++;if(p.step===site.rest)p.day=day;
    return p.step===site.learn?'learn':p.step===site.restore?'restore':p.step===site.rest?'rest':p.step===end(id)?'master':'win';
  }
  /* What a step says about division, in the same terms as High Pass. Deciding what is asked is not a fact. */
  function evidence(before,action,result){
    if(!before||!result||!before.equal||before.kind==='which')return null;
    const e={divisor:before.divisor,quotient:before.answer,correct:result!=='help'};
    if(before.kind!=='solve')return ['help','retry','move'].includes(result)?null:{...e,modeled:true};
    return action==='check'?e:action==='model'?{...e,helped:true}:null;
  }
  const api={sites,stars,waiting,task,choices,normalize,begin,act,evidence,end,plural,known};
  root.Worksite=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
