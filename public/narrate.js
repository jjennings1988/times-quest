/* Read aloud. Uses the browser's own voice (nothing is downloaded or sent anywhere).
   speechText() turns lesson markup into words a voice can say; it is pure and tested.
   Where a device has no voice, buttons are not drawn and nothing else changes. */
(function(root){
  'use strict';
  function speechText(input){
    let t=String(input??'').replace(/<br\s*\/?>/gi,'. ').replace(/<\/(p|div|li|h\d|legend|small|strong)>/gi,'. ').replace(/<[^>]+>/g,' ')
      .replace(/&nbsp;/g,' ').replace(/&amp;/g,' and ').replace(/&[a-z#0-9]+;/gi,' ');
    t=t.replace(/×\s*\?/g,' times what ').replace(/=\s*\?/g,' equals what').replace(/×\s*(\d+)s\b/g,' times $1s')
      .replace(/×/g,' times ').replace(/÷/g,' divided by ').replace(/−/g,' minus ').replace(/→/g,', then ').replace(/=/g,' equals ')
      .replace(/[·•|]/g,', ').replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu,' ');
    return t.replace(/\s+/g,' ').replace(/\s+([.,!?:;])/g,'$1').replace(/([.!?:;,])(\s*[.,:;])+/g,'$1').trim();
  }
  const supported=()=>!!(root.speechSynthesis&&root.SpeechSynthesisUtterance);
  function voice(){
    try{const all=root.speechSynthesis.getVoices()||[],want=String(root.navigator?.language||'en').slice(0,2).toLowerCase();
      const pool=all.filter(v=>String(v.lang||'').toLowerCase().startsWith(want));
      return pool.find(v=>v.default)||pool.find(v=>v.localService)||pool[0]||all.find(v=>v.default)||null;}catch(e){return null;}
  }
  let lastAuto='';
  function speak(text){
    if(!supported())return false;const t=speechText(text);if(!t)return false;
    try{root.speechSynthesis.cancel();const u=new root.SpeechSynthesisUtterance(t),v=voice();if(v){u.voice=v;u.lang=v.lang;}u.rate=.95;u.pitch=1.05;root.speechSynthesis.speak(u);return true;}catch(e){return false;}
  }
  function stop(){try{if(supported())root.speechSynthesis.cancel();}catch(e){}}
  /* Speaks a prompt once when it first appears; the same words are not repeated on a redraw. */
  function auto(text,enabled=true){const t=speechText(text);if(!t||t===lastAuto)return false;lastAuto=t;return enabled?speak(t):false;}
  function reset(){lastAuto='';stop();}
  const attr=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  function button(text,label='Read this aloud'){
    const t=speechText(text);if(!supported()||!t)return '';
    return `<button type="button" class="say-btn" data-say="${attr(t)}" aria-label="${attr(label)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg></button>`;
  }
  if(root.document)root.document.addEventListener('click',e=>{const b=e.target.closest?.('[data-say]');if(!b)return;e.preventDefault();e.stopPropagation();speak(b.dataset.say);});
  const api={speechText,supported,speak,stop,auto,reset,button};
  root.Narrator=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
