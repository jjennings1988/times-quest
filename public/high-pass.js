/* The Divided Kingdom • High Pass. A step is a completed delivery, never a tap.
   All the quantities and models are derived from the itinerary, including on reload. */
(function(root){
  'use strict';
  const route=[
    // Learn by sharing, repairing an unequal share and reading the inverse.
    ['Bread for the diggers','deal',3,6,'loaves','crew'],
    ['Pack the first sleds','deal',2,4,'logs','sled'],
    ['A bumpy ride','fix',3,4,'logs','sled'],
    ['Check the packing list','proof',3,4,'logs','sled'],
    ['Lunch on the ridge','solve',4,3,'loaves','crew'],
    ['Fuel for the lookout','solve',3,5,'logs','hut'],
    // Three worksites. Each shipment builds a piece of the crossing.
    ['Clear the snowdrifts','fix',4,4,'loaves','crew'],
    ['Mark the trail','deal',3,7,'flags','team'],
    ['Light the way','solve',5,4,'lamps','team'],
    ['Build the footbridge','deal',4,6,'logs','section'],
    ['Inspect the bridge','proof',4,6,'logs','section'],
    ['Raise the handrails','solve',4,7,'logs','section'],
    ['Stock the shelters','fix',5,5,'loaves','hut'],
    ['Light the summit','solve',3,8,'lamps','tower'],
    // Two independent runs. No speed or streak requirement.
    ['Morning rations','solve',5,6,'loaves','crew'],
    ['The wood train','solve',4,8,'logs','sled'],
    ['Send a signal','solve',6,4,'flags','team'],
    ['The return journey','solve',5,7,'logs','sled'],
    ['A surprise delivery','solve',6,6,'loaves','crew'],
    ['Welcome lights','solve',4,9,'lamps','tower']
  ];
  const learn=6,restore=14,rest=17,end=route.length;
  const stars=p=>+(p.step>=learn)+(p.step>=restore)+(p.step>=end);
  const waiting=(p,day)=>p.step===rest&&day<=p.day;
  const index=p=>p.practice!=null?restore+p.practice:p.step;
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  function task(p){
    const i=index(p);
    if(i>=end)return null;
    const [title,kind,groups,base,item,unit]=route[i];
    const each=p.variant?2+(base-2+p.variant)%8:base,total=groups*each;
    const initial=Array(groups).fill(kind==='deal'?0:each);
    if(kind==='fix'){
      const shift=i%groups,extra=i>=learn?2:1;
      initial[shift]+=extra;initial[(shift+2)%groups]-=extra;
    }
    const piles=p.piles||initial;
    const left=total-sum(piles),equal=piles.every(n=>n===each);
    const stories={
      4:'The diggers have '+total+' loaves for 4 crews. How many does each crew get if they share fairly?',
      5:'Split '+total+' logs equally among 3 huts. How many logs can each hut burn?',
      8:'Five teams need the same number of lamps. We have '+total+' lamps. How many per team?',
      11:'The bridge has 4 sections. Use all '+total+' logs to make equal rails. How many logs per section?',
      13:'We have '+total+' lamps. Light 3 towers with the same number on each. How many per tower?',
      15:'Four sleds carried '+total+' logs in all. Each had the same load. How many logs on one sled?',
      16:'Six teams put up '+total+' flags. Each team put up the same number. How many per team?',
      17:'A storm is coming. Divide '+total+' logs equally among 5 sleds. How many logs per sled?',
      19:'Four towers shine with '+total+' lamps in all. Each has the same number. How many lamps per tower?'
    };
    const question=stories[i]||'Share '+total+' '+item+' equally among '+groups+' '+unit+'s. How many '+item+' per '+unit+'?';
    const prompt=kind==='proof'?'Which multiplication shows '+groups+' '+unit+'s with '+each+' '+item+' each?':
      kind==='fix'&&!equal?'Some '+item+' shifted! Make all '+groups+' '+unit+'s equal without adding any.':
      kind==='deal'&&!equal?'Share '+total+' '+item+' equally among '+groups+' '+unit+'s.':question;
    return {i,title,kind,groups,each,total,item,unit,piles,left,equal,prompt};
  }
  function normalize(raw,old){
    const p=raw||{},step=Number.isInteger(p.step)&&p.step>=0&&p.step<=end?p.step:0;
    const day=step>=rest&&typeof p.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(p.day)?p.day:null;
    const practice=[rest,end].includes(step)&&[0,1,2].includes(p.practice)?p.practice:null;
    const s={step,day,practice,active:!!(p.active||old),variant:Number.isInteger(p.variant)&&p.variant>=0&&p.variant<=7?p.variant:0,
      trips:Number.isSafeInteger(p.trips)&&p.trips>0?p.trips:0};
    const t=task(s),xs=p.piles||old?.piles;
    if(t&&['deal','fix'].includes(t.kind)&&Array.isArray(xs)&&xs.length===t.groups&&
      xs.every(n=>Number.isInteger(n)&&n>=0&&n<=10)&&sum(xs)<=t.total&&(t.kind==='deal'||sum(xs)===t.total))s.piles=xs.slice();
    if(t&&p.help&&task(s).equal)s.help=true;
    if(t?.kind==='solve'&&typeof p.entry==='string'&&/^\d{1,2}$/.test(p.entry))s.entry=p.entry;
    return s;
  }
  function begin(p,day){
    p.active=true;
    if(p.practice==null&&(p.step===end||waiting(p,day))){
      p.practice=0;p.variant=1+p.trips%7;
    }
  }
  function reset(p){
    delete p.piles;delete p.source;delete p.help;delete p.entry;
  }
  function act(p,id,day){
    if(!p.active||p.practice==null&&waiting(p,day))return;
    const t=task(p);
    if(!t)return;
    const {piles,kind,each,groups,left,equal}=t;
    if(p.help){
      if(id!=='retry')return;
      delete p.help;delete p.entry;
      if(kind==='solve')p.variant=(p.variant+1)%8;
      return 'retry';
    }
    if(id==='reset'){reset(p);return 'move';}
    if(!equal){
      if(id==='round'&&kind==='deal'&&left>=groups&&Math.max(...piles)<10){
        p.piles=piles.map(n=>n+1);delete p.source;return 'move';
      }
      if(!/^pile[0-9]$/.test(id))return;
      const j=+id.slice(4);
      if(j>=groups)return;
      if(left&&piles[j]<10)piles[j]++;
      else if(!left){
        if(p.source==null){if(!piles[j])return;p.source=j;}
        else{
          if(piles[j]<10){piles[p.source]--;piles[j]++;}
          delete p.source;
        }
      }
      p.piles=piles;return 'move';
    }
    if(kind==='solve'&&id==='model'){p.help=true;return 'help';}
    if(kind==='solve'&&/^key[0-9]$/.test(id)){
      if((p.entry||'').length>=2)return;
      p.entry=(p.entry||'')+id.slice(3);return 'type';
    }
    if(kind==='solve'&&id==='erase'){p.entry='';return 'type';}
    if(kind==='solve'?id!=='check'||!p.entry:!/^answer\d+$/.test(id))return;
    if((kind==='solve'?Number(p.entry):+id.slice(6))!==each){
      if(kind!=='solve')p.entry=id.slice(6);
      p.help=true;return 'help';
    }
    reset(p);p.variant=0;
    if(p.practice!=null){
      if(++p.practice===3){p.practice=null;p.trips++;return 'trip';}
      p.variant=1+p.trips%7;
      return 'win';
    }
    p.step++;
    if(p.step===rest)p.day=day;
    return p.step===learn?'learn':p.step===restore?'restore':p.step===rest?'rest':p.step===end?'master':'win';
  }
  const api={normalize,stars,waiting,begin,task,act,learn,restore,rest,end};
  root.HighPass=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
