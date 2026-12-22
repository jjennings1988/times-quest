/* High Pass • cut-paper alpine panorama, supply counters and Pip the trail fox. */
const HighPassArt=(()=>{
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const svg=(w,h,s,cls='')=>'<svg class="'+cls+'" viewBox="0 0 '+w+' '+h+'" aria-hidden="true" focusable="false">'+s+'</svg>';
  function view(step){
    const night=step>=12,done=step>=HighPass.restore,gold=step===HighPass.end;
    const pine=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})"><path fill="${c}" d="M0-83l-13 34 6-2-13 25 8-3-16 28 24-5v10h8V-6l23 6-16-29 8 3L7-51l6 2Z"/><path fill="#effdff" d="M0-84l-13 33 10-7 3 4 3-6 8 6Z M-8-46l-12 21 16-8 6 3 7-5 8 5-5-11-9 4-6-6Z M-16-22l-12 21 18-8 6 2 4-8-9 3Z"/><path fill="#8abbd2" opacity=".55" d="M0-82v73L16-6 6-22l10-5-9-17 4-5Z"/></g>`;
    const mountain=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">
      <path fill="#6384a1" d="M-171 160-68 69-53 65-26 23-17 21 0 0 35 47 49 58 78 96 146 160Z"/>
      <path fill="#ffeccf" d="M-151 143-68 69-53 65-26 23-17 21 0 0 20 27-1 16-7 48-13 41-39 79-26 39-57 87-64 77Z"/>
      <path fill="#415c79" d="M0 0 35 47 49 58 78 96 112 127 54 102 25 73 50 118 11 85Z"/>
      <path fill="#b7d7df" d="M0 0 35 47 49 58 78 96 52 76 28 49 29 59 10 32 15 54-1 16Z M-7 48-53 124-35 114-17 83-18 95Z"/>
      <path fill="none" stroke="#f4fbff" opacity=".52" stroke-width="2" d="M-91 113-55 80-64 97M-19 34-9 20M22 60l22 29M45 63l12 16M-14 62l-18 31"/>
    </g>`;
    const beacon=(x,y,n)=>`<g transform="translate(${x} ${y})"><path stroke="#5d4135" stroke-width="5" d="M0 0v-32"/><path fill="#624238" d="M-10-33h20L6-22H-6Z"/>${step>=n?'<circle cy="-38" r="36" fill="url(#hp-glow)"/><path fill="#ffb135" d="M0-29Q-15-33 0-53Q-3-45 6-42Q13-30 0-29"/><path fill="#fff9ac" d="M0-30Q-6-32 0-42Q9-32 0-30"/>':'<path stroke="white" stroke-width="4" d="M-10-34h20"/>'}</g>`;
    const light=step>=HighPass.learn?'#ffcf60':'#53768a';
    return svg(720,246,`
    <defs>
      <linearGradient id="hp-sky" x2="0" y2="1"><stop stop-color="${night?'#193554':'#599fc1'}"/><stop offset=".55" stop-color="${night?'#579998':'#ffdfaa'}"/><stop offset="1" stop-color="#f78e6d"/></linearGradient>
      <radialGradient id="hp-glow"><stop stop-color="#fffcc0"/><stop offset="1" stop-color="#ffbf45" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="720" height="246" fill="url(#hp-sky)"/>
    ${night?repeat(62,i=>`<circle fill="#fffcee" cx="${i*281%720}" cy="${i*43%116}" r="${i%3*.5+.5}"/>`):''}
    ${done?'<path d="M0 0Q186 139 372 20T763 32" fill="none" stroke="#84ffcd" opacity=".28" stroke-width="33"/><path d="M0 0Q188 112 372 14T763 19" stroke="#aeffdd" opacity=".45" fill="none" stroke-width="6"/>':''}
    <circle cx="441" cy="66" r="88" fill="url(#hp-glow)"/><circle cx="441" cy="66" r="28" fill="#fff8cf"/>
    <path fill="#fff6de" opacity=".55" d="M0 52h239L156 44l-8-7-47-2-4 6L0 42M487 69h233V52l-137 6-6 5Z"/>
    ${mountain(50,13,1.52)}${mountain(359,45,.98)}${mountain(250,10,1.28)}${mountain(528,29,1.16)}${mountain(722,-14,1.4)}
    <path fill="#b8d5e0" d="M0 115Q95 93 302 140Q464 160 720 74V246H0"/>
    ${repeat(50,i=>pine(i*15,144+Math.sin(i*.45)*10,.23+i%7*.035,'#527d87'))}
    <path fill="#558d9b" d="M0 170L720 133V246H0Z"/>
    <path fill="#b2f1e5" d="M458 161l-65 30 21 5-84 50h109l23-43-35-14 56-30Z"/>
    <path fill="#39536a" d="M0 143L352 168 334 200 289 206 274 246H0M720 129L514 145 466 170 491 203 524 209 544 246H720Z"/>
    <path fill="#b4d3e6" d="M0 132Q103 97 352 162L335 187 311 179 285 210 0 239M720 114Q575 108 462 160L472 182 495 173 524 203 720 230Z"/>
    <path fill="#fff8e9" d="M0 132Q87 90 354 161L331 176 238 169 206 195 0 205M720 113Q607 97 462 160L504 161 597 155 720 198Z"/>
    ${repeat(11,i=>pine(480+i*27,142-i*1.6,.4+i*.065,'#164653'))}
    ${step>=7?'<path stroke="#d5af7b" stroke-width="13" fill="none" d="M98 228Q79 188 200 178T355 166"/>':''}
    ${step>=8?repeat(6,i=>`<path d="M${117+i*42} ${190-i*6}v-23" stroke="#634c48" stroke-width="2"/><path fill="#dc613a" d="M${117+i*42} ${167-i*6}l14 4-14 6Z"/>`):''}
    <g transform="translate(166 153)">
      <path fill="#734737" d="M-60 0v-49L-23-88H33L67-45V0Z"/>
      <path fill="#bd7447" d="M-1 0v-54l34-38 34 43V0Z"/>
      ${repeat(6,i=>`<path stroke="#643a31" stroke-width="2" opacity=".65" d="M-60 ${-3-i*8}h127"/>`)}
      <path fill="#973e31" d="M-76-47l40-53H35l46 53H67L34-80 3-41h-79Z"/>
      <path fill="#fef8e8" d="M-80-44l43-60h74l46 55-6 5-41-44L1-45l-18 5-9-5-10 3-22-5Z"/>
      <path fill="#628da6" d="M-80-44l22-3 22 5 10-3 9 5 18-5 35-43L3-36Z"/>
      <path fill="#725449" d="M-31-79v-34h18v35Z"/><path stroke="white" stroke-width="6" d="M-35-114h27"/>
      ${step>=6?'<path d="M-21-120q25-8 6-16t31-20" fill="none" stroke="#fff" opacity=".58" stroke-width="8"/>':''}
      <path fill="#412f32" d="M17 0v-34q16-14 32 0V0Z"/><path fill="${light}" d="M23 0v-31q10-8 20 0V0Z"/>
      ${[-47,-22,32].map((x,i)=>`<g transform="translate(${x} ${i===2?-54:-24})"><rect x="-10" y="-11" width="20" height="23" fill="${light}" stroke="#432d26" stroke-width="3"/><path stroke="#462e29" stroke-width="2" d="M0-10v21M-10 0h20"/></g>`).join('')}
    </g>
    <g transform="translate(343 164) rotate(-3)">
      ${repeat(Math.min(12,Math.max(0,(step-9)*6)),i=>`<path d="M${i*11} 0v13h10V0Z" fill="${i%2?'#ca9963':'#deb778'}" stroke="#60413a" stroke-width="1.5"/>`)}
      ${[0,44,88,132].map((x,i)=>i===0||i===3||step>=12?`<path d="M${x} 16v-32" stroke="#70402a" stroke-width="5"/>`:'').join('')}
      ${step>=12?'<path stroke="#5f3e32" stroke-width="3" fill="none" d="M0-14q22 10 44 0t44 0t44 0"/>':''}
    </g>
    ${beacon(270,146,9)}${beacon(500,157,13)}${beacon(563,151,14)}
    <path fill="#e6f5fc" d="M0 145Q100 201 195 207T327 246H0M720 149Q592 141 482 246H720"/>
    ${[0,51,83,634,691,720].map((x,i)=>pine(x,192+i%3*27,[2.4,1.9,1.18,1.32,2.1,2.8][i],'#143f49')).join('')}
    ${done?`<g class="hp-sled" transform="translate(415 153)"><path stroke="#663b26" stroke-width="4" fill="none" d="M-21 6H19q7 0 7-7"/><rect x="-17" y="-10" width="33" height="14" fill="#c25f36"/><path stroke="#ffda61" stroke-width="4" d="M-10-10V3M10-10V3"/></g>`:''}
    ${gold?repeat(6,i=>`<path fill="#ffdb70" transform="translate(${86+i*106} ${i%2?28:44})" d="M0-12 3-3 10 0 3 3 0 12-3 3-10 0-3-3Z"/>`):''}
    <g class="hp-flurry">${repeat(done?12:58,i=>`<circle fill="white" opacity=".8" r="${.8+i%3*.68}" cx="${(i*191)%730}" cy="${i*37%280-32}"/>`)}</g>`,'hp-view');
  }
  const fox=svg(84,84,`<circle cx="42" cy="42" r="40" fill="#cedddb"/>
    <path fill="#137267" d="M13 72Q42 45 71 72Q42 93 13 72Z"/><path fill="#bb4330" d="M17 53Q43 68 65 52L68 65 59 69 59 82 43 80 46 70 18 66Z"/>
    <path fill="#cf602d" stroke="#773932" stroke-width="2" d="M11 45Q9 17 14 5L33 23Q41 20 52 23L70 5Q77 22 72 45L78 48Q55 64 42 64T6 48Z"/>
    <path fill="#572f2c" d="M15 14 26 26 16 34ZM69 14 58 26 68 34Z"/>
    <path fill="#fff2d4" d="M7 48Q26 40 42 54Q56 40 77 48Q62 66 42 66T7 48"/>
    <path fill="#ffcd4d" d="M21 28Q21 5 42 5T63 28Z"/><rect x="18" y="23" width="48" height="10" rx="4" fill="#f6a533"/>
    <circle fill="#fff2d4" cx="42" cy="19" r="7"/><path d="M37 21l5-7 5 7" fill="#316461"/>
    <path fill="#382532" d="M35 51Q42 47 49 51Q42 62 35 51"/><g fill="#252037"><circle cx="29" cy="42" r="4"/><circle cx="55" cy="42" r="4"/></g><path fill="none" stroke="#672e25" d="M35 57q4 4 7-1 3 5 7 1"/>`,'hp-fox');
  const token={
    loaves:'<ellipse rx="11" ry="7" fill="#da7633" stroke="#7e4027" stroke-width="1.4"/><ellipse cy="-1.4" rx="10" ry="5.5" fill="#ffbe57"/><path d="M-5-5l2 5M0-6l2 5M5-5l2 4" stroke="#fff3bd" stroke-width="2"/>',
    logs:'<rect x="-10" y="-6" width="19" height="13" rx="3" fill="#ab512a" stroke="#663323"/><path stroke="#ea974b" stroke-width="3" d="M-9-3H7"/><ellipse cx="7" rx="4" ry="6" fill="#ffcf7d" stroke="#703b20" stroke-width="2"/>',
    lamps:'<path fill="#ffe786" stroke="#663926" stroke-width="2" d="M-6-5H6V6H-6Z"/><path fill="#bf4727" d="M-9-4 0-10 9-4ZM-8 5H8V8H-8Z"/>',
    flags:'<path stroke="#803c27" stroke-width="3" d="M-7 8V-8"/><path fill="#ee5e2e" stroke="#9d2f26" d="M-6-8 10-3-6 2Z"/>'
  };
  function load(item,n){
    return svg(82,82,`<rect x="3" y="3" width="76" height="76" rx="12" fill="#f1deaf" stroke="#c59250" stroke-width="3"/>
      ${repeat(n>10?12:10,i=>`<g transform="translate(${[16,41,66][i%3]} ${[68,49,30,12][Math.floor(i/3)]})">${i<n?token[item]:'<circle r="2.5" fill="#c4a474"/>'}</g>`)}
      <path fill="#996039" d="M1 8h10v7H1ZM71 8h10v7H71ZM1 69h10v7H1ZM71 69h10v7H71Z"/>`,'hp-load');
  }
  function stock(item,count,total){
    return svg(325,25,repeat(total,i=>`<g transform="translate(${162+(i-(total-1)/2)*Math.min(25,300/total)} 13) scale(${Math.min(1,14/total)})" opacity="${i<count?1:.15}">${token[item]}</g>`),'hp-stock');
  }
  return {view,fox,load,stock};
})();
