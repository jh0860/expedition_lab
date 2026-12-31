// View state is deliberately independent of game state and saved games.
export function fitBounds(bounds,width,height) {
  const ratio=Math.max(1,width)/Math.max(1,height);
  const w=Math.max(bounds.width,bounds.height*ratio),h=w/ratio;
  return {x:bounds.x+(bounds.width-w)/2,y:bounds.y+(bounds.height-h)/2,width:w,height:h};
}
export function zoomCamera(box,factor,anchor={x:box.x+box.width/2,y:box.y+box.height/2}) {
  return {x:anchor.x-(anchor.x-box.x)/factor,y:anchor.y-(anchor.y-box.y)/factor,width:box.width/factor,height:box.height/factor};
}
export function createBoardView(svg,{getTroop,onNavigate=()=>{},isMobile=()=>typeof window!=="undefined"&&window.matchMedia("(max-width:700px), (pointer:coarse) and (max-width:950px)").matches}) {
  let bounds,base,box,zoom=1,key,dragged=false,suppressUntil=0;
  const scroller=document.getElementById("board-scroll");
  const slider=document.getElementById("zoom-slider");
  const maxZoom=Number(slider.max)/100;
  const rect=()=>svg.getBoundingClientRect();
  const apply=()=>{
    if(!box)return;
    svg.setAttribute('viewBox',`${box.x} ${box.y} ${box.width} ${box.height}`);
  };
  function syncZoom(){
    const percent=Math.round(zoom*100);
    slider.value=percent;
    slider.setAttribute("aria-valuetext",percent+"%");
    document.getElementById('board-zoom').textContent=percent+"%";
    document.getElementById('zoom-in').disabled=zoom>=maxZoom;
    document.getElementById('zoom-out').disabled=zoom<=1;
  }
  function changeZoom(value) {
    if(!box)return;
    const next=Math.max(1,Math.min(maxZoom,value));
    box=zoomCamera(box,next/zoom);zoom=next;apply();syncZoom();onNavigate();
  }
  function fit(){if(!base)return;zoom=1;box={...base};syncZoom();apply();onNavigate();}
  function focusTroop(){
    if(!base)return;
    const p=getTroop();if(!p)return;
    if(zoom<1.8)changeZoom(1.8);
    box={...box,x:p.x-box.width/2,y:p.y-box.height/2};apply();onNavigate();
  }
  slider.oninput=()=>changeZoom(Number(slider.value)/100);
  document.getElementById('zoom-in').onclick=()=>changeZoom(zoom+.25);
  document.getElementById('zoom-out').onclick=()=>changeZoom(zoom-.25);
  document.getElementById('fit-board').onclick=fit;
  document.getElementById('find-troop').onclick=focusTroop;

  // The same native scroll surface covers the board and its margins. Keep
  // only the visible SVG in memory. Rebase far from the origin so a long
  // swipe can continue past any edge without hitting a camera clamp.
  const origin=20000;
  let left=origin,top=origin;
  scroller.scrollLeft=left;scroller.scrollTop=top;
  function pan(dx,dy){
    if(!box||(!dx&&!dy))return;
    const r=rect();
    if(!r.width||!r.height)return;
    box.x+=dx*box.width/r.width;
    box.y+=dy*box.height/r.height;
    onNavigate();apply();
  }
  scroller.addEventListener("scroll",()=>{
    const x=scroller.scrollLeft,y=scroller.scrollTop;
    pan(x-left,y-top);
    left=x;top=y;
    if(Math.abs(left-origin)>15000)scroller.scrollLeft=left=origin;
    if(Math.abs(top-origin)>15000)scroller.scrollTop=top=origin;
  },{passive:true});

  // Native touch scrolling cancels the pointer sequence itself. Only a
  // mouse/pen needs drag emulation. A tap still reaches the original target.
  let drag=null;
  svg.addEventListener("pointerdown",event=>{
    if(event.button!==0||!box||event.pointerType==="touch")return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    dragged=false;
  });
  svg.addEventListener("pointermove",event=>{
    if(drag?.id!==event.pointerId)return;
    const dx=drag.x-event.clientX,dy=drag.y-event.clientY;
    if(!dragged&&Math.hypot(dx,dy)<6)return;
    if(!dragged)svg.setPointerCapture(event.pointerId);
    dragged=true;
    svg.classList.add("is-panning");
    drag.x=event.clientX;drag.y=event.clientY;
    event.preventDefault();pan(dx,dy);
  });
  function release(event){
    if(drag?.id!==event.pointerId)return;
    drag=null;svg.classList.remove("is-panning");
    if(dragged)suppressUntil=Date.now()+300;
  }
  for(const type of ["pointerup","pointercancel","lostpointercapture"])svg.addEventListener(type,release);
  svg.addEventListener("pointerleave",event=>{if(!svg.hasPointerCapture(event.pointerId))release(event);});
  svg.addEventListener("click",event=>{
    if(Date.now()<suppressUntil){event.preventDefault();event.stopImmediatePropagation();}
  },true);
  const resize=new ResizeObserver(()=>{
    if(!bounds)return;
    const r=rect(),center={x:box.x+box.width/2,y:box.y+box.height/2};
    base=fitBounds(bounds,r.width,r.height);box=zoomCamera(base,zoom);
    box.x=center.x-box.width/2;box.y=center.y-box.height/2;apply();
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
    syncZoom();apply();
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
