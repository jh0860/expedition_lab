import {ruleset} from "../src/room-version.js";
import {test} from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import {createLocalRoomServer} from "../backend/local.js";
import {projectGame,actionsFor,handleRoom} from "../backend/rooms.js";
import {createGame,legalActions} from "../src/game.js";
import {flowerIndex,isRevealed} from "../src/discovery.js";
import {normalizeServer} from "../src/online-client.js";

test("separate HTTP clients create, join, start, play, reconnect, and cannot double-spend or act out of turn",async(t)=>{
  const server=createLocalRoomServer().listen(0,"127.0.0.1");
  await once(server,"listening");t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.address().port}`;
  const req=async(path,body,token)=>{
    const response=await fetch(base+path+(path.includes("?")?"&":"?")+"ruleset="+ruleset,{method:body===undefined?"GET":"POST",headers:{...(token?{Authorization:`Bearer ${token}`}:{}),...(body!==undefined?{"Content-Type":"application/json"}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
    assert.equal(response.headers.get("access-control-allow-origin"),"*");
    return {status:response.status,...await response.json()};
  };
  const h=await req("/rooms",{capacity:4,name:"Host"});
  assert.equal(h.status,201);assert.match(h.code,/^[A-HJ-NP-Z2-9]{6}$/);
  const room=`/rooms/${h.code}`;
  assert.equal((await req(room)).status,401);
  assert.equal((await req(room+"/start",{},h.token)).status,409);
  const guests=await Promise.all(["B","C","D"].map(name=>req(room+"/join",{name})));
  assert.deepEqual(guests.map(p=>p.status),[200,200,200]);
  assert.equal(new Set(guests.map(p=>p.seat)).size,3);
  assert.equal((await req(room+"/join",{})).status,409);
  assert.equal((await req(room+"/start",{},guests[0].token)).status,403);
  let start=await req(room+"/start",{},h.token);assert.equal(start.status,200);
  assert.equal(start.roster.length,4);
  assert.ok(start.state.setup);assert.equal(start.state.players[0].hand.length,0);
  const clients=[h,...guests].sort((a,b)=>a.seat-b.seat);
  const read=seat=>req(room,undefined,clients[seat].token);
  const winner=start.state.active,otherSeat=(winner+1)%4;
  assert.equal((await req(room+"/action",{revision:start.revision,action:{type:"choosePlacement",order:"last"}},clients[otherSeat].token)).status,403);
  let view=await read(winner);
  const nextAction=async(action)=>{
    const actor=view.state.active;
    const result=await req(room+"/action",{revision:view.revision,action},clients[actor].token);
    assert.equal(result.status,200);
    view=await read(result.state.active);
    return result;
  };
  await nextAction({type:"choosePlacement",order:"last"});
  const first=view.state.active;assert.notEqual(first,winner);
  const reveal=view.actions[0],firstResult=await nextAction(reveal);
  const observer=await read(winner);
  assert.equal(observer.state.board.tiles[reveal.tile].type,firstResult.state.board.tiles[reveal.tile].type);
  assert.equal(observer.state.revealedFlowers.length,2);
  await nextAction(view.actions[0]);
  assert.equal(view.state.revealedFlowers.length,3);
  while(view.state.setup)await nextAction(view.actions[0]);
  assert.equal(view.state.active,winner);
  const hutRing=["1,0","0,1","-1,1","-1,0","0,-1","1,-1"];
  const startHut=hutRing.indexOf(view.state.players[winner].base);
  const expectedTurns=[...hutRing.slice(startHut),...hutRing.slice(0,startHut)].map(hut=>view.state.players.findIndex(p=>p.base===hut)).filter(i=>i>=0);
  assert.deepEqual(view.state.turnOrder,expectedTurns);
  assert.equal(new Set(view.state.players.map(p=>p.base)).size,4);
  const active=view.state.active;
  assert.equal(view.state.players[active].hand.length,5);
  assert.ok(view.state.players[active].hand.every(Boolean));
  assert.ok(view.state.players[otherSeat].hand.every(x=>x===null));
  assert.ok(!("rng" in view.state));assert.ok(!("seed" in view.state.config));
  const g=await read(otherSeat);
  assert.ok(g.state.players[otherSeat].hand.every(Boolean));assert.ok(g.state.players[active].hand.every(x=>x===null));assert.deepEqual(g.actions,[]);
  assert.equal((await req(room+"/action",{revision:g.revision,action:{type:"end"}},clients[otherSeat].token)).status,403);
  assert.equal((await req(room+"/action",{revision:view.revision,action:{type:"buy",index:99}},clients[active].token)).status,400);
  const play=view.actions.find(a=>a.type==="play");assert.ok(play);
  const attempts=await Promise.all([1,2].map(()=>req(room+"/action",{revision:view.revision,action:play},clients[active].token)));
  assert.deepEqual(attempts.map(x=>x.status).sort(),[200,409]);
  const updated=attempts.find(x=>x.status===200);
  assert.equal(updated.state.players[active].hand.length,4);
  const secondPlay=updated.actions.find(a=>a.type==="play");
  const second=await req(room+"/action",{revision:updated.revision,action:secondPlay},clients[active].token);
  const end=await req(room+"/action",{revision:second.revision,action:{type:"end"}},clients[active].token);
  // No polls from the spectator between the first play and the turn boundary.
  const reconnected=await read(otherSeat);
  const previous=reconnected.state.tableHistory.at(-1);
  assert.equal(previous.seat,active);
  assert.equal(previous.closed,true);
  assert.deepEqual(previous.events.map(e=>e.card),[
    view.state.players[active].hand[play.index],updated.state.players[active].hand[secondPlay.index],undefined]);
  assert.ok(reconnected.state.players[active].hand.every(id=>id===null));
  assert.equal(end.state.active,view.state.turnOrder[1]);assert.deepEqual(end.actions,[]);
  const next=await read(end.state.active);
  assert.ok(next.actions.some(a=>a.type==="end"));
  const unchanged=await req(room+`?since=${next.revision}`,undefined,clients[end.state.active].token);
  assert.equal(unchanged.unchanged,true);assert.equal(unchanged.state,undefined);
  assert.equal((await read(end.state.active)).revision,next.revision);
  const newRoom=await req("/rooms",{capacity:2});assert.notEqual(newRoom.code,h.code);
  assert.equal((await req(`/rooms/${newRoom.code}`,undefined,h.token)).status,401);
});

test("redaction preserves 19 flower outlines and public counts, but hides all uncharted terrain, hidden draws and private player actions",()=>{
  const game=createGame({players:4,seed:199});
  const hidden=Object.keys(game.board.tiles).filter(id=>!isRevealed(game,id));
  const view=projectGame(game,1);
  assert.equal(flowerIndex(view.board).flowers.length,19);
  assert.ok(hidden.every(id=>["uncharted","uncharted-center"].includes(view.board.tiles[id].type)));
  assert.ok(hidden.every(id=>!isRevealed(view,id)));
  assert.deepEqual(view.players[1].deck,[...game.players[1].deck].sort());
  assert.ok(view.market.deck.every(x=>x===null));
  for(const [type,pile] of Object.entries(view.resourceDecks)) {
    assert.equal(pile.length,game.resourceDecks[type].length);assert.ok(pile.every(x=>x===null));
  }
  const tile=Object.values(game.board.tiles).find(t=>t.type==="forage");
  game.harvestChoice={tile:tile.id,cards:game.resourceDecks.forage.splice(-2)};
  assert.deepEqual(projectGame(game,0).harvestChoice,game.harvestChoice);
  assert.equal(projectGame(game,1).harvestChoice,null);
  assert.equal(projectGame(game,1).resourceDecks.forage.length,game.resourceDecks.forage.length+2);
  // No hidden adjacency edges (including where two uncharted terrain types meet).
  for(const v of Object.values(view.board.vertices))for(const to of v.neighbors)assert.ok(v.tiles.filter(id=>view.board.vertices[to].tiles.includes(id)).every(id=>isRevealed(game,id)));
});

test("deck-conversion indices use sorted inventory, then map to the actual server card",async()=>{
  const game=createGame({players:2});game.turn.movement=1;
  game.players[0].deck=["wander","barter","strike"];
  const room={code:"ABC234",ruleset,capacity:2,seats:[{name:"A",token:"a".repeat(64)},{name:"B",token:"b".repeat(64)}],revision:5,updated:Date.now(),game};
  const storage={get:async k=>k==="room"?room:undefined,put:async(k,v)=>{if(k==="room")Object.assign(room,v);},delete:async()=>{}};
  const action=actionsFor(game,0).find(a=>a.type==="deposit"&&a.zone==="deck"&&a.index===0);
  assert.ok(action);
  const response=await handleRoom(storage,new Request("http://local/ABC234/action",{method:"POST",headers:{Authorization:"Bearer "+"a".repeat(64)},body:JSON.stringify({ruleset,revision:5,action})}),"ABC234","action");
  assert.equal(response.status,200);
  assert.ok(!room.game.players[0].deck.includes("barter"));
  assert.equal(room.game.players[0].bank,1);
});

test("backend URL normalization uses HTTPS except local testing",()=>{
  assert.equal(normalizeServer("https://example.workers.dev/"),"https://example.workers.dev");
  assert.equal(normalizeServer("http://127.0.0.1:8787"),"http://127.0.0.1:8787");
  for(const url of ["http://example.com","https://example.com/path","https://user:pass@example.com","javascript:alert(1)"])assert.throws(()=>normalizeServer(url));
});
