import {cards, sourceLabels} from "./card-definitions.js";
import {cardArtType, describeCard} from "./card-rules.js";
import {proposals, possibleMoves} from "./card-proposals.js";

const draftArt = {forage:"energy",guild:"arcane",mine:"treasure",market:"arcane",ruins:"treasure"};
export const sourceName = card => sourceLabels[card.source] +
  (card.alternative ? " or "+sourceLabels[card.alternative] : "");

function entry(id, card, status) {
  const draft=status==="proposed";
  const once=Boolean(card.destroyOnPlay || card.singleUse);
  const rules=draft ? [card.text, ...(once?["Destroy this card after use."]:[])] : describeCard(card);
  const art=draft ? ({Weapon:"power",Armor:"health",Equipment:"power"}[card.slot] || draftArt[card.source]) : cardArtType(card);
  const move=possibleMoves[id];
  const note=move ? (move==="undecided" ? "Placement under review" : "Possible move to "+sourceLabels[move]) : "";
  const kind=card.slot || (once?"Single use":"Reusable");
  const value=card.value ?? card.cost;
  const search=[card.name,sourceName(card),...rules,kind,card.slot?"equipment":"",card.rarity,note,status].join(" ");
  return {id,...card,status,once,art,kind,value,note,rules,search:normalize(search)};
}

function normalize(text) {
  return text.toLowerCase().replace(/['’]/g,"").replace(/[-‐‑]/g," ");
}
export const catalog=[
  ...Object.entries(cards).map(([id,c])=>entry(id,c,"playable")),
  ...Object.entries(proposals).map(([id,c])=>entry(id,c,"proposed")),
];
const byName=(a,b)=>a.name.localeCompare(b.name,"en");
const sorters={
  name:byName,
  cost:(a,b)=>(a.cost??Infinity)-(b.cost??Infinity)||byName(a,b),
  value:(a,b)=>(b.value??-1)-(a.value??-1)||byName(a,b),
  copies:(a,b)=>(b.copies??-1)-(a.copies??-1)||byName(a,b),
};
export function findCards({q="",status="",source="",type="",rarity="",sort=""}={}) {
  const words=normalize(q.trim()).split(/\s+/);
  const results=catalog.filter(card=>
    (!status || card.status===status) &&
    (!source || card.source===source || card.alternative===source) &&
    (!rarity || (card.rarity || "unknown")===rarity) &&
    (!type || (type==="equipment" ? card.slot : card.kind===type)) &&
    words.every(w=>card.search.includes(w))
  );
  if(Object.hasOwn(sorters,sort))results.sort(sorters[sort]);
  return results;
}
