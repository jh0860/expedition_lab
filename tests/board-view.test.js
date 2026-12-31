import test from 'node:test';
import assert from 'node:assert/strict';
import {fitBounds,zoomCamera} from '../src/responsive-table.js';
const map={x:-12,y:-16,width:24,height:32};
for(const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]])test(`board camera contains every tile at fit on ${width}×${height}`,()=>{
 const view=fitBounds(map,width,height);
 assert.ok(view.x<=map.x && view.y<=map.y);
 assert.ok(view.x+view.width>=map.x+map.width-1e-9 && view.y+view.height>=map.y+map.height-1e-9);
 assert.ok(Math.abs(view.width/view.height-width/height)<1e-9);
});
test('zoom preserves the selected anchor',()=>{
 const view=fitBounds(map,390,600),anchor={x:view.x+view.width*.2,y:view.y+view.height*.7};
 const zoomed=zoomCamera(view,2,anchor);
 assert.ok(Math.abs((anchor.x-zoomed.x)/zoomed.width-.2)<1e-9);
 assert.ok(Math.abs((anchor.y-zoomed.y)/zoomed.height-.7)<1e-9);
 const restored=zoomCamera(zoomed,.5,anchor);
 for(const key of Object.keys(view))assert.ok(Math.abs(restored[key]-view[key])<1e-9);
});
import {createBoardView} from '../src/responsive-table.js';
import {readFileSync} from 'node:fs';
const zoomMax=readFileSync(new URL('../index.html',import.meta.url),'utf8')
 .match(/id="zoom-slider"[^>]*max="(\d+)"/)[1];
function browserHarness(t,{mobile=false,troop={x:0,y:0}}={}){
 const listeners=new Map(),attrs=new Map(),captured=new Set(),controls=new Map(),classes=new Set();
 const svg={getBoundingClientRect:()=>({left:0,top:0,width:390,height:600}),setAttribute:(k,v)=>attrs.set(k,v),addEventListener:(type,fn)=>listeners.set(type,fn),hasPointerCapture:id=>captured.has(id),setPointerCapture:id=>captured.add(id),classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)}};
 controls.set("zoom-slider",{max:zoomMax,setAttribute(){}});
 const oldDoc=globalThis.document,oldResize=globalThis.ResizeObserver;
 globalThis.document={getElementById:id=>{if(!controls.has(id))controls.set(id,{addEventListener:(type,fn)=>listeners.set(type,fn),setAttribute(){}});return controls.get(id);}};
 globalThis.ResizeObserver=class{observe(){}};
 t.after(()=>{globalThis.document=oldDoc;globalThis.ResizeObserver=oldResize;});
 let navigations=0;const view=createBoardView(svg,{getTroop:()=>troop,isMobile:()=>mobile,onNavigate:()=>navigations++});view.setBounds(map);
 const fire=(type,e={})=>listeners.get(type)?.({pointerId:1,pointerType:'touch',button:0,clientX:120,clientY:200,preventDefault(){},...e});
 return {view,svg,attrs,captured,controls,fire,navigations:()=>navigations};
}
test('a touch tap does not capture the pointer away from its destination or block its click',t=>{
 const h=browserHarness(t);h.fire('pointerdown');h.fire('pointerup');let blocked=false;
 h.fire('click',{stopImmediatePropagation(){blocked=true;}});
 assert.equal(h.captured.size,0);assert.equal(blocked,false);assert.equal(h.navigations(),0);
});
test('drag navigation pans the camera and suppresses the trailing move click',t=>{
 const h=browserHarness(t),before=h.attrs.get('viewBox');
 h.fire('pointerdown',{pointerType:'mouse'});h.fire('pointermove',{clientX:170,pointerType:'mouse'});h.fire('pointerup',{clientX:170,pointerType:'mouse'});
 let blocked=false;h.fire('click',{stopImmediatePropagation(){blocked=true;}});
 assert.equal(blocked,true);assert.notEqual(h.attrs.get('viewBox'),before);assert.ok(h.navigations()>0);
});
test('zoom survives a board rerender and Fit map restores every tile',t=>{
 const h=browserHarness(t);h.controls.get('zoom-in').onclick();const zoomed=h.attrs.get('viewBox');
 h.view.setBounds({...map});assert.equal(h.attrs.get('viewBox'),zoomed);
 h.view.fit();assert.equal(h.controls.get('board-zoom').textContent,'100%');
 assert.equal(h.attrs.get('viewBox'),Object.values(fitBounds(map,390,600)).join(' '));
});
test("touch gestures leave scrolling to the browser and do not pinch zoom",t=>{
 const h=browserHarness(t);h.fire("pointerdown",{clientX:100});h.fire("pointerdown",{pointerId:2,clientX:200});
 h.fire("pointermove",{pointerId:2,clientX:250});assert.equal(h.controls.get("board-zoom").textContent,"100%");
 assert.equal(h.captured.size,0);
});

