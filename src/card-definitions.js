// Stable IDs are stored in saves and used by bot strategies. Within each
// source the order is significant for shuffled games with a fixed seed.
export const rarityCopies = {common:3, uncommon:2, rare:1};
export const pileLabels = {forage:"Foraging", guild:"Guild", mine:"Mine", ruins:"Ruins"};
export const sourceLabels = {starter:"Starting deck", ...pileLabels, market:"Marketplace"};

function starter(name, copies, effect) {
  return {name, source:"starter", rarity:"common", copies, value:1, ...effect};
}
function resource(source, name, rarity, value, effect) {
  return {name, source, rarity, copies:rarityCopies[rarity], value, ...effect};
}
function market(name, cost, effect) {
  return {name, source:"market", rarity:"rare", copies:1, cost, value:cost, singleUse:true, ...effect};
}

export const cards = {
  wander: starter("Wander", 6, {movement:1}),
  strike: starter("Strike", 2, {power:1, health:1}),
  barter: starter("Barter", 2, {treasure:1}),

  hike: resource("forage", "Hike", "uncommon", 1, {movement:2}),
  trinket: resource("forage", "Trinket", "uncommon", 7, {treasure:5, destroyOnPlay:true}),
  clearTheWay: resource("forage", "Clear the Way", "common", 1, {
    choice:{energy:{movement:1}, power:{power:1, health:1}},
  }),
  goldPanning: resource("forage", "Gold Panning", "uncommon", 1, {treasure:1, draw:1}),
  bolster: resource("forage", "Bolster", "uncommon", 1, {power:1, health:1, draw:1}),
  momentum: resource("forage", "Momentum", "uncommon", 1, {movement:1, draw:1}),
  toss: resource("forage", "Toss", "common", 1, {destroyHand:true, destroyPlayed:true}),

  recycle: resource("forage", "Recycle", "uncommon", 1, {destroyHand:true, draw:2}),
  mountaineer: resource("forage", "Mountaineer", "common", 1, {movement:1, climb:true, text:"+1 Energy. Cross one blocked Mountain edge this turn for 1 Energy, even beside a Forest."}),
  ropeBridge: resource("forage", "Rope Bridge", "rare", 1, {art:"energy",destroyOnPlay:true,text:"Permanently open a charted blocked Mountain edge to everyone."}),
  camouflage: resource("forage", "Camouflage", "uncommon", 1, {art:"energy",discardHand:true,text:"Discard another card. Cross an adjacent Forest to an empty vertex for free. No fight or loot."}),

  supplyCache: resource("guild", "Supply Cache", "uncommon", 2, {discardHand:true, draw:2}),
  arcanePassage: resource("guild", "Arcane Passage", "common", 2, {teleport:"guild"}),
  // These two names were exchanged. Preserve their original save IDs.
  alchemy: resource("guild", "Transmute", "common", 2, {treasure:2, draw:1, discardHand:true, drawBeforeDiscard:true}),
  sereneFocus: resource("guild", "Serene Focus", "uncommon", 2, {draw:2}),
  transmutate: resource("guild", "Alchemy", "uncommon", 2, {treasure:2, draw:1}),
  empower: resource("guild", "Empower", "uncommon", 2, {power:2, health:2, draw:1}),
  refresh: resource("guild", "Refresh", "uncommon", 2, {movement:2, draw:1}),

  echo: resource("guild", "Echo", "rare", 2, {art:"arcane",text:"Resolve the next card you play this turn twice."}),
  arcaneMomentum: resource("guild", "Arcane Momentum", "uncommon", 2, {draw:1,text:"Draw 1. If you played both a Foraging and a Mine card this turn, gain 2 Energy."}),
  preservation: resource("guild", "Preservation", "uncommon", 2, {art:"arcane",text:"Set aside a card from your hand. Add it to your next hand after drawing."}),
  prophecy: resource("guild", "Prophecy", "uncommon", 2, {art:"arcane",text:"Look at your top 3 cards. Take one and return the rest in any order."}),
  transfiguration: resource("guild", "Transfiguration", "uncommon", 2, {draw:1,discardHand:true,choice:{energy:{movement:2},power:{power:2,health:2}},text:"Discard another card. Choose +2 Energy or +2 Power and +2 Health. Draw 1."}),
  bloodMagic: resource("guild", "Blood Magic", "uncommon", 2, {draw:2,healthCost:2,text:"Lose 2 Health to draw 2. Requires at least 3 current Health."}),
  forbiddenKnowledge: resource("guild", "Forbidden Knowledge", "uncommon", 2, {draw:2,treasureCost:3,text:"Spend 3 carried treasure to draw 2."}),
  royalShipment: resource("guild", "Royal Shipment", "rare", 2, {art:"treasure",text:"Convert up to 5 carried treasure into Standing from anywhere."}),

  wildMight: resource("mine", "Wild Might", "uncommon", 4, {power:2, health:1, speed:1}),
  magicalImbuement: resource("mine", "Magical Imbuement", "uncommon", 4, {movement:2, power:2, health:1, speed:1}),
  preciousCache: resource("mine", "Precious Cache", "uncommon", 5, {treasure:5}),
  gatheringStrength: resource("mine", "Gathering Strength", "uncommon", 4, {art:"power",text:"+1 Power for each other card played this turn."}),
  prospector: resource("mine", "Prospector", "uncommon", 4, {draw:1,art:"treasure",text:"+1 treasure, plus 1 per distinct resource type explored this turn. Draw 1."}),
  gemstone: resource("mine", "Gemstone", "common", 4, {treasure:3,text:"+3 treasure. Gain 2 more if you already carried at least 10."}),
  smelter: resource("mine", "Smelter", "uncommon", 4, {art:"treasure",draw:1,discardHand:true,text:"Discard another card. Gain its Standing value in treasure, up to 4. Draw 1."}),
  sword: resource("mine", "Sword", "uncommon", 0, {slot:"Weapon",power:2}),
  longbow: resource("mine", "Longbow", "rare", 0, {slot:"Weapon",power:1,firstPower:2,text:"Weapon · +1 Power. +2 more Power when attacking first."}),
  plateArmor: resource("mine", "Plate Armor", "rare", 0, {slot:"Armor",health:4,speed:-1}),
  leatherArmor: resource("mine", "Leather Armor", "uncommon", 0, {slot:"Armor",health:1,speed:1}),

  ancientMap: resource("ruins", "Ancient Map", "rare", 10, {art:"energy",text:"Move your troop inside any charted tile. Resolve entry as usual."}),
  philosophersStone: resource("ruins", "Philosopher’s Stone", "rare", 10, {draw:1,art:"treasure",text:"Convert another card in hand to Standing anywhere for free. Draw 1."}),
  crumblingTome: resource("ruins", "Crumbling Tome", "uncommon", 10, {draw:3}),
  relic: resource("ruins", "Relic", "uncommon", 25, {treasure:20, destroyOnPlay:true}),
  ancientBlessing: resource("ruins", "Ancient Blessing", "uncommon", 10, {power:5, health:5, movement:6, speed:3}),

  tectonicShift: market("Tectonic Shift", 5, {art:"arcane",text:"Swap two charted wilderness flowers with markers and troops inside tiles. Vertex troops stay."}),
  timeLord: market("Time Lord", 7, {extraTurn:true}),
  journey: market("Journey", 3, {movement:5}),
  omnipotence: market("Omnipotence", 4, {draw:3}),
  seizeControl: market("Seize Control", 4, {seize:true}),
  banker: market("Banker", 5, {remoteBanking:true}),
  unburden: market("Unburden", 2, {discardAny:true, energyPerDiscard:2}),
  homeSweetHome: market("Home Sweet Home", 3, {returnBase:true, draw:1}),
};

const idsFor = source => Object.keys(cards).filter(id=>cards[id].source===source);
export const stockCopies = id => cards[id].copies;
const expand = ids => ids.flatMap(id=>Array(stockCopies(id)).fill(id));
export const startingDeck = expand(idsFor("starter"));
export const marketDeck = expand(idsFor("market"));
export const resources = Object.fromEntries(Object.keys(pileLabels).map(type=>[type,idsFor(type)]));
export const resourceStock = Object.fromEntries(Object.entries(resources).map(([type,ids])=>[type,expand(ids)]));

export function cardEffect(card,action) {
  return card.choice ? {movement:0, power:0, health:0, ...card, ...card.choice[action.mode]} : card;
}
export const cardEnergy = card => card.movement || card.choice?.energy?.movement || 0;
