import {commissions} from "./commissions.js";
import {resourceRow,pileLabels} from "./resource-display.js";
import {cards} from "./content.js";
import {cardFace} from "./card-hand.js";


const el=(tag,text,cls)=>{
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
};

function objective(id,state) {
  const {name,points,goal}=commissions[id], progress=state.turn.commission;
  const done=progress.claimed.includes(id);
  const count={frontier:progress.victories,pathfinder:progress.flowers,master:progress.types.length}[id];
  const box=el("span",null,"royal-order"+(done?" fulfilled":""));
  box.append(el("b",done?"✓ P"+(state.active+1):"+"+points),el("strong",name),
    el("span",done?"Claimed · Replaces at turn end":goal+(count!==undefined && count>0?" ("+count+"/2)":"")));
  return box;
}

export function renderPublicTable(state) {
  const $=id=>document.getElementById(id);
  const rows=Object.entries(pileLabels).filter(([type])=>state.resourceDecks[type]).map(([type,label])=>({type,label,ids:resourceRow(state,type)}));
  const offers=state.commissions.offers;
  const equipment=state.players.map(p=>[p.Weapon,p.Armor].filter(Boolean));
  const signature=JSON.stringify([rows,offers,state.active,state.turn.commission,state.resourceTaken,equipment]);
  if($("public-table").dataset.signature===signature)return;
  $("public-table").dataset.signature=signature;
  for(const root of [$("orders"),$("full-orders")])root.replaceChildren(...offers.map(id=>objective(id,state)));
  const worn=$("equipped-items");
  worn.hidden=!equipment.some(row=>row.length);
  worn.replaceChildren(el("h2","Equipped items"));
  const items=el("div",null,"worn-items");
  equipment.forEach((ids,i)=>{
    if(!ids.length)return;
    const seat=el("section"),faces=el("div",null,"resource-faces");
    for(const id of ids){
      const {fragment,type}=cardFace(id),face=el("article",null,"game-card market-card");
      face.dataset.type=type;face.append(fragment);faces.append(face);
    }
    seat.append(el("h3","Player "+(i+1)),faces);items.append(seat);
  });
  worn.append(items);
  $("resource-summary").replaceChildren();
  $("resource-piles").replaceChildren();
  for(const {type,label,ids} of rows) {
    const summary=el("span",null,"resource-line");
    summary.append(el("strong",label),el("span",ids.map(id=>cards[id].name).join(" · ")||"Empty"));
    $("resource-summary").append(summary);
    const group=el("section");
    const pending=state.harvestChoice && state.board.tiles[state.harvestChoice.tile].type===type;
    const total=state.resourceDecks[type].length+(pending?ids.length:0);
    const heading=el("h3",label);
    heading.append(el("small",total+" left"));
    group.append(heading);
    const faces=el("div",null,"resource-faces");
    for(const id of ids) {
      const {fragment,type:style}=cardFace(id);
      const face=el("article",null,"game-card market-card");
      face.dataset.type=style;
      face.append(fragment);
      faces.append(face);
    }
    if(!ids.length)faces.append(el("p","Pile exhausted"));
    group.append(faces);
    $("resource-piles").append(group);
  }
}
