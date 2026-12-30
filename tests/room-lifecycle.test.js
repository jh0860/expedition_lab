import test from "node:test";
import assert from "node:assert/strict";
import {createLocalRoomService} from "../backend/local.js";
import {handleRoom} from "../backend/rooms.js";
import {createGame,chooseBot} from "../src/game.js";
import {applyTableAction} from "../src/table-history.js";
import {protocol,ruleset} from "../src/room-version.js";

async function table(n=2){
  const service=createLocalRoomService();
  const players=[];
  async function call(i,op="",body,params=""){
    const path=op==="create"?"/rooms":"/rooms/"+players[0].code+(op?"/"+op:"");
    if(!body && !params.includes("ruleset="))params+=(params?"&":"?")+"ruleset="+ruleset;
    const req=new Request("http://localhost"+path+params,{method:body?"POST":"GET",
      headers:players[i]?{Authorization:"Bearer "+players[i].token}:{},
      body:body?JSON.stringify({protocol,ruleset,...body}):undefined});
    const r=await service(req);
    return {status:r.status,...await r.json()};
  }
  players.push(await call(-1,"create",{capacity:n}));
  while(players.length<n)players.push(await call(-1,"join",{}));
  return {call,players};
}
test("only the host can end a game, deletion invalidates every seat and invite",async()=>{
  const {call}=await table();
  await call(0,"start",{});
  assert.equal((await call(1,"end",{})).status,403);
  assert.ok((await call(1)).started);
  assert.equal((await call(0,"end",{})).left,true);
  for(const i of [0,1])assert.equal((await call(i)).status,404);
  assert.equal((await call(-1,"join",{})).status,404);
});
test("presence changes on unchanged polls, hidden seats age out and polling never extends expiry",async t=>{
  let now=1700000000000;
  t.mock.method(Date,"now",()=>now);
  const {call,players}=await table();
  const {revision}=await call(0,"start",{});
  for(const [ms,expected] of [[45000,"online"],[105000,"online"],[299999,"online"],[300000,"inactive"]]){
    now=1700000000000+ms;
    const data=await call(0,"",undefined,"?since="+revision);
    assert.ok(data.unchanged);assert.equal(data.roster[1].status,expected);
    assert.equal(data.roster[0].status,"online");
    assert.ok(!JSON.stringify(data).includes(players[1].token));
  }
  assert.equal((await call(1)).roster[1].status,"online");
  now=1700000000000+7*86400000;
  assert.equal((await call(1)).status,404);
});
test("even a quick check-in restarts the full five-minute substitution timer",async t=>{
  let now=1700000000000;
  t.mock.method(Date,"now",()=>now);
  const {call}=await table();
  const {revision}=await call(0,"start",{});
  now+=3000;
  await call(1,"",undefined,"?since="+revision);
  now+=299999;
  assert.equal((await call(0)).roster[1].status,"online");
  assert.equal((await call(0,"substitute",{revision,seat:1})).status,409);
  now++;
  assert.equal((await call(0)).roster[1].status,"inactive");
  assert.equal((await call(0,"substitute",{revision,seat:1})).status,200);
});
test("rules and protocol mismatches reject reads and mutations before the game changes",async()=>{
  const {call}=await table();
  assert.equal((await call(0,"start",{ruleset:999})).status,426);
  assert.equal((await call(0,"start",{protocol:999})).status,426);
  assert.equal((await call(0,"",undefined,"?ruleset=999")).status,426);
  assert.equal((await call(0)).started,false);
  const start=await call(0,"start",{});
  const actor=start.state.active;
  const action=(await call(actor)).actions[0];
  assert.equal((await call(actor,"action",{revision:start.revision,action,ruleset:ruleset-1})).status,426);
  assert.equal((await call(actor)).revision,start.revision);
});
test("a guest cannot assign another guest, and recent contact blocks substitution",async()=>{
  const {call}=await table(3);
  const {revision}=await call(0,"start",{});
  assert.equal((await call(0,"substitute",{revision,seat:1})).status,409);
  await call(1,"pause",{});
  assert.equal((await call(2,"substitute",{revision,seat:1})).status,403);
  await call(1);
  assert.equal((await call(0,"substitute",{revision,seat:1})).status,409);
  assert.equal((await call(0,"step",{revision})).status,409);
});
test("a bot can cover either seat during placement and only one move wins a polling race",async()=>{
  const {call}=await table();
  const start=await call(0,"start",{}),actor=start.state.active,other=1-actor;
  const before=await call(actor);
  await call(actor,"pause",{});
  const cover=await call(other,"substitute",{seat:actor,revision:before.revision});
  assert.equal(cover.status,200);
  const revision=cover.revision;
  assert.deepEqual((await call(actor)).actions,[]);
  assert.equal((await call(actor,"action",{revision,action:before.actions[0]})).status,403);
  const race=await Promise.all([call(other,"step",{revision}),call(other,"step",{revision})]);
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  assert.notEqual((await call(actor)).state.setup.phase,"priority");
  assert.equal((await call(other,"reclaim",{seat:actor})).roster[actor].bot,true);
  const back=await call(actor,"reclaim",{});
  assert.equal(back.roster[actor].bot,false);
  assert.equal((await call(other,"step",{revision:back.revision})).status,409);
});
function fixture(game){
  const code="ABC234";
  const store=new Map([["room",{code,ruleset,revision:0,updated:Date.now(),capacity:2,game,
      seats:[{name:"Host",token:"a".repeat(64)},{name:"Guest",token:"b".repeat(64)}]}]]);
  const storage={get:async k=>structuredClone(store.get(k)),put:async(k,v)=>store.set(k,structuredClone(v))};
  async function call(index,op="state",body){
    const request=new Request("http://localhost/"+code+"?ruleset="+ruleset,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+"ab"[index].repeat(64)},body:body?JSON.stringify(body):undefined});
    const r=await handleRoom(storage,request,code,op);
    return {status:r.status,...await r.json()};
  }
  return {call,store};
}
test("an older saved room is protected when its ruleset differs from the Worker",async()=>{
  const {call,store}=fixture(createGame());
  store.get("room").ruleset=99;
  assert.equal((await call(0)).status,426);
  assert.equal((await call(0,"action",{revision:0,action:{type:"end"}})).status,426);
  assert.equal(store.get("room").revision,0);
});
test("guest may cover an absent host through a pending choice and normal turn without seeing their hand",async()=>{
  let game=createGame();
  game.players[0].hand=["toss","strike","wander","wander","barter"];
  game=applyTableAction(game,{type:"play",index:0});
  assert.ok(game.handChoice);
  const {call,store}=fixture(game);
  await call(0,"pause",{});
  let s=await call(1,"substitute",{seat:0,revision:0});
  assert.equal(s.status,200);
  for(let i=0;i<40&&s.state.active===0;i++){
    assert.equal(s.state.handChoice,null);
    assert.ok(s.state.players[0].hand.every(c=>c===null));
    const expected=chooseBot(store.get("room").game,"delver");
    const next=applyTableAction(store.get("room").game,expected);
    s=await call(1,"step",{revision:s.revision});
    assert.equal(s.status,200);
    assert.deepEqual(store.get("room").game,next);
  }
  assert.equal(s.state.active,1);
  assert.equal((await call(1,"end",{})).status,403);
  assert.equal((await call(0,"reclaim",{})).roster[0].bot,false);
});
