import {resourceRow} from "../src/resource-display.js";
// The authoritative room protocol is runtime-independent so it can be tested in Node.
import {applyTableAction} from "../src/table-history.js";
import {createGame, chooseBot, legalActions, previewCombat} from "../src/game.js";
import {isRevealed, flowerIndex} from "../src/discovery.js";

import {protocol,ruleset} from "../src/room-version.js";
export {protocol};
export const roomCodePattern = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), n=>alphabet[n%alphabet.length]).join("");
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), n=>n.toString(16).padStart(2,"0")).join("");
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const placeholders = a => a.map(()=>null);
const orderedDeck = p => p.deck.map((id,index)=>({id,index})).sort((a,b)=>a.id.localeCompare(b.id)||a.index-b.index);
const maxAge = 7*24*60*60*1000;
const reply = (status, body) => Response.json(body,{status, headers:{"Cache-Control":"no-store"}});
const error = (status,message) => reply(status,{error:message});
const safeName = (name, index) => typeof name === "string" && name.trim() ? name.trim().slice(0,30) : `Player ${index+1}`;
const canonicalAction = (actions, requested) => actions.find(a=>requested && typeof requested==="object" && Object.keys(a).length===Object.keys(requested).length && Object.keys(a).every(k=>a[k]===requested[k]));

// Never send the seed, RNG, hidden terrain, draw order or another player's hand.
// The owner's draw pile is a sorted inventory, not a view of future draws.
export function projectGame(game, seat) {
  const visible = structuredClone(game);
  delete visible.rng; delete visible.config.seed;
  const centers = new Set(flowerIndex(game.board).flowers.map(f=>f.id));
  for(const [id,tile] of Object.entries(visible.board.tiles)) {
    if(!isRevealed(game,id)) tile.type=centers.has(id)?"uncharted-center":"uncharted";
  }
  for(const v of Object.values(visible.board.vertices)) {
    v.neighbors=v.neighbors.filter(to=> {
      const common=v.tiles.filter(id=>game.board.vertices[to].tiles.includes(id));
      return common.length && common.every(id=>isRevealed(game,id));
    });
  }
  visible.players.forEach((p,i)=>{
    delete p.bot; delete p.courierPhase; delete p.courierReplacements;
    if(i===seat) p.deck=orderedDeck(game.players[i]).map(x=>x.id);
    else for(const zone of ["hand","deck","discard"]) p[zone]=placeholders(p[zone]);
  });
  visible.market.deck=placeholders(game.market.deck);
  visible.publicDraft={};
  delete visible.commissions.deck;
  for(const type of Object.keys(visible.resourceDecks)) {
    visible.publicDraft[type]=resourceRow(game,type);
    const pending=game.harvestChoice && game.board.tiles[game.harvestChoice.tile].type===type && seat!==game.active ? game.harvestChoice.cards.length : 0;
    visible.resourceDecks[type]=Array(game.resourceDecks[type].length+pending).fill(null);
  }
  if(seat!==game.active) {
    visible.effectChoice=null;visible.turn.preserved=placeholders(game.turn.preserved||[]);
    visible.harvestChoice=null; visible.handChoice=null; visible.discardChoice=null;
  }
  return visible;
}

export function actionsFor(game,seat) {
  if(seat!==game.active) return [];
  const order=orderedDeck(game.players[seat]);
  return legalActions(game).map(a=>a.type==="deposit" && a.zone==="deck"
    ? {...a,index:order.findIndex(x=>x.index===a.index)} : a);
}
// Keep exact contact times separate from game revision and room expiry.
// An explicit Step away marks the seat inactive immediately.
const inactiveAfter=5*60*1000;
function presence(last,now){
  return last===null || now-last>=inactiveAfter?"inactive":"online";
}
function summary(room,seen,now) {
  return {protocol,ruleset:room.ruleset??1,revision:room.revision,
    roster:room.seats.map((p,seat)=>({name:p.name,seat,bot:!!p.bot,
      status:presence(seen[p.token]===undefined?room.updated:seen[p.token],now)}))};
}
function snapshot(room,seat,seen,now) {
  return {...summary(room,seen,now),code:room.code,seat,capacity:room.capacity,
    started:!!room.game,state:room.game?projectGame(room.game,seat):null,
    actions:room.game&&!room.seats[seat].bot?actionsFor(room.game,seat):[]};
}
async function destroyRoom(storage) {
  if(storage.deleteAlarm)await storage.deleteAlarm();
  if(storage.deleteAll)await storage.deleteAll();
  else {await storage.delete("seen");await storage.delete("room");}
}

