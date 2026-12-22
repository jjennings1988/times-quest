/* Journey UI adapter. Domain lesson/evidence rules live in learning-journey.js. */
/* Read aloud: a speaker button for any prompt, and automatic reading when the grown-up setting is on. */
function sayBtn(text){return window.Narrator?Narrator.button(text):'';}
function sayAuto(text){if(window.Narrator)Narrator.auto(text,!sessionQuiet&&!!state?.settings?.narrate);}
function makeRoundGrantId(){return 'round-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);}
let profileEditing=false;
const explorerNames=['Ember','River','Aspen','Sky','Rowan','Wren','Sage','Scout','Fern','Robin','Brook','Cedar','Maple','Sunny','Ash','Juniper','Reed','Clover','Willow'];
function renderExplorerForm(){
  const p=profileById();
  return `<div class="profile-brand"><h1>${profileEditing?'Your explorer':'Choose your explorer'}</h1><p>You can change your name or explorer later.</p></div><div class="profile-card profile-form on"><label for="profile-name">Climber name</label><input class="profile-name" id="profile-name" maxlength="18" autocomplete="off" placeholder="Your name or nickname" aria-label="Climber name" value="${profileEditing?escapeHtml(p.name):''}"><div class="explorer-preview"><img id="explorer-preview-image" src="${PROFILE_AVATARS[profileDraftAvatar]}" alt="Selected explorer"><div><strong id="explorer-preview-name">${explorerNames[profileDraftAvatar]}</strong><p>Your companion on the map and in every encounter.</p></div></div><button class="more-explorers" onclick="document.querySelectorAll('.avatar-pick button').forEach(b=>b.hidden=false);this.hidden=true">Show all 19 explorers</button><div class="avatar-pick" aria-label="Explorer choices">${PROFILE_AVATARS.map((src,i)=>`<button ${i>=8&&i!==profileDraftAvatar?'hidden':''} class="${i===profileDraftAvatar?'on':''}" onclick="chooseProfileAvatar(${i},this)" aria-label="Choose ${explorerNames[i]}" aria-pressed="${i===profileDraftAvatar}"><img src="${src}" alt=""></button>`).join('')}</div><div class="profile-actions"><button class="btn ghost" onclick="profileEditing=false;profileBook.profiles.length?renderProfileGate('choose'):showTitle()">Back</button><button class="btn gold" onclick="${profileEditing?'saveExplorerIdentity()':'createProfile()'}">${profileEditing?'Save explorer':'Begin quest'}</button></div></div>`;
}
function editExplorer(){profileEditing=true;profileDraftAvatar=profileById().avatar;renderProfileGate('create');}
async function saveExplorerIdentity(){
  const name=safeProfileName($('profile-name').value);if(!name){toast('Add a climber name first');return;}
  const p=profileById();p.name=name;p.avatar=profileDraftAvatar;await persistProfileBook();profileEditing=false;closeProfileGate();showScreen('screen-map');
}
function challengeReady(fam){return !!state.realms[fam]&&(state.realms[fam].trial||realmStars(fam).caught>=10||!!state.journey.lessons[fam]?.completed||!!state.journey.readiness[fam]);}
function canStartBoss(fam){return !!state.realms[fam]?.trial&&unlockedFamilies().includes(fam);}
function creditLearningRound(qz,extra=0,deferDelivery=false){
  const amount=Math.max(0,(qz.gems||0)+extra);
  if(amount>0&&LearningJourney.grant(state.journey,qz.grantId,amount)){
    // Each answer is saved; a completed or deliberately left round records the visit.
  }
  if(!deferDelivery&&amount>0)state.journey.days=[...new Set([...state.journey.days,dateKey()])].sort().slice(-35);
  if(!deferDelivery&&state.campV2)deliverCampGrants();
}
function checkpointRound(nextIndex=quiz?.idx){if(!quiz)return;state.journey.resume=JSON.parse(JSON.stringify({...quiz,idx:nextIndex,answer:'',locked:false}));}
function resumeRound(){
  const saved=state.journey.resume;
  if(!LearningJourney.validResume(saved)){state.journey.resume=null;saveState();showScreen('screen-map');return;}
  const fam=saved.fams[0];
  const restart={
    summit:[startSummit],siege:[startCampSiege],boss:[startBoss,fam],trial:[startTrial,fam],
    'fact-trail':[startFactTrail,fam],placement:[startPlacement],readiness:[startReadiness,fam],
    lesson:fam===0?[startZeroTry]:[saved.lessonSkip?beginLesson:retryGuardianTry,fam],
    learn:[startLearn,fam],review:[startDailyReview],
    practice:saved.title==='Division & Reverse'?[startDivision]:[hallStart,saved.timed?'speed':'practice',saved.fams]
  };
  const [fn,...args]=restart[saved.mode];lastConfig={fn,args};
  startQuiz({resume:saved,mode:saved.mode,fams:saved.fams,queue:saved.queue});
}
/* One wallet: state.gems is the only gem balance. Every reward already lands there, and the camp spends it.
   The first time, a camp that kept its own balance merges by taking the larger of the two, never the sum. */
const CAMP_WELCOME_GEMS=30;
function syncCampWallet(){
  if(!state.campV2||!CampV2.validSave(state.campV2))return;
  if(!state.walletUnified){state.gems=Math.max(Math.floor(Number(state.gems)||0),state.campV2.gems+(state.journey.pendingGems||0));state.walletUnified=1;}
  if(state.campV2.gems!==state.gems)state.campV2={...state.campV2,gems:Math.max(0,Math.floor(Number(state.gems)||0))};
}
/* A new camp starts from the one wallet, with a small welcome gift so the first build is possible. */
function createCamp(){
  const camp=state.journey.openingEdition?CampV2.freshExpedition():CampV2.fresh();
  if(!state.campWelcomeGift){state.gems=Math.floor(Number(state.gems)||0)+CAMP_WELCOME_GEMS;state.campWelcomeGift=1;}
  state.walletUnified=1;camp.gems=state.gems;return camp;
}
function deliverCampGrants(){
  if(!state.campV2||!CampV2.validSave(state.campV2))return;
  syncCampWallet();
  if(state.realms[9]?.conquered&&!state.campV2.lanternEarned)state.campV2={...state.campV2,lanternEarned:true};
  // Round gems are already in the wallet; a finished round still refreshes wood, stone and river trips.
  if(state.journey.pendingGems)state.campV2=CampV2.awardLearning(CampV2.syncProgress(state.campV2,campMasteredCount(),isCampTester()),0);
  else state.campV2=CampV2.syncProgress(state.campV2,campMasteredCount(),isCampTester());
  if(state.journey.riverKit&&!state.journey.riverKitDelivered){
    const next=JSON.parse(JSON.stringify(state.campV2));
    for(const [type,count] of [['path',6],['deck',2],['lantern',1]])next.inventory[type]=Math.min(10000,(next.inventory[type]||0)+count);
    next.revision++;state.campV2=next;state.journey.riverKitDelivered=true;
  }
  // Each restored realm sends one keepsake to the camp backpack, once.
  {const delivered=state.journey.keepsakesDelivered||(state.journey.keepsakesDelivered=[]);const due=REALM_ORDER.filter(f=>state.realms[f]?.conquered&&!delivered.includes(f)&&CampV2.catalog['keepsake'+f]);
    if(due.length){let next=JSON.parse(JSON.stringify(state.campV2));for(const f of due){next.inventory['keepsake'+f]=Math.min(10000,(next.inventory['keepsake'+f]||0)+1);delivered.push(f);}next.revision++;
    for(const f of due)next=CampV2.autoPlace(next,'keepsake'+f,Math.max(0,REALM_ORDER.indexOf(f))).save;state.campV2=next;}
   // Once (0.40): keepsakes delivered before the trophy garden existed walk out of the backpack to the Story Stones.
   if(!state.journey.keepsakeGarden){let next=state.campV2;for(const f of REALM_ORDER)if((next.inventory['keepsake'+f]||0)>0&&!next.objects.some(o=>o.type==='keepsake'+f))next=CampV2.autoPlace(next,'keepsake'+f,Math.max(0,REALM_ORDER.indexOf(f))).save;state.campV2=next;state.journey.keepsakeGarden=1;}}
  if(state.journey.zeroKit&&!state.journey.zeroKitDelivered){
    const next=JSON.parse(JSON.stringify(state.campV2));
    next.inventory.trailtent=(next.inventory.trailtent||0)+1;next.openingIntro=true;next.revision++;
    state.campV2=next;state.journey.zeroKitDelivered=true;
  }
  state.journey.pendingGems=0;
  // Compact acknowledged round IDs. Current round remains present for safe reentry.
  const entries=Object.entries(state.journey.grants);entries.forEach(([,g])=>g.claimed=true);
  if(entries.length>120)state.journey.grants=Object.fromEntries(entries.slice(-120));
}
function visitCamp(){showScreen('screen-camp-v2');}
function saveWarningMarkup(){
  return '<div class="save-warning" role="alert" hidden><strong>Keep this page open.</strong> This device couldn’t save. Ask a grown-up for a family backup.<button onclick="retrySaving()">Try saving again</button></div>';
}
async function finishToday(){
  await flushProfileSave();
  $('results-body').innerHTML=`<div class="journey-rest">${avatarStr()}${saveWarningMarkup()}<h2 data-save-success>Your expedition is saved</h2><p data-save-success>Your creatures and buildings will be here when you return. There is nothing to lose by taking a break.</p><button class="btn gold" onclick="visitCamp()">Visit my camp</button><button class="btn ghost" onclick="showScreen('screen-map')">Back to the adventure</button></div>`;
  showScreen('screen-results');
}
function startWelcome(){state.journey.current=null;showScreen('screen-journey');}
function beginLesson(fam){
  if(!Number.isInteger(fam)||!REALMS[fam])return;
  if(!unlockedFamilies().includes(fam)&&fam!==2){toast('Choose an open realm or try its starting challenge');return;}
  if(fam===2&&!state.journey.routes.includes(2))state.journey.routes.push(2);
  state.journey.onboardingDone=true;state.journey.activeFamily=fam;state.journey.resume=null;
  state.journey.current={family:fam,stage:'see',groups:0};
  lastConfig={fn:beginLesson,args:[fam]};saveState();showScreen('screen-journey');
}
function resumeLesson(){if(state.journey.current)showScreen('screen-journey');else beginLesson(currentFamily());}
function chooseStartingRoute(){state.journey.current={family:0,stage:'choose',groups:0};showScreen('screen-journey');}
function lessonLandscape(fam){return illustratedGuardian(fam);}
function renderJourney(){
  const current=state.journey.current,host=$('journey-body');
  if(!current||current.stage==='choose')$('screen-journey').style.backgroundImage="url('art/battle/bg-battle-x0-portrait.webp')";
  if(current?.family===0&&current.stage!=='choose'){renderZeroLesson();return;}
  if(current?.stage==='see'&&GuardianChapters.chapters[current.family]){renderGuardianLesson();return;}
  if(!current){
    host.innerHTML=`<div class="journey-heading"><small>YOUR EXPEDITION</small><h1>Make this world your own</h1><p>Help the guardians, discover creatures, and build a home for your adventures.</p></div>${lessonLandscape(0)}<section class="journey-card"><h2>Start with a garden</h2><p>Your own clearing is waiting in Willowbrook. Plant 2 rows of 3 seed plots and see what you have made. Then Poof has a little mystery for you in Zero Marsh.</p><button class="btn gold" onclick="state.journey.onboardingDone=true;saveState();visitCamp()">Plant my first garden</button><button class="btn secondary" onclick="beginLesson(0)">Go straight to Poof’s lesson</button><button class="btn secondary" onclick="chooseStartingRoute()">I have multiplied before</button><button class="btn ghost" onclick="state.journey.onboardingDone=true;saveState();showScreen('screen-map')">Explore the map first</button></section>`;
    return;
  }
  if(current.stage==='choose'){
    host.innerHTML=`<div class="journey-heading"><small>CHOOSE YOUR START</small><h1>What would you like to try?</h1><p>Six calm questions can open a route. This is a starting suggestion, not a mastery badge.</p></div><button class="btn gold journey-placement" onclick="startPlacement()">Show what I know · 3 realms in one check</button><p class="journey-route-note">Or choose one realm:</p><div class="journey-route-grid">${REALM_ORDER.map(f=>`<button onclick="startReadiness(${f})">${realmCharacter(f)}<strong>${REALMS[f].name}</strong><span>×${f}</span></button>`).join('')}</div><button class="btn gold" onclick="beginLesson(0)">Begin with Poof instead</button>`;return;
  }
  // Older 'build' saves resume in the current strategy lesson.
  current.stage='see';renderGuardianLesson();
}
function startReadiness(fam){
  if(!REALMS[fam])return;
  state.journey.onboardingDone=true;state.journey.current=null;
  const key='r'+fam,queue=LearningItems.readiness(fam,{previous:state.journey.lastItems?.[key]||[]});
  (state.journey.lastItems||={})[key]=queue.map(q=>q.b);
  const unit=GuardianChapters.chapters[fam]?.unit;
  if(unit&&fam>0)queue[queue.length-2].prompt=`${fam} equal groups with ${queue[queue.length-2].b} ${unit} in each. How many ${unit} in all?`;
  lastConfig={fn:startReadiness,args:[fam]};startQuiz({mode:'readiness',fams:[fam],queue,timed:false,needCorrect:5,title:'Show what you know'});
}
/* Show what I know: the next three unopened realms in one untimed check.
   Four of four on your own in a realm earns that realm's star 1 and opens its route. */
function placementFamilies(){return REALM_ORDER.filter(f=>!state.realms[f].trial&&!state.realms[f].conquered).slice(0,3);}
function startPlacement(){
  const fams=placementFamilies();if(!fams.length){toast('Every realm has its first star already');showScreen('screen-map');return;}
  state.journey.onboardingDone=true;state.journey.current=null;
  const queue=LearningItems.shuffle(fams.flatMap(f=>LearningItems.readiness(f,{count:4}).map(q=>({...q,prompt:`Show what you know · ×${f} · ${REALMS[f].name}`}))));
  lastConfig={fn:startPlacement,args:[]};startQuiz({mode:'placement',fams,queue,timed:false,title:'Show what you know'});
}
function finishJourneyRound(qz,passed){
  const fam=qz.fams[0];
  if(qz.mode==='lesson'&&fam===0&&state.journey.zeroChapter){
    if(!passed)return {headline:'Let’s explore a little more',sub:'Poof will help. Three independent discoveries open the path; every supported answer is useful practice.',action:'startZeroTry()',label:'Try three new discoveries'};
    const first=!state.journey.lessons[0]?.completed;
    state.journey.lessons[0]={completed:true,day:dateKey(),independent:qz.passCorrect,total:3};
    state.realms[0].trial=true;state.journey.activeFamily=0;
    if(first){state.gems+=12;qz.gems+=12;}
    return {headline:'You discovered the power of zero!',sub:'Star 1 earned! Help Poof clear the fog with three discoveries to earn star 2.',action:'startBoss(0)',label:'Help Poof clear the marsh'};
  }
  if(qz.mode==='lesson'){
    const old=state.journey.lessons[fam],strong=qz.passCorrect>=3;
    // A skipped lesson only counts when the child showed the strategy on their own.
    if(qz.lessonSkip&&!strong){return {headline:'Let’s explore it together',sub:`${REALMS[fam].petName} has a quick model to show you.`,action:`resumeLesson()`,label:`Explore with ${REALMS[fam].petName}`};}
    if(qz.lessonSkip)state.journey.current=null;
    state.journey.lessons[fam]={completed:true,day:dateKey(),independent:qz.passCorrect,total:qz.baseTotal};
    if(!old?.completed){state.gems+=12;qz.gems+=12;}
    if(fam===2)state.journey.riverKit=true;
    state.journey.activeFamily=fam;
    if(!strong)return {headline:'A good start',sub:`You solved ${qz.passCorrect} of ${qz.baseTotal} on your own. Four new problems will help the strategy stick before the Realm Challenge.`,action:`retryGuardianTry(${fam})`,label:'Try four new problems',secondary:{action:`startTrial(${fam})`,label:'Go to the Realm Challenge'}};
    return {headline:'A new way to think!',sub:`${REALMS[fam].petName} helped you explore ${LearningJourney.lesson(fam).idea.toLowerCase()} Your Realm Challenge is open.`,action:`startTrial(${fam})`,label:'Try the Realm Challenge'};
  }
  if(qz.mode==='placement'){
    const opened=qz.fams.filter(f=>{const items=qz.queue.filter(q=>q.a===f&&!q.reviewRound);return items.length&&items.every(q=>q.independentOk===true);});
    for(const f of opened){state.journey.readiness[f]=true;state.realms[f].trial=true;if(!state.journey.routes.includes(f))state.journey.routes.push(f);const r=claimRealmStarRewards(f);qz.gems+=r.gems;}
    const names=opened.map(f=>`×${f} ${REALMS[f].name}`).join(', ');
    if(opened.length){state.journey.activeFamily=opened[0];return {headline:`${opened.length} realm${opened.length===1?'':'s'} opened · star 1 earned`,sub:`${names}. Help ${REALMS[opened[0]].petName} next to earn star 2.`,action:`startBoss(${opened[0]})`,label:`Help ${REALMS[opened[0]].petName}`,secondary:placementFamilies().length?{action:'startPlacement()',label:'Show what I know · next 3 realms'}:null};}
    return {headline:'Let’s build these together',sub:'This check takes nothing away. A guardian can show you a strategy for these realms.',action:`beginStartingLesson(${qz.fams[0]})`,label:`Learn with ${REALMS[qz.fams[0]].petName}`};
  }
  if(qz.mode==='readiness'){
    // The starting check uses the Realm Challenge rule (5 of 6 on your own, untimed), so it earns star 1.
    if(passed){state.journey.readiness[fam]=true;state.realms[fam].trial=true;if(!state.journey.routes.includes(fam))state.journey.routes.push(fam);state.journey.activeFamily=fam;}
    return {headline:passed?'Star 1 earned · your route is open':'Let’s build this together',sub:passed?`You showed what you know. Help ${REALMS[fam].petName} next to earn star 2.`:'This check does not take anything away. A guardian can show you a useful strategy.',action:passed?`startBoss(${fam})`:`beginStartingLesson(${fam})`,label:passed?`Help ${REALMS[fam].petName}`:'Learn with a guardian',secondary:passed?{action:`openRealm(${fam})`,label:'Visit this realm'}:null};
  }
  return null;
}
function beginStartingLesson(fam){if(!state.journey.routes.includes(fam))state.journey.routes.push(fam);beginLesson(fam);}
function showQuestionHelp(){
  if(!quiz||quiz.locked)return;
  const q=quiz.queue[quiz.idx];q.assisted=true;delete q.lastGiven;q.restoreSupport=true;quiz.locked=true;cancelAnimationFrame(qTimerRAF);checkpointRound();saveState();showHint(q);
}
function renderQuestionContext(q){
  const fam=quiz.mode==='summit'?12:quiz.fams.length===1?quiz.fams[0]:q.a;
  // Word problems are read aloud; a bare fact gets a speaker button only.
  const wordy=!!q.prompt&&['lesson','boss','summit'].includes(quiz.mode),spoken=(q.prompt?q.prompt+' ':'')+q.text;
  $('question-context').innerHTML=`${realmCharacter(fam)}<div><strong>${escapeHtml(quiz.title)}</strong><p>${escapeHtml(q.prompt||`Take your time. ${REALMS[fam].petName} can help you think.`)}${sayBtn(spoken)}</p></div>`;
  if(wordy)sayAuto(q.prompt);
  if(quiz.mode==='fact-trail')$('question-context').querySelector('div').insertAdjacentHTML('beforeend',`<strong class="trail-quiz-progress">${factTrailProgress(fam).count}/13 checked for star 3</strong>`);
  $('question-help').hidden=false;
  $('question-help').textContent=`Show me · ${REALMS[fam].petName}`;
  $('q-text').setAttribute('aria-label',q.text.replace('×','times').replace('÷','divided by').replace('?','what number'));
  $('q-text').focus({preventScroll:true});
  $('streak-flame').classList.remove('show');$('streak-flame').hidden=!quiz.timed;
  renderEncounter(q);
  updateGuardianEncounterProgress();
  const companion=state.campMonsterFavorites[0];
  if(companion){const [a,b]=companion.split('*').map(Number),friend=monsterIdentity(a,b);$('question-context').insertAdjacentHTML('beforeend',`<button class="lesson-companion" aria-label="Visit ${escapeHtml(friend.name)} in your Field Guide" onclick="openMonsterCard(${a},${b})">${monsterVisual(a,b)}</button>`);}
}
function encounterQuestions(fam,count){
  const amounts=[2,3,4,5,6,7,8,9,10,11,12,1];
  const values=fam===9?[4,7,...LearningItems.shuffle(amounts.filter(n=>n!==4&&n!==7))]:LearningItems.shuffle(amounts);
  const unit=GuardianChapters.chapters[fam]?.unit||'supplies';
  return Array.from({length:count},(_,i)=>{
    const b=values[i%values.length],kind=[ 'build',fam>1?'split':'build','missing'][i%3];
    if(fam===9&&i<2)return lanternProblem(b,i===1);
    if(fam===9&&kind==='split')return {...lanternProblem(b),prompt:`Try ten groups minus one. How many lights on nine racks of ${b}?`};
    if(kind==='missing'&&fam>0)return {a:fam,b,text:`${fam} × ? = ${fam*b}`,ans:b,encounter:kind,prompt:`Share ${fam*b} ${unit} into ${fam} equal groups. How many in each?`};
    return {a:fam,b,text:`${fam} × ${b}`,ans:fam*b,encounter:kind==='missing'?'build':kind,prompt:kind==='split'?'Split the groups into two easier parts. Find each part, then add them.':`Make ${fam} equal group${fam===1?'':'s'} with ${b} ${unit} in each.`};
  });
}
function spokenPrompt(q){return (q.prompt?q.prompt+' ':'')+q.text;}
function renderEncounter(q){
  const host=$('encounter-task');host.innerHTML='';
  if(quiz.mode==='boss'){
    const prompt=escapeHtml(q.prompt||`Use what you know about ${q.a} equal groups. How many altogether?`);
    const groups=`<div class="encounter-sections" aria-label="${q.a} equal groups">${Array.from({length:q.a},()=>`<span>${q.encounter==='missing'?'?':q.b}</span>`).join('')||'<span>No groups · no supplies</span>'}</div>`;
    let support='';
    if(q.encounter==='lantern')support=lanternModel(q);
    else if(q.encounter==='transfer')support='';
    else if(q.encounter==='split'&&q.a>1){
      const left=Math.floor(q.a/2),parts=LearningJourney.parts(q.a),choice=parts&&parts[1]>0?parts:[left,q.a-left];
      support=`<div class="encounter-options"><button onclick="chooseEncounterSplit(${choice[0]},${choice[1]})">${q.a===2?'Double the amount':`${choice[0]} groups + ${choice[1]} groups`}</button><button onclick="chooseEncounterSplit(${q.a-1},1,true)">${q.a===2?'See two equal groups':`${q.a-1} groups + 1 group`}</button></div><div id="encounter-model" aria-live="polite"></div>`;
    }else if(q.encounter){support=`<details class="encounter-groups"><summary>See the equal groups</summary>${groups}</details>`;}
    host.innerHTML=`<p class="encounter-prompt">${sayBtn(spokenPrompt(q))}${prompt}</p>${support}`;
    if(q.encounter==='lantern')bindLanternDrag(host);
    const options=host.querySelectorAll('.encounter-options button');
    if(options.length===2&&options[0].textContent===options[1].textContent)options[1].remove();
    host.querySelector('.encounter-groups')?.addEventListener('toggle',e=>{
      if(e.target.open&&quiz?.queue[quiz.idx]===q){q.strategyUsed=true;checkpointRound();saveState();}
    });
    return;
  }
  if(!q.encounter)return;
  if(q.encounter==='split'&&q.a>1){
    const left=Math.floor(q.a/2),p=LearningJourney.parts(q.a),choice=p&&p[1]>0?p:[left,q.a-left];
    host.innerHTML=`<div class="encounter-title">Choose your strategy</div><div class="encounter-options"><button onclick="chooseEncounterSplit(${choice[0]},${choice[1]})">${q.a===2?'Double the amount':`${choice[0]} groups + ${choice[1]} groups`}</button><button onclick="chooseEncounterSplit(${q.a-1},1,true)">${q.a===2?'See two equal groups':`${q.a-1} groups + 1 group`}</button></div><div id="encounter-model" aria-live="polite">Both routes work. Which helps you?</div>`;
  }else{
    host.innerHTML=`<div class="encounter-title">${q.encounter==='missing'?'Find the missing amount':GuardianChapters.chapters[q.a]?.goal||'Restore the crossing'}</div><div class="encounter-sections" aria-label="${q.a} equal groups">${Array.from({length:q.a},()=>`<span>${q.encounter==='missing'?'?':q.b}</span>`).join('')||'<span>No groups · no supplies</span>'}</div><p>${q.encounter==='missing'?`${q.a*q.b} altogether. How many in each equal group?`:'Equal groups. How many altogether?'}</p>`;
  }
}
function chooseEncounterSplit(a,b,showGroups=false){
  if(!quiz||quiz.locked)return;const q=quiz.queue[quiz.idx];if(a+b!==q.a)return;
  // A chosen representation provides support, not a displayed final answer.
  q.strategyUsed=true;checkpointRound();saveState();
  $('encounter-model').innerHTML=showGroups&&q.a===2?`<div class="encounter-sections"><span>${q.b} supplies</span><span>${q.b} supplies</span></div><p>Two matching amounts. How many altogether?</p>`:`<div class="encounter-parts"><span>${a} × ${q.b}</span><b>+</b><span>${b} × ${q.b}</span></div><p>Find each part, then add them together.</p>`;
}
function campGoalView(type=state.journey.goal){
  let camp=state.campV2||(state.journey.openingEdition?CampV2.freshExpedition():CampV2.fresh());
  if(!CampV2.validSave(camp))return {recoveryRequired:true};
  // Project the same delivery as entering camp, without claiming or spending it. Gems come from the one wallet.
  const round=state.journey.pendingGems||0,wallet=!state.campV2?Math.floor(Number(state.gems)||0)+(state.campWelcomeGift?0:CAMP_WELCOME_GEMS):state.walletUnified?state.gems:Math.max(Math.floor(Number(state.gems)||0),camp.gems+round);
  camp=CampV2.syncProgress({...camp,gems:wallet},campMasteredCount(),isCampTester());
  if(round)camp=CampV2.awardLearning(camp,0);
  const pending=0;
  const inventory={...camp.inventory};
  if(state.journey.zeroKit&&!state.journey.zeroKitDelivered)inventory.trailtent=(inventory.trailtent||0)+1;
  if(state.journey.riverKit&&!state.journey.riverKitDelivered)for(const [id,count] of [['path',6],['deck',2],['lantern',1]])inventory[id]=(inventory[id]||0)+count;
  return {...CampGoals.view(CampV2.catalog,{...camp,inventory},type),pendingGems:pending};
}
function campGoalMarkup(){
  const g=campGoalView();
  if(g.recoveryRequired)return '<section class="camp-goal-preview"><h3>Your camp save needs a check</h3><p>Your saved world has been kept. Learning can continue while you recover camp.</p><button class="btn secondary" onclick="visitCamp()">Open camp recovery</button></section>';
  const title=g.constructing?'Being assembled':g.placed?'Built in my camp':g.kit?'Kit in my backpack':g.ready?'Ready to preview':'My next camp project';
  const needs=g.resources.filter(r=>r.need).map(r=>'<li><strong>'+Math.min(r.have,r.need)+' / '+r.need+'</strong> '+r.key+(r.missing?' · '+r.missing+' more':' · ready')+'</li>').join('');
  const progress=g.remaining?g.remaining+' more Realm Challenge'+(g.remaining===1?'':'s')+' to unlock this blueprint.':g.kit?'Your owned kit is free to place.':g.placed?'Your project is part of your world. Choose another whenever you like.':'Blueprint unlocked. No speed requirement.';
  return '<section class="camp-goal-preview" data-camp-goal="'+g.type+'"><small>'+title+'</small><h3>'+g.item.name+'</h3><p>'+progress+'</p><p class="goal-today"><strong>Today’s idea:</strong> '+CampGoals.todayIdea(g,{hasRod:!!state.campV2?.tools?.includes('rod')})+'</p>'+(needs?'<ul class="goal-supplies">'+needs+'</ul>':'')+(g.pendingGems&&!g.placed&&!g.kit?'<p class="goal-note">Includes supplies waiting from your learning rounds.</p>':'')+'<p>'+g.item.w+' × '+g.item.h+' spaces'+(g.predecessor&&!g.placed?' · can renovate your '+CampV2.catalog[g.predecessor.type].name:'')+'</p><div class="goal-actions"><button class="btn secondary" onclick="'+(g.remaining?'openGoalRealm()':'openPinnedCampGoal()')+'">'+(g.placed?'Visit my '+g.item.name:g.ready?'Preview my project':g.remaining?'Explore my next realm':'Find supplies at camp')+'</button><button class="btn ghost" onclick="showCampGoalPicker()">Choose a project</button></div></section>';
}
function showCampGoalPicker(){
  if(campGoalView().recoveryRequired){visitCamp();return;}
  const chosen=CampGoals.normalize(CampV2.catalog,state.journey.goal);
  openQuestCard('<section class="journey-card goal-picker"><h2>What would you love to build?</h2><p>Choose any blueprint, including a future one. Changing your goal is free.</p>'+CampGoals.groups(CampV2.catalog).map(group=>'<details '+(group.ids.includes(chosen)?'open':'')+'><summary>'+group.name+'</summary><div class="goal-projects">'+group.ids.map(id=>{const g=campGoalView(id);return '<button data-goal="'+id+'" onclick="pinCampGoal(this.dataset.goal)" aria-pressed="'+(id===chosen)+'"><strong>'+g.item.name+'</strong><span>'+g.item.w+' × '+g.item.h+' spaces · '+(g.placed?'Built':g.kit?'Kit owned':g.remaining?g.remaining+' more challenge'+(g.remaining===1?'':'s'):g.ready?'Ready to build':'Gather supplies')+'</span></button>';}).join('')+'</div></details>').join('')+'</section>');
}
function pinCampGoal(id){
  if(!CampGoals.valid(CampV2.catalog,id))return;
  state.journey.goal=id;saveState();closeQuestCard();
  document.querySelectorAll('[data-camp-goal]').forEach(el=>{el.outerHTML=campGoalMarkup();});
  toast(CampV2.catalog[id].name+' is your new project');
}
function openGoalRealm(){
  closeQuestCard();const family=unlockedFamilies().find(f=>!state.realms[f]?.trial)??currentFamily();
  showScreen('screen-map');openRealm(family);
}
function openPinnedCampGoal(){
  closeQuestCard();const type=CampGoals.normalize(CampV2.catalog,state.journey.goal);
  visitCamp();campV2Session?.openGoal(type);
}
function guardianLetter(){
  const fam=Object.keys(state.journey.lessons).map(Number).find(f=>state.journey.lessons[f].day<dateKey());
  if(fam===undefined)return '';
  return `<section class="journey-letter"><strong>A note from ${REALMS[fam].petName}</strong><p>“Our ${LearningJourney.lesson(fam).title.toLowerCase()} is part of your story now. Let’s see what you remember, whenever you are ready.”</p><button onclick="closeQuestCard();startShortReview()">Visit familiar facts</button></section>`;
}
function centerExplorer(){
  const map=$('screen-map'),node=map.querySelector('.here, .summit-node');
  if(!node)return;
  const top=$('journey-map-controls').getBoundingClientRect().bottom;
  const bottom=map.querySelector('.map-continue-wrap').getBoundingClientRect().top;
  const rect=node.getBoundingClientRect(),behavior=state.settings.calm||prefersReducedMotion()?'auto':'smooth';
  const pass=node.querySelector('.river-pass');
  if(bottom>top&&map.scrollBy){
    const delta=rect.top+rect.height/2-(top+bottom)/2;
    map.scrollBy({top:pass?Math.min(delta,pass.getBoundingClientRect().top-top-10):delta,behavior});
    if($('map-trail').classList.contains('zoomed'))$('map-trail').scrollBy({left:rect.left+rect.width/2-map.clientWidth/2,behavior});
  }else node.scrollIntoView({block:'center',behavior});
}
function showRealmList(){
  openQuestCard(`<section class="journey-card"><h2>Choose a destination</h2>${passOpen()?'<button class="btn gold" onclick="closeQuestCard();RiverJourney.open()">The Divided Kingdom ↑</button>':''}${allConquered()?'<button class="btn secondary" onclick="closeQuestCard();startSummit()">Climb Mount Twelve</button>':''}${guardianLetter()}<div class="journey-route-grid">${REALM_ORDER.map(f=>`<button onclick="closeQuestCard();${unlockedFamilies().includes(f)?`openRealm(${f})`:`startReadiness(${f})`}"><strong>${REALMS[f].name} · ×${f}</strong><span>${unlockedFamilies().includes(f)?`${realmStars(f).stars} of 3 stars`:'Try a starting check'}</span></button>`).join('')}</div></section>`);
}
function improveMapNavigation(){
  document.querySelectorAll('#map-trail .realm-node').forEach((node,i)=>{
    const fam=REALM_ORDER[i],button=node.querySelector('.realm-bubble');button.setAttribute('role','button');button.tabIndex=0;
    button.setAttribute('aria-label',`${REALMS[fam].name}, times ${fam}, ${realmStars(fam).stars} of 3 stars${unlockedFamilies().includes(fam)?'':', route preview'}`);
    if(!unlockedFamilies().includes(fam))button.onclick=()=>openQuestCard(`<section class="journey-card"><h2>${REALMS[fam].name}</h2><p>Restore earlier realms, or show what you already know in six calm questions.</p><button class="btn gold" onclick="closeQuestCard();startReadiness(${fam})">Try a starting check</button></section>`);
    if(button.tagName!=='BUTTON')button.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();button.click();}};
  });
  const summit=document.querySelector('.summit-node .realm-bubble');summit.setAttribute('role','button');summit.tabIndex=allConquered()?0:-1;summit.setAttribute('aria-disabled',String(!allConquered()));summit.setAttribute('aria-label','Mount Twelve summit');summit.onkeydown=e=>{if(allConquered()&&(e.key==='Enter'||e.key===' ')){e.preventDefault();startSummit();}};
  const controls=$('journey-map-controls');
  const due=dueReviews(3),resume=state.journey.current;
  controls.innerHTML=`<button onclick="centerExplorer()" aria-label="Find my explorer">⌖</button><button onclick="showRealmList()" aria-label="Choose a realm">Realms</button>
    ${passOpen()&&!allConquered()?`<button class="pass-door" onclick="RiverJourney.open()" aria-label="High Pass, ${HighPass.stars(state.river.pass)} of 3 stars. Go through the tunnel">⛰ High Pass</button>`:''}
    ${useChartMap()||due.length||resume?'<details><summary>Tools</summary><div class="map-tools">':''}${typeof useChartMap==='function'&&useChartMap()?'<button onclick="MapZoom.step(-1)" aria-label="Zoom out of the map">−</button><button onclick="MapZoom.step(1)" aria-label="Zoom in to the map">+</button><button onclick="toggleChartPencil()" aria-pressed="${!!state.settings.chartPencil}" aria-label="Pencil map, without colour">Pencil</button><button onclick="showMapKey()" aria-label="What the map symbols mean">Key</button>':''}${due.length?`<button onclick="startShortReview()">Revisit ${due.length} facts</button>`:''}${resume?'<button onclick="resumeLesson()">Resume lesson</button>':''}${useChartMap()||due.length||resume?'</div></details>':''}`;
}
/* Pencil: the whole chart as it looks before a realm is restored, lights and all. */
function toggleChartPencil(){state.settings.chartPencil=!state.settings.chartPencil;saveState();
  document.querySelector('#journey-map-controls [aria-label^="Pencil map"]')?.setAttribute('aria-pressed',String(state.settings.chartPencil));
  document.querySelector('.chart-root')?.classList.toggle('pencil',state.settings.chartPencil);}
