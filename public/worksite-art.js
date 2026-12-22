/* Timber Yard and Splitwheel • cut-paper river panoramas that rebuild themselves step by step,
   their two keepers, and the supplies on the table. Same palette and frame as High Pass. */
const WorksiteArt=(()=>{
  const repeat=(n,f)=>Array.from({length:Math.max(0,n)},(_,i)=>f(i)).join('');
  const svg=(w,h,s,cls='')=>`<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${s}</svg>`;
  const tree=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})"><path stroke="#5c3a26" stroke-width="6" d="M0 0v-30"/><circle cx="-13" cy="-38" r="17" fill="${c[0]}"/><circle cx="13" cy="-36" r="18" fill="${c[1]}"/><circle cy="-52" r="19" fill="${c[2]}"/></g>`;
  const pine=(x,y,s,c)=>`<path transform="translate(${x} ${y}) scale(${s})" fill="${c}" d="M0-84-13-50l6-2-13 25 8-3L-28-2l24-5V3h8V-7l24 5L12-30l8 3L7-52l6 2Z"/>`;
  const window_=(x,y,lit)=>`<rect x="${x}" y="${y}" width="15" height="17" rx="2" fill="${lit?'#ffd45f':'#5d6f72'}" stroke="#4a2f23" stroke-width="2.5"/>`;
  const lamp=(x,y,on)=>`<g transform="translate(${x} ${y})"><path stroke="#4a2f23" stroke-width="4" d="M0 0v-36"/>${on?'<circle cy="-40" r="26" fill="url(#ws-glow)"/>':''}<rect x="-6" y="-47" width="12" height="13" rx="3" fill="${on?'#fff0a0':'#8a8f80'}" stroke="#4a2f23" stroke-width="2"/></g>`;
  const sky=(late)=>`<defs><linearGradient id="ws-sky" x2="0" y2="1"><stop stop-color="${late?'#2c4f6e':'#73bcc6'}"/><stop offset=".6" stop-color="${late?'#e59a74':'#ffe3ab'}"/><stop offset="1" stop-color="#f7b26c"/></linearGradient>
      <radialGradient id="ws-glow"><stop stop-color="#fffbc4"/><stop offset="1" stop-color="#ffbf45" stop-opacity="0"/></radialGradient>
      <linearGradient id="ws-river" x2="0" y2="1"><stop stop-color="#58a6ac"/><stop offset="1" stop-color="#2d7580"/></linearGradient></defs>
    <rect width="720" height="246" fill="url(#ws-sky)"/><circle cx="560" cy="58" r="74" fill="url(#ws-glow)"/><circle cx="560" cy="58" r="23" fill="#fff7cf"/>
    <path fill="#8fb0b6" d="M0 118 74 52l44 34 62-62 71 74 48-36 60 60 82-72 66 54 58-44 74 62 81-44v130H0Z"/>
    <path fill="#e9f1ea" d="m180 24-26 27 17-5 9 13 14-15 13 8ZM441 50l-22 20 15-3 8 9 11-12 12 5Z"/>
    <path fill="#6c9382" d="M0 128Q120 92 260 128T520 116t200 2v128H0Z"/>`;
  const gold=on=>on?repeat(6,i=>`<path fill="#ffdb70" transform="translate(${80+i*112} ${i%2?26:42})" d="M0-12 3-3 10 0 3 3 0 12-3 3-10 0-3-3Z"/>`):'';

  function yard(step){
    const s=Worksite.sites.yard,late=step>=s.restore,crane=step>=6,dock=step>=7,stacks=step>=8,roof=step>=9,raft=step>=s.restore,lit=step>=s.learn;
    const pile=(x,y,rows)=>repeat(rows,r=>repeat(rows-r,i=>`<g transform="translate(${x+i*21+r*10.5} ${y-r*17})"><path stroke="#86512f" stroke-width="16" d="M0 0l34-8"/><circle r="9" fill="#ffcf86" stroke="#6f3d22" stroke-width="2.5"/><circle r="4" fill="none" stroke="#b77f43" stroke-width="1.6"/></g>`));
    return sky(late)+`
      ${repeat(34,i=>pine(i*22,140+i*37%9,.36+i%5*.05,'#2f5a56'))}
      <path fill="#a9a75a" d="M0 142Q180 118 330 150T720 140v106H0Z"/>
      <path fill="url(#ws-river)" d="M300 246Q330 196 452 178T720 150v96Z"/>
      <path stroke="#c6e6dc" stroke-width="3" opacity=".7" d="M430 214h64m58-20h74m-130 38h52m92-22h48"/>
      ${pile(28,214,step>=1?4:3)}
      <g transform="translate(232 178)">
        <path fill="#8a5534" d="M-72 0v-52H72V0Z"/>${repeat(6,i=>`<path stroke="#6b3e26" stroke-width="2" opacity=".6" d="M-72 ${-5-i*8}H72"/>`)}
        ${roof?'<path fill="#b4482b" d="M-86-50-58-94H58l28 44Z"/><path stroke="#e07b4f" stroke-width="4" d="M-72-62H72M-64-74H64M-58-86H56"/>':'<path fill="none" stroke="#6b3e26" stroke-width="6" d="M-78-50-50-90H50l28 40M-20-90v40M20-90v40"/>'}
        <path fill="#3f2a22" d="M-20 0v-36h40V0Z"/>${window_(-56,-38,lit)}${window_(40,-38,lit)}
        <g transform="translate(0 -14)"><circle r="13" fill="#c9d2cf" stroke="#4a5558" stroke-width="2.5"/>${repeat(8,i=>`<path fill="#c9d2cf" stroke="#4a5558" stroke-width="1.5" transform="rotate(${i*45})" d="M-3-12 0-18 4-12Z"/>`)}<circle r="3" fill="#4a5558"/></g>
      </g>
      <g transform="translate(372 184)" stroke-linecap="round">
        <path stroke="#5c3a26" stroke-width="9" d="M0 0V${crane?-104:-54}"/><path stroke="#5c3a26" stroke-width="5" d="M-20 0 0-34 20 0"/>
        ${crane?'<path stroke="#7a4a2c" stroke-width="7" d="M-34-92 96-116"/><path stroke="#5c3a26" stroke-width="3" d="M0-104 88-114M86-114v48"/><g class="ws-swing"><path stroke="#86512f" stroke-width="12" d="M66-60h40"/><path stroke="#f4d89a" stroke-width="3" d="M78-67v14M94-67v14"/></g>':'<path stroke="#7a4a2c" stroke-width="7" d="M10-8 70 2"/>'}
      </g>
      ${dock?`<g>${repeat(9,i=>`<path fill="${i%2?'#c99a63':'#dfb97a'}" stroke="#6b4229" stroke-width="1.5" d="M${414+i*15} ${196-i*2}h14v11h-14Z"/>`)}${[422,470,524].map(x=>`<path stroke="#5c3a26" stroke-width="5" d="M${x} 200v22"/>`).join('')}</g>`:''}
      ${stacks?repeat(8,i=>`<rect x="${318+i%4*4}" y="${196-i*5}" width="44" height="5" fill="${i%2?'#e2bd80':'#c7955d'}" stroke="#7a4a2c"/>`):''}
      ${raft?`<g class="ws-float" transform="translate(588 206)">${repeat(7,i=>`<path stroke="#8a5534" stroke-width="9" d="M${-52+i*3} ${-i*4}h84"/>`)}<path stroke="#f4d89a" stroke-width="4" d="M-30 4l10-32M12 4l10-32"/><path stroke="#5c3a26" stroke-width="4" d="M-4-20v-52"/><path fill="#fff0c9" stroke="#7a4a2c" stroke-width="2" d="M-2-72Q36-62 36-28H-2Z"/></g>`:''}
      ${lamp(150,186,late)}${lamp(446,196,late&&dock)}
      ${[[668,150,.9],[700,176,1.2],[8,170,1]].map(([x,y,k])=>tree(x,y,k,['#c0632a','#d98a35','#edb04d'])).join('')}
      ${gold(step===Worksite.end('yard'))}`;
  }
  function mill(step){
    const s=Worksite.sites.mill,late=step>=s.restore,west=step>=7,east=step>=s.restore,sacks=step>=10,lit=step>=s.learn;
    const rim=step===Worksite.end('mill')?'#ffcf55':'#a8632f';
    const wheel=(x,y,n,turn)=>`<g transform="translate(${x} ${y})"><g class="${turn?'rv-spin':''}" stroke="#4a2f23" stroke-width="1.6"><circle r="35" fill="none" stroke-width="9"/><circle r="35" fill="none" stroke="${rim}" stroke-width="5"/>
      ${repeat(8,i=>`<g transform="rotate(${i*45})"><path fill="#c98a4c" d="M-2 0v-34h4V0"/>${i<n?'<path fill="#ffca59" d="M-10-45H10l2 10h-24Z"/>':'<rect x="-9" y="-44" width="18" height="8" rx="2" fill="#6b4a3055" stroke-dasharray="2 2"/>'}</g>`)}<circle r="8" fill="#ffce68"/></g></g>`;
    const green=['#4f7a3a','#6b953f','#8fb350'],dry=['#a98a4a','#b89a58','#c9ad6c'];
    return sky(late)+`
      ${repeat(30,i=>pine(i*25,138+i*31%9,.3+i%4*.05,'#3b6a5f'))}
      <path fill="${west?'#93ad57':'#c2ac6a'}" d="M0 142Q170 118 350 148V246H0Z"/><path fill="${east?'#93ad57':'#c2ac6a'}" d="M340 148Q540 118 720 142V246H340Z"/>
      <path fill="url(#ws-river)" d="M330 142h60l-6 40 26 64H310l26-64Z"/>
      ${west?'<path fill="#4b98a0" d="M322 190Q200 176 0 214v18Q210 194 318 212Z"/><path stroke="#c6e6dc" stroke-width="2.5" d="M60 214q40-8 80-12M200 200q40-4 80 0"/>':'<path fill="#8d7a4c" d="M322 194Q200 182 0 218v8Q210 194 320 204Z"/>'}
      ${east?'<path fill="#4b98a0" d="M400 190Q520 176 720 214v18Q510 194 404 212Z"/><path stroke="#c6e6dc" stroke-width="2.5" d="M440 200q40-4 80 0M580 206q40 4 80 10"/>':'<path fill="#8d7a4c" d="M400 194Q520 182 720 218v8Q510 194 402 204Z"/>'}
      ${[[40,190,.95],[96,182,.8],[150,186,.9],[212,176,.7]].map(([x,y,k])=>tree(x,y,k,west?green:dry)).join('')}
      ${[[520,176,.7],[586,186,.9],[646,184,.85],[700,196,1]].map(([x,y,k])=>tree(x,y,k,east?green:dry)).join('')}
      <g transform="translate(360 176)">
        <path fill="#f0d5a0" d="M-62 0v-66H62V0Z"/><path fill="none" stroke="#7a4a2c" stroke-width="5" d="M-60-34H60M-60 0v-66M60 0v-66M-20 0v-66M20 0v-66M-60-66l40 32M60-66 20-34"/>
        <path fill="#a43f27" d="M-78-62-34-118h68l44 56Z"/><path stroke="#d9703f" stroke-width="4" d="M-64-74H64M-54-88H54M-43-102H43"/>
        <path fill="#7d6a5c" d="M24-112v-24h16v26Z"/>${lit?'<path fill="none" stroke="#fff" opacity=".55" stroke-width="7" d="M33-142q18-8 6-16t22-16"/>':''}
        <path fill="#4b3026" d="M-13 0v-28q13-13 26 0V0Z"/>${window_(-48,-56,lit)}${window_(33,-56,lit)}${window_(-8,-58,lit)}
      </g>
      ${wheel(276,176,step>=1?8:3,west)}${wheel(444,176,step>=2?8:step>=1?4:0,east)}
      ${sacks?repeat(5,i=>`<g transform="translate(${318+i%3*17+(i>2?9:0)} ${i>2?196:210})"><path fill="#efe0bb" stroke="#8a6a44" stroke-width="2" d="M-9 8q-4-16 4-20h10q8 4 4 20Z"/><path stroke="#a8452b" stroke-width="2.5" d="M-5-10H5"/></g>`):''}
      ${lamp(236,214,late)}${lamp(486,214,late)}
      ${gold(step===Worksite.end('mill'))}`;
  }
  const view=(id,step)=>svg(720,246,(id==='yard'?yard:mill)(step),'hp-view');

  const guides={
    yard:svg(84,84,`<circle cx="42" cy="42" r="40" fill="#d9e3c4"/><path fill="#3c6b8a" d="M12 74Q42 50 72 74 42 94 12 74Z"/>
      <circle cx="17" cy="27" r="9" fill="#6b4129"/><circle cx="67" cy="27" r="9" fill="#6b4129"/><circle cx="17" cy="27" r="4.5" fill="#b98a62"/><circle cx="67" cy="27" r="4.5" fill="#b98a62"/>
      <path fill="#8a5534" stroke="#5c3a26" stroke-width="2" d="M14 44Q14 17 42 17T70 44 58 68H26Q14 62 14 44Z"/><path fill="#e8c998" d="M22 53q8-13 20-6 12-7 20 6-2 15-20 16-18-1-20-16Z"/>
      <path fill="#d9573a" d="M17 27Q22 8 42 8t25 19Z"/><rect x="13" y="24" width="58" height="7" rx="3" fill="#b8432b"/>
      <ellipse cx="42" cy="48" rx="7" ry="5" fill="#382532"/><g fill="#252037"><circle cx="30" cy="40" r="4"/><circle cx="54" cy="40" r="4"/></g><g fill="#fff"><circle cx="31.500" cy="38.500" r="1.300"/><circle cx="55.500" cy="38.500" r="1.300"/></g>
      <path fill="#fffbe8" stroke="#a98d68" stroke-width="1.500" d="M36 57h12v10H36Z"/><path stroke="#a98d68" stroke-width="1.500" d="M42 57v10"/>`,'hp-fox'),
    mill:svg(84,84,`<circle cx="42" cy="42" r="40" fill="#f2dfb4"/><path fill="#9caf71" d="M10 76Q42 50 74 76 42 96 10 76Z"/><path fill="#fff6de" d="M30 62h24l5 20H25Z"/>
      <path fill="#4a2f2a" d="M20 40Q18 18 42 18t22 22l3 20q-6 4-10 0l-2-16H29l-2 16q-4 4-10 0Z"/><path fill="#a87654" stroke="#7b5038" stroke-width="1.500" d="M25 38q0-14 17-14t17 14q0 24-17 26-17-2-17-26Z"/>
      <path fill="#fff6de" stroke="#cdb78c" stroke-width="2" d="M20 30Q14 10 32 10q8-8 20 0 18 0 12 20-22-8-44 0Z"/><path fill="none" stroke="#b8432b" stroke-width="4" d="M20 30q22-8 44 0"/>
      <g fill="#252037"><circle cx="35" cy="42" r="3.200"/><circle cx="49" cy="42" r="3.200"/></g><path fill="none" stroke="#7b3a2e" stroke-width="2.500" stroke-linecap="round" d="M35 52q7 6 14 0"/><g fill="#d98a6a" opacity=".6"><circle cx="30" cy="49" r="3"/><circle cx="54" cy="49" r="3"/></g>`,'hp-fox')
  };
  const token={
    logs:'<rect x="-10" y="-6" width="19" height="13" rx="3" fill="#ab512a" stroke="#663323"/><path stroke="#ea974b" stroke-width="3" d="M-9-3H7"/><ellipse cx="7" rx="4" ry="6" fill="#ffcf7d" stroke="#703b20" stroke-width="2"/>',
    planks:'<path fill="#e2b06c" stroke="#7d4b28" stroke-width="1.500" d="m-11-2 17-6 5 3-17 7Z"/><path fill="#c48a49" stroke="#7d4b28" stroke-width="1.500" d="m-11-2 5 4v5l-5-4ZM-6 2l17-7v5L-6 7Z"/>',
    paddles:'<path stroke="#7d4b28" stroke-width="3.500" d="M0 9V-2"/><path fill="#ffca59" stroke="#7d4b28" stroke-width="1.600" d="M-8-9H8l2 9h-20Z"/><path stroke="#fff0b0" stroke-width="2" d="M-5-6H5"/>',
    buckets:'<path fill="none" stroke="#5f6d70" stroke-width="2" d="M-8-4q8-9 16 0"/><path fill="#9a6236" stroke="#5c3a26" stroke-width="1.600" d="M-9-4H9L7 8H-7Z"/><ellipse cy="-4" rx="8.500" ry="2.600" fill="#7fd0dc" stroke="#5c3a26"/>',
    sacks:'<path fill="#f3e5c2" stroke="#8a6a44" stroke-width="1.600" d="M-8 8q-4-13 4-16h8q8 3 4 16Z"/><path stroke="#b8432b" stroke-width="2.500" d="M-5-7H5"/>'
  };
  const load=(item,n)=>svg(82,82,`<rect x="3" y="3" width="76" height="76" rx="12" fill="#f1deaf" stroke="#c59250" stroke-width="3"/>
    ${repeat(Math.max(10,n),i=>`<g transform="translate(${[16,41,66][i%3]} ${[68,49,30,12][Math.floor(i/3)]})">${i<n?token[item]:'<circle r="2.500" fill="#c4a474"/>'}</g>`)}`,'hp-load');
  const stock=(item,count,total)=>{
    const rows=total>30?2:1,per=Math.ceil(total/rows);
    return svg(325,25*rows,repeat(total,i=>`<g transform="translate(${162+(i%per-(per-1)/2)*Math.min(25,300/per)} ${13+Math.floor(i/per)*25}) scale(${Math.min(1,14/per)})" opacity="${i<count?1:.15}">${token[item]}</g>`),'hp-stock');
  };
  return {view,guides,load,stock};
})();
