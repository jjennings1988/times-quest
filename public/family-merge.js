/* Bringing two devices' progress together. Pure: no browser, network or save side effects.
   Every merge compares each side with `base`, the last version both sides shared:
     only one side changed   take that side
     both changed            add what each side did; never drop learning
   Without a base (a copy restored from a file) counts take the larger, so nothing doubles.
   Two separate climbers joined into one start from an empty base, so counts add up. */
(function(root){
  'use strict';
  const camp=()=>root.CampV2||(typeof require==='function'?require('./camp-v2'):null);
  const isMap=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
  function same(a,b){
    if(a===b)return true;
    if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>same(v,b[i]));
    if(!isMap(a)||!isMap(b))return false;
    const ka=Object.keys(a).filter(k=>a[k]!==undefined),kb=Object.keys(b).filter(k=>b[k]!==undefined);
    return ka.length===kb.length&&ka.every(k=>same(a[k],b[k]));
  }
  const num=v=>Number.isFinite(Number(v))?Number(v):0;
  /* Rules run only when both sides changed. c: {based, mine} — is there a base, and is local the newer side? */
  const newer=(b,l,r,c)=>l===undefined?r:r===undefined?l:c.mine?l:r;
  const add=(b,l,r,c)=>c.based?Math.max(0,num(l)+num(r)-num(b)):Math.max(num(l),num(r));
  const most=(b,l,r)=>Math.max(num(l),num(r));
  const either=(b,l,r)=>l||r;
  const later=(b,l,r)=>!l?r:!r?l:l>r?l:r;
  const earlier=(b,l,r)=>!l?r:!r?l:l<r?l:r;
  /* A list of unlike things: what is left of the old ones, then everything either side added. */
  const union=(b,l,r,c)=>{
    const L=Array.isArray(l)?l:[],R=Array.isArray(r)?r:[],B=c.based&&Array.isArray(b)?b:[],has=(xs,v)=>xs.some(x=>same(x,v)),out=[];
    for(const v of [...R,...L])if(!has(out,v)&&!(has(B,v)&&!(has(L,v)&&has(R,v))))out.push(v);
    return out;
  };
  /* A log where equal entries are separate events. */
  const log=limit=>(b,l,r,c)=>{
    const L=Array.isArray(l)?l:[],R=Array.isArray(r)?r:[];if(!c.based)return clone(L.length>=R.length?L:R);
    const seen=(Array.isArray(b)?b:[]).map(v=>JSON.stringify(v)),fresh=L.filter(v=>{const i=seen.indexOf(JSON.stringify(v));if(i<0)return true;seen.splice(i,1);return false;});
    return [...R,...fresh].map((v,i)=>[v,i]).sort((x,y)=>String(x[0].day||'')<String(y[0].day||'')?-1:String(x[0].day||'')>String(y[0].day||'')?1:x[1]-y[1]).map(x=>x[0]).slice(-limit);
  };
  /* Equal is not the same as unchanged: if both sides went from 5 to 6, two things happened, so the rule still runs. */
  function pick(b,l,r,c,rule){return c.based&&same(r,b)?l:c.based&&same(l,b)?r:rule(b,l,r,c);}
  /* Merge an object field by field. `rules` names the fields that need care; `other` covers the rest. */
  const fields=(rules={},other=newer)=>(b,l,r,c)=>{
    if(!isMap(l))return r;if(!isMap(r))return l;
    const B=isMap(b)?b:{},out={};
    for(const k of new Set([...Object.keys(r),...Object.keys(l)])){
      if(k==='__proto__')continue;
      const v=pick(B[k],l[k],r[k],c,Object.hasOwn(rules,k)?rules[k]:other);
      if(v!==undefined)out[k]=clone(v);
    }
    return out;
  };

  /* A record that only makes sense whole: it comes from the leading side, and only `rules` fields combine. */
  const following=rules=>(b,l,r,c)=>{
    const out=clone(c.mine?l:r),B=isMap(b)?b:{};
    for(const [k,rule] of Object.entries(rules)){const v=pick(B[k],l[k],r[k],c,rule);if(v!==undefined)out[k]=clone(v);}
    return out;
  };
  /* One multiplication fact. Totals add; the schedule follows the most recent answer, and on the
     same day the more careful of the two (the one that comes back sooner). */
  const evidence=fields({attempts:add,correct:add,supported:add,modeled:add,recent:log(12),lastDay:later});
  function fact(b,l,r,c){
    if(!l)return r;if(!r)return l;
    const lead=(l.last||'')!==(r.last||'')?(l.last||'')>(r.last||''):(l.dueOn||'9')!==(r.dueOn||'9')?(l.dueOn||'9')<(r.dueOn||'9'):c.mine;
    return following({c:add,w:add,slow:add,lapses:add,caught:either,shiny:either,evidence,bt:(_,x,y)=>!x?y:!y?x:Math.min(x,y)})(b,l,r,{...c,mine:lead});
  }
  function division(b,l,r,c){
    if(!l)return r;if(!r)return l;
    const lead=(l.last||'')!==(r.last||'')?(l.last||'')>(r.last||''):(l.due||'9')!==(r.due||'9')?(l.due||'9')<(r.due||'9'):c.mine;
    return following({attempts:add,correct:add,helped:add,modeled:add,lapses:add,recent:log(8)})(b,l,r,{...c,mine:lead});
  }
  const realm=fields({trial:either,conquered:either,conqueredDay:earlier,trailFacts:union});
  const today=(b,l,r,c)=>{
    if(!l||!r)return l||r;
    if(l.day!==r.day)return l.day>r.day?l:r;
    return fields({},(_,x,y)=>typeof x==='boolean'||typeof y==='boolean'?x||y:newer(_,x,y,c))(b,l,r,c);
  };
  const grant=(b,l,r)=>!l||!r?l||r:{...r,...l,gems:Math.max(num(l.gems),num(r.gems)),claimed:!!(l.claimed||r.claimed)};
  const lesson=(b,l,r,c)=>!l||!r?l||r:!!l.completed!==!!r.completed?(l.completed?l:r):newer(b,l,r,c);
  const journey=fields({onboardingDone:either,routes:union,days:(b,l,r,c)=>[...new Set([...(l||[]),...(r||[])])].sort().slice(-35),lessons:fields({},lesson),
    readiness:fields({},either),grants:fields({},grant),pendingGems:add,keepsakesDelivered:union,riverKit:either,riverKitDelivered:either,summitStage:most,today,dayOffers:today});

  /* A valley stop: the one further along, with every delivery either side finished. */
  const stop=(b,l,r,c)=>{
    if(!l||!r)return l||r;
    const lead=num(l.step)!==num(r.step)?num(l.step)>num(r.step):c.mine,out=clone(lead?l:r),trips=pick(b?.trips,l.trips,r.trips,c,add);
    if(trips!==undefined)out.trips=trips;
    const done=[...new Set([...(l.done||[]),...(r.done||[])])].sort((x,y)=>x-y);if(done.length)out.done=done;
    return out;
  };
  /* Practice at each stop: every try counts, an open trail stays open, and a load in progress comes from the newer side. */
  const load=fields({open:either,rounds:add,tries:log(12),days:(b,l,r)=>[...new Set([...(l||[]),...(r||[])])].sort().slice(-5),missed:union});
  const loads=(b,l,r,c)=>!Array.isArray(l)||!Array.isArray(r)?newer(b,l,r,c):l.map((x,i)=>pick(b?.[i],x,r[i],c,load));
  const river=fields({loads,seen:either,solved:most,pass:stop,yard:stop,mill:stop});

  /* ---- Willowbrook ----
     A layout cannot be averaged. The most recent one stands, and anything the other device owned that is not
     standing in it goes into the backpack. Nothing bought, built or gathered is lost. */
  function owned(s){const n={...(s?.inventory||{})};for(const o of s?.objects||[])n[o.type]=(n[o.type]||0)+1;return n;}
  const campFields={wood:add,stone:add,fish:add,visits:add,mastered:most,raft:most,depotStars:most,nextId:most,todaySeen:most,v:most,
    millEarned:either,lanternEarned:either,summitBeacon:either,millGold:either,millStyle:(b,l,r,c)=>newer(b,l,r,c)||l||r,
    lanternSite:(b,l,r,c)=>newer(b,l,r,c)||l||r,campName:(b,l,r,c)=>newer(b,l,r,c)||l||r,
    land:union,cleared:union,tools:union,projects:union,discoveries:union,solved:(...a)=>union(...a).slice(-200),factsBuilt:(...a)=>union(...a).slice(-200),
    requestsDone:(...a)=>union(...a).slice(-60),kitsGranted:union,arrivals:(...a)=>union(...a).slice(-60),
    beds:fields({},most),pickedBeds:fields({},most),collected:fields({},most),worn:fields({},most)};
  function village(b,l,r,c){
    const C=camp();
    if(!l||!r)return l||r;
    if(!C)return newer(b,l,r,c);
    // A damaged village never overwrites a sound one.
    if(!C.validSave(l)||!C.validSave(r))return C.validSave(l)?l:C.validSave(r)?r:newer(b,l,r,c);
    const known=c.based&&isMap(b)&&Array.isArray(b.objects),start=known?b:C.fresh(),based=c.based;
    const lead=c.mine?l:r,out=fields(campFields)(start,l,r,{...c,based});
    // These belong to one layout or one moment, so they always come from the same side together.
    for(const k of ['objects','explorer','camera','construction','challenge','order','harvested'])if(lead[k]===undefined)delete out[k];else out[k]=clone(lead[k]);
    const nl=owned(l),nr=owned(r),nb=owned(start),want={},standing={};
    for(const t of new Set([...Object.keys(nl),...Object.keys(nr)])){
      const a=nl[t]||0,z=nr[t]||0,both=a+z-(nb[t]||0);
      want[t]=based?known?Math.max(0,both):Math.max(a,z,both):Math.max(a,z);
    }
    for(const o of out.objects)standing[o.type]=(standing[o.type]||0)+1;
    // Something improved on the other device is improved here too, where it stands if it fits.
    for(const o of [...out.objects]){
      let t=o.type;while(standing[t]>(want[t]||0)&&C.catalog[t]?.next){
        let next=C.catalog[t].next;while(next&&!((want[next]||0)>(standing[next]||0)))next=C.catalog[next]?.next;
        if(!next||out.construction?.objectId===o.id)break;
        standing[t]--;
        if(C.placementReason(out,next,o.x,o.y,o.r,o.id,false)){out.objects=out.objects.filter(x=>x!==o);break;}
        o.type=next;standing[next]=(standing[next]||0)+1;t=next;
      }
    }
    out.inventory={};
    for(const [t,n] of Object.entries(want)){const spare=Math.min(10000,n-(standing[t]||0));if(spare>0)out.inventory[t]=spare;else if(t in (lead.inventory||{}))out.inventory[t]=0;}
    out.revision=Math.max(l.revision,r.revision)+1;
    if(C.validSave(out))return out;
    const fixed=C.rehome(out);
    return fixed&&C.validSave(fixed.save)?fixed.save:clone(lead);
  }

  const DAY=864e5,stamp=d=>{const n=Date.parse(d);return Number.isNaN(n)?0:n;};
  function daily(out,l,r){
    const a=stamp(l.lastPlayed)>=stamp(r.lastPlayed)?l:r,z=a===l?r:l,gap=Math.round((stamp(a.lastPlayed)-stamp(z.lastPlayed))/DAY);
    if(!a.lastPlayed)return;
    out.lastPlayed=a.lastPlayed;
    // Yesterday on the tablet and today on the phone is still two days in a row.
    out.streak=gap===0?Math.max(num(a.streak),num(z.streak)):gap===1?Math.max(num(a.streak),num(z.streak)+1):num(a.streak);
    const q=stamp(l.questDate)>=stamp(r.questDate)?l:r,p=q===l?r:l;
    out.questDate=q.questDate;out.questDone=!!(q.questDone||q.questDate===p.questDate&&p.questDone);
  }
  const whole=fields({gems:add,facts:fields({},fact),reviewHistory:log(240),division:fields({facts:fields({},division)}),
    journey,realms:fields({},realm),realmRewardStars:fields({},most),summitDone:either,river,owned:union,settings:fields(),equipped:fields(),
    bought:fields({},add),campDiscovered:fields({},either),campStarted:either,campTutorial:union,campReturned:union,campMonsterFavorites:newer,
    campV2:village,siegeWins:add,climberIntroduced:either,lastBackupAt:later,walletUnified:most,campWelcomeGift:most,v:most,savedAt:most,replacedAt:most});
  /* One climber. `apart`: two separate climbers being joined for the first time. */
  function save(base,local,remote,{apart=false}={}){
    if(!local||!remote)return clone(local||remote);
    if(!apart){
      // A grown-up reset or restored this climber. That choice stands over anything older.
      const a=num(local.replacedAt),z=num(remote.replacedAt);if(a!==z)return clone(a>z?local:remote);
      if(!base&&same(local,remote))return clone(local);
      if(base&&same(local,base))return clone(remote);
      if(base&&same(remote,base))return clone(local);
      if(base&&num(base.replacedAt)!==a)base=null;
    }
    const c={based:apart||!!base,mine:num(local.savedAt)>=num(remote.savedAt)},b=apart?{}:base;
    const out=whole(b,local,remote,c);
    if(!(base&&!apart&&(same(local.lastPlayed,base.lastPlayed)&&same(local.streak,base.streak)||same(remote.lastPlayed,base.lastPlayed)&&same(remote.streak,base.streak))))daily(out,local,remote);
    if(out.campV2)out.campV2.gems=Math.max(0,Math.floor(num(out.gems)));
    if(apart){if(remote.replacedAt)out.replacedAt=remote.replacedAt;else delete out.replacedAt;}
    return out;
  }
  /* A family: {profiles:[{id,name,avatar,created}], saves:{id:save}, removed:[id]}.
     A climber missing from one side comes back. Only a deliberate removal takes one away, and not if they have played since. */
  function family(base,local,remote){
    const by=f=>new Map((f?.profiles||[]).map(p=>[p.id,p])),B=by(base),L=by(local),R=by(remote),out={profiles:[],saves:{},removed:[]};
    const removed=new Set([...(local.removed||[]),...(remote.removed||[])]);
    for(const id of new Set([...R.keys(),...L.keys()])){
      const l=L.get(id),r=R.get(id);
      if(removed.has(id)){
        const before=base?.saves?.[id];
        if(!(l&&r)&&before&&same(l?local.saves[id]:remote.saves[id],before))continue;
        removed.delete(id);
      }
      const s=save(base?.saves?.[id]||null,l&&local.saves[id],r&&remote.saves[id]);
      const c={based:!!B.get(id),mine:l&&r?num(local.saves[id].savedAt)>=num(remote.saves[id].savedAt):!!l};
      out.profiles.push(l&&r?fields({created:(b,x,y)=>Math.min(num(x)||num(y),num(y)||num(x))})(B.get(id),l,r,c):clone(l||r));out.saves[id]=s;
    }
    out.removed=[...removed].sort();
    return out;
  }
  const api={save,family,same};
  root.FamilyMerge=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
