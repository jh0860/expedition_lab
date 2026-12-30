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
  supplyCache: resource("forage", "Supply Cache", "uncommon", 1, {discardHand:true, draw:2}),
  wildMight: resource("forage", "Wild Might", "uncommon", 1, {power:2, health:1, speed:1}),
  trinket: resource("forage", "Trinket", "uncommon", 7, {treasure:5, destroyOnPlay:true}),
  clearTheWay: resource("forage", "Clear the Way", "common", 1, {
    choice:{energy:{movement:1}, power:{power:1, health:1}},
  }),
  goldPanning: resource("forage", "Gold Panning", "uncommon", 1, {treasure:1, draw:1}),
  bolster: resource("forage", "Bolster", "uncommon", 1, {power:1, health:1, draw:1}),
  momentum: resource("forage", "Momentum", "uncommon", 1, {movement:1, draw:1}),
  toss: resource("forage", "Toss", "common", 1, {destroyHand:true, destroyPlayed:true}),

  arcanePassage: resource("guild", "Arcane Passage", "common", 2, {teleport:"guild"}),
  healer: resource("guild", "Healer", "uncommon", 2, {health:5}),
  magicalImbuement: resource("guild", "Magical Imbuement", "uncommon", 2, {movement:2, power:2, health:1, speed:1}),
  // These two names were exchanged. Preserve their original save IDs.
  alchemy: resource("guild", "Transmute", "common", 2, {treasure:2, draw:1, discardHand:true, drawBeforeDiscard:true}),
  sereneFocus: resource("guild", "Serene Focus", "uncommon", 2, {draw:2}),
  transmutate: resource("guild", "Alchemy", "uncommon", 2, {treasure:2, draw:1}),
  empower: resource("guild", "Empower", "uncommon", 2, {power:2, health:2, draw:1}),
  refresh: resource("guild", "Refresh", "uncommon", 2, {movement:2, draw:1}),
  recycle: resource("guild", "Recycle", "uncommon", 2, {destroyHand:true, draw:2}),

  // The single-design Mine supply temporarily overrides rarity.
  preciousCache: resource("mine", "Precious Cache", "uncommon", 10, {treasure:5, copies:6}),
  relic: resource("ruins", "Relic", "uncommon", 25, {treasure:20, destroyOnPlay:true}),
  ancientBlessing: resource("ruins", "Ancient Blessing", "uncommon", 10, {power:5, health:5, movement:6, speed:3}),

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
