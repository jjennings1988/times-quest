/* The northern sheet. Coordinates use the same units as Mount Twelve. */
(function(root){
'use strict';
const CW=root.ChartWorld,CP=root.ChartPaint;
const margin=184,height=CW.H+margin;
const sites=[[349,1616],[560,1410],[346,1194],[217,935],[633,911],[431,666],[340,450],[508,214]].map(([x,y])=>({x,y}));
const names=['High Pass','Timber Yard','Splitwheel Mill','Pearmain Bank','Slate Bank','Weirmeet','Nine Arches','Tideglass Harbor'];
const {spline}=CW;
const RIVERS=[
[[[508,1745],[465,1670],[456,1600],[506,1535],[478,1470],[442,1408],[395,1310],[403,1210],[445,1130]],8,34],
[[[445,1130],[366,1080],[291,1034],[279,911],[314,837],[316,752],[396,705],[441,625]],24,25],
[[[445,1130],[519,1071],[568,1034],[590,952],[563,836],[531,773],[493,725],[441,625]],23,26],
[[[441,625],[395,543],[423,462],[481,385],[474,307],[425,240],[382,144],[353,85]],36,65],
[[[425,240],[542,273],[609,219],[653,105]],18,39],
[[[125,1375],[225,1322],[246,1286],[354,1278],[398,1248]],4,10],
[[[776,1189],[657,1146],[631,1070],[561,1018]],5,12],
[[[144,634],[209,573],[308,583],[399,549]],4,10],
[[[760,558],[664,509],[615,412],[480,357]],4,12],
[[[380,486],[339,481],[270,422],[234,300],[294,220],[354,112]],6,14]
].map(([pts,a,b],i)=>({id:i<5?'run'+i:'beck'+i,pts,w:[a,b],path:spline(pts,2)}));
const LAKE={x:432,y:44,rx:530,ry:137},ISLANDS=[{x:178,y:103,rx:37,ry:18},{x:718,y:126,rx:26,ry:14},{x:315,y:79,rx:11,ry:6}],SPRINGS=[],RAPIDS={x:483,y:1500},WEIR={x:591,y:245},HERDS=[{x:435,y:930,kind:'sheep',n:9},{x:286,y:1170,kind:'cattle',n:4},{x:304,y:1442,kind:'sheep',n:6},{x:600,y:579,kind:'sheep',n:8}];
const ROUTE=[
[[493,1803],[493,1760],[452,1736],[425,1705],[403,1710],[410,1677],[388,1660],[349,1616]],
[[349,1616],[336,1561],[372,1526],[462,1514],[546,1495],[568,1456],[560,1410]],
[[560,1410],[595,1352],[554,1317],[492,1308],[470,1250],[427,1217],[346,1194]],
[[346,1194],[274,1136],[197,1113],[166,1064],[212,1005],[217,935]],
[[346,1194],[488,1166],[591,1193],[655,1147],[684,1093],[660,1030],[690,965],[633,911]],
[[217,935],[171,876],[228,811],[222,755],[276,704],[353,674],[431,666]],
[[633,911],[679,849],[632,780],[562,743],[517,670],[431,666]],
[[431,666],[351,618],[332,543],[310,515],[340,450]],
[[340,450],[409,440],[524,424],[564,375],[548,315],[502,270],[508,214]]
].map((pts,i)=>({pts,trail:i===0})), ROUTE_PATHS=ROUTE.map(r=>spline(r.pts,3));
function build(){
const NODES=sites,SPURS=[],EDGE_TRAILS=[],BUMPS=[],VILLAGES=[],POOLS=[];
const ANCHORS=[
['ice',160,1790,235],['alpine',470,1790,210],['ice',705,1700,219],
['pine',160,1500,230],['highland',420,1492,240],['pine',680,1450,265],
['fields',244,1210,226],['meadow',494,1215,193],['pine',676,1180,201],
['fields',220,950,240],['meadow',440,968,235],['stone',730,940,210],
['pine',120,673,206],['hills',396,696,230],['pine',749,684,232],
['fields',550,546,186],['stone',130,433,200],['hills',350,465,191],['hills',710,424,210],
['meadow',225,255,260],['fields',482,246,222],['marsh',696,185,180]
];
const RIDGES=[
[[[75,1750],[225,1700],[278,1720],[444,1794],[606,1700],[790,1600]],1,86],
[[[104,1576],[168,1510],[140,1405]],.64,70],[[[677,1518],[712,1410],[813,1330]],.62,82],
[[[124,1195],[78,997]],.44,58],[[[775,1110],[733,1000],[780,817],[670,698]],.81,76],
[[[348,846],[431,816],[500,855]],.51,52],[[[95,892],[158,736],[106,660]],.63,63],
[[[130,553],[186,470],[139,333]],.74,73],[[[713,630],[766,534],[706,400],[778,331]],.59,79],
[[[312,592],[316,508],[418,437],[503,410]],.21,75]
].map(([pts,h,w])=>({pts,h,w,path:spline(pts,6)}));
const LANDMARKS={2:{bridges:[],clear:[],houses:[]}};
const SETTLEMENTS=[
['inn',430,1584],['mine',595,1622],['woodcamp',294,1536],['farm',384,1442],['village',538,1518],
['mill',365,1324],['town',494,1364],['inn',596,1254],['village',240,1235],['orchard',237,1136],
['fold',406,1092],['village',481,997],['orchard',355,998],['farm',202,1047],['mine',750,1019],['inn',574,1136],
['quarry',659,1000],['woodcamp',723,806],['farm',398,760],['village',251,855],['orchard',239,765],['mill',335,757],
['farm',543,687],['town',231,615],['inn',613,563],['village',494,517],['quarry',249,446],['farm',287,364],
['mill',391,391],['woodcamp',650,447],['town',270,264],['village',607,328],['stilts',706,239],
['farm',532,368],['fold',384,320],['inn',145,250]
].map(([kind,x,y],i)=>({kind,x,y,id:'river'+i}));
const FIELD_PATCHES=[[330,1384,-.28,4,3],[226,1174,.13,4,3],[378,942,.17,5,4],[473,1048,-.13,3,3],[180,979,-.15,4,2],[513,624,-.26,5,4],[230,661,.3,3,2],[306,307,.39,3,3],[603,384,-.07,3,4],[167,313,-.35,4,3]];
const SITES=sites.map(({x,y},i)=>({x,y,r:i===7?83:55}));
return CW.buildSheet({NODES,RIVERS,LAKE,POOLS,ANCHORS,RIDGES,BUMPS,LANDMARKS,SITES,ROUTE,ROUTE_PATHS,SPURS,VILLAGES,SETTLEMENTS,FIELD_PATCHES,EDGE_TRAILS,ISLANDS,SPRINGS,RAPIDS,WEIR,HERDS});
}
const paintOptions={margin,fields:[202,1168],seed:768,valley:true};
const ink='#493523',gold='#e5b654',teal='#315e58',red='#a14730',cream='#ffe8b1';
function scene(c,dx,dy,k,fn){c.save();c.translate(dx,dy);c.scale(k,k);fn();c.restore()}
function line(c,pts,stroke=ink,w=1,fill=null){c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));if(fill){c.closePath();c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function box(c,x,y,w,h,color,s=ink){c.fillStyle=color;c.fillRect(x,y,w,h);if(s){c.strokeStyle=s;c.lineWidth=.85;c.strokeRect(x,y,w,h)}}
function dot(c,x,y,r,fill,s=ink,ry=r){c.beginPath();c.ellipse(x,y,r,ry,0,0,7);c.fillStyle=fill;c.fill();if(s){c.strokeStyle=s;c.lineWidth=.9;c.stroke()}}
function cottage(c,x,y,z,roof=red,wall='timber',upper=false){
scene(c,x,y,z,()=>CP.drawHouse(c,{x:0,y:0,w:16,h:upper?17:11,d:13,wall,roof:'tile',rc:roof,door:.12,shutter:'#6b945f',upper},CW.rng(75),{windows:[],chimneys:[]}))}
function wheel(c,x,y,r){scene(c,x,y,r/14,()=>{dot(c,0,0,14,'#724331');dot(c,0,0,11,'#493d30');for(let i=0;i<14;i++){c.rotate(Math.PI/7);line(c,[[0,0],[0,13]],'#cf8a47',1.65);box(c,-2,12,5,3,'#bc824b')}dot(c,0,0,4,gold);dot(c,0,0,1.5,ink)})}
function flag(c,x,y,col=red){line(c,[[x,y],[x,y-19]],ink,1.6);line(c,[[x,y-19],[x+10,y-17],[x+17,y-20],[x+14,y-14],[x+5,y-11],[x,y-12]],ink,.8,col);dot(c,x,y-19,1.6,gold)}
function tent(c,x,y,k,col){scene(c,x,y,k,()=>{line(c,[[-16,0],[0,-22],[21,-26],[35,-4],[16,0]],ink,1.2,col);line(c,[[-16,0],[0,-22],[16,0]],ink,1,cream);line(c,[[-7,0],[0,-19],[7,0]],ink,1,'#5a3929');for(let j=5;j<20;j+=6)line(c,[[j,-22-j*.2],[j+15,-j*.2]],cream,2)})}
function tree(c,x,y,r){box(c,x-1.4,y-14,3,14,'#955739');for(let j=0;j<9;j++){const t=j*2.4,u=x+Math.cos(t)*r*.66,v=y-1.5*r+Math.sin(t)*r*.65;dot(c,u,v,r*.6,['#6b8240','#93a84e','#b7ba57'][j%3],null);dot(c,u,v,1.65,'#f19647','#703b23')}}
function bridge(c,x,y,z,n){scene(c,x,y,z,()=>{for(let k=0;k<n;k++){const a=k*15;box(c,a-2,-20,5,20,'#94765a');box(c,a-1,-17,2,16,'#e7c999',null);for(let j=0;j<=9;j++){const t=j*Math.PI/9;dot(c,a+7.5+7.5*Math.cos(t),-7-8*Math.sin(t),2.1,'#e1c49a','#705440')}}box(c,-3,-22,n*15+5,5,'#cfb785');box(c,-4,-23,n*15+6,2,'#668c88');for(let j=0;j<n*2+1;j++)line(c,[[j*7.5,-21],[j*7.5,-17]],'#916e4b',.8)})}
function tower(c,x,y,z){scene(c,x,y,z,()=>{line(c,[[-12,0],[-7,-39],[7,-39],[12,0]],ink,1.2,'#f7e5b7');for(let i=1;i<=2;i++)box(c,-11+i,-14*i,22-i*2,7,red);box(c,-9,-46,18,10,gold);for(let j=-6;j<8;j+=4)line(c,[[j,-46],[j,-36]],ink,1);box(c,-12,-38,24,3,teal);line(c,[[-12,-46],[0,-61],[12,-46]],ink,1,teal);dot(c,0,-60,2.1,gold);box(c,-2,-7,4,7,ink)})}
function landmark(c,n,done,west=true,east=true,standard=red){
dot(c,3,4,52,'#42281034',null,11);
if(n===0){tent(c,-31,1,.93,red);tent(c,11,5,.7,teal);flag(c,-14,-22);for(let a=0;a<8;a++)dot(c,9*Math.cos(a),6+4*Math.sin(a),2,'#827661');dot(c,0,4,4,gold);}
if(n===1){cottage(c,9,0,1.75,teal);for(let i=0;i<4;i++)for(let j=0;j<4-i;j++){const u=-34+j*6+i*3,v=5-i*5;line(c,[[u,v],[u+17,v-6]],ink,6);line(c,[[u,v],[u+17,v-6]],'#a67544',4);dot(c,u,v,3,'#efbc70')}flag(c,1,-18)}
if(n===2){cottage(c,-26,0,1.38,teal,'stone');cottage(c,0,4,1.93,'#b25c36','timber',true);box(c,17,-18,21,6,'#996641');if(done)wheel(c,30,-8,16);else {line(c,[[27,-14],[42,-1]],ink,2);dot(c,31,-9,3,gold)}flag(c,0,-57,standard);if(west)tree(c,-44,5,8);if(east)box(c,-35,5,32,4,'#98a7a2')}
if(n===3){cottage(c,2,1,1.75,'#b66639');for(const [x,y]of[[-38,-15],[-27,2],[39,-10],[31,7]])tree(c,x,y,10);box(c,-9,3,13,6,'#c08c45')}
if(n===4){cottage(c,19,-3,1.3,teal,'stone');for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)box(c,2+j*9+i*5,4-i*5,9,5,'#acaca1');line(c,[[-37,0],[-24,-49],[-11,0],[-38,0]],ink,3);line(c,[[-40,-32],[-24,-41],[12,-49]],'#614224',4);line(c,[[9,-49],[9,-22]],ink,1);box(c,2,-24,14,7,'#9b9891');wheel(c,-25,-11,8)}
if(n===5){for(let i=0;i<5;i++)cottage(c,(i-2)*21,-9+i%2*8,1.1+(i%3)*.2,i%2?red:teal,'stone',i%2===0);bridge(c,-35,9,1.15,4);flag(c,-43,-47);flag(c,40,-47)}
if(n===6){cottage(c,-28,-5,1.4,'#b86540','stone');bridge(c,-6,6,1.07,9);flag(c,-2,-18)}
if(n===7){for(let j=0;j<5;j++)cottage(c,-52+j*22,4-j%2*9,1.25,j%2?red:teal);tower(c,0,2,1.5);flag(c,0,-87);flag(c,37,-23,teal)}
}
function words(c,x,y,t,s=16,r=0,color='#4d3b29',italic=true){scene(c,x,y,1,()=>{c.rotate(r);c.font=(italic?'italic ':'bold ')+s+'px Georgia';c.lineJoin='round';c.lineWidth=3.2;c.textAlign='center';c.strokeStyle='#f6e8c7dd';c.strokeText(t,0,0);c.fillStyle=color;c.fillText(t,0,0)})}
function trim(c){
c.save();c.lineWidth=1.4;c.strokeStyle=ink;c.strokeRect(10,-174,844,1985);c.strokeRect(16,-168,832,1973);for(let i=0;i<49;i++)for(let x of [11,849])box(c,x,-167+40*i,4,20,ink,null);
for(let i=0;i<20;i++)for(let y of [-173,1806])box(c,32+i*40,y,20,4,ink,null)
words(c,432,-128,'T H E   N O R T H E R N   A T L A S      •      I I',13,0,'#936735',false);
words(c,432,-74,'The Divided Kingdom',47,0,ink,false);
words(c,432,-40,'Two branches of a river, one valley to restore',19);
for(let x of[98,766]){scene(c,x,-92,1,()=>{dot(c,0,0,35,'#f2deb5');dot(c,0,0,30,'#f2deb5');for(let i=0;i<16;i++){c.rotate(Math.PI/8);let r=i%4===0?44:i%2?21:30;line(c,[[-5,0],[0,-r],[4,0]],ink,.8,teal);line(c,[[0,0],[0,-r],[4,0]],ink,.7,gold)}dot(c,0,0,5,red)})}
words(c,414,42,'T H E   G L A S S   S E A',20,-.03,'#34545c',false)
for(const [x,y,t,r] of [[268,195,'Gull Point',-.1],[657,306,'East Haven',.05],[165,418,'The Flints',-.16],[593,473,'King’s Meadow',-.1],[218,560,'West Weir',.11],[482,791,'Bell Ridge',-.09],[409,977,'Sheepfold',.18],[117,1095,'Old Press',-.1],[706,1284,'Foxwood',.16],[480,1333,'Copper Lane',-.04],[192,1438,'Needle Fell',-.18],[477,1595,'Frost Inn',.15],[481,1789,'↑   from Mount Twelve',0]])words(c,x,y,t,15,r)
c.restore()}


const size=scale=>({w:Math.round(CW.W*scale),h:Math.round(height*scale)});
function decorate(canvas,level,calm,dusk,bank){
  const complete=new Set([0,1,2].slice(0,level));
  const c=canvas.getContext('2d'), scale=canvas.width/CW.W;
  const routeIndices=[[0],[1],[2],[3],[4],[5,6],[7],[8]];
  c.resetTransform();
  c.clearRect(0,0,canvas.width,canvas.height);
  c.setTransform(scale,0,0,scale,0,margin*scale);
  c.lineJoin='round';c.lineCap='round';
  const marked=bank==='pear'?3:bank==='slate'?4:-1;
  for(const [i,segments] of routeIndices.entries()){
    for(const k of segments){
      const path=ROUTE_PATHS[k];
      c.save();
      c.setLineDash(i===marked?[10,7]:[3,8]);
      line(c,path,complete.has(i)?'#854d24':i===marked?teal:'#755f4c9e',i===marked?7:5);
      if(complete.has(i)||i===marked)line(c,path,i===marked?'#fffaf0':'#ffe294',3.2);
      c.restore();
    }
  }
  sites.forEach(({x,y},i)=>scene(c,x,y,1,()=>{
    if(complete.has(i))landmark(c,i,true,marked===3,marked===4,marked===4?teal:red);
    else{
      c.save();c.globalAlpha=.58;c.filter='grayscale(1)';
      landmark(c,i,false,false,false);c.restore();
      if(marked===i)scene(c,0,-42,1.8,()=>flag(c,0,0,i===3?red:teal));
    }
  }));

  trim(c);
  const draw=[];
  const motion={matches:calm};
  if(!motion.matches){
for(const k of [0,1,2]){
if(!complete.has(k))continue;
const pts=ROUTE[k].pts;draw.push('<g><animateMotion dur="'+(18+k*2)+'s" begin="-'+(6+k*3)+'s" repeatCount="indefinite" path="M'+CW.spline(pts,6).map(q=>q.map(Math.round).join(' ')).join('L')+'"/><ellipse cx="1" cy=".5" rx="5" ry="2" fill="#50230672"/><path d="M-2 0l1-5 1-2 3 7Z" fill="#942f23" stroke="#482014"/><circle cy="-7" r="2.6" fill="#efc283" stroke="#482014"/></g>')
}}

  if(complete.has(2)){draw.push('<g transform="translate(376 1186)" stroke="#f9ce72" stroke-width="1.2"><g>'+(motion.matches?'':'<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="16s" repeatCount="indefinite"/>')+Array.from({length:12},(_,i)=>'<path d="M0 0V-13" transform="rotate('+i*30+')"/>').join('')+'<circle r="12" fill="none"/></g></g>')}
if(dusk)for(const i of complete){const {x,y}=sites[i];for(let j=-1;j<=1;j++){const u=x+j*15,v=y-11-(j%2?4:0);draw.push('<circle cx="'+u+'" cy="'+v+'" r="10" fill="url(#halo)"/><circle cx="'+u+'" cy="'+v+'" r="1.8" fill="#ffda7c"/>')}}

  if(level>0&&!calm){
    for(const i of complete){
      const {x,y}=sites[i];
      for(let j=0;j<3;j++)draw.push(`<circle cx="${x+4}" cy="${y-(i===2?64:30)}" r="3" fill="#fff9df">
        <animate attributeName="opacity" values="0;.8;0" dur="4s" begin="-${j*1.3}s" repeatCount="indefinite"/>
        <animateTransform attributeName="transform" type="translate" from="0 0" to="14 -30" dur="4s" begin="-${j*1.3}s" repeatCount="indefinite"/>
      </circle>`);
    }
  }
  return '<defs><radialGradient id="halo"><stop stop-color="#fff4a2"/><stop offset="1" stop-color="#ff9633" stop-opacity="0"/></radialGradient></defs>'+draw.join('')

}
root.RiverChart={names,sites,build,size,paintOptions,decorate,margin,height};
})(globalThis);