test("native scroll travels freely off every edge, rebases and fits again",t=>{
 const h=browserHarness(t),scroll=h.controls.get("board-scroll"),before=h.attrs.get("viewBox");
 for(const sign of [1,-1]){
  scroll.scrollTop=20000+sign*17000;scroll.scrollLeft=20000+sign*16500;
  h.fire("scroll");
  const [x,y]=h.attrs.get("viewBox").split(" ").map(Number);
  assert.ok(sign*x>500&&sign*y>500);
  assert.equal(scroll.scrollTop,20000);assert.equal(scroll.scrollLeft,20000);
  h.view.fit();assert.equal(h.attrs.get("viewBox"),before);
 }
});

test("zoom bar keeps a panned center and stays in sync with buttons and Find troop",t=>{
 const h=browserHarness(t),slider=h.controls.get("zoom-slider");
 const center=()=>{const [x,y,w,d]=h.attrs.get("viewBox").split(" ").map(Number);return [x+w/2,y+d/2]};
 h.controls.get("board-scroll").scrollTop+=240;h.fire("scroll");const original=center();
 slider.value=250;slider.oninput();assert.equal(h.controls.get("board-zoom").textContent,"250%");
 assert.ok(Math.abs(center()[1]-original[1])<1e-8);
 assert.equal(h.controls.get("zoom-in").disabled,true);
 h.view.fit();assert.equal(slider.value,100);
 h.view.focusTroop();assert.equal(slider.value,180);
 assert.deepEqual(center(),[0,0]);
});

for(const mobile of [false,true])test(`${mobile?'mobile':'desktop'} zoom caps at 250% and can zoom back out`,t=>{
 const h=browserHarness(t,{mobile}),slider=h.controls.get("zoom-slider"),plus=h.controls.get("zoom-in");
 assert.equal(slider.max,"250");
 slider.value=240;slider.oninput();assert.equal(plus.disabled,false);
 plus.onclick();
 assert.equal(plus.disabled,true);assert.equal(slider.value,250);
 const width=()=>Number(h.attrs.get("viewBox").split(" ")[2]);
 assert.ok(Math.abs(width()-fitBounds(map,390,600).width/2.5)<1e-9);
 slider.value=400;slider.oninput();
 assert.equal(h.controls.get("board-zoom").textContent,"250%");
 h.controls.get("zoom-out").onclick();
 assert.equal(slider.value,225);assert.equal(plus.disabled,false);
});

test('mobile begins at 133% centered on the troop, preserves manual navigation, and resets for a new game',t=>{
 const troop={x:3,y:-4},h=browserHarness(t,{mobile:true,troop});
 const numbers=()=>h.attrs.get('viewBox').split(' ').map(Number);
 const [x,y,w,height]=numbers(),fit=fitBounds(map,390,600);
 assert.equal(h.controls.get('board-zoom').textContent,'133%');
 assert.ok(Math.abs(w-fit.width*.75)<1e-9);
 assert.ok(Math.abs(height-fit.height*.75)<1e-9);
 assert.ok(Math.abs(x+w/2-troop.x)<1e-9);
 assert.ok(Math.abs(y+height/2-troop.y)<1e-9);
 h.view.fit();h.view.setBounds({...map});assert.equal(h.controls.get('board-zoom').textContent,'100%');
 troop.x=-3;troop.y=5;h.view.reset();h.view.setBounds({...map});
 const [a,b,c,d]=numbers();assert.equal(h.controls.get('board-zoom').textContent,'133%');
 assert.ok(Math.abs(a+c/2-troop.x)<1e-9);
 assert.ok(Math.abs(b+d/2-troop.y)<1e-9);
});
test('desktop retains the fit-map initial view',t=>{
 const h=browserHarness(t,{troop:{x:3,y:4}});
 assert.equal(h.controls.get('board-zoom').textContent,'100%');
 assert.equal(h.attrs.get('viewBox'),Object.values(fitBounds(map,390,600)).join(' '));
});
