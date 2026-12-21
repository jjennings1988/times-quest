/* The service worker stages releases. Only this page knows when it can restart. */
const AppUpdates=(()=>{
  const build=document.querySelector('meta[name="app-build"]').content;
  const sw=navigator.serviceWorker;
  let registration,checking,installing,busy=false,restart=false,notice='',activationTimer;
  const waiting=()=>registration?.active&&registration.waiting;
  const ready=()=>restart||!!waiting();
  const onHome=()=>$('screen-title').classList.contains('active');
  function safe(manual){
    if(document.hidden||quiz||campV2Session||$('profile-gate').classList.contains('on')||
      $('card-modal').classList.contains('on')||$('create-family-backup')?.disabled||$('family-backup-file')?.files?.length)return false;
    return onHome()||manual&&($('screen-map').classList.contains('active')||$('screen-parent').classList.contains('active'));
  }
  function render(){
    const title=document.querySelector('.title-build');
    if(title)title.textContent='Build '+build+(busy?' · '+notice:ready()?' · Update ready':'');
    $('update-banner').style.display=ready()?'flex':'none';
    if(ready())$('map-quest-toggle').classList.add('has-reward');
    const status=$('app-update-status');
    if(!status)return;
    status.textContent=!sw?'Updates require a supported browser and secure connection.':
      notice||(ready()?'An update is ready.':navigator.onLine?'Checks automatically when you open the game.':'Offline. Connect to check for updates.');
    const check=$('app-update-check');
    check.textContent=ready()?'Update now':'Check for updates';
    check.disabled=!sw||busy||!!checking||!!installing;
    $('app-repair').disabled=check.disabled||ready();
  }
  function report(message){notice=message;render();}
  function finish(message){
    clearTimeout(activationTimer);
    busy=false;report(message);
    if(message&&!$('screen-parent').classList.contains('active'))toast(message);
  }
  function request(worker,type,ms){
    return new Promise((resolve,reject)=>{
      const channel=new MessageChannel();
      const timer=setTimeout(()=>{channel.port1.close();reject(Error(type));},ms);
      channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data);};
      worker.postMessage({type},[channel.port2]);
    });
  }
  async function saveFirst(manual){
    if(!safe(manual))return false;
    try{await flushProfileSave();}catch{return false;}
    return safe(manual)&&!memoryFallback.size;
  }
  const saveWarning='Update paused. Finish your activity and make sure progress is saved.';
  let applying=null;
  function reload(manual){
    // The player may have left the title while iOS was activating the worker.
    if(!safe(manual)||memoryFallback.size){finish(saveWarning);return;}
    window.location.reload();
  }
  async function apply(manual=true){
    if(busy||!ready()||!safe(manual))return;
    busy=true;report('Saving progress…');
    if(!await saveFirst(manual)){finish(saveWarning);return;}
    if(restart){reload(manual);return;}
    const worker=waiting();
    if(!worker){finish('');return;}
    applying={worker,manual};
    report('Updating…');
    activationTimer=setTimeout(()=>{
      applying=null;
      finish('The update is taking longer than expected. Reopen the game or try again.');
    },15000);
    try{worker.postMessage({type:'SKIP_WAITING'});}
    catch{applying=null;finish('Could not start the update. Try again.');}
  }
  async function controllerChanged(){
    const worker=sw.controller;
    if(!worker)return;
    if(applying&&applying.worker===worker){
      restart=true;
      const {manual}=applying;applying=null;
      clearTimeout(activationTimer);
      reload(manual);
      return;
    }
    // First installation claims this tab too. Only a different build needs
    // a restart. Another tab can activate it while this one is in a round.
    try{
      const info=await request(worker,'GET_BUILD',4000);
      if(sw.controller!==worker||info.build===build||!info.build)return;
      restart=true;
      report('');
      if(onHome())apply(false);
    }catch{/* A previous worker may not support version messages. */}
  }
  function offer(){
    if(!ready()||busy)return;
    report('');
    if(onHome())apply(false);
  }
  function watch(worker){
    if(!worker||worker===installing)return;
    installing=worker;
    if(registration.active)report('Downloading the update…');
    function changed(){
      if(!['installed','activated','redundant'].includes(worker.state))return;
      worker.removeEventListener('statechange',changed);
      if(installing!==worker)return;
      installing=null;
      if(worker.state==='redundant')report('Download interrupted. Your current game still works. Try again when connected.');
      else if(waiting()&&registration.active)offer();
      else report('');
    }
    worker.addEventListener('statechange',changed);
    changed();
  }
  async function check(){
    if(!sw||busy)return;
    if(checking)return checking;
    if(ready()){offer();return;}
    if(!navigator.onLine){
      // A release may have finished downloading just before the app closed.
      if(!registration){
        try{const local=await sw.getRegistration();if(local?.waiting&&local.active){observe(local);offer();return;}}catch{}
      }
      report('Offline. Connect to check for updates.');return;
    }
    checking=(async()=>{
      try{
        if(!registration){
          observe(await sw.register('./sw.js',{updateViaCache:'none'}));
        }
        if(!registration.installing&&!waiting())await registration.update();
        if(registration.installing)watch(registration.installing);
        else if(ready())offer();
        else if(!busy)report('Your game is up to date.');
      }catch{if(!busy)report('Could not check for updates. Check your connection and try again.');}
    })();
    if(!busy&&!installing)report('Checking for updates…');
    await checking;
    checking=null;render();
  }
  function observe(reg){
    registration=reg;
    reg.addEventListener('updatefound',()=>watch(reg.installing));
    sw.ready.then(ready=>setTimeout(()=>{if(state)ready.active?.postMessage({type:'WARM_REALM',family:currentFamily()});},1500));
    if(sw.controller)controllerChanged();
  }
  async function repair(){
    if(!sw||busy||checking||installing||!safe(true))return;
    if(!navigator.onLine){report('Connect to the internet to repair game files.');return;}
    if(!window.confirm('Download fresh game files and restart Times Quest? Your profiles, progress and camp will stay on this device.'))return;
    await check();
    if(ready()||installing||busy||!safe(true))return;
    if(!registration?.active){report('Open the game online and try again.');return;}
    busy=true;report('Refreshing game files…');
    if(!await saveFirst(true)){finish(saveWarning);return;}
    try{
      const result=await request(registration.active,'REPAIR_APP',60000);
      if(!result.ok)throw Error('repair');
      if(!safe(true)){finish('Game files refreshed. Reopen when you finish playing.');return;}
      if(!await saveFirst(true)){finish(saveWarning);return;}
      reload(true);
    }catch{finish('Repair could not finish. Check your connection and available space, then try again.');}
  }
  function start(){
    if(!sw)return;
    sw.addEventListener('controllerchange',controllerChanged);
    // Do not wait for the illustrated title, web fonts or other artwork.
    document.addEventListener('DOMContentLoaded',check,{once:true});
    window.addEventListener('online',check);
    window.addEventListener('offline',()=>{if(!busy&&!ready())report('Offline. Connect to check for updates.');});
    window.addEventListener('pageshow',e=>{if(e.persisted)check();});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
  }
  return {build,start,render,apply,repair,checkOrApply:()=>ready()?apply():check(),
    onTitle(){render();offer();}};
})();
