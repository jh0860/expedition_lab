// View state is deliberately independent of game state and saved games.
export function fitBounds(bounds,width,height) {
  const ratio=Math.max(1,width)/Math.max(1,height);
  const w=Math.max(bounds.width,bounds.height*ratio),h=w/ratio;
  return {x:bounds.x+(bounds.width-w)/2,y:bounds.y+(bounds.height-h)/2,width:w,height:h};
}
export function zoomCamera(box,factor,anchor={x:box.x+box.width/2,y:box.y+box.height/2}) {
  return {x:anchor.x-(anchor.x-box.x)/factor,y:anchor.y-(anchor.y-box.y)/factor,width:box.width/factor,height:box.height/factor};
}
export function constrainCamera(box,bounds) {
  // Keep at least a quarter of the map in view, even during a fast touch drag.
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  return {...box,x:clamp(box.x,bounds.x-box.width*.75,bounds.x+bounds.width-box.width*.25),y:clamp(box.y,bounds.y-box.height*.75,bounds.y+bounds.height-box.height*.25)};
}
export function createBoardView(svg,{getTroop,onNavigate=()=>{},isMobile=()=>typeof window!=="undefined"&&window.matchMedia("(max-width:700px), (pointer:coarse) and (max-width:950px)").matches}) {
  let bounds,base,box,zoom=1,key,dragged=false,suppressUntil=0;
  const pointers=new Map();
  const rect=()=>svg.getBoundingClientRect();
  const point=(x,y)=>{const r=rect();return {x:box.x+(x-r.left)*box.width/r.width,y:box.y+(y-r.top)*box.height/r.height};};
  const apply=()=>{
    if(!box)return;
    box=constrainCamera(box,bounds);
    svg.setAttribute('viewBox',`${box.x} ${box.y} ${box.width} ${box.height}`);
    document.getElementById('board-zoom').textContent=`${Math.round(zoom*100)}%`;
    document.getElementById('zoom-in').disabled=zoom>=4;
    document.getElementById('zoom-out').disabled=zoom<=1;
  };
  function changeZoom(factor,anchor) {
    if(!box)return;
    const next=Math.max(1,Math.min(4,zoom*factor));
    box=zoomCamera(box,next/zoom,anchor);zoom=next;apply();
  }
  function fit(){if(!base)return;zoom=1;box={...base};apply();onNavigate();}
  function focusTroop(){
    if(!base)return;
    const p=getTroop();if(!p)return;
    if(zoom<1.8)changeZoom(1.8/zoom);
    box={...box,x:p.x-box.width/2,y:p.y-box.height/2};apply();onNavigate();
  }
  document.getElementById('zoom-in').onclick=()=>changeZoom(1.3);
  document.getElementById('zoom-out').onclick=()=>changeZoom(1/1.3);
  document.getElementById('fit-board').onclick=fit;
  document.getElementById('find-troop').onclick=focusTroop;
  svg.addEventListener('wheel',event=>{
    if(!event.ctrlKey && !event.metaKey)return; // Ordinary wheel scrolling still scrolls the page.
    event.preventDefault();changeZoom(event.deltaY<0?1.15:1/1.15,point(event.clientX,event.clientY));
  },{passive:false});
  svg.addEventListener('pointerdown',event=>{
    if(event.button!==0 || !box)return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY});
    if(pointers.size===1)dragged=false;

  });
  svg.addEventListener('pointermove',event=>{
    const old=pointers.get(event.pointerId);if(!old)return;
    const previous=[...pointers.values()];
    const next={...old,x:event.clientX,y:event.clientY};pointers.set(event.pointerId,next);
    if(pointers.size>1) {
      const current=[...pointers.values()];
      const mid=ps=>({x:(ps[0].x+ps[1].x)/2,y:(ps[0].y+ps[1].y)/2});
      const dist=ps=>Math.hypot(ps[0].x-ps[1].x,ps[0].y-ps[1].y);
      const a=mid(previous),b=mid(current);
      changeZoom(dist(current)/Math.max(1,dist(previous)),point(a.x,a.y));
      const r=rect();box.x-=(b.x-a.x)*box.width/r.width;box.y-=(b.y-a.y)*box.height/r.height;
      dragged=true;
    } else {
      if(!dragged && Math.hypot(next.x-old.startX,next.y-old.startY)<6)return;
      const r=rect();box.x-=(next.x-old.x)*box.width/r.width;box.y-=(next.y-old.y)*box.height/r.height;
      dragged=true;
    }
    if(dragged){if(!svg.hasPointerCapture(event.pointerId))svg.setPointerCapture(event.pointerId);event.preventDefault();suppressUntil=Date.now()+400;svg.classList.add('is-panning');onNavigate();apply();}
  });
  function release(event){
    pointers.delete(event.pointerId);if(!pointers.size)svg.classList.remove('is-panning');
    if(dragged)suppressUntil=Date.now()+400;
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(type,release);
  svg.addEventListener('pointerleave',event=>{if(event.pointerType!=='touch' && !svg.hasPointerCapture(event.pointerId))release(event);});
  svg.addEventListener('click',event=>{
    if(Date.now()<suppressUntil){event.preventDefault();event.stopImmediatePropagation();}
  },true);
  const resize=new ResizeObserver(()=>{
    if(!bounds)return;
    const r=rect(),center={x:box.x+box.width/2,y:box.y+box.height/2};
    base=fitBounds(bounds,r.width,r.height);box=zoomCamera(base,zoom);
    if(zoom>1){box.x=center.x-box.width/2;box.y=center.y-box.height/2;}apply();
  });resize.observe(svg);
  return {setBounds(next){
    const nextKey=JSON.stringify(next);bounds=next;
    const r=rect();base=fitBounds(bounds,r.width,r.height);
    if(nextKey!==key){
      key=nextKey;
      zoom=isMobile()?4/3:1;
      box=zoomCamera(base,zoom);
      if(zoom>1){
        const p=getTroop();
        if(p){box.x=p.x-box.width/2;box.y=p.y-box.height/2;}
      }
    }
    apply();
  },reset(){key=undefined;},fit,focusTroop};
}

export function setupPlayerDrawer(){
  const toggle=document.getElementById('toggle-players'),close=document.getElementById('close-players'),drawer=document.getElementById('player-panel'),shade=document.getElementById('player-shade');
  const compact=window.matchMedia('(max-width: 1100px)');
  function setOpen(open){
    const shown=compact.matches && open;
    document.body.classList.toggle('players-open',shown);
    toggle.setAttribute('aria-expanded',String(shown));shade.hidden=!shown;
    drawer.inert=compact.matches && !shown;
    if(shown){drawer.setAttribute('role','dialog');drawer.setAttribute('aria-modal','true');close.focus({preventScroll:true});}
    else {drawer.removeAttribute('role');drawer.removeAttribute('aria-modal');}
  }
  toggle.onclick=()=>setOpen(!document.body.classList.contains('players-open'));
  close.onclick=()=>{setOpen(false);toggle.focus({preventScroll:true});};shade.onclick=close.onclick;
  document.addEventListener('keydown',event=>{
    if(!document.body.classList.contains('players-open'))return;
    // A game dialog takes priority over the drawer.
    if(document.querySelector('dialog[open]'))return;
    if(event.key==='Escape'){event.preventDefault();close.onclick();}
    if(event.key==='Tab'){
      const focusable=[...drawer.querySelectorAll('button,input,select,summary,a[href]')].filter(el=>!el.hidden && el.getClientRects().length);
      const first=focusable[0],last=focusable.at(-1);
      if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
    }
  });
  compact.addEventListener('change',()=>setOpen(false));setOpen(false);
}