/* The map key: each symbol is drawn in the same ink as the chart. */
function showMapKey(){
  const I='#3b2a1c',sym=(d,label)=>`<li><svg viewBox="0 0 44 30" aria-hidden="true">${d}</svg><span>${label}</span></li>`,
    road=`<path d="M2 22 Q22 14 42 20" stroke="#a0784a" stroke-width="3" fill="none"/>`,water=`<path d="M0 12 Q22 20 44 10 V30 H0Z" fill="#a8cbd6"/>`;
  const rows=[
    sym(`${water}<path d="M10 17 Q22 8 34 17" stroke="${I}" stroke-width="3" fill="#cdbb98"/><path d="M13 17 v4 M31 17 v4" stroke="${I}" stroke-width="1.2"/>`,'Stone bridge'),
    sym(`${water}<path d="M8 17h28" stroke="#a0784a" stroke-width="3" stroke-dasharray="3 2"/><circle cx="15" cy="18" r="1.4" fill="#8f877c"/><circle cx="27" cy="17" r="1.6" fill="#8f877c"/>`,'Ford, over stepping stones'),
    sym(`${water}<path d="M6 13 L38 21" stroke="${I}" stroke-width=".6" stroke-dasharray="1.5 1.5"/><path d="M16 17 h12 l-2 3 h-8z" fill="#8b5a32" stroke="${I}" stroke-width=".6"/>`,'Ferry crossing'),
    sym(`${road}<path d="M20 20 v-9 q2 -3 4 0 v9z" fill="#d8ceb8" stroke="${I}" stroke-width=".8"/><text x="22" y="17" font-size="5" text-anchor="middle" fill="${I}">3</text>`,'Milestone on the road'),
    sym(`<path d="M12 24 V13 L20 7 L28 13 V24Z" fill="#e8dcc0" stroke="${I}" stroke-width=".8"/><path d="M11 13 L20 6 L29 13" fill="none" stroke="#8f3a26" stroke-width="2"/><path d="M30 10 h8 M34 10 v4" stroke="${I}" stroke-width=".8"/><rect x="31" y="14" width="6" height="5" fill="#e0b24a" stroke="${I}" stroke-width=".5"/>`,'Inn, with its sign'),
    sym(`${[[8,22],[20,18],[31,23]].map(([x,y])=>`<path d="M${x} ${y} v-6 l5 -4 l5 4 v6z" fill="#e8dcc0" stroke="${I}" stroke-width=".7"/><path d="M${x-1} ${y-6} l6 -5 l6 5" fill="none" stroke="#8f3a26" stroke-width="1.4"/>`).join('')}`,'Village or town'),
    sym(`${water}<path d="M12 22 V12 L19 7 L26 12 V22Z" fill="#e8dcc0" stroke="${I}" stroke-width=".8"/><circle cx="31" cy="17" r="6" fill="none" stroke="#6b4527" stroke-width="1.4"/><path d="M31 11 v12 M25 17 h12" stroke="#6b4527" stroke-width=".8"/>`,'Water mill'),
    sym(`<path d="M6 26 Q22 2 38 26Z" fill="#b6aea4" stroke="${I}" stroke-width=".8"/><path d="M17 26 v-7 q5 -5 10 0 v7z" fill="#2a2018"/><path d="M15 26 l5 -3 M22 26 l6 -3" stroke="#8b5a32" stroke-width="1"/>`,'Mine'),
    sym(`<ellipse cx="22" cy="19" rx="8" ry="4" fill="#a8cbd6" stroke="${I}" stroke-width=".6"/><path d="M22 18 q-2 -6 0 -9 q2 3 0 9" fill="#e8f4f8" stroke="#5f9fb2" stroke-width=".6"/>`,'Spring'),
    sym(`<rect x="8" y="5" width="28" height="20" rx="2" fill="#e9dcb8" stroke="${I}" stroke-width=".7"/><path d="M12 11h20M12 15h16M12 19h18" stroke="rgba(59,42,28,.45)" stroke-width=".8"/>`,'Parchment: a realm still to explore'),
    sym(`<path d="M22 4 l5 10 l11 1.5 l-8 7.5 l2 11 l-10 -5.5 l-10 5.5 l2 -11 l-8 -7.5 l11 -1.5z" transform="translate(0 -2) scale(1 .9)" fill="#e6b84a" stroke="#8a6212" stroke-width=".8"/>`,'Gold leaf: a realm mastered'),
    sym(`<path d="M6 24 L14 10 L22 24Z" fill="#e8dcc0" stroke="${I}" stroke-width=".7"/><path d="M22 24 L29 12 L36 24Z" fill="#c0503a" stroke="${I}" stroke-width=".7"/><path d="M29 12 V5 h5 l-1 2 l1 2 h-5" fill="#e0b24a" stroke="${I}" stroke-width=".4"/>`,'Willowbrook, your camp'),
  ];
  openQuestCard(`<section class="journey-card"><h2>Reading the map</h2><p>Tap a place or its name. Look for your gold number to keep going. Dotted seals are places you can peek at.</p><p>Earn a star to start building. Help your guardian to restore the land. Finish the Fact Trail for a celebration!</p><ul class="map-key">${rows.join('')}</ul><p><small>Pinch to zoom or use the + and − buttons under Tools. Your buildings change the picture of Willowbrook.</small></p><button class="btn gold" onclick="closeQuestCard()">Back to the map</button></section>`);
}
function startShortReview(){const queue=dueReviews(3);if(!queue.length){toast('Your review is up to date');return;}lastConfig={fn:startShortReview,args:[]};startQuiz({mode:'review',fams:unlockedFamilies(),queue,timed:false,title:'A visit with familiar facts'});}
let parentOpenPanels=new Set(),parentOpenGroups=new Set();
function rememberParentPanels(){parentOpenPanels=new Set([...document.querySelectorAll('#parent-body details[data-parent-panel][open]')].map(e=>e.dataset.parentPanel));parentOpenGroups=new Set([...document.querySelectorAll('#parent-body details[data-parent-group][open]')].map(e=>e.dataset.parentGroup));}
function organizeParentPanels(){
  const host=$('parent-body'),groups=[['tools','Create-a-Quiz'],['preferences','Preferences'],['backup','Protected family backup'],['advanced','Advanced single-climber backup'],['facts','Fact heatmap']];
  for(const [id,title] of groups){const card=[...host.children].find(e=>e.querySelector('h3')?.textContent.includes(title));if(!card)continue;const details=document.createElement('details');details.className='journey-detail';details.dataset.parentPanel=id;details.open=parentOpenPanels.has(id);const summary=document.createElement('summary');summary.textContent=title;card.before(details);details.append(summary,card);}
  const note=document.createElement('section');note.className='card';note.innerHTML='<h3>What the evidence means</h3><p><b>Companions:</b> permanent game rewards.<br><b>Independent:</b> a first attempt without an answer shown.<br><b>Remembered later:</b> recalled after a recorded gap. Historic saves keep their rewards; new evidence starts when this version is played.</p><button class="btn secondary small" onclick="downloadFullAdventure()">Download the full adventure for offline play</button><p id="offline-download-status" role="status">Optional: about 36 MB of art, plus the app. Your current realm downloads first.</p>';host.append(note);
  // The page opens on the family note. Detail and housekeeping wait behind two headings.
  const title=e=>(e.querySelector('h3')||e).textContent;
  for(const [id,name,want] of [
    ['learning','More about their learning',['Retention across days','Fact heatmap','Family progress','Needs attention','The Divided Kingdom','Division facts','Habit','What the evidence means']],
    ['app','App, updates and device',['App updates','Willowbrook Camp','Device check','Advanced single-climber backup']]]){
    const cards=[...host.children].filter(e=>want.some(w=>title(e).includes(w)));if(!cards.length)continue;
    const group=document.createElement('details');group.className='journey-detail parent-group';group.dataset.parentGroup=id;group.open=parentOpenGroups.has(id);
    const summary=document.createElement('summary');summary.textContent=name;group.append(summary,...cards);
    if(id==='learning')(host.querySelector('.safe-card')||host.querySelector('.family-note')).after(group);else host.append(group);
  }
}
async function downloadFullAdventure(){
  const status=$('offline-download-status');if(!('serviceWorker' in navigator)){if(status)status.textContent='This browser does not support offline downloads.';return;}
  if(status)status.textContent='Downloading the adventure. Keep this window open.';
  try{const ready=await navigator.serviceWorker.ready;ready.active?.postMessage({type:'WARM_OPTIONAL'});}catch(e){if(status)status.textContent='Download could not start. Try again when connected.';}
}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',event=>{
  if(event.data?.type==='OFFLINE_PROGRESS'){const status=$('offline-download-status');if(status)status.textContent=event.data.done?(event.data.failed?'Some art could not download. You can retry when connected.':'Adventure art downloaded. Willowbrook downloads when opened. Your browser may clear offline storage if the device is full.'):`Downloading art: ${event.data.count} of ${event.data.total}`;}
});
