// Drafts have no game logic. Only the catalog and reference generator import them.
// Suggested prices and Standing values are hypotheses, never playable inventory.
const forage = (name,text) => ({name,text,source:"forage",value:1});
const guild = (name,text) => ({name,text,source:"guild",value:2});
const mine = (name,text) => ({name,text,source:"mine",value:10});
const weapon = (name,text) => ({name,text,source:"mine",slot:"Weapon"});
const armor = (name,text) => ({name,text,source:"mine",slot:"Armor"});
const ruins = (name,text) => ({name,text,source:"ruins"});

export const proposals = {
  mountaineer: forage("Mountaineer", "+1 Energy. Cross one blocked edge involving a Mountain this turn, including a Mountain beside a Forest. Pay the normal travel cost."),
  climbingGear: forage("Climbing Gear", "Enter and exit Mountains as though they were Grassland this turn."),
  ropeBridge: {...forage("Rope Bridge", "Permanently open one blocked Mountain edge to all players."), destroyOnPlay:true},
  quietFootsteps: forage("Quiet Footsteps", "Enter and exit one Forest this turn without fighting its guardian. Pay normal Energy costs and gain no loot."),
  camouflage: forage("Camouflage", "Discard another card. Cross an adjacent Forest to an unoccupied vertex without spending Energy, fighting or gaining loot."),

  echo: guild("Echo", "Resolve the next card you play this turn twice."),
  arcaneMomentum: guild("Arcane Momentum", "Draw 1 card. If you drew at least two other cards this turn, gain 2 Energy."),
  confluence: guild("Confluence", "Draw 3 cards if you played both a Foraging card and a Mine card this turn. Otherwise draw 1."),
  gatheringStorm: guild("Gathering Storm", "Gain 1 Power for each other card played this turn."),
  preservation: guild("Preservation", "Set aside a card from your hand. Add it to your next hand after drawing."),
  prophecy: guild("Prophecy", "Look at your top 3 cards. Put one in your hand and return the others in any order."),
  transfiguration: guild("Transfiguration", "Discard another card. Choose +2 Energy or +2 Power and +2 Health. Draw 1 card."),
  bloodMagic: guild("Blood Magic", "Requires at least 3 Health. Lose 2 Health this turn. Draw 3 cards."),
  forbiddenKnowledge: guild("Forbidden Knowledge", "Spend 3 carried treasure. Draw 3 cards."),
  faustianBargain: guild("Faustian Bargain", "Lose 2 Standing. Draw 4 cards."),
  recklessAmbition: guild("Reckless Ambition", "Draw 3 cards. At turn end, lose 2 Standing unless you completed a Crown Commission this turn."),

  prospector: mine("Prospector", "Gain 1 carried treasure plus 1 per distinct resource type explored this turn. Draw 1 card."),
  gemstone: mine("Gemstone", "Gain 4 carried treasure. Gain 2 more if you already carried at least 10."),
  smelter: mine("Smelter", "Discard another card. Gain its conversion value in carried treasure, up to 4. Draw 1 card."),
  royalShipment: {...guild("Royal Shipment", "Convert up to 5 carried treasure into Standing from anywhere."), alternative:"mine"},
  refinedGold: {...mine("Refined Gold", "Gain 3 carried treasure. You may buy a Marketplace card from anywhere this turn."), alternative:"guild"},

  ironSword: weapon("Iron Sword", "+2 Power"),
  battleaxe: weapon("Battleaxe", "+3 Power, −1 Speed"),
  rapier: weapon("Rapier", "+1 Power, +2 Speed"),
  longbow: weapon("Longbow", "+1 Power. Gain 2 more Power when attacking first."),
  plateArmor: armor("Plate Armor", "+4 Health, −1 Speed"),
  leatherArmor: armor("Leather Armor", "+2 Health, +1 Speed"),
  spikedArmor: armor("Spiked Armor", "+2 Health. Deal 1 damage each time you are struck."),
  enchantedCloak: armor("Enchanted Cloak", "+1 Health. Once per combat, prevent 2 damage."),

  forgottenCrown: {...ruins("Forgotten Crown", "No play effect. Bring it home for conversion."),value:15},
  ancientMap: ruins("Ancient Map", "Reveal up to 3 uncharted flowers. Draw 2 cards."),
  philosophersStone: {...ruins("Philosopher’s Stone", "Convert up to 10 carried treasure from anywhere."),destroyOnPlay:true},
  legendaryArmament: {...ruins("Legendary Armament", "Occupies a normal equipment slot. Combat bonuses undecided."),slot:"Equipment"},
  tectonicShift: {
    source:"market", name:"Tectonic Shift", cost:5, singleUse:true,
    text:"Swap two revealed wilderness flowers without rotating them. Move their markers and troops inside tiles with them. Troops on vertices stay in place.",
  },
};

// Existing designs keep their current source until a move is playtested.
export const possibleMoves = {
  magicalImbuement:"mine", recycle:"forage", wildMight:"mine", supplyCache:"guild", healer:"undecided",
};
