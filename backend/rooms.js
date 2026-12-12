// The authoritative room protocol is runtime-independent so it can be tested in Node.
import {applyTableAction} from "../src/table-history.js";
import {createGame, legalActions, previewCombat} from "../src/game.js";
import {isRevealed, flowerIndex} from "../src/discovery.js";

export const protocol = 1;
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
  for(const type of Object.keys(visible.resourceDecks)) {
    const pending=game.harvestChoice && game.board.tiles[game.harvestChoice.tile].type===type && seat!==game.active ? game.harvestChoice.cards.length : 0;
    visible.resourceDecks[type]=Array(game.resourceDecks[type].length+pending).fill(null);
  }
  if(seat!==game.active) {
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
function snapshot(room,seat) {
  return {protocol,code:room.code,revision:room.revision,seat,capacity:room.capacity,
    roster:room.seats.map((p,i)=>({name:p.name,seat:i})),started:!!room.game,
    state:room.game?projectGame(room.game,seat):null,
    actions:room.game?actionsFor(room.game,seat):[]};
}

// storage.get/put are the Durable Object KV API (SQLite-backed). Calls must be
// serialized by the adapter, so duplicate/reordered actions cannot spend twice.
export async function handleRoom(storage,request,code,operation) {
  let room=await storage.get("room");
  if(room && Date.now()-room.updated>maxAge) { await storage.delete("room"); room=null; }
  let body={};
  if(request.method==="POST") {
    try {const raw=await request.text();if(raw.length>8192)return error(413,"Request too large.");body=JSON.parse(raw||"{}");if(!body||typeof body!=="object")throw Error();}
    catch{return error(400,"Invalid request.");}
  }
  async function save() {
    room.updated=Date.now(); await storage.put("room",room);
    if(storage.setAlarm) await storage.setAlarm(room.updated+maxAge);
  }
  if(operation==="create" && request.method==="POST") {
    if(room) return error(409,"Room code already exists.");
    if(![2,3,4].includes(body.capacity))return error(400,"Choose 2–4 players.");
    room={code,capacity:body.capacity,seats:[{name:safeName(body.name,0),token:token()}],revision:0,game:null};
    await save();return reply(201,{...snapshot(room,0),token:room.seats[0].token});
  }
  if(!room)return error(404,"Room not found or expired.");
  if(operation==="join" && request.method==="POST") {
    if(room.game || room.seats.length>=room.capacity)return error(409,"Room is full or has started.");
    const seat=room.seats.length, key=token();
    room.seats.push({name:safeName(body.name,seat),token:key});room.revision++;await save();
    return reply(200,{...snapshot(room,seat),token:key});
  }
  const key=request.headers.get("Authorization")?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  const seat=key?room.seats.findIndex(p=>p.token===key):-1;
  if(seat<0)return error(401,"Seat not authorized. Rejoin with your original browser tab.");
  if(operation==="state" && request.method==="GET") {
    const since=new URL(request.url).searchParams.get("since");
    return reply(200,since!==null && Number(since)===room.revision ? {protocol,revision:room.revision,unchanged:true} : snapshot(room,seat));
  }
  if(request.method!=="POST")return error(405,"Method not supported.");
  if(operation==="start") {
    if(seat!==0)return error(403,"Only the host can start.");
    if(room.game || room.seats.length!==room.capacity)return error(409,"Wait for all seats to join.");
    room.game=createGame({players:room.capacity,seed:seed(),setup:true});room.revision++;await save();return reply(200,snapshot(room,seat));
  }
  if(operation==="action") {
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
    return reply(200,{...snapshot(room,seat),combat});
  }
  if(operation==="leave" && !room.game) {
    if(seat===0){await storage.delete("room");return reply(200,{left:true});}
    room.seats.splice(seat,1);room.revision++;await save();return reply(200,{left:true});
  }
  return error(404,"Unknown room operation.");
}

// Public router cannot address the internal create operation for existing codes.
export async function route(request, dispatch) {
  const path=new URL(request.url).pathname.replace(/\/$/,"")||"/";
  if(request.method==="OPTIONS")return new Response(null,{status:204});
  if(path==="/" && request.method==="GET")return reply(200,{service:"Expedition Lab rooms",protocol});
  if(path==="/rooms" && request.method==="POST") {
    for(let i=0;i<5;i++) {
      const response=await dispatch(newCode(),"create",request.clone());
      if(response.status!==409)return response;
    }
    return error(503,"Could not allocate a room. Try again.");
  }
  const match=path.match(/^\/rooms\/([^/]+)(?:\/(join|start|action|leave))?$/);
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
