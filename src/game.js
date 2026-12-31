import {canResolve,effectActions,acquire,resolveChoice,chooseEffect} from "./card-choices.js";
import {mountainEdges} from "./traversal.js";
import {newProgress,refreshCommissions,settleCommissions,loadCommissions} from "./commissions.js";
import {isRevealed,initializeDiscovery,revealAtVertex,flowerIndex,isFrontier,siteNames} from "./discovery.js";
import {
  defaults,
  cards,
  playerStats,
  bonusKey,
  hazards,
  guardians,
  resources,
  isExplored,
  resourceStock,
  legacyResourceStock,
  previousResourceStock, cacheStock,
  cardEffect,
  combatOdds,
  startingDeck,
  marketDeck,
} from "./content.js";
import { chooseStrategy, botStrategies, courierPlan, choosePioneer, chooseDiscard, chooseHandTarget } from "./bots.js";
import { combatSequence } from "./combat.js";
import { buildBoard } from "./board.js";
import {startSetup,setupActions,applySetup,chooseSetupBot} from "./setup.js";
export function random(state) {
  state.rng = (Math.imul(state.rng, 1664525) + 1013904223) >>> 0;
  return state.rng / 4294967296;
}
// Preview uses a private RNG copy, so opening/animating combat never rerolls it.
export function previewCombat(state) {
  const p=state.players[state.active], base=playerStats(p), monster=state.encounter;
  const troop={power:base.power+state.turn.power, health:base.health+state.turn.health, speed:base.speed+state.turn.speed};
  const rng={rng:state.rng};
  const first=troop.speed===monster.speed ? random(rng)<.5 : troop.speed>monster.speed;
  if(first)troop.power+=cards[p.Weapon]?.firstPower||0;
  return {...combatSequence(troop,monster,first),troop,rng:rng.rng};
}
function shuffle(state, array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(random(state) * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
function protectedDiscardIndices(state,p) {
  const counts=new Map();
  for(const id of state.turn?.playedCards || []) counts.set(id,(counts.get(id)||0)+1);
  const held=new Set();
  for(let i=p.discard.length-1;i>=0;i--) {const id=p.discard[i];if(counts.get(id)>0){held.add(i);counts.set(id,counts.get(id)-1);}}
  return held;
}
export function playedCardIndices(state) {
  return [...protectedDiscardIndices(state,state.players[state.active])].sort((a,b)=>a-b);
}
function draw(state, p, count = Math.max(0, 5 - p.hand.length)) {
  for (let i = 0; i < count; i++) {
    if (!p.deck.length) {
      const held=p===state.players[state.active] ? protectedDiscardIndices(state,p) : new Set(), eligible=p.discard.filter((_,index)=>!held.has(index));
      p.discard=p.discard.filter((_,index)=>held.has(index));
      p.deck=shuffle(state,eligible);
    }
    if (!p.deck.length) break;
    p.hand.push(p.deck.pop());
  }
}
function begin(state) {
  const p = state.players[state.active];
  state.turn = {
    commission: newProgress(),
    plays:[], preserved:[], echo:0, climbs:0, damage:0, generated:0,
    movement: state.config.movement + playerStats(p).movement,
    power: 0,
    health: 0,
    speed: 0,
    scoutBonus: Boolean(p.recruitSite),
    remoteBanking: false,
    playedCards: [],
    cardEnergy: 0,
    rewardEnergy: 0,
  };
  updateCourierPlans(state);
}
function updateCourierPlans(s) {
  for (const p of s.players) {
    p.troop = bonusKey(p);
    if (p.bot === "courier") p.courierPhase = courierPlan(s, p);
  }
}
export function createGame(options = {}) {
  const config = { ...defaults, ...options };
  if (
    !Number.isInteger(config.players) ||
    config.players < 2 ||
    config.players > 4 ||
    ![1, 2, 3].includes(config.radius) ||
    !Number.isFinite(config.goal) ||
    config.goal <= 0
  )
    throw Error("Use 2–4 players, radius 1, 2 or 3, and a positive goal.");
  const state = {
    config,
    rng: Number(config.seed) >>> 0,
    active: 0,
    round: 1,
    winner: null,
    encounter: null,
    encounterEntry: null,
    cleared: [],
    harvested: [],
    resourceDecks: {},
    resourceTaken: {},
    resourceStockVersion: 4,
    bridges:[], effectChoice:null, repeat:null,
    harvestChoice: null,
    discardChoice: null,
    handChoice: null,
    owners: {},
    log: [],
    players: [],
    destroyed: [],
  };
  state.board = buildBoard(config.radius, () => random(state));
  initializeDiscovery(state);
  const bases = Object.values(state.board.tiles).filter(
    (t) => t.type === "town",
  );
  for (let i = 0; i < config.players; i++) {
    const deck = shuffle(state, [...startingDeck]);
    const p = {
      base: config.setup ? null : bases[i].id,
      position: config.setup ? null : `t:${bases[i].id}`,
      troop: "standard",
      bot: config.bots?.[i] || "courier",
      camp: null,
      recruitSite: null,
      bank: 0,
      treasure: 0,
      deck,
      discard: [],
      hand: [],
      visited: [],
      courierReplacements: [],
      extraTurns: 0,
      courierPhase: "invest",
    };
    if(!config.setup)draw(state, p);
    state.players.push(p);
  }
  if (
    state.players.some(
      (p) => p.bot !== "basic" && !Object.hasOwn(botStrategies, p.bot),
    )
  )
    throw Error("Unknown bot strategy in player configuration.");
  setupMarket(state);
  for (const [type,stock] of Object.entries(resourceStock)) {state.resourceDecks[type]=shuffle(state,[...stock]);state.resourceTaken[type]=[];}
  begin(state);
  if(config.setup)startSetup(state,random);
  refreshCommissions(state,shuffle);
  return state;
}
// Headless playtests use the same setup as human games, completed by bots.
export function createSimulationGame(options={}){
  let state=createGame({...options,setup:true});
  while(state.setup)state=applyAction(state,chooseBot(state));
  return state;
}
export function legalActions(s) {
  if (s.winner !== null) return [];
  if(s.setup)return setupActions(s);
  const p = s.players[s.active],
    actions = [];
  if(s.effectChoice)return effectActions(s);
  if(s.handChoice)return [
    ...p.hand.map((_,index)=>({type:"chooseHandCard",index})),
    ...(cards[s.handChoice.card].destroyPlayed?playedCardIndices(s).map(index=>({type:"choosePlayedCard",index})):[]),
  ];
  if(s.discardChoice)return [...p.hand.map((_,index)=>({type:"discardForEnergy",index})),{type:"finishDiscard"}];
  if (s.harvestChoice) return s.harvestChoice.cards.map((_,index)=>({type:"chooseHarvest",index}));
  if (s.encounter) {
    p.hand.forEach((id, index) => {
      if(!canResolve(s,id))return;
      if (cards[id].choice) for (const mode of Object.keys(cards[id].choice)) actions.push({type:"play",index,mode});
      else if (!cards[id].teleport && !cards[id].seize && !cards[id].returnBase) actions.push({ type: "play", index });
    });
    if(s.encounterEntry)actions.push({type:"flee"});
    actions.push({ type: "resolveCombat" });
    return actions;
  }
  const add = (type, data = {}) => actions.push({ type, ...data });
  const onTile = p.position.startsWith("t:");
  if (onTile) {
    const tile = s.board.tiles[p.position.slice(2)];
    if (s.turn.movement > 0)
      for (const vertex of tile.vertices)
        if (!occupied(s, vertex)) add("exit", { to: vertex });
    if (
      tile.type === "training" &&
      s.owners[tile.id] !== s.active &&
      (s.owners[tile.id] === undefined ||
        p.treasure >= s.config.takeoverCost)
    )
      add("claim");
    if (
      tile.type === "recruit" &&
      s.owners[tile.id] !== s.active &&
      (s.owners[tile.id] === undefined || p.treasure >= s.config.takeoverCost)
    )
      add("recruit", { troop: "scout" });
  } else {
    const v = s.board.vertices[p.position];
    if (s.turn.movement > 0)
      for (const to of v.neighbors) if (!occupied(s, to)) add("move", { to });
    if(s.turn.movement>0&&s.turn.climbs>0)
      for(const {to} of mountainEdges(s,p.position))if(!occupied(s,to))add("move",{to,climb:true});
    if (s.turn.movement > 0)
      for (const id of v.tiles)
        if (isRevealed(s,id) && s.board.tiles[id].type !== "mountain") add("enter", { tile: id });
    if (v.tiles.some((id) => s.board.tiles[id].type === "market"))
      s.market.offers.forEach((id, index) => {
        if (id && p.treasure >= cards[id].cost)
          add("buy", { index });
      });
  }
  if (p.position === `t:${p.base}` || s.turn.remoteBanking) {
    if (p.treasure) add("bank");
    if (s.turn.movement > 0)
      for (const zone of ["hand", "discard", "deck"])
        p[zone].forEach((id, index) => {
          if (cards[id].value > 0)
            add("deposit", { ...(zone !== "hand" ? { zone } : {}), index });
        });
  }
  p.hand.forEach((id, index) => {
      if(!canResolve(s,id))return;
    if (cards[id].teleport) {
      Object.values(s.board.tiles)
        .filter((tile) => isRevealed(s,tile.id) && tile.type === "guild" && isExplored(s,tile.id))
        .forEach((tile) => add("play", { index, tile: tile.id }));
    } else if (cards[id].seize) {
      Object.values(s.board.tiles)
        .filter(
          (tile) =>
            isRevealed(s,tile.id) && ["training", "recruit"].includes(tile.type) &&
            s.owners[tile.id] !== s.active,
        )
        .forEach((tile) => {
          if (tile.type === "recruit") {
            add("play", { index, tile: tile.id, troop: "scout" });
          } else add("play", { index, tile: tile.id });
        });
    } else if (cards[id].choice) for (const mode of Object.keys(cards[id].choice)) add("play",{index,mode});
    else add("play", { index });
  });
  add("end");
  return actions;
}
function setupMarket(s) {
  s.market = {
    deck: shuffle(s, [...marketDeck]),
    offers: [null, null],
    deposited: [],
  };
  restockMarket(s);
}
function restockMarket(s) {
  for (let i = 0; i < 2; i++) {
    if (!s.market.offers[i] && s.market.deck.length)
      s.market.offers[i] = s.market.deck.pop();
  }
}
function ownCamp(s, p, id) {
  const old = s.owners[id];
  if (old !== undefined && old !== s.active) s.players[old].camp = null;
  if (p.camp && p.camp !== id) delete s.owners[p.camp];
  s.owners[id] = s.active;
  p.camp = id;
}
function ownRecruit(s, p, id) {
  const old = s.owners[id];
  if (old !== undefined && old !== s.active) {
    s.players[old].recruitSite = null;
    s.players[old].troop = "standard";
  }
  if (p.recruitSite && p.recruitSite !== id) delete s.owners[p.recruitSite];
  s.owners[id] = s.active;
  p.recruitSite = id;
  if (!s.turn.scoutBonus) {
    s.turn.movement++;
    s.turn.scoutBonus = true;
  }
}
function occupied(s, vertex) {
  return (
    !s.board.vertices[vertex].tiles.some((id) => s.board.tiles[id].town) &&
    s.players.some((p, i) => i !== s.active && p.position === vertex)
  );
}
function spend(s, p, cost) {
  p.treasure -= cost;
}
function rewardSite(s, p, tile, say) {
  if (resources[tile.type] && !isExplored(s,tile.id,s.active)) {
    p.visited.push(tile.id);
    const pioneer=!s.harvested.includes(tile.id);
    if(pioneer)s.harvested.push(tile.id);
    const deck=s.resourceDecks[tile.type];
    if(!deck.length){say(`${tile.type} reward pile is exhausted.`);return;}
    // Preserve automatic Mine gains in old saves.
    const fixedMine=tile.type==="mine" && s.resourceStockVersion===3;
    if(deck.length>=2 && !fixedMine) {
      const options=deck.splice(pioneer ? -3 : -2).reverse();
      s.harvestChoice={tile:tile.id,cards:options,pioneer};
      say(`${pioneer ? "pioneered" : "explored"} a ${tile.type} site. Choose one of ${options.length} cards.`);
    } else {
      const id=deck.pop();
      acquire(s,p,id,say);s.resourceTaken[tile.type].push(id);
      say(`acquired ${cards[id].name}${!deck.length ? " (last card in pile)" : ""}.`);
    }
  }
}
export function applyAction(state, action) {
  if (
    !legalActions(state).some(
      (a) => JSON.stringify(a) === JSON.stringify(action),
    )
  )
    throw Error("Illegal action");
  const s = structuredClone({ ...state, board: null });
  s.board = state.board;
  if(s.setup){
    if(applySetup(s,action)){
      for(const player of s.players)draw(s,player);
      begin(s);
    }
    return s;
  }
  const p = s.players[s.active];
  const say = (text) => {
    s.log.push(`R${s.round} · P${s.active + 1} ${text}`);
    s.log = s.log.slice(-100);
  };
  if(action.type === "chooseHandCard") {
    const pending=s.handChoice,id=p.hand.splice(action.index,1)[0];
    if(pending.kind === "destroy")s.destroyed.push(id);else p.discard.push(id);
    say(`${pending.kind === "destroy" ? "destroyed" : "discarded"} ${cards[id].name} for ${cards[pending.card].name}.`);
    s.handChoice=null;
    if(pending.card==="smelter")gain(Math.min(4,cards[id].value));
    if(pending.card==="camouflage")s.effectChoice={card:pending.card};
    if(pending.draw)draw(s,p,pending.draw);
  }
  if(action.type === "choosePlayedCard") {
    const pending=s.handChoice,id=p.discard.splice(action.index,1)[0];
    s.turn.playedCards.splice(s.turn.playedCards.lastIndexOf(id),1);
    s.destroyed.push(id);s.handChoice=null;
    say(`destroyed played ${cards[id].name} for ${cards[pending.card].name}; its effects remain this turn.`);
  }
  if(action.type === "discardForEnergy") {
    const id=p.hand.splice(action.index,1)[0];p.discard.push(id);
    const amount=cards.unburden.energyPerDiscard;
    s.turn.movement+=amount;s.turn.cardEnergy+=amount;s.discardChoice.discarded++;
    say(`discarded ${cards[id].name} for +${amount} Energy (${cards.unburden.name}).`);
  }
  if(action.type === "finishDiscard")s.discardChoice=null;
  if (action.type === "chooseHarvest") {
    const choice=s.harvestChoice, type=s.board.tiles[choice.tile].type;
    const [id]=choice.cards.splice(action.index,1);
    acquire(s,p,id,say);
    s.resourceDecks[type].push(...choice.cards.reverse());
    s.resourceTaken[type].push(id);
    s.harvestChoice=null;
    say(`chose ${cards[id].name} from the ${type} pile.`);
  }
  if (action.type === "move") {
    if(action.climb)s.turn.climbs--;
    p.position = action.to;
    const found=revealAtVertex(s,action.to);
    if(found.length)say(`charted ${found.length} new flower${found.length===1?"":"s"}: ${found.map(id=>siteNames[s.board.tiles[id].type]).join(", ")}.`);
    s.turn.movement--;
  }
  if (action.type === "exit") {
    p.position = action.to;
    const found=revealAtVertex(s,action.to);
    if(found.length)say(`charted ${found.length} new flower${found.length===1?"":"s"}: ${found.map(id=>siteNames[s.board.tiles[id].type]).join(", ")}.`);
    s.turn.movement--;
  }
  function enter(id,walk=false){
    const tile=s.board.tiles[id],origin=p.position;
    p.position='t:'+id;
    if(walk)s.turn.movement--;
    if(hazards.has(tile.type)&&!s.cleared.includes(id)){
      s.encounterEntry=origin;
      if(!walk)s.mapEncounter=true;
      s.encounter={tile:id,...guardians[tile.type]};
      say('encountered '+s.encounter.name+'.');
    }
    rewardSite(s,p,tile,say);
  }
  if(action.type==="enter")enter(action.tile,true);
  if(action.type === "flee") {
    p.position=s.encounterEntry;
    s.encounter=null;s.encounterEntry=null;delete s.mapEncounter;
    say("fled to the previous position. No Energy refunded.");
  }
  if (action.type === "resolveCombat") {
    const monster = s.encounter;
    const tile = s.board.tiles[monster.tile];
    const fight=previewCombat(s);
    s.rng=fight.rng;
    s.encounter = null;s.encounterEntry=null;delete s.mapEncounter;
    say(fight.first ? "attacked first." : "the monster attacked first.");
    if (fight.won) {
      const damage=fight.troop.health-fight.health.troop;
      s.turn.damage+=damage;
      s.turn.health-=damage;
      s.cleared.push(tile.id);
      p.treasure = Math.min(s.config.carry, p.treasure + monster.loot);
      s.turn.movement += monster.energy || 0;
      s.turn.rewardEnergy += monster.energy || 0;
      say(`defeated ${monster.name}: ${monster.loot} treasure (carry limit applies), +${monster.energy || 0} Energy. Forest stays cleared.`);
    } else {
      p.position = `t:${p.base}`;
      p.treasure = 0;
      say("was defeated and returned to their home hut.");
      return endTurn(s);
    }
  }
  if (action.type === "claim") {
    const id = p.position.slice(2);
    if (s.owners[id] !== undefined) spend(s, p, s.config.takeoverCost);
    ownCamp(s, p, id);
    say("claimed a Training Camp (Fighter: +1 Power/+1 Health).");
  }
  if (action.type === "recruit") {
    if (s.owners[p.position.slice(2)] !== undefined) spend(s, p, s.config.takeoverCost);
    ownRecruit(s, p, p.position.slice(2));
    say(`claimed a Recruitment Site (Scout: +1 Energy/+1 Speed).`);
  }
  if (action.type === "bank") {
    p.bank += p.treasure;
    p.treasure = 0;
    say("converted carried treasure to Standing.");
  }
  if (action.type === "buy") {
    const id = s.market.offers[action.index];
    spend(s, p, cards[id].cost);
    p.discard.push(id);
    s.market.offers[action.index] = null;
    say(`bought ${cards[id].name}; market slot restocks at turn end.`);
  }
  function convert(index,zone,cost){
    const held=zone==="discard"&&protectedDiscardIndices(s,p).has(index);
    const id=p[zone].splice(index,1)[0];
    if(held)s.turn.playedCards.splice(s.turn.playedCards.lastIndexOf(id),1);
    if(p.bot==="courierReplacement"&&!cards[id].singleUse)p.courierReplacements.push(id);
    if(cards[id].singleUse)s.market.deposited.push(id);
    p.bank+=cards[id].value;
    s.turn.movement-=cost;
    shuffle(s,p.deck);
    say("converted "+cards[id].name+" to Standing; shuffled the remaining draw deck.");
  }
  function seize(id){
    if(s.board.tiles[id].type==="training")ownCamp(s,p,id);
    else ownRecruit(s,p,id);
  }
  function gain(n){
    s.turn.generated+=n;
    p.treasure=Math.min(s.config.carry,p.treasure+n);
  }
  function resolve(id,mode,tile){
    const card=cardEffect(cards[id],{mode}),t=s.turn;
    if(card.discardHand||card.destroyHand){
      s.handChoice={card:id,kind:card.destroyHand?"destroy":"discard",draw:card.drawBeforeDiscard?0:card.draw||0};
    }
    if(card.discardAny)s.discardChoice={discarded:0};
    if(card.returnBase){p.position="t:"+p.base;say("returned to their home hut with Home Sweet Home.");}
    if(card.healthCost){t.health-=card.healthCost;t.damage+=card.healthCost;}
    if(card.treasureCost)spend(s,p,card.treasureCost);
    if(card.climb)t.climbs++;
    if(id==="echo")t.echo++;
    const combo=id==="arcaneMomentum"&&["forage","mine"].every(source=>t.plays.some(key=>cards[key].source===source));
    const amount=(card.movement||0)+(combo?2:0);
    t.movement+=amount;t.cardEnergy+=amount;
    t.power+=(card.power||0)+(id==="gatheringStrength"?t.plays.length-1:0);
    t.health+=card.health||0;t.speed+=card.speed||0;
    if(card.extraTurn)p.extraTurns++;
    if(card.treasure)gain(card.treasure+(id==="gemstone"&&p.treasure>=10?2:0));
    if(id==="prospector")gain(1+t.commission.types.length);
    if(card.remoteBanking)t.remoteBanking=true;
    if(id==="prophecy"){
      const start=p.hand.length;
      draw(s,p,3);
      const peek=p.hand.splice(start);
      if(peek.length)s.effectChoice={card:id,peek};
    }
    if(["royalShipment","preservation","philosophersStone","ancientMap","ropeBridge","tectonicShift"].includes(id))
      s.effectChoice={card:id};
    if(card.draw&&id!=="philosophersStone"&&(!s.handChoice||card.drawBeforeDiscard))draw(s,p,card.draw);
    if(card.drawBeforeDiscard&&!p.hand.length)s.handChoice=null;
    if(card.seize||card.teleport){
      if(tile)card.seize?seize(tile):enter(tile);
      else {
        s.effectChoice={card:id};
        if(!effectActions(s).length)s.effectChoice=null;
      }
    }
  }
  if(action.type==="play"){
    const id=p.hand.splice(action.index,1)[0],card=cards[id];
    if(card.singleUse||card.destroyOnPlay){s.destroyed.push(id);say("used and destroyed "+card.name+".");}
    else {p.discard.push(id);s.turn.playedCards.push(id);}
    s.turn.plays.push(id);
    if(s.turn.echo){
      s.repeat={id,mode:action.mode??null,count:s.turn.echo};
      s.turn.echo=0;
    }
    resolve(id,action.mode,action.tile);
  }
  if(action.type==="effect")resolveChoice(s,action,say,{enter,draw,convert,seize});
  if(action.type==="deposit")convert(action.index,action.zone||"hand",1);
  // Copies do not consume another physical card or count as another play.
  // Finish all mandatory choices, including encounters, before repeating.
  while(s.repeat&&!s.handChoice&&!s.discardChoice&&!s.effectChoice&&!s.harvestChoice&&(!s.encounter||s.repeat.id!=="ancientMap")&&p.bank<s.config.goal){
    const {id,mode}=s.repeat;
    if(!--s.repeat.count)s.repeat=null;
    if(canResolve(s,id,false)){
      say("Echo repeats "+cards[id].name+".");
      resolve(id,mode);
    }else say("Echo has no legal repeat of "+cards[id].name+".");
  }
  settleCommissions(state,s,action,say);
  updateCourierPlans(s);
  if (p.bank >= s.config.goal) {
    s.winner = s.active;
    say("earned the Crown’s favor and won the game.");
  }
  if (action.type === "end") return endTurn(s);
  return s;
}
function endTurn(s) {
  const p = s.players[s.active];
  p.discard.push(...p.hand.splice(0));
  s.turn.playedCards=[];
  draw(s, p);
  p.hand.push(...s.turn.preserved);
  restockMarket(s);
  refreshCommissions(s,shuffle);
  if (p.extraTurns > 0) p.extraTurns--;
  else {
    const order=s.turnOrder || s.players.map((_,i)=>i);
    const index=(order.indexOf(s.active)+1)%order.length;
    s.active=order[index];
    if(index===0)s.round++;
  }
  begin(s);
  return s;
}
// Breadth-first routing over legal geometry. Bots use the same action API as humans.
export function chooseBot(s, strategy = s.players[s.active].bot || "courier") {
  if (s.winner !== null) return { type: "end" };
  if(s.setup)return chooseSetupBot(s,legalActions(s));
  if(s.effectChoice)return chooseEffect(s);
  if(s.handChoice)return chooseHandTarget(s,legalActions(s),strategy);
  if(s.discardChoice) return chooseDiscard(s,legalActions(s));
  if (s.harvestChoice) return choosePioneer(s, legalActions(s), strategy);
  return strategy === "basic"
    ? chooseBasicBot(s)
    : chooseStrategy(s, legalActions(s), strategy);
}
function chooseBasicBot(s) {
  const p = s.players[s.active],
    actions = legalActions(s);
  for (const type of ["bank", "deposit", "play"]) {
    const action = actions.find(
      (a) =>
        a.type === type &&
        (type !== "deposit" ||
          cards[p[a.zone || "hand"][a.index]].value >= 3) &&
        (type !== "play" || !cards[p.hand[a.index]].destroyHand || p.hand.some((id,index)=>index!==a.index && ["wander","strike","barter"].includes(id))) &&
        (type !== "play" ||
          !cards[p.hand[a.index]].teleport ||
          p.position !== `t:${a.tile}`),
    );
    if (action) return action;
  }
  if (s.encounter) return { type: "resolveCombat" };
  const valuable = [...p.deck, ...p.hand, ...p.discard].some(
    (id) => cards[id].value >= 3,
  );
  const targets =
    valuable || p.treasure >= 4
      ? [`t:${p.base}`]
      : Object.values(s.board.tiles)
          .filter((t) => isRevealed(s,t.id) && resources[t.type] && s.resourceDecks[t.type].length && !isExplored(s,t.id,s.active))
          .map((t) => `t:${t.id}`);
  if(!valuable && p.treasure<4)targets.push(...Object.keys(s.board.vertices).filter(id=>isFrontier(s,id)));
  if (targets.includes(p.position)) return { type: "end" };
  const queue = [{ at: p.position, first: null }],
    seen = new Set([p.position]);
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    if (targets.includes(node.at)) return node.first || { type: "end" };
    if(!node.at.startsWith("t:") && isFrontier(s,node.at) && node.at!==p.position)continue;
    const tile = node.at.startsWith("t:");
    let next = tile
      ? s.board.tiles[node.at.slice(2)].vertices.map((to) => ({
          at: to,
          action: { type: "exit", to },
        }))
      : [
          ...s.board.vertices[node.at].neighbors.map((to) => ({
            at: to,
            action: { type: "move", to },
          })),
          ...s.board.vertices[node.at].tiles
            .filter((id) => {
              const type = s.board.tiles[id].type;
              if (!isRevealed(s,id) || type === "mountain") return false;
              if (!hazards.has(type) || s.cleared.includes(id)) return true;
              const power = playerStats(p).power + s.turn.power;
              const health = playerStats(p).health + s.turn.health;
              return (
                combatOdds(power,health,playerStats(p).speed+s.turn.speed,guardians[type])>=.5
              );
            })
            .map((id) => ({
              at: `t:${id}`,
              action: { type: "enter", tile: id },
            })),
        ];
    for (const step of next) {
      const first =
        node.first ||
        actions.find((a) => JSON.stringify(a) === JSON.stringify(step.action));
      if (first && !seen.has(step.at)) {
        seen.add(step.at);
        queue.push({ at: step.at, first });
      }
    }
  }
  return { type: "end" };
}

// Old saves can contain the retired consumable in stock, in a player's
// possession, or in historical records. Preserve prior scores and turn effects.
function retireLegacyMarketCard(state) {
  const retired="strikeItRich";
  const remove=list=>list.filter(id=>id!==retired);
  const market=state.market;
  if(market) {
    market.deck=remove(market.deck);
    market.deposited=remove(market.deposited);
    // Preserve slots emptied by a purchase until normal turn cleanup.
    market.offers=market.offers.map(id=>id===retired ? market.deck.pop()??null : id);
  }
  if(state.destroyed)state.destroyed=remove(state.destroyed);
  for(const [seat,p] of state.players.entries()) {
    const held=p.hand.includes(retired);
    if(!held && !p.deck.includes(retired) && !p.discard.includes(retired))continue;
    for(const zone of ["hand","deck","discard"])p[zone]=remove(p[zone]);
    const refund=Math.min(5,Math.max(0,state.config.carry-p.treasure));
    p.treasure+=refund;
    state.log.push(`P${seat+1} received ${refund} carried treasure for a retired Marketplace card (carry limit applies).`);
    if(held) {
      // Only the active player's played cards are protected from reshuffling.
      draw(state,p,1);
      if(seat===state.active && state.handChoice && !p.hand.length &&
         !(state.handChoice.card==="toss" && playedCardIndices(state).length))state.handChoice=null;
    }
  }
  if(Array.isArray(state.tableHistory))for(const turn of state.tableHistory)
    if(Array.isArray(turn?.events))for(const event of turn.events)
      if(event?.card===retired)delete event.card;
}

export function loadGame(save) {
  if (
    ![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22].includes(save?.version) ||
    !save.state?.board ||
    !Array.isArray(save.state?.players) ||
    !save.state?.turn ||
    !save.state?.config
  ) {
    throw Error("Unsupported save.");
  }
  const state = structuredClone(save.state);
  if(save.version<22&&state.resourceStockVersion!==4){
    const migrate=zone=>zone?.map(id=>id==="healer"?"empower":id);
    for(const p of state.players)for(const zone of ["deck","hand","discard","courierReplacements"])
      if(p[zone])p[zone]=migrate(p[zone]);
    for(const pile of [state.resourceDecks,state.resourceTaken])if(pile?.guild)pile.guild=migrate(pile.guild);
    if(state.harvestChoice)state.harvestChoice.cards=migrate(state.harvestChoice.cards);
    if(state.knownResourceTop?.guild==="healer")state.knownResourceTop.guild="empower";
    state.destroyed=migrate(state.destroyed);
    state.turn.playedCards=migrate(state.turn.playedCards);
  }
  state.bridges??=[];state.effectChoice??=null;state.repeat??=null;
  state.turn.plays??=[...(state.turn.playedCards||[])];
  state.turn.preserved??=[];
  for(const key of ["damage","generated","echo","climbs"])state.turn[key]??=0;
  if(save.version<20)retireLegacyMarketCard(state);
  const seats=state.players.map((_,i)=>i);
  // Older saves have no public history. A broken optional journal must not
  // prevent resuming a valid game.
  const validEvent=e=>typeof e?.label==="string" && Array.isArray(e.changes) &&
    e.changes.every(line=>typeof line==="string") && (e.card===undefined||Object.hasOwn(cards,e.card));
  if(state.tableHistory!==undefined && (!Array.isArray(state.tableHistory) || state.tableHistory.length>6 ||
    !state.tableHistory.every(t=>seats.includes(t?.seat)&&Number.isInteger(t.round)&&typeof t.closed==="boolean"&&
      Array.isArray(t.events)&&t.events.length<=80&&t.events.every(validEvent))))delete state.tableHistory;
  const permutation=a=>Array.isArray(a)&&a.length===seats.length&&new Set(a).size===seats.length&&a.every(i=>seats.includes(i));
  if(state.turnOrder!==undefined&&!permutation(state.turnOrder))throw Error("Invalid turn order.");
  if(state.setup){
    const u=state.setup;
    if(!["priority","reveal","hut"].includes(u.phase)||!permutation(u.ranking)||!Array.isArray(u.rolls)||u.rolls.length!==seats.length||!u.rolls.every(r=>Array.isArray(r)&&r.length&&r.every(n=>Number.isInteger(n)&&n>=1&&n<=6))||
      !Array.isArray(u.placed)||!Array.isArray(u.revealed)||u.revealed.length>2||new Set(u.revealed).size!==u.revealed.length||
      !Array.isArray(u.placementOrder)||(u.phase==="priority"?u.placementOrder.length!==0:!permutation(u.placementOrder))||
      u.placed.length>=seats.length||u.placed.some((i,j)=>i!==u.placementOrder[j])||
      state.active!==(u.phase==="priority"?u.ranking[0]:u.placementOrder[u.placed.length])||
      (u.phase==="priority"&&(u.placed.length||u.revealed.length))||
      (u.phase==="reveal"&&(u.placed.length||u.revealed.length>=2))||
      (u.phase==="hut"&&state.config.fog&&u.revealed.length!==2)||
      u.revealed.some(id=>!flowerIndex(state.board).flowers.some(f=>f.id===id&&!state.board.tiles[id].town)||!state.revealedFlowers?.includes(id))||
      state.players.some((p,i)=>p.hand.length!==0||(u.placed.includes(i)?state.board.tiles[p.base]?.type!=="town"||p.position!==`t:${p.base}`:p.base!==null||p.position!==null))||
      new Set(state.players.filter(p=>p.base).map(p=>p.base)).size!==u.placed.length)
      throw Error("Invalid expedition setup.");
  }

  state.config.fog ??= false;
  // Retire old Campfires in place. Grassland has the same travel rules.
  for (const tile of Object.values(state.board.tiles))
    if (tile.type === "campfire") tile.type = "grassland";
  for (const player of state.players) delete player.campfiresUsed;
  if(typeof state.config.fog!=="boolean")throw Error("Invalid discovery setting.");
  if(!state.revealedFlowers){
    if(save.version>=16 && state.config.fog)throw Error("Missing discovery state.");
    initializeDiscovery(state);
  }
  const flowerIds=new Set(flowerIndex(state.board).flowers.map(f=>f.id));
  if(!Array.isArray(state.revealedFlowers) || new Set(state.revealedFlowers).size!==state.revealedFlowers.length || state.revealedFlowers.some(id=>!flowerIds.has(id)) ||
    flowerIndex(state.board).flowers.some(f=>state.board.tiles[f.id].town && !state.revealedFlowers.includes(f.id)))throw Error("Invalid revealed flowers.");
  if(!state.config.fog)state.revealedFlowers=[...flowerIds];
  if(state.config.fog)for(const player of state.players){
    const known=[player.base,...(player.visited||[]),player.camp,player.recruitSite].filter(Boolean);
    if(player.position?.startsWith("t:"))known.push(player.position.slice(2));
    else known.push(...(state.board.vertices[player.position]?.tiles||[]));
    if(known.some(id=>!isRevealed(state,id)))throw Error("Discovery state hides an occupied or explored flower.");
  }
  if (!state.market) setupMarket(state);
  state.destroyed ||= [];
  state.harvested ??= [...new Set(state.players.flatMap(p=>p.visited || []))].filter(id=>resources[state.board.tiles[id]?.type]);
  state.resourceDecks ??= {};
  state.knownResourceTop ??= {};
  state.harvestChoice ??= null;
  state.discardChoice ??= null;
  state.handChoice ??= null;
  state.resourceStockVersion ??= save.version < 15 ? 1 : save.version < 21 ? 2 : 3;
  if(![1,2,3,4].includes(state.resourceStockVersion)) throw Error("Unsupported resource stock version.");
  const savedStock=[null,legacyResourceStock,previousResourceStock,cacheStock,resourceStock][state.resourceStockVersion];
  if(Object.values(state.board.tiles).some(t=>resources[t.type] && !savedStock[t.type]))
    throw Error("Resource site has no matching pile.");
  if(state.handChoice) {
    const pending=state.handChoice,card=cards[pending.card];
    if(save.version<15 && pending.card==="recycle" && pending.draw===1)pending.draw=2;
    if(!card || pending.kind !== (card.destroyHand?"destroy":card.discardHand?"discard":null) || pending.draw !== (card.drawBeforeDiscard ? 0 : card.draw || 0) ||
       state.harvestChoice || state.discardChoice || (!state.players[state.active]?.hand.length && !(card.destroyPlayed && playedCardIndices(state).length)) || !state.players[state.active].discard.includes(pending.card))
      throw Error("Invalid pending hand choice in save.");
  }

  if(state.discardChoice && (state.harvestChoice || !Number.isInteger(state.discardChoice.discarded) || state.discardChoice.discarded<0 || !state.destroyed.includes("unburden")))throw Error("Invalid Unburden choice in save.");
  if(save.version<11) {
    const existing=[...state.market.deck,...state.market.offers,...state.market.deposited,...state.destroyed,...state.players.flatMap(p=>[...p.hand,...p.deck,...p.discard])];
    for(const id of ["unburden","homeSweetHome"])if(!existing.includes(id))state.market.deck.unshift(id);
  }

  if(!state.resourceTaken) {
    state.resourceTaken={};
    for(const [type,stock] of Object.entries(savedStock)) {
      const available=[...stock],take=id=>{const i=available.indexOf(id);if(i<0)return false;available.splice(i,1);return true;};
      const owned=[...state.players.flatMap(p=>[...p.hand,...p.deck,...p.discard]),...state.destroyed];
      state.resourceTaken[type]=owned.filter(id=>savedStock[type].includes(id)&&take(id));
      if(state.harvestChoice && state.board.tiles[state.harvestChoice.tile]?.type===type) {
        state.harvestChoice.cards=state.harvestChoice.cards.filter(take);
        if(!state.harvestChoice.cards.length)state.harvestChoice=null;
      }
      const ordered=(state.resourceDecks[type] || []).slice().reverse().filter(take).reverse();
      state.resourceDecks[type]=[...shuffle(state,available),...ordered];
    }
  }

  if (!Array.isArray(state.harvested) || state.harvested.some(id=>!resources[state.board.tiles[id]?.type]) ||
      !state.resourceDecks || typeof state.resourceDecks !== "object" || Array.isArray(state.resourceDecks) ||
      Object.entries(state.resourceDecks).some(([type,deck])=>!Object.hasOwn(savedStock,type) || !Array.isArray(deck) || deck.some(id=>!savedStock[type].includes(id))))
    throw Error("Invalid resource piles in save.");
  if (state.harvestChoice) {
    const choice=state.harvestChoice, type=state.board.tiles[choice.tile]?.type;
    if(save.version<19)choice.pioneer??=true;
    if (!Object.hasOwn(savedStock,type) || typeof choice.pioneer!=="boolean" || !Array.isArray(choice.cards) || ![1,2,3].includes(choice.cards.length) || (!choice.pioneer && choice.cards.length>2) || choice.cards.some(id=>!savedStock[type].includes(id)) ||
        state.encounter || !state.harvested.includes(choice.tile) || !state.players[state.active]?.visited.includes(choice.tile) ||
        state.players[state.active]?.position !== `t:${choice.tile}` || !Array.isArray(state.resourceDecks[type]))
      throw Error("Invalid pioneer choice in save.");
  }
  if(save.version<11 && state.resourceDecks.guild && state.resourceTaken.guild) {
    const pending=state.harvestChoice && state.board.tiles[state.harvestChoice.tile].type==="guild"?state.harvestChoice.cards:[];
    const count=[...state.resourceDecks.guild,...state.resourceTaken.guild,...pending].filter(id=>id==="arcanePassage").length;
    if(count<3)state.resourceDecks.guild.unshift("arcanePassage");
  }
  for(const [type,stock] of Object.entries(savedStock)) {
    if(!Array.isArray(state.resourceTaken[type]) || state.resourceTaken[type].some(id=>!savedStock[type].includes(id)) || !Array.isArray(state.resourceDecks[type])) throw Error("Invalid finite resource stock in save.");
    const pending=state.harvestChoice && state.board.tiles[state.harvestChoice.tile].type===type ? state.harvestChoice.cards : [];
    const all=[...state.resourceDecks[type],...state.resourceTaken[type],...pending];
    if(stock.some(id=>all.filter(x=>x===id).length>stock.filter(x=>x===id).length)) throw Error("Resource stock exceeds rarity counts.");
  }
  if (typeof state.knownResourceTop !== "object" || Array.isArray(state.knownResourceTop) ||
      Object.entries(state.knownResourceTop).some(([type, id]) =>
        !Object.hasOwn(savedStock, type) || state.resourceDecks[type].at(-1) !== id)) {
    throw Error("Invalid known resource card.");
  }
  delete state.knownResourceTop;
  delete state.publicDraft;
  loadCommissions(state,shuffle);
  if (save.version < 8) {
    state.config.takeoverCost = 3;
    if (state.encounter) {
      const type=state.board.tiles[state.encounter.tile]?.type;
      if (guardians[type]) state.encounter={tile:state.encounter.tile,...guardians[type]};
    }
  }
  state.turn.playedCards ??= [];
  if(!Array.isArray(state.turn.playedCards) || state.turn.playedCards.some(id=>!cards[id]))throw Error("Invalid played-card history in save.");
  state.turn.speed ??= 0;
  if(!Number.isFinite(state.turn.speed) || state.turn.speed<0)throw Error("Invalid Speed bonus in save.");
  if(save.version<13 && state.encounter) {
    const type=state.board.tiles[state.encounter.tile]?.type;
    if(guardians[type])state.encounter={tile:state.encounter.tile,...guardians[type]};
  }
  // Apply the current payout to a Dark Forest fight already pending in a save.
  if(state.encounter && state.board.tiles[state.encounter.tile]?.type === "dark")state.encounter.loot=guardians.dark.loot;
  state.encounterEntry ??= null;
  if(state.encounterEntry!==null && (!state.encounter || !state.mapEncounter&&!state.board.tiles[state.encounter.tile]?.vertices.includes(state.encounterEntry) || !(state.board.vertices[state.encounterEntry]||state.encounterEntry.startsWith("t:")&&state.board.tiles[state.encounterEntry.slice(2)])))throw Error("Invalid encounter entry vertex in save.");
  state.turn.cardEnergy ??= 0;
  state.turn.rewardEnergy ??= 0;
  if (![state.turn.cardEnergy,state.turn.rewardEnergy].every(n=>Number.isFinite(n)&&n>=0)) throw Error("Invalid Energy sources in save.");
  state.turn.remoteBanking ??= false;
  delete state.turn.freeExit;
  delete state.turn.trail;
  delete state.turn.campBonus;
  state.turn.scoutBonus ??= Boolean(state.players[state.active].recruitSite);
  if (save.version === 1) {
    // Preserve the unfinished turn's remaining allowance. New turns use the new rules.
    state.turn.movement += state.turn.focus || 0;
    state.config.movement = 0;
    delete state.turn.focus;
    delete state.config.focus;
    state.log.push(
      "Legacy save converted: remaining actions merged into Energy; future turns start with Scout bonus only.",
    );
  }
  if (save.version < 3) {
    const translations = {
      stride: "hike",
      prepare: "wander",
      nature: "hike",
      sorcery: "arcanePassage",
      mine: "preciousCache",
    };
    for (const p of state.players) {
      for (const zone of ["hand", "deck", "discard"])
        p[zone] = p[zone].map((id) => translations[id] || id);
    }
    state.turn.health = 0;
    state.log.push(
      "Card roster updated: legacy cards translated to the new list; existing decks retained.",
    );
  }
  if (save.version < 6 && state.turn.coin !== undefined) {
    if (!Number.isFinite(state.turn.coin) || state.turn.coin < 0)
      throw Error("Invalid legacy currency in save.");
    const active = state.players[state.active];
    active.treasure = Math.min(state.config.carry, active.treasure + state.turn.coin);
  }
  delete state.turn.coin;
  for (const p of state.players) {
    p.bot ||= "courier";
    p.recruitSite ??= null;
    p.extraTurns ??= 0;
    p.courierPhase ??= "invest";
    if (!["invest", "convert"].includes(p.courierPhase))
      throw Error("Invalid Courier phase in save.");
    p.courierReplacements ||= [];
    if (
      !Array.isArray(p.courierReplacements) ||
      p.courierReplacements.some((id) => !cards[id])
    )
      throw Error("Invalid replacement history in save.");
    if (p.bot !== "basic" && !Object.hasOwn(botStrategies, p.bot))
      throw Error("Unknown bot strategy in save.");
    if ([...p.hand, ...p.deck, ...p.discard].some((id) => !cards[id]))
      throw Error("Unknown card in save.");
  }
  if (
    !Number.isFinite(state.turn.health)||state.turn.health+playerStats(state.players[state.active]).health<=0||
    ![state.turn.damage,state.turn.generated,state.turn.echo,state.turn.climbs,state.turn.power].every(
      (n) => Number.isFinite(n) && n >= 0,
    )
  )
    throw Error("Invalid turn bonus in save.");
  if (!Number.isFinite(state.turn.movement) || state.turn.movement < 0) {
    throw Error("Invalid Energy allowance in save.");
  }
  if (
    !Array.isArray(state.market.deck) ||
    !Array.isArray(state.market.offers) ||
    state.market.offers.length !== 2 ||
    !Array.isArray(state.market.deposited) ||
    !Array.isArray(state.destroyed) ||
    [
      ...state.market.deck,
      ...state.market.offers.filter(Boolean),
      ...state.market.deposited,
    ].some((id) => !marketDeck.includes(id)) ||
    state.destroyed.some(
      (id) => !cards[id],
    ) ||
    state.players.some(
      (p) => !Number.isInteger(p.extraTurns) || p.extraTurns < 0,
    ) ||
    typeof state.turn.remoteBanking !== "boolean"
  )
    throw Error("Invalid market or extra-turn state in save.");
  validateEffects(state);
  updateCourierPlans(state);
  legalActions(state);
  return state;
}

function validateEffects(s){
  const valid=list=>Array.isArray(list)&&list.every(id=>Object.hasOwn(cards,id));
  const c=s.effectChoice;
  if(!valid(s.turn.preserved)||!valid(s.turn.plays)||!Array.isArray(s.bridges)||
    s.bridges.some(m=>s.board.tiles[m.tile]?.type!=='mountain'||!Number.isInteger(m.side)||m.side<0||m.side>5)||
    s.players.some(p=>['Weapon','Armor'].some(slot=>p[slot]&&cards[p[slot]]?.slot!==slot))||
    [s.turn.echo,s.turn.climbs,s.turn.damage].some(n=>!Number.isSafeInteger(n)||n>1000)||
    s.repeat&&(!Object.hasOwn(cards,s.repeat.id)||!Number.isInteger(s.repeat.count)||s.repeat.count<1||s.repeat.count>100)||
    c&&(!Object.hasOwn(cards,c.card)||s.handChoice||s.discardChoice||s.harvestChoice||
      c.card==='prophecy'&&(!valid(c.peek)||!c.peek.length||c.peek.length>3)||
      c.first&&!flowerIndex(s.board).flowers.some(f=>f.id===c.first&&!s.board.tiles[f.id].town&&isRevealed(s,f.id))||
      !effectActions(s).length))throw Error('Invalid pending effect or equipment.');
}
