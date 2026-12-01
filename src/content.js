// Provisional playtest values. Change these before changing engine code.
export const defaults = {
  seed: 42,
  players: 2,
  radius: 2,
  goal: 50,
  movement: 0,
  takeoverCost: 3,
  carry: 20,
};
export const cards = {
  wander: { name: "Wander", movement: 1, value: 1 },
  strike: { name: "Strike", power: 1, health: 1, value: 1 },
  barter: { name: "Barter", treasure: 1, value: 1 },
  hike: { name: "Hike", movement: 2, value: 1 },
  supplyCache: { name: "Supply Cache", discardHand: true, draw: 2, value: 1 },
  wildMight: { name: "Wild Might", power: 2, health: 1, speed: 1, value: 1 },
  trinket: { name: "Trinket", treasure: 5, destroyOnPlay: true, value: 7 },
  arcanePassage: { name: "Arcane Passage", teleport: "guild", value: 2 },
  healer: { name: "Healer", health: 5, value: 2 },
  magicalImbuement: {
    name: "Magical Imbuement",
    movement: 2,
    power: 2,
    health: 2,
    speed: 1,
    value: 2,
  },
  alchemy: { name: "Transmute", treasure: 2, value: 2 },
  preciousCache: { name: "Precious Cache", treasure: 5, value: 10 },
  relic: { name: "Relic", treasure: 20, destroyOnPlay: true, value: 25 },
  ancientBlessing: {
    name: "Ancient Blessing",
    power: 5,
    health: 5,
    movement: 6,
    speed: 3,
    value: 10,
  },
};
export const marketDeck = [
  "timeLord",
  "journey",
  "omnipotence",
  "strikeItRich",
  "seizeControl",
  "banker",
  "unburden",
  "homeSweetHome",
];
Object.assign(cards, {
  unburden: {name:"Unburden",discardAny:true,cost:5,value:5,singleUse:true},
  homeSweetHome: {name:"Home Sweet Home",returnBase:true,draw:1,cost:5,value:5,singleUse:true},
  timeLord: {
    name: "Time Lord",
    extraTurn: true,
    cost: 5,
    value: 5,
    singleUse: true,
  },
  journey: { name: "Journey", movement: 5, cost: 5, value: 5, singleUse: true },
  omnipotence: {
    name: "Omnipotence",
    draw: 3,
    cost: 5,
    value: 5,
    singleUse: true,
  },
  strikeItRich: {
    name: "Strike It Rich",
    treasure: 10,
    cost: 5,
    value: 5,
    singleUse: true,
  },
  seizeControl: {
    name: "Seize Control",
    seize: true,
    cost: 5,
    value: 5,
    singleUse: true,
  },
  banker: {
    name: "Banker",
    remoteBanking: true,
    cost: 5,
    value: 5,
    singleUse: true,
  },
});
Object.assign(cards, {
  toss:{name:"Toss",destroyHand:true,destroyPlayed:true,value: 1,rarity:"common"},
  recycle:{name:"Recycle",destroyHand:true,draw:1,value: 2,rarity:"common"},
  clearTheWay:{name:"Clear the Way",choice:true,value: 1,rarity:"common"},
  goldPanning:{name:"Gold Panning",treasure:1,draw:1,value: 1,rarity:"rare"},
  bolster:{name:"Bolster",power:1,health:1,draw:1,value: 1,rarity:"rare"},
  momentum:{name:"Momentum",movement:1,draw:1,value: 1,rarity:"rare"},
  sereneFocus:{name:"Serene Focus",draw:2,value: 2,rarity:"uncommon"},
  transmutate:{name:"Alchemy",treasure:2,draw:1,value: 2,rarity:"rare"},
  empower:{name:"Empower",power:2,health:2,draw:1,value: 2,rarity:"rare"},
  refresh:{name:"Refresh",movement:2,draw:1,value: 2,rarity:"rare"},
});
for(const id of ["wander","strike","barter","hike","supplyCache","wildMight","healer","alchemy","preciousCache","arcanePassage"]) cards[id].rarity="common";
for(const id of ["trinket","magicalImbuement","ancientBlessing"]) cards[id].rarity="uncommon";
for(const id of ["relic",...marketDeck]) cards[id].rarity="rare";
export const rarityCopies={common:3,uncommon:2,rare:1};
export function cardEffect(card,action) {
  return card.choice ? {...card,movement:action.mode === "energy" ? 1 : 0,power:action.mode === "power" ? 1 : 0,health:action.mode === "power" ? 1 : 0} : card;
}
export const startingDeck = [
  ...Array(5).fill("wander"),
  ...Array(2).fill("strike"),
  ...Array(3).fill("barter"),
];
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
export const resources = {
  forage: ["hike", "supplyCache", "wildMight", "trinket", "clearTheWay", "goldPanning", "bolster", "momentum", "toss"],
  guild: ["arcanePassage", "healer", "magicalImbuement", "alchemy", "sereneFocus", "transmutate", "empower", "refresh", "recycle"],
  mine: ["preciousCache", "relic", "ancientBlessing"],
};

// A resource tile is explored once harvested. Personal harvest history retains
// its serialized `visited` key so existing saves stay compatible.
export function isExplored(state,tileId,player=null) {
  if(!resources[state.board.tiles[tileId]?.type])return false;
  return player===null ? state.players.some(p=>p.visited.includes(tileId)) : Boolean(state.players[player]?.visited.includes(tileId));
}

export const resourceStock=Object.fromEntries(Object.entries(resources).map(([type,ids])=>[type,ids.flatMap(id=>Array(rarityCopies[cards[id].rarity]).fill(id))]));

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
