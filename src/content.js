// Provisional playtest values. Change these before changing engine code.
export const defaults = {
  seed: 42,
  players: 2,
  radius: 2,
  goal: 50,
  fog: true,
  movement: 0,
  takeoverCost: 3,
  carry: 20,
};
export {cards, startingDeck, marketDeck, resources, resourceStock, stockCopies,
  cardEffect, rarityCopies} from "./card-definitions.js";
import {resources, resourceStock} from "./card-definitions.js";

export const troops = {
  standard: { power: 1, health: 2, movement: 0, speed: 2 },
  scout: { power: 1, health: 2, movement: 1, speed: 3 },
  fighter: { power: 2, health: 3, movement: 0, speed: 2 },
};
export const guardians = {
  forest: {name:"Forest guardian",power:1,health:3,speed:2,loot:2,energy:1},
  dark: {name:"Dark Forest guardian",power:3,health:6,speed:3,loot:3,energy:1},
  black: {name:"Black Forest guardian",power:6,health:10,speed:4,loot:10,energy:1},
};
export const hazards = new Set(Object.keys(guardians));
// A resource tile is explored once harvested. Personal harvest history retains
// its serialized `visited` key so existing saves stay compatible.
export function isExplored(state,tileId,player=null) {
  if(!resources[state.board.tiles[tileId]?.type])return false;
  return player===null ? state.players.some(p=>p.visited.includes(tileId)) : Boolean(state.players[player]?.visited.includes(tileId));
}

// Site bonuses are independent; troop labels are retained only for compatibility.
export function playerStats(p) {
  return {
    power: 1 + (p.camp ? 1 : 0),
    health: 2 + (p.camp ? 1 : 0),
    movement: p.recruitSite ? 1 : 0,
    speed: 2 + (p.recruitSite ? 1 : 0),
  };
}
// Chance of winning a fight with full effective Health. Speed sets initiative;
// equal Speed is the only case in which the first attack is random.
export function combatOdds(power,health,speed,monster) {
  const strikes=Math.ceil(monster.health/power),hits=Math.ceil(health/monster.power);
  const first=strikes<=hits,second=strikes<hits;
  return speed>monster.speed ? Number(first) : speed<monster.speed ? Number(second) : (Number(first)+Number(second))/2;
}
export function bonusKey(p) {
  return p.recruitSite
    ? p.camp ? "scout+fighter" : "scout"
    : p.camp ? "fighter" : "standard";
}

// Preserve finite pile composition in games begun before the current rebalance.
const legacyCopies={hike:3,supplyCache:3,wildMight:3,trinket:2,clearTheWay:3,goldPanning:1,bolster:1,momentum:1,toss:3,arcanePassage:3,healer:3,magicalImbuement:2,alchemy:3,sereneFocus:2,transmutate:1,empower:1,refresh:1,recycle:3,preciousCache:3,relic:1,ancientBlessing:2};
const oldResources={forage:resources.forage,guild:resources.guild,mine:["preciousCache","relic","ancientBlessing"]};
export const previousResourceStock={forage:resourceStock.forage,guild:resourceStock.guild,mine:oldResources.mine.flatMap(id=>[id,id])};
export const legacyResourceStock=Object.fromEntries(Object.entries(oldResources).map(([type,ids])=>[type,ids.flatMap(id=>Array(legacyCopies[id]).fill(id))]));
