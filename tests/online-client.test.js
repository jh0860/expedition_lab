import test from "node:test";
import assert from "node:assert/strict";
import {setupOnline} from "../src/online-client.js";
import {defaultRoomServer} from "../src/multiplayer-config.js";
import {createLocalRoomService} from "../backend/local.js";

function harness(t,{url="https://example.com/expedition_lab/",fetcher,storageUnavailable=false}={}){
  const old={document:globalThis.document,location:globalThis.location,fetch:globalThis.fetch,sessionStorage:Object.getOwnPropertyDescriptor(globalThis,"sessionStorage"),setInterval:globalThis.setInterval};
  const nodes=new Map(),stored=new Map();
  function node(id){
    if(!nodes.has(id))nodes.set(id,{value:id==="online-capacity"?"2":"",dataset:{},events:{},open:false,showModal(){this.open=true;},close(){this.open=false;},addEventListener(type,fn){this.events[type]=fn;},replaceChildren(...children){this.children=children;}});
    return nodes.get(id);
  }
  globalThis.document={hidden:false,getElementById:node,createElement:()=>({}),addEventListener(){}};
  globalThis.location={href:url};
  globalThis.fetch=fetcher||old.fetch;
  Object.defineProperty(globalThis,"sessionStorage",{configurable:true,value:{getItem:k=>{if(storageUnavailable)throw Error("Storage unavailable");return stored.get(k)||null;},setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)}});
  globalThis.setInterval=()=>0;
  t.after(()=>{
    globalThis.document=old.document;globalThis.location=old.location;globalThis.fetch=old.fetch;globalThis.setInterval=old.setInterval;
    if(old.sessionStorage)Object.defineProperty(globalThis,"sessionStorage",old.sessionStorage);else delete globalThis.sessionStorage;
  });
  const client=setupOnline({onGame(){},onLeave(){}});
  return {node,client};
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
  const host=await service(new Request("http://localhost/rooms",{method:"POST",body:JSON.stringify({capacity:2,name:"Laptop"})})).then(r=>r.json());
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
  const snapshot=await service(new Request("http://localhost/rooms/"+host.code,{headers:{Authorization:"Bearer "+host.token}})).then(r=>r.json());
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
  const host=await service(new Request("http://localhost/rooms",{method:"POST",body:JSON.stringify({capacity:2,name:"Laptop"})})).then(r=>r.json());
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
