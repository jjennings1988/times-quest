/* 0.60 Division in Parents. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom'),D=require('../public/division-memory');
let checks=0;const check=(name,ok)=>{assert.ok(ok,name);checks++;};
async function main(){
  const m=D.normalize(null),rec=(correct,day,extra={})=>D.record(m,{divisor:4,quotient:6,correct,day,...extra}),L=()=>D.level(m.facts['4/6']);
  check('not met',L()===0);rec(true,'2026-01-01',{modeled:true});check('pictures are not knowing',L()===1);
  rec(true,'2026-01-02');check('right alone',L()===3);rec(false,'2026-01-03');check('a miss shows',L()===2);
  for(const d of ['2026-01-04','2026-01-06'])rec(true,d);check('and lingers until three right in a row',L()===2);rec(true,'2026-01-10');check('then clears',L()===3);
  rec(true,'2026-01-17');rec(true,'2026-01-31');check('two weeks on is solid',L()===4);rec(false,'2026-02-01');check('until it is missed',L()===2);

  const pub=path.join(__dirname,'../public'),source=fs.readFileSync(path.join(pub,'index.html'),'utf8').replace(/<script src="([^"]+\.js)"><\/script>/g,(_,name)=>`<script>${fs.readFileSync(path.join(pub,name),'utf8')}</script>`);
  const errors=[],dom=new JSDOM(source,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://grid.test/',beforeParse(w){w.HTMLElement.prototype.scrollIntoView=()=>{};w.addEventListener('error',e=>errors.push(e.message));const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>ctx,set:(t,k,v)=>(t[k]=v,true)});w.HTMLCanvasElement.prototype.getContext=()=>ctx;}});
  const w=dom.window,ev=s=>w.eval(s),body=()=>w.document.getElementById('parent-body');await new Promise(r=>setTimeout(r,40));
  try{
    ev('state=defaultState();migrateState();state.journey.onboardingDone=true');w.showScreen('screen-parent');check('hidden until division begins',!body().querySelector('.dg-grid'));
    ev("state.river.seen=true");w.renderParent();check('an empty grid explains itself',body().querySelectorAll('.dg-grid button').length===121&&body().textContent.includes('Nothing answered without help yet'));
    ev("for(const [d,q,ok] of [[6,4,true],[7,3,false],[7,8,false],[9,2,false]])DivisionMemory.record(state.division,{divisor:d,quotient:q,correct:ok,day:dateKey()})");
    const before=ev('JSON.stringify(state.division)');w.renderParent();const text=body().textContent;
    check('it names the row that needs help',text.includes('0 solid · 1 right on their own · 3 to work on. Dividing by 7 needs the most help.')&&text.includes('21 ÷ 7, 56 ÷ 7 and 18 ÷ 9'));
    const cell=label=>[...body().querySelectorAll('.dg-grid button')].find(b=>b.getAttribute('aria-label').startsWith(label));
    check('rows divide and columns answer',cell('24 divided by 6:').textContent==='✓'&&cell('24 divided by 4:').textContent===''&&cell('56 divided by 7:').textContent==='!');
    check('it sits with the learning detail',!!body().querySelector('[data-parent-group="learning"] .dg-grid'));
    cell('56 divided by 7:').click();const c=w.document.getElementById('card-modal-body').textContent;
    check('a square opens its fact family',['8 × 7 = 56','56 ÷ 7 = 8','56 ÷ 8 = 7','0 of 1 right without help','comes back in 1 day.'].every(t=>c.includes(t)));
    check('looking changes nothing',ev('JSON.stringify(state.division)')===before);w.closeQuestCard();
    ev('DivisionGrid.open(5,5)');check('a square number has two family members',w.document.querySelectorAll('.pl-facts li').length===2);
    check('no runtime errors',errors.length===0);
  }finally{w.close();}
  console.log(`${checks} division-grid checks passed`);
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
