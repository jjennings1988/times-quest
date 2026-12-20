/* Cut-paper scenes and manipulatives. All share one local palette and linework. */
(function(){
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
function rotor(n,capacity,turn=false){
  return `<g class="${turn?'rv-spin':''}" stroke="#542e1b" stroke-width="1.7">
    <circle r="34" fill="none" stroke-width="8"/><circle r="34" fill="none" stroke="#b96c35" stroke-width="4"/>
    ${repeat(capacity,i=>`<g transform="rotate(${i*360/capacity})"><path d="M-2 0V-33H2V0" fill="#d09250"/>
      ${i<n?'<path fill="#ffca59" d="M-11 -42H10L12 -33H-10Z"/><path stroke="#fff1ad" d="M-8 -39H8"/>':'<rect x="-9" y="-41" width="18" height="8" rx="2" stroke-dasharray="2 2" fill="#77523355"/>'}</g>`)}
    <circle r="9" fill="#ffce68"/><circle r="4" fill="#7f4221"/></g>`;
}
function scene(site,done){
  const night=site===-1, snowy=site<=0;
  const fir=(x,y,h,col)=>`<g transform="translate(${x} ${y}) scale(${h/100})"><path fill="${col}" d="M-3 0V-11L-29 -7L-13 -36L-24 -32L-10 -59L-17 -56L0 -100L17 -56L10 -59L24 -32L13 -36L29 -7L3 -11V0Z"/><path fill="#fcffc3" opacity=".2" d="M0 -100L17 -56L4 -65L24 -32L6 -43L29 -7L5 -15Z"/></g>`;
  const house=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})" stroke-linejoin="round" stroke="#543728" stroke-width="2">
    <path d="M-49 0V-65L-14 -106L21 -65V0Z" fill="#f3d498"/><path d="M21 -68H76V0H21Z" fill="#bd8552"/>
    <path d="M-49 -65H21V-5H-49M-50 -41H75M-41 0V-63L-14 -43L14 -63V0M-14 -66V-99M61 0V-67M27 -63L59 -43L74 -63" fill="none" stroke-width="4"/>
    <path fill="#d99c67" d="M37 -77V-118H50V-77Z"/><path d="M34 -113V-120H53V-113Z" fill="#964f36"/>
    <path fill="#a33c23" d="M-18 -109H50L84 -63H17Z"/><path d="M-11 -102H52M-4 -93H59M4 -83H66M12 -73H74" stroke="#d9703f" stroke-width="4"/>
    <path fill="#ed9852" d="M-57 -62L-14 -114L28 -62H17L-14 -99L-46 -62Z"/>
    <path fill="#5c3830" d="M-26 0V-25A12 12 0 0 1 -2 -25V0Z"/><circle cx="-14" cy="-78" r="7" fill="#ffcd51"/>
    ${[-34,-11,31,59].map(u=>`<path fill="#ffe28a" d="M${u} -60h11v14h-11Z"/><path d="M${u+5} -60v14"/>`).join('')}
    <path d="M-53 -2H79" stroke-width="6"/></g>`;
  const trees=(n,x,y,stride,height,col)=>repeat(n,i=>fir(x+i*stride,y+Math.cos(i*2)*5,height*(.55+(i*31%47)/85),col));
  return `<svg class="rv-scene" viewBox="0 0 600 206" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="rv-sky" x2="0" y2="1"><stop stop-color="${night?'#172e47':'#71babb'}"/><stop offset=".65" stop-color="${night?'#bf8482':'#ffdf98'}"/></linearGradient>
    <radialGradient id="rv-fire"><stop stop-color="#fffcbb"/><stop offset="1" stop-color="#ffc251" stop-opacity="0"/></radialGradient></defs>
    <rect width="600" height="206" fill="url(#rv-sky)"/>
    <circle cx="394" cy="53" r="50" fill="url(#rv-fire)"/><circle cx="394" cy="53" r="24" fill="#fff4c3"/>
    ${repeat(28,i=>`<circle cx="${i*137%600}" cy="${i*73%83}" r="${.6+i%3*.4}" fill="#fff8cd"/>`)}
    <path d="M0 124L60 48L128 91L206 14L282 96L309 73L341 107L439 34L491 72L549 23L600 107V192H0Z" fill="#648499"/>
    <path d="M110 109L206 14L187 72L171 62L155 94L152 78M352 98L439 34L425 69L413 60L397 87L398 68M206 14L244 56L228 48L230 60Z" fill="#fff4d6"/>
    <path fill="#365566" d="M206 14L253 77L292 106L176 139L201 102L188 95L208 70L199 76ZM439 34L588 151L437 106L461 106L422 92Z"/>
    <path fill="#445e61" d="M0 50L149 97Q250 146 363 105L600 52V190H0Z"/>
    ${trees(46,0,139,14,48,'#314f51')}
    <path fill="${snowy?'#dbdfca':'#a4b352'}" d="M0 120Q102 102 286 147Q486 96 600 134V206H0Z"/>
    <path fill="#388486" d="M294 136Q397 137 361 160Q331 172 515 206H120Q216 183 283 179Q411 171 294 136"/>
    <path d="M252 193l69 -6m63 1l-47 8m-6 -29l-14 5m105 28l-40 2" stroke="#aadaae" stroke-width="3"/>
    ${trees(12,13,146,15,108,'#20494a')}${trees(9,463,147,16,115,'#214440')}
    ${night?`<path d="M241 147L255 67H289L299 148Z" fill="#33434c"/><path d="M241 65H302V78H241Z" fill="#9b6140"/>
      <circle class="rv-glint" cx="271" cy="52" r="54" fill="url(#rv-fire)"/><path fill="#fff6a2" d="M260 66Q246 45 267 36L267 46L280 16Q303 49 282 66Z"/>
      <circle class="rv-glint" cx="438" cy="32" r="21" fill="url(#rv-fire)"/><circle cx="438" cy="32" r="4" fill="#fff9ca"/>`:
    site===0?`<path d="M145 158L198 84L275 89L310 150L246 161Z" stroke="#6d4225" stroke-width="3" fill="#b44926"/>
      <path d="M145 158L198 84L246 161Z" fill="#ffd48b"/><path d="M173 159L198 98L215 159Z" fill="#592922"/>
      <path d="M210 87l47 72m-24 -70l46 65M246 88l46 64" stroke="#f4bd68" stroke-width="6"/>
      ${house(402,138,.5)}<circle cx="262" cy="159" r="27" fill="url(#rv-fire)"/><path d="M249 168Q236 150 253 146L260 151L269 130Q282 163 273 168Z" fill="#ff8236"/>`:
    site===1?`${house(395,137,.76)}${repeat(10,i=>{const row=Math.floor((Math.sqrt(8*i+1)-1)/2),x=217+24*(i-row*(row+1)/2)-12*row,y=94+row*20;return `<path d="M${x} ${y}l81 -17" stroke="#724626" stroke-width="23"/><circle cx="${x}" cy="${y}" r="12" fill="#facc7a" stroke="#733921" stroke-width="3"/><circle cx="${x}" cy="${y}" r="6" fill="none" stroke="#be8745" stroke-width="2"/>`})}`:
    `${house(209,144,.62)}${house(269,155,1.12)}<g transform="translate(343 133) scale(.95)">${rotor(done?6:2,6,done)}</g>`}
    ${trees(6,0,221,27,192,'#132f30')}${trees(6,475,219,28,190,'#162f31')}
    <path fill="#183833" d="M0 144Q144 170 238 206H0ZM600 144Q497 152 432 206H600Z"/>
    ${repeat(48,i=>`<circle cx="${i%2?i*4:600-i*4}" cy="${203-i*13%21}" r="${1+i%3}" fill="${i%3?'#809943':'#ffbe5c'}"/>`)}
    </svg>`;
}
function tokens(p,n){
  if(p.site===2)return `<svg viewBox="-46 -46 92 92" aria-hidden="true">${rotor(n,Math.max(n,p.each),n===p.each)}</svg>`;
  return `<svg viewBox="0 0 100 84" aria-hidden="true"><path fill="#91623d" stroke="#613719" stroke-width="2" d="M4 60H96L87 81H13Z"/>
    ${repeat(n,i=>`<g transform="translate(${(p.site?15:25)+(i%(p.site?3:2))*(p.site?27:44)} ${60-Math.floor(i/(p.site?3:2))*16})">
    ${p.site?'<path d="M0 7l17 -19" stroke="#784325" stroke-width="18"/><circle r="10" cy="7" fill="#ffc77d" stroke="#6a3517" stroke-width="2"/><circle r="5" cy="7" fill="none" stroke="#a6692a"/>':'<rect x="-20" y="-8" width="40" height="17" rx="8" fill="#f8ae3d" stroke="#733a17" stroke-width="2"/><path d="M-9 -6l5 7m4 -7l5 7m3 -7l5 7" stroke="#fff1af" stroke-width="3"/>'}</g>`)}
    </svg>`;
}
window.RiverArt={scene,tokens};
})();
