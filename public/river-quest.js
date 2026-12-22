/* River journey: which stops are open, restored and mastered. Never awards multiplication mastery.
   High Pass keeps its own rules; Timber Yard and Splitwheel run on the shared Worksite engine. */
(function(root){
  'use strict';
  const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
  const H=need('HighPass','./high-pass'),W=need('Worksite','./worksite'),P=need('PracticeLoads','./practice-loads');
  const works=[null,'yard','mill'];
  const starsAt=(s,i)=>i===0?H.stars(s.pass):W.stars(works[i],s[works[i]]);
  const waitingAt=(s,i,day)=>i===0?H.waiting(s.pass,day):W.waiting(works[i],s[works[i]],day);
  /* `solved` is kept for older saves and the map: 1 pass, 2 yard, 4 mill. Two stars restore a stop. */
  function settle(s){
    if(starsAt(s,0)>=2)s.solved=Math.max(s.solved,1);
    if(s.solved>=1&&starsAt(s,1)>=2)s.solved=Math.max(s.solved,2);
    if(s.solved>=2&&starsAt(s,2)>=2)s.solved=4;
    return s;
  }
  function normalize(raw){
    const v=raw?.v===1?raw:{},was=Number.isInteger(v.solved)&&v.solved>=0&&v.solved<=4?v.solved:0;
    const s={v:1,seen:!!(v.seen||was),solved:was===3?2:was,bank:null};
    // A stop finished before it had stars starts at two, ready for its river runs.
    s.pass=H.normalize(v.pass,!was&&v.work?.step===0?v.work:!was?v.paused?.[0]:null);
    s.yard=W.normalize('yard',v.yard,was>=2?W.sites.yard.restore:0);
    s.mill=W.normalize('mill',v.mill,was===4?W.sites.mill.restore:0);
    // One work table is open at a time.
    let open=false;for(const p of [s.pass,s.yard,s.mill]){if(open)p.active=false;open=open||p.active;}
    settle(s);
    // Practice loads open the next trail. A trail that was open before they existed stays open.
    const before=v.v===1&&!Array.isArray(v.loads);
    s.loads=[0,1,2].map(i=>P.normalize(v.loads?.[i],i,before&&(i<2?s.solved>i:s.solved===4)));
    if(s.solved===4&&['pear','slate'].includes(v.bank))s.bank=v.bank;
    return s;
  }
  /* The furthest stop a child can work at: restored stops, as far as their practice has opened the trail. */
  const current=s=>{let i=0;while(i<2&&s.solved>i&&s.loads[i].open)i++;return i;};
  /* Practice waiting at the end of the open trail: 'go', 'rest' until another day, or null when there is none. */
  const practice=(s,day)=>{const i=current(s),L=s.loads[i];return starsAt(s,i)>=2&&!L.open?{stop:i,status:L.run?'go':P.status(L,day)}:null;};
  function beginLoad(s,i,known,options){
    if(!Number.isInteger(i)||i<0||i>current(s)||starsAt(s,i)<2)return false;
    s.pass.active=s.yard.active=s.mill.active=false;
    return P.begin(s.loads[i],i,known,options);
  }
  const level=s=>s.solved===4?3:s.solved;
  const active=s=>s.pass.active?0:s.yard.active?1:s.mill.active?2:null;
  function begin(s,i,day,known){
    if(!Number.isInteger(i)||i<0||i>current(s))return false;
    s.pass.active=s.yard.active=s.mill.active=false;
    if(i===0)H.begin(s.pass,day,known);else W.begin(works[i],s[works[i]],day);
    return true;
  }
  function act(s,i,action,day){
    const p=i===0?s.pass:s[works[i]],result=i===0?H.act(p,action,day):W.act(works[i],p,action,day);
    settle(s);
    if(['restore','rest','master','trip'].includes(result))p.active=false;
    return result;
  }
  const passAction=(s,action,day)=>act(s,0,action,day);
  const api={works,normalize,level,current,practice,beginLoad,active,starsAt,waitingAt,begin,act,passAction};
  root.RiverQuest=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
