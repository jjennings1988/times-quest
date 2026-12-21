/* The Twelve Realms. All distances on the paper are in ChartWorld units.
   Labels stay legible at any zoom and the walkable route never moves. */
(function(root){
  'use strict';
  const CW=root.ChartWorld;
  function pin(family,name,stars,open,here,guardian,avatar){
    const earned='★'.repeat(stars),left='☆'.repeat(3-stars);
    return `<button class="realm-bubble atlas-stop" data-family="${family}" type="button">
      <span class="atlas-seal">×${family}</span>
      <span class="atlas-name"><span class="nm">${name}</span>${open?`<span class="atlas-stars" aria-hidden="true">${earned}<i>${left}</i></span>`:''}</span>
      <span class="atlas-guide" aria-hidden="true">${guardian}</span>
    </button>${here?`<div class="map-you" aria-hidden="true">${avatar}<span>You</span></div>`:''}`;
  }
  // Score available space among neighbouring seals, landmark centres and other travellers.
  function chooseSpot(x,y,w,h,bounds,obstacles,choices){
    let best,low=Infinity;
    for(const [dx,dy] of choices){
      const a=x+dx,b=y+dy;
      const crop=Math.max(0,w/2+3-a,a+w/2+3-bounds);
      let score=crop*h*10;
      for(const p of obstacles){
        const overlap=(v,r)=>Math.max(0,r+3-Math.abs(v));
        score+=overlap(a-p.x,(w+p.w)/2)*overlap(b-p.y,(h+p.h)/2)*p.cost;
      }
      if(score<low){best={x:a,y:b,w,h,cost:2};low=score;}
      if(!score)break;
    }
    return best;
  }
  function site(f){
    if(f===2)return [{x:500,y:1266},{x:712,y:1274},{x:748,y:1344}];
    if(f===5)return [{x:398,y:1134},{x:338,y:1064}];
    const q=CW.SITES[f],rise={0:11,1:24,3:50,4:16,6:24,7:26,8:4,9:31,10:16,11:60,12:44};
    return [{x:q.x,y:q.y-rise[f]}];
  }
  function layout(world){
    const width=world.offsetWidth,scale=width/CW.W;
    if(!width)return;
    const view=Math.min(width,world.parentElement.clientWidth),edge=(width-view)/2;
    const inset=world.parentElement.classList.contains('zoomed')?0:edge;
    const nodes=Array.from(world.querySelectorAll('.realm-node'));
    const obstacles=[],placements=[];
    // Keep the anchor fixed. On small sheets the harbor name hangs below its
    // road and the temple name a little above, clear of the camp and valley.
    const camp=world.querySelector('.camp-pin');
    const campX=CW.CAMP.x*scale-inset;
    const campY=(CW.CAMP.y+4)*scale-10;
    const add=(x,y,w,h,cost=10)=>obstacles.push({x,y,w,h,cost});
    add(campX,campY,camp.offsetWidth,camp.offsetHeight);
    nodes.forEach((node,i)=>{
      const f=CW.ORDER[i],n=CW.NODES[i],el=node.querySelector('.atlas-stop');
      const w=el.offsetWidth,h=el.offsetHeight;
      const x=Math.max(w/2+5,Math.min(width-2*inset-w/2-5,n.x*scale-inset));
      let y=n.y*scale;
      if(f===5&&x-w/2<campX+camp.offsetWidth/2+3)y=Math.max(y,campY+(camp.offsetHeight+h)/2+3);
      if(f===9)y=Math.min(y,CW.node(4).y*scale-54);
      if(f===7)y=Math.max(y,CW.NODES[13].y*scale+50);
      if(f===8)y=Math.max(y,CW.NODES[13].y*scale+98);
      add(x,y,w,h);
      const g=el.querySelector('.atlas-guide');
      placements.push({node,g,s:g.offsetWidth,w,h,x,y,offset:x+inset-n.x*scale,rise:y-n.y*scale});
      for(const q of site(f))add(q.x*scale-inset,q.y*scale,Math.max(32,60*scale),Math.max(32,62*scale),3);
    });
    // Guide portraits should leave the approaches, wings and roofs visible too.
    for(const [cx,top,foot,a,b] of CW.GROUNDS){
      add(cx*scale-inset,(top+foot)*.5*scale,(a+b)*scale,(foot-top)*scale,2);
    }
    add(CW.NODES[13].x*scale-inset,CW.NODES[13].y*scale,118,54);
    for(const {node,g,s,w,h,x,y,offset,rise} of placements){
      node.style.marginLeft=offset+'px';
      node.style.marginTop=rise+'px';
      const player=node.querySelector('.map-you');
      const side=x+inset>width/2?-1:1;
      const bound=width-2*inset;
      if(player){
        const d=side*(w/2+26);
        const p=chooseSpot(x,y,38,54,bound,obstacles,[[d,0],[d,25],[d,-30],[0,54],[0,-54],[-d,0],[d,56],[-d,55]]);
        player.style.left=(p.x-x)+'px';player.style.top=(p.y-y)+'px';obstacles.push(p);
      }
      const dy=(s+h)/2-1;
      const dx=side*(w+s)/2;
      const spot=chooseSpot(x,y,s*.85,s*.9,bound,obstacles,[[0,-dy],[side*25,-dy],[-side*22,-dy],[dx,-8],[0,dy],[-dx,0],[dx,22],[dx,-30],[side*42,dy],[dx,dy],[-dx,dy]]);
      g.style.left='calc(50% + '+(spot.x-x)+'px)';g.style.top='calc(50% + '+(spot.y-y)+'px)';
      obstacles.push(spot);
    }
  }
  let observer;
  function attach(world,enabled){
    observer?.disconnect();
    if(!enabled)return;
    // Second hit areas mirror the accessible buttons, without adding keyboard stops.
    world.querySelectorAll('.realm-node').forEach((node,i)=>{
      const f=CW.ORDER[i],button=node.querySelector('.atlas-stop');
      for(const q of site(f)){
        const target=document.createElement('span');target.className='atlas-site';
        target.setAttribute('aria-hidden','true');target.dataset.family=f;
        target.style.cssText='left:'+q.x/CW.W*100+'%;top:'+q.y/CW.H*100+'%';
        target.onclick=()=>button.click();world.append(target);
      }
    });
    const peak=world.querySelector('.atlas-peak');
    if(peak.getAttribute('aria-disabled')==='false'){
      const summit=document.createElement('span');summit.className='atlas-site';
      summit.style.cssText='left:'+CW.NODES[13].x/CW.W*100+'%;top:0.6%';
      summit.onclick=()=>peak.click();world.append(summit);
    }
    layout(world);
    if(root.ResizeObserver){
      observer=new ResizeObserver(()=>layout(world));observer.observe(world);observer.observe(world.parentElement);
    }
  }
  const api={pin,attach,chooseSpot,site};
  root.Atlas=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
