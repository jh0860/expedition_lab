import {resources,hazards} from "./content.js";
import {flowerIndex} from "./discovery.js";

export const commissions = {
  frontier: {name:"Secure the Frontier", goal:"Defeat two guardians in one turn.", points:2},
  relations: {name:"Establish Relations", goal:"Explore a Guild.", points:2},
  royal: {name:"Royal Expedition", goal:"Pioneer a Mine.", points:3},
  supply: {name:"Supply the Encampment", goal:"Convert 10 or more treasure at your hut at once.", points:2},
  pathfinder: {name:"Pathfinder", goal:"Reveal two flowers in one turn.", points:2},
  military: {name:"Military Presence", goal:"Gain a Training Camp.", points:1},
  master: {name:"Master Explorer", goal:"Explore two different resource types in one turn.", points:3},
};
export const newProgress=()=>({victories:0,flowers:0,types:[],claimed:[]});

// Evaluate only at cleanup. A partly completed challenge can still be won
// using the last qualifying location during the current turn.
function possible(s) {
  const tiles=Object.values(s.board.tiles);
  const remaining=s.players.map(p=>new Set(tiles.filter(t=>resources[t.type]&&!p.visited.includes(t.id)).map(t=>t.type)));
  return {
    frontier:tiles.filter(t=>hazards.has(t.type)&&!s.cleared.includes(t.id)).length>=2,
    relations:remaining.some(types=>types.has("guild")),
    royal:tiles.some(t=>t.type==="mine"&&!s.harvested.includes(t.id)),
    supply:s.config.carry>=10,
    pathfinder:s.config.fog && flowerIndex(s.board).flowers.length-s.revealedFlowers.length>=2,
    military:tiles.some(t=>t.type==="training"),
    master:remaining.some(types=>types.size>=2),
  };
}

export function refreshCommissions(s,shuffle) {
  const pool=s.commissions??={offers:[],deck:shuffle(s,Object.keys(commissions)),discard:[]};
  const eligible=possible(s);
  const retained=[];
  for(const id of pool.offers) {
    if(!eligible[id] || s.turn.commission.claimed.includes(id))pool.discard.push(id);
    else retained.push(id);
  }
  pool.offers=retained;
  while(pool.offers.length<2) {
    if(!pool.deck.length) {
      if(!pool.discard.some(id=>eligible[id]))break;
      pool.deck=shuffle(s,pool.discard);
      pool.discard=[];
    }
    const id=pool.deck.pop();
    if(eligible[id])pool.offers.push(id);
    else pool.discard.push(id);
  }
}

export function settleCommissions(before,s,action,say) {
  const progress=s.turn.commission;
  const p=s.players[s.active], prev=before.players[s.active];
  progress.victories+=s.cleared.length-before.cleared.length;
  progress.flowers+=s.revealedFlowers.length-before.revealedFlowers.length;
  // Defer the award until the mandatory resource choice is complete, even at 49 Standing.
  const choice=before.harvestChoice;
  const tile=choice?.tile ?? (p.visited.length>prev.visited.length && !s.harvestChoice ? p.visited.at(-1) : null);
  const type=s.board.tiles[tile]?.type;
  if(type && !progress.types.includes(type))progress.types.push(type);
  const completed={
    frontier:progress.victories>=2,
    pathfinder:progress.flowers>=2,
    relations:type==="guild",
    royal:type==="mine" && (choice ? choice.pioneer : !before.harvested.includes(tile)),
    master:progress.types.length>=2,
    military:p.camp && p.camp!==prev.camp && before.effectChoice?.card!=="tectonicShift",
    supply:action.type==="bank" && prev.treasure>=10 && prev.position==="t:"+prev.base,
  };
  for(const id of s.commissions.offers) {
    if(!completed[id] || progress.claimed.includes(id))continue;
    progress.claimed.push(id);
    const {points,name}=commissions[id];
    p.bank+=points;
    say(`fulfilled ${name} (+${points} Standing).`);
  }
}

export function commissionAwards(before,after) {
  if(before.active!==after.active || !before.turn.commission)return [];
  return after.turn.commission.claimed.filter(id=>!before.turn.commission.claimed.includes(id)).map(id=>commissions[id]);
}

export function loadCommissions(s,shuffle) {
  s.turn.commission??=newProgress();
  if(!s.commissions)refreshCommissions(s,shuffle);
  const {offers,deck,discard}=s.commissions;
  const {claimed,types,flowers,victories}=s.turn.commission;
  const distinct=a=>Array.isArray(a)&&a.every(id=>typeof id==="string")&&new Set(a).size===a.length;
  if(![offers,deck,discard,claimed,types].every(distinct) || offers.length>2 ||
     claimed.some(id=>!offers.includes(id)) || types.some(t=>!Object.hasOwn(resources,t)) ||
     ![flowers,victories].every(x=>Number.isInteger(x)&&x>=0) ||
     !distinct([...offers,...deck,...discard]) || offers.length+deck.length+discard.length!==Object.keys(commissions).length ||
     [...offers,...deck,...discard].some(id=>!Object.hasOwn(commissions,id)))
    throw Error("Invalid Crown Commissions in save.");
}
