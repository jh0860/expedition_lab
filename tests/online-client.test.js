import {ruleset} from "../src/room-version.js";
import test from "node:test";
import assert from "node:assert/strict";
import {setupOnline,pollDelay} from "../src/online-client.js";
import {defaultRoomServer} from "../src/multiplayer-config.js";
import {createLocalRoomService} from "../backend/local.js";

function harness(t,{url="https://example.com/expedition_lab/",fetcher,storageUnavailable=false,disk=new Map(),onGame=()=>{}}={}){
  const old={local:Object.getOwnPropertyDescriptor(globalThis,"localStorage"),document:globalThis.document,location:globalThis.location,fetch:globalThis.fetch,sessionStorage:Object.getOwnPropertyDescriptor(globalThis,"sessionStorage"),setInterval:globalThis.setInterval};
  const nodes=new Map(),stored=new Map(),events={};let tick;
  function node(id){
    if(!nodes.has(id))nodes.set(id,{value:id==="online-capacity"?"2":"",dataset:{},events:{},open:false,showModal(){this.open=true;},close(){this.open=false;},addEventListener(type,fn){this.events[type]=fn;},append(...children){this.children.push(...children);},replaceChildren(...children){this.children=children;}});
    return nodes.get(id);
  }
  globalThis.document={hidden:false,getElementById:node,createElement:()=>({dataset:{},append(...children){this.children=children;}}),addEventListener(type,fn){events[type]=fn;}};
  globalThis.location={href:url};
  globalThis.fetch=fetcher||old.fetch;
  Object.defineProperty(globalThis,"sessionStorage",{configurable:true,value:{getItem:k=>{if(storageUnavailable)throw Error("Storage unavailable");return stored.get(k)||null;},setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)}});
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    get length(){return disk.size;},key:i=>[...disk.keys()][i],
    getItem:k=>disk.get(k)||null,setItem:(k,v)=>{if(storageUnavailable)throw Error("Blocked");disk.set(k,v);},removeItem:k=>disk.delete(k)
  }});
  globalThis.setInterval=fn=>{tick=fn;return 0;};
  t.after(()=>{
    globalThis.document=old.document;globalThis.location=old.location;globalThis.fetch=old.fetch;globalThis.setInterval=old.setInterval;
    if(old.local)Object.defineProperty(globalThis,"localStorage",old.local);else delete globalThis.localStorage;
    if(old.sessionStorage)Object.defineProperty(globalThis,"sessionStorage",old.sessionStorage);else delete globalThis.sessionStorage;
  });
  const client=setupOnline({onGame,onLeave(){}});
  return {node,client,disk,stored,tick,events};
}

