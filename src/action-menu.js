import {isRevealed} from "./discovery.js";
import { cards } from "./content.js";

const terrainNames = { campfire:"Campfire", town:"Encampment hut", forest:"Forest", grassland:"Grassland", dark:"Dark Forest", black:"Black Forest", mountain:"Mountain", forage:"Foraging Site", guild:"Guild", mine:"Mine", training:"Training Camp", recruit:"Recruitment Site", market:"Marketplace" };
export const travelKey = a => a.type === "enter" ? `tile:${a.tile}` : `vertex:${a.to}`;
export function travelDescription(state, action) {
  const p=state.players[state.active];
  if (action.type === "enter") return `Enter ${isRevealed(state,action.tile)?terrainNames[state.board.tiles[action.tile].type]:"Uncharted land"}`;
  const from=p.position.startsWith("t:") ? state.board.tiles[p.position.slice(2)] : state.board.vertices[p.position];
  const to=state.board.vertices[action.to];
  const direction=["East","Southeast","South","Southwest","West","Northwest","North","Northeast"][(Math.round(Math.atan2(to.y-from.y,to.x-from.x)*4/Math.PI)+8)%8];
  return `${action.type === "exit" ? "Exit" : "Move"} ${direction}`;
}
// Presentation-only unavailable choices never enter the legal action API.
export function unavailableActions(state,actions) {
  if(state.winner !== null || state.encounter || state.harvestChoice || state.discardChoice || state.handChoice)return [];
  const p=state.players[state.active], rows=[],known=new Set(actions.map(a=>JSON.stringify(a)));
  const add=(action,reason)=>{if(!known.has(JSON.stringify(action)))rows.push({action,reason});};
  const onTile=p.position.startsWith("t:"),tile=onTile?state.board.tiles[p.position.slice(2)]:null;
  if(tile && ["training","recruit"].includes(tile.type) && state.owners[tile.id] !== state.active) {
    const action=tile.type === "training" ? {type:"claim"} : {type:"recruit",troop:"scout"};
    if(state.owners[tile.id] !== undefined && p.treasure<state.config.takeoverCost)add(action,`Need ${state.config.takeoverCost-p.treasure} more carried treasure`);
  }
  const vertex=onTile?null:state.board.vertices[p.position];
  if(vertex?.tiles.some(id=>state.board.tiles[id].type === "market"))state.market.offers.forEach((id,index)=>{
    if(id && p.treasure<cards[id].cost)add({type:"buy",index},`Need ${cards[id].cost-p.treasure} more carried treasure`);
  });
  if(p.position===`t:${p.base}` || state.turn.remoteBanking) {
    if(!p.treasure)add({type:"bank"},"No carried treasure to convert");
    if(!state.turn.movement)for(const zone of ["hand","discard","deck"])p[zone].forEach((id,index)=>{
      if(cards[id].value>0)add({type:"deposit",...(zone!=="hand"?{zone}:{}),index},"Need 1 Energy");
    });
  }
  if(!state.turn.movement) {
    const occupied=id=>!state.board.vertices[id].tiles.some(t=>state.board.tiles[t].town) && state.players.some((other,i)=>i!==state.active&&other.position===id);
    for(const to of (onTile?tile.vertices:vertex.neighbors))if(!occupied(to))add({type:onTile?"exit":"move",to},"Need 1 Energy");
    if(vertex)for(const id of vertex.tiles)if(isRevealed(state,id) && state.board.tiles[id].type!=="mountain")add({type:"enter",tile:id},"Need 1 Energy");
  }
  return rows;
}
export function renderActionMenu(root, state, actions, {onAction, label}) {
  root.replaceChildren();
  const unavailable=unavailableActions(state,actions);
  const reasons=new Map(unavailable.map(({action,reason})=>[JSON.stringify(action),reason]));
  actions=[...actions,...unavailable.map(row=>row.action)];
  const p=state.players[state.active];
  const addGroup=(title, rows) => {
    if(!rows.length) return;
    const group=document.createElement("section");
    const heading=document.createElement("h3"); heading.textContent=title; group.append(heading);
    for(const {action, text, note, key} of rows) {
      const button=document.createElement("button"); button.className="action-menu-option";
      button.type="button";
      const reason=reasons.get(JSON.stringify(action));
      button.disabled=Boolean(reason);
      if(reason)button.title=reason;
      const name=document.createElement("span"); name.textContent=text;
      const detail=document.createElement("small"); detail.textContent=[note,reason].filter(Boolean).join(" · ");
      button.append(name,detail);
      if(key) button.dataset.travelKey=key;
      if(!reason)button.onclick=()=>onAction(action);
      group.append(button);
    }
    root.append(group);
  };
  const travel=actions.filter(a=>["move","exit","enter"].includes(a.type));
  addGroup("Travel · hover or focus to preview",travel.map(a=>({
    action:a,text:travelDescription(state,a),key:travelKey(a),
    note:a.type === "enter" ? "Tile center · 1 Energy" : `${[...new Set(state.board.vertices[a.to].tiles.map(id=>isRevealed(state,id)?terrainNames[state.board.tiles[id].type]:"Uncharted land"))].join(" / ")} · 1 Energy`,
  })));
  addGroup("At your location",actions.filter(a=>["claim","recruit","buy","bank"].includes(a.type)).map(a=>({action:a,text:label(a),note:a.type === "bank" ? `${p.treasure} treasure becomes Standing` : ""})));
  if (p.position.startsWith("t:") && state.board.tiles[p.position.slice(2)].type === "campfire") {
    const used = p.campfiresUsed.includes(p.position.slice(2));
    const options = actions.filter(a => a.type === "campfireDestroy");
    const seen = new Set();
    addGroup("Campfire · destroy one card", options.flatMap(action => {
      const id = p[action.zone][action.index], key = `${action.zone}:${id}`;
      if (seen.has(key)) return [];
      seen.add(key);
      return [{action, text: `Destroy ${cards[id].name}`, note: `${action.zone === "hand" ? "Hand" : "Discard"} · 1 Energy`}];
    }));
    if (!options.length) {
      const message = document.createElement("p");
      message.className = "action-menu-empty";
      message.textContent = used ? "You already used this Campfire." :
        "Campfire: spend 1 Energy to destroy one card from hand or discard.";
      root.append(message);
    }
  }
  const conversions=new Map();
  for(const action of actions.filter(a=>a.type === "deposit")) {
    const zone=action.zone || "hand", id=p[zone][action.index], key=`${zone}:${id}`;
    if(conversions.has(key)) conversions.get(key).copies++;
    else conversions.set(key,{action,id,zone,copies:1});
  }
  addGroup("Convert a card",[...conversions.values()].sort((a,b)=>a.zone.localeCompare(b.zone)||cards[a.id].name.localeCompare(cards[b.id].name)).map(({action,id,zone,copies})=>({
    action,text:`${cards[id].name} · ${cards[id].value} Standing`,note:`${{hand:"Hand",discard:"Discard",deck:"Draw pile"}[zone]}${copies>1?` · ${copies} copies available`:""} · 1 Energy`,
  })));
  if (!root.children.length) {
    const message=document.createElement("p"); message.className="action-menu-empty";
    message.textContent=state.winner !== null ? "The expedition is complete." : state.encounter ? "Prepare your cards and resolve combat first." : "Play a card for Energy to travel or convert cards.";
    root.append(message);
  }
}