// storage.get/put are the Durable Object KV API (SQLite-backed). Calls must be
// serialized by the adapter, so duplicate/reordered actions cannot spend twice.
export async function handleRoom(storage,request,code,operation) {
  const now=Date.now();
  let room=await storage.get("room");
  if(room && now-room.updated>=maxAge) { await destroyRoom(storage); room=null; }
  let body={};
  if(request.method==="POST") {
    try {const raw=await request.text();if(raw.length>8192)return error(413,"Request too large.");body=JSON.parse(raw||"{}");if(!body||typeof body!=="object")throw Error();}
    catch{return error(400,"Invalid request.");}
  }
  const params=new URL(request.url).searchParams;
  // Pre-versioned clients and rooms used the original version 1 rules.
  const clientProtocol=Number(params.get("protocol")??body.protocol??1);
  const clientRules=Number(params.get("ruleset")??body.ruleset??1);
  if(operation!=="end" && operation!=="pause" && operation!=="leave"){
    if(clientProtocol!==protocol||clientRules!==ruleset)
      return error(426,"Game versions differ. Reload the page. If this persists, update both the Worker and GitHub Pages.");
    if(room && (room.ruleset??1)!==ruleset)
      return error(426,"This room uses an older ruleset. Restore the matching release or start a new room.");
  }
  const seen=room?(await storage.get("seen")??{}):{};
  // Give seats without previous contact data the full five-minute grace period.
  const missing=(room?.seats??[]).filter(p=>seen[p.token]===undefined);
  for(const p of missing)seen[p.token]=now;
  const view=i=>snapshot(room,i,seen,now);
  async function touch(key,away=false){
    if(!away && !missing.length && seen[key]===now)return;
    seen[key]=away?null:now;
    await storage.put("seen",seen);
  }
  async function save() {
    room.ruleset??=1;
    room.updated=Date.now(); await storage.put("room",room);
    if(storage.setAlarm) await storage.setAlarm(room.updated+maxAge);
  }
  if(operation==="create" && request.method==="POST") {
    if(room) return error(409,"Room code already exists.");
    if(![2,3,4].includes(body.capacity))return error(400,"Choose 2–4 players.");
    room={code,ruleset,capacity:body.capacity,seats:[{name:safeName(body.name,0),token:token()}],revision:0,game:null};
    await touch(room.seats[0].token);await save();return reply(201,{...view(0),token:room.seats[0].token});
  }
  if(!room)return error(404,"Room not found or expired.");
  if(operation==="join" && request.method==="POST") {
    if(room.game || room.seats.length>=room.capacity)return error(409,"Room is full or has started.");
    const seat=room.seats.length, key=token();
    room.seats.push({name:safeName(body.name,seat),token:key});await touch(key);room.revision++;await save();
    return reply(200,{...view(seat),token:key});
  }
  const key=request.headers.get("Authorization")?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  const seat=key?room.seats.findIndex(p=>p.token===key):-1;
  if(seat<0)return error(401,"Seat not authorized. Resume from the original browser.");
  if(operation==="end" && request.method==="POST"){
    if(seat!==0)return error(403,"Only the host can end this room.");
    await destroyRoom(storage);return reply(200,{left:true});
  }
  if(operation==="pause" && request.method==="POST"){
    await touch(key,true);return reply(200,{left:true});
  }
  await touch(key);
  if(operation==="state" && request.method==="GET") {
    const since=new URL(request.url).searchParams.get("since");
    return reply(200,since!==null && Number(since)===room.revision ? {...summary(room,seen,now),unchanged:true} : view(seat));
  }
  if(request.method!=="POST")return error(405,"Method not supported.");
  if(operation==="start") {
    if(seat!==0)return error(403,"Only the host can start.");
    if(room.game || room.seats.length!==room.capacity)return error(409,"Wait for all seats to join.");
    room.game=createGame({players:room.capacity,seed:seed(),setup:true});room.revision++;await save();return reply(200,view(seat));
  }
  if(operation==="substitute"||operation==="reclaim"||operation==="step"){
    if(!room.game||room.game.winner!==null)return error(409,"No active game.");
    if(operation==="reclaim"){
      // A returning owner can stop the bot even if the last poll was stale.
      if(!room.seats[seat].bot)return reply(200,view(seat));
      room.seats[seat].bot=false;
    }else{
      if(body.revision!==room.revision)return error(409,"The room changed. Check the latest turn.");
      if(room.seats[seat].bot)return error(403,"Reclaim your seat first.");
      if(operation==="substitute"){
        const target=body.seat;
        if(!Number.isInteger(target)||!room.seats[target]||target===seat)return error(400,"Choose another player.");
        if(seat!==0&&target!==0)return error(403,"Only the host can cover another guest.");
        if(room.seats[target].bot||summary(room,seen,now).roster[target].status!=="inactive")
          return error(409,"That player is already covered or recently connected.");
        room.seats[target].bot=true;
      }else{
        if(!room.seats[room.game.active].bot)return error(409,"No bot is taking this turn.");
        // One server-selected move per revision. No timers or background games.
        const action=chooseBot(room.game,"delver");
        room.game=applyTableAction(room.game,action);
      }
    }
    room.revision++;await save();return reply(200,view(seat));
  }
  if(operation==="action") {
    if(room.seats[seat].bot)return error(403,"Reclaim your seat first.");
    if(!room.game)return error(409,"Game has not started.");
    if(seat!==room.game.active)return error(403,"It is not your turn.");
    if(body.revision!==room.revision)return error(409,"The game changed. Refresh and try again.");
    const action=canonicalAction(actionsFor(room.game,seat),body.action);
    if(!action)return error(400,"Illegal action.");
    const actual=action.type==="deposit" && action.zone==="deck"?{...action,index:orderedDeck(room.game.players[seat])[action.index].index}:action;
    const combat=actual.type==="resolveCombat"?previewCombat(room.game):null;
    // The combat RNG is never sent, only the already-resolved playback.
    if(combat)delete combat.rng;
    room.game=applyTableAction(room.game,actual);room.revision++;await save();
    return reply(200,{...view(seat),combat});
  }
  if(operation==="leave" && !room.game) {
    if(seat===0)return error(409,"Use End room to close the lobby.");
    delete seen[key];await storage.put("seen",seen);
    room.seats.splice(seat,1);room.revision++;await save();return reply(200,{left:true});
  }
  return error(404,"Unknown room operation.");
}

// Public router cannot address the internal create operation for existing codes.
export async function route(request, dispatch) {
  const path=new URL(request.url).pathname.replace(/\/$/,"")||"/";
  if(request.method==="OPTIONS")return new Response(null,{status:204});
  if(path==="/" && request.method==="GET")return reply(200,{service:"Expedition Lab rooms",protocol,ruleset});
  if(path==="/rooms" && request.method==="POST") {
    for(let i=0;i<5;i++) {
      const response=await dispatch(newCode(),"create",request.clone());
      if(response.status!==409)return response;
    }
    return error(503,"Could not allocate a room. Try again.");
  }
  const match=path.match(/^\/rooms\/([^/]+)(?:\/(join|start|action|leave|end|pause|substitute|reclaim|step))?$/);
  if(!match || !roomCodePattern.test(match[1]))return error(404,"Room endpoint not found.");
  return dispatch(match[1],match[2]||"state",request);
}
export function cors(response) {
  const headers=new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin","*");
  headers.set("Access-Control-Allow-Methods","GET, POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers","Content-Type, Authorization");
  headers.set("Access-Control-Max-Age","86400");
  return new Response(response.body,{status:response.status,headers});
}