test("join with only a room code reports the missing server next to the join button",async t=>{
  const h=harness(t,{fetcher:()=>{throw Error("Should not fetch");}});
  h.node("online-server").value="";
  h.node("online-code").value="ABC234";
  await h.node("online-join").onclick();
  assert.match(h.node("online-connect-status").textContent,/server URL from your host/);
  assert.equal(h.node("online-connect-status").dataset.kind,"error");
  assert.equal(h.node("online-join").disabled,false);
});
test("invitation fills the endpoint and code, and joins a real two-seat local room even with storage unavailable",async t=>{
  const service=createLocalRoomService();
  const host=await service(new Request("http://localhost/rooms",{method:"POST",body:JSON.stringify({capacity:2,name:"Laptop",ruleset})})).then(r=>r.json());
  const invite="https://example.com/expedition_lab/?server="+encodeURIComponent("https://example.workers.dev")+"&room="+host.code;
  const h=harness(t,{url:invite,storageUnavailable:true,fetcher:(url,options)=>service(new Request(url,options))});
  await Promise.resolve();
  assert.equal(h.node("online-room").open,true);
  assert.equal(h.node("online-server").value,"https://example.workers.dev");
  assert.equal(h.node("online-code").value,host.code);
  h.node("online-name").value="Phone";
  await h.node("online-join").onclick();
  assert.equal(h.node("online-lobby").hidden,false);
  assert.match(h.node("online-message").textContent,/2\/2 joined/);
  const snapshot=await service(new Request("http://localhost/rooms/"+host.code+"?ruleset="+ruleset,{headers:{Authorization:"Bearer "+host.token}})).then(r=>r.json());
  assert.equal(snapshot.roster[1].name,"Phone");
});
test("network failure or unsupported endpoint leaves an actionable error, and Enter submits the room code",async t=>{
  let called=0;
  const h=harness(t,{fetcher:async()=>{called++;throw TypeError("Failed to fetch");}});
  h.node("online-server").value="https://example.workers.dev";
  h.node("online-code").value="abc234";
  let prevented=false;
  h.node("online-code").events.keydown({key:"Enter",preventDefault(){prevented=true;}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(prevented,true);assert.equal(called,1);
  assert.match(h.node("online-connect-status").textContent,/Could not connect/);
  assert.equal(h.node("online-join").disabled,false);
});

test("the published default server lets a fresh guest join with only the room code",async t=>{
  const service=createLocalRoomService();
  const host=await service(new Request("http://localhost/rooms",{method:"POST",body:JSON.stringify({capacity:2,name:"Laptop",ruleset})})).then(r=>r.json());
  let requested;
  const h=harness(t,{fetcher:(url,options)=>{requested=url;return service(new Request(url,options));}});
  assert.equal(defaultRoomServer,"https://expedition-lab-rooms.jh0860.workers.dev");
  assert.equal(h.node("online-server").value,defaultRoomServer);
  h.node("online-code").value=host.code;
  await h.node("online-join").onclick();
  assert.equal(requested,defaultRoomServer+"/rooms/"+host.code+"/join");
  assert.equal(h.node("online-lobby").hidden,false);
  assert.match(h.node("online-message").textContent,/2\/2 joined/);
});

test("idle tabs back off, fully suspend, then wake without extending polling through unchanged responses",async t=>{
  let now=1700000000000;
  t.mock.method(Date,"now",()=>now);
  const service=createLocalRoomService(),calls=[];
  const h=harness(t,{fetcher:(url,options)=>{calls.push(url);return service(new Request(url,options));}});
  await h.node("online-create").onclick();
  assert.deepEqual([0,119999,120000,300000,900000].map(pollDelay),[3000,3000,10000,30000,Infinity]);
  const check=async ms=>{now+=ms;await h.tick();};
  await check(2999);assert.equal(calls.length,1);
  await check(1);assert.equal(calls.length,2);
  await check(117000);await check(9999);assert.equal(calls.length,3);
  await check(1);assert.equal(calls.length,4);
  await check(170000);await check(29999);assert.equal(calls.length,5);
  await check(1);assert.equal(calls.length,6);
  await check(570000);await check(3600000);assert.equal(calls.length,6);
  assert.match(h.node("online-message").textContent,/paused/i);
  h.events.pointerdown();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,7);
  document.hidden=true;await check(30000);assert.equal(calls.length,7);
  document.hidden=false;await h.events.visibilitychange();assert.equal(calls.length,8);
  await h.node("online-pause").onclick();await check(30000);
  assert.equal(calls.length,9);assert.equal(h.disk.size,1);assert.equal(h.stored.size,0);
});

test("after Step away a fresh tab can resume without a second join, and host deletion clears saved access",async t=>{
  const service=createLocalRoomService(),calls=[];
  const h=harness(t,{fetcher:(url,options)=>{calls.push(url);return service(new Request(url,options));}});
  await h.node("online-create").onclick();
  const {code,token}=JSON.parse([...h.disk.values()][0]);
  assert.ok(!h.node("online-invite").value.includes(token));
  const guest=await service(new Request(defaultRoomServer+"/rooms/"+code+"/join",{method:"POST",body:JSON.stringify({ruleset})})).then(r=>r.json());
  await h.events.visibilitychange();
  await h.node("online-start").onclick();
  await h.node("online-pause").onclick();
  assert.equal(h.client.seat,null);
  assert.equal(h.stored.size,0);
  // Relaunch with a fresh tab, keeping only this browser's saved records.
  const reopened=setupOnline({onGame(){},onLeave(){}});
  await h.node("online-saved").children[0].children[0].onclick();
  assert.equal(reopened.seat,0);
  assert.ok(!calls.some(url=>url.endsWith("/join")));
  const previous=globalThis.confirm;
  t.after(()=>{if(previous===undefined)delete globalThis.confirm;else globalThis.confirm=previous;});
  globalThis.confirm=()=>false;
  await h.node("online-end").onclick();assert.equal(h.disk.size,1);
  globalThis.confirm=()=>true;
  await h.node("online-end").onclick();assert.equal(h.disk.size,0);
  assert.equal((await service(new Request(defaultRoomServer+"/rooms/"+code+"?ruleset="+ruleset,{headers:{Authorization:"Bearer "+guest.token}}))).status,404);
});
test("version mismatch stops polling and preserves the saved seat",async t=>{
  let now=1700000000000;
  t.mock.method(Date,"now",()=>now);
  const service=createLocalRoomService();let count=0;
  const h=harness(t,{fetcher:(url,options)=>++count===1?service(new Request(url,options)):Response.json({protocol:500})});
  await h.node("online-create").onclick();
  now+=5000;await h.tick();
  assert.match(h.node("online-message").textContent,/Incompatible/);
  now+=5000;await h.tick();assert.equal(count,2);assert.equal(h.disk.size,1);
});

test("a visible client advances a substitute, then stops when its owner reclaims",async t=>{
  let now=1700000000000;
  t.mock.method(Date,"now",()=>now);
  const service=createLocalRoomService(),calls=[],views=[];
  const h=harness(t,{onGame:d=>views.push(d),fetcher:(url,options)=>{
    calls.push(url);return service(new Request(url,options));
  }});
  await h.node("online-create").onclick();
  const code=h.node("online-room-code").textContent;
  const link=defaultRoomServer+"/rooms/"+code;
  const guest=await service(new Request(link+"/join",{method:"POST",body:JSON.stringify({ruleset})})).then(r=>r.json());
  const guestPost=op=>service(new Request(link+"/"+op,{method:"POST",headers:{Authorization:"Bearer "+guest.token},body:JSON.stringify({ruleset})})).then(r=>r.json());
  await h.events.visibilitychange();
  await h.node("online-start").onclick();
  await guestPost("pause");
  now+=3000;await h.tick();
  const prev=globalThis.confirm;
  t.after(()=>{if(prev===undefined)delete globalThis.confirm;else globalThis.confirm=prev;});
  globalThis.confirm=()=>true;
  const guestRow=h.node("online-roster").children[1];
  assert.equal(guestRow.dataset.status,"inactive");
  await guestRow.children[0].onclick();
  assert.ok(views.at(-1).roster[1].bot);
  if(views.at(-1).state.active===0)await h.client.send(views.at(-1).actions.find(a=>a.order==="last"));
  assert.equal(views.at(-1).state.active,1);
  const revision=views.at(-1).revision;
  document.hidden=true;now+=3000;await h.tick();
  assert.equal(views.at(-1).revision,revision);
  document.hidden=false;await h.events.visibilitychange();
  assert.equal(views.at(-1).revision,revision+1);
  const reclaimed=await guestPost("reclaim");
  now+=3000;await h.tick();
  assert.equal(views.at(-1).revision,reclaimed.revision);
  assert.equal(views.at(-1).roster[1].bot,false);
  now+=3000;await h.tick();
  assert.ok(!calls.at(-1).endsWith("/step"));
});
