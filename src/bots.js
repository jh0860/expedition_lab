import {specialists} from './specialists.js';
import {specialistPlan} from './planner.js';
import {decideVisible} from './bot-view.js';
import {cardEnergy} from "./card-definitions.js";
import {resourceRow} from "./resource-display.js";
import {isRevealed,isFrontier} from "./discovery.js";
import { cards, playerStats, resources, hazards, guardians, isExplored, cardEffect, combatOdds } from "./content.js";

// Strategy weights are provisional. Decisions are deterministic and use no RNG.
export const botStrategies = {
  courier: {
    name: "Courier",
    description: "Build an expedition engine, then convert aggressively",
    bankAt: 2,
    homeValue: 3,
    risk: 0,
    forage: 12,
    guild: 8,
    mine: 8,
    training: 1,
    recruit: 1,
    fight: 2,
    keep: { hike: 1 },
  },
  builder: {
    name: "Builder",
    description: "Keep upgrades, recruit Scout, secure a Camp",
    bankAt: 8,
    homeValue: 8,
    risk: 0,
    forage: 9,
    guild: 14,
    mine: 12,
    training: 22,
    recruit: 24,
    fight: 3,
    keep: {
      hike: 2,
      magicalImbuement: 2,
      ancientBlessing: 2,
      arcanePassage: 1,
      wildMight: 1,
      alchemy: 1,
    },
  },
  delver: {
    name: "Delver",
    description: "Fighter bonus, combat preparation and Mine expeditions",
    bankAt: 10,
    homeValue: 10,
    risk: 0.5,
    forage: 7,
    guild: 12,
    mine: 28,
    training: 24,
    recruit: 10,
    fight: 12,
    keep: {
      hike: 2,
      wildMight: 2,
      supplyCache: 1,
      ancientBlessing: 2,
      magicalImbuement: 1,
      arcanePassage: 1,
      preciousCache: 1,
    },
  },
  opportunist: {
    name: "Opportunist",
    description: "Contest Camps, exploit trails and Guild travel",
    bankAt: 6,
    homeValue: 7,
    risk: 0.5,
    forage: 9,
    guild: 18,
    mine: 15,
    training: 19,
    recruit: 12,
    fight: 7,
    keep: {
      hike: 1,
      magicalImbuement: 2,
      ancientBlessing: 1,
      arcanePassage: 2,
      wildMight: 1,
      alchemy: 1,
    },
  },
};

for(const [id,profile] of Object.entries(specialists))
  botStrategies[id]={...botStrategies.builder,...profile};

// Expedition specialists retain engine cards and aggressively trim non-cantrip income.
export const isPlainIncome = id => Boolean(cards[id].treasure && !cards[id].draw);
for(const [id,name,resource,forest] of [
  ["forager","Forager","forage","forest"],
  ["guildFarmer","Guild farmer","guild","dark"],
  ["mineFarmer","Mine farmer","mine","dark"],
]) botStrategies[id]={
  name, description:`Prioritize fresh ${resource} sites and ${forest} forests; cut income without draw`,
  farmResource:resource, farmForest:forest, trimIncome:true,
  bankAt:12,homeValue:12,risk:0,
  forage:resource==="forage"?65:14,
  guild:resource==="guild"?85:resource==="mine"?24:10,
  mine:resource==="mine"?110:6,
  training:28,recruit:32,fight:4,
  keep:Object.fromEntries(Object.keys(cards).filter(id=>!isPlainIncome(id)).map(id=>[id,Infinity])),
};

botStrategies.courierAggressive = {
  ...botStrategies.courier,
  name: "Courier — aggressive (legacy)",
  description: "Convert aggressively from the outset, without an investment phase",
};

botStrategies.courierReplacement = {
  ...botStrategies.courier,
  name: "Courier — replacements",
  description: "Convert treasure cards and weaker cards covered by upgrades",
};

export function courierPlan(s, p) {
  if (p.courierPhase === "convert") return "convert";
  const owned = [...p.hand, ...p.deck, ...p.discard].filter(
    (id) => !cards[id].singleUse,
  );
  const energy = owned.reduce((n, id) => n + cardEnergy(cards[id]), 0);
  const income = owned.filter(id => !cards[id].destroyOnPlay).reduce((n, id) => n + (cards[id].treasure || 0), 0);
  const ready =
    energy >= 8 && income >= 5 && Boolean(p.recruitSite || p.camp);
  const close =
    p.bank >= 0.6 * s.config.goal ||
    p.bank + p.treasure >= s.config.goal ||
    [...p.hand, ...p.deck, ...p.discard].some(
      (id) => p.bank + cards[id].value >= s.config.goal,
    );
  const pressure = s.players.some(
    (other) => other !== p && other.bank >= 0.8 * s.config.goal,
  );
  return ready || close || pressure ? "convert" : "invest";
}
const courierInvestment = {
  bankAt: 8,
  homeValue: 7,
  forage: 12,
  guild: 18,
  mine: 14,
  training: 16,
  recruit: 20,
  fight: 8,
  keep: {
    hike: 2,
    magicalImbuement: 2,
    ancientBlessing: 1,
    alchemy: 1,
    preciousCache: 1,
    wildMight: 1,
    supplyCache: 1,
    arcanePassage: 1,
  },
};

const effectKeys = ["movement", "power", "health", "treasure", "draw", "speed"];
const hasEffect = (id) =>
  !cards[id].destroyOnPlay && (cards[id].choice || cards[id].teleport || effectKeys.some((key) => cards[id][key]));
function upgrades(better, weaker) {
  if (!hasEffect(weaker) || cards[weaker].choice || cards[better].choice || cards[weaker].teleport || cards[better].teleport)
    return false;
  return (
    effectKeys.every(
      (key) => (cards[better][key] || 0) >= (cards[weaker][key] || 0),
    ) &&
    effectKeys.some(
      (key) => (cards[better][key] || 0) > (cards[weaker][key] || 0),
    )
  );
}
// Each stronger copy covers one removed copy. Deposited intermediate upgrades
// can support a replacement chain, but strict improvement prevents cycles.
function coversReplacements(owned, removed) {
  const tokens = [...owned, ...removed];
  const assigned = new Map();
  function match(id, seen) {
    for (let i = 0; i < tokens.length; i++) {
      if (seen.has(i) || !upgrades(tokens[i], id)) continue;
      seen.add(i);
      if (!assigned.has(i) || match(assigned.get(i), seen)) {
        assigned.set(i, id);
        return true;
      }
    }
    return false;
  }
  return removed.every((id) => match(id, new Set()));
}
export function courierDeposits(p) {
  const owned = [...p.hand, ...p.deck, ...p.discard].filter(
    (id) => !cards[id].singleUse,
  );
  const history = (p.courierReplacements || []).filter(hasEffect);
  const selected = owned.filter((id) => !hasEffect(id));
  const candidates = owned
    .filter(hasEffect)
    .sort((a, b) =>
      effectKeys.reduce(
        (n, key) => n + (cards[a][key] || 0) - (cards[b][key] || 0),
        0,
      ),
    );
  let remaining = [...owned];
  let movement = owned.reduce((n, id) => n + cardEnergy(cards[id]), 0);
  const removed = [...history];
  for (const id of candidates) {
    if (cards[id].movement && movement - cards[id].movement < 5) continue;
    const next = [...remaining];
    next.splice(next.indexOf(id), 1);
    if (coversReplacements(next, [...removed, id])) {
      selected.push(id);
      removed.push(id);
      remaining = next;
      movement -= cards[id].movement || 0;
    }
  }
  return selected;
}

export function chooseHandTarget(s,actions,strategy=s.players[s.active].bot) {
  if(Object.hasOwn(specialists,strategy))
    return decideVisible(s,view=>specialistPlan(view,actions,strategy,'classic')).action;
  const p=s.players[s.active];
  const score=a=>{
    const id=a.type==="choosePlayedCard"?p.discard[a.index]:p.hand[a.index],card=cards[id];
    if(s.handChoice.kind==="destroy" && botStrategies[strategy]?.trimIncome && isPlainIncome(id))return -100-card.value;
    if(cards[s.handChoice.card].destroyPlayed) {
      const energy=[...p.hand,...p.deck,...p.discard].reduce((n,id)=>n+cardEnergy(cards[id]),0);
      if(id==="wander" && energy-cardEnergy(card)<5)return 100;
      if(id==="toss")return 2;
      return (["wander","strike","barter"].includes(id)?0:10+card.value)+(a.type==="choosePlayedCard"?0:2);
    }
    return card.value+3*(s.encounter?(card.power||0)+(card.health||0):(card.movement||0));
  };
  return [...actions].sort((a,b)=>score(a)-score(b))[0];
}
export function chooseDiscard(s,actions) {
  if(Object.hasOwn(specialists,s.players[s.active].bot))
    return decideVisible(s,view=>specialistPlan(view,actions,s.players[s.active].bot,'classic')).action;
  const p=s.players[s.active];
  if(s.encounter) {
    if(combatOdds(playerStats(p).power+s.turn.power,playerStats(p).health+s.turn.health,playerStats(p).speed+s.turn.speed,s.encounter,cards[p.Weapon]?.firstPower)<1)return actions.find(a=>a.type==="finishDiscard");
  }
  return actions.find(a=>a.type==="discardForEnergy" && !(cards[p.hand[a.index]].draw || cards[p.hand[a.index]].treasure || (cards[p.hand[a.index]].movement||0)>=cards.unburden.energyPerDiscard)) || actions.find(a=>a.type==="finishDiscard");
}
export function choosePioneer(s, actions, strategy) {
  if(Object.hasOwn(specialists,strategy))
    return decideVisible(s,view=>specialistPlan(view,actions,strategy,'classic')).action;
  if (strategy !== "basic" && !Object.hasOwn(botStrategies,strategy)) throw Error("Unknown bot strategy");
  const p=s.players[s.active], profile=botStrategies[strategy];
  const owned=[...p.hand,...p.deck,...p.discard];
  const score=action=>{
    const id=s.harvestChoice.cards[action.index], card=cards[id];
    if(card.slot)return p[card.slot]?-2:11;
    const need=Math.max(0,Math.min(2,profile?.keep?.[id] || 0)-owned.filter(x=>x===id).length);
    if(profile?.trimIncome && isPlainIncome(id))return -100+card.value;
    if (strategy === "courierAggressive") return card.value*2+(card.movement || 0);
    return need*6+(card.draw || 0)*2+card.value+(card.movement || 0)*2+(card.treasure || 0)*.5+
      ((card.power || 0)+(card.health || 0))*(strategy === "delver" ? 1.5 : .5)+(card.teleport ? 2 : 0);
  };
  return [...actions].sort((a,b)=>score(b)-score(a))[0];
}

export function chooseStrategy(s, actions, strategy) {
  if(Object.hasOwn(specialists,strategy))
    return decideVisible(s,view=>specialistPlan(view,actions,strategy,'classic')).action;
  if(s.handChoice)return chooseHandTarget(s,actions,strategy);
  if(s.discardChoice)return chooseDiscard(s,actions);
  if (s.harvestChoice) return choosePioneer(s,actions,strategy);
  const baseProfile = botStrategies[strategy];
  if (!baseProfile) throw Error(`Unknown bot strategy: ${strategy}`);
  const p = s.players[s.active];
  const investing = strategy === "courier" && courierPlan(s, p) === "invest";
  const profile = investing
    ? { ...baseProfile, ...courierInvestment }
    : baseProfile;
  const isCourier = ["courier", "courierAggressive", "courierReplacement"].includes(strategy);
  const depositedId = (a) => p[a.zone || "hand"][a.index];
  const all = [...p.hand, ...p.deck, ...p.discard];
  const count = (id) => all.filter((card) => card === id).length;
  const totalMovement = all
    .filter((id) => !cards[id].singleUse)
    .reduce((n, id) => n + cardEnergy(cards[id]), 0);
  const spendable =
    p.treasure +
    p.hand.reduce((n, id) => n + (cards[id].treasure || 0), 0);
  const canDeposit = (id) => {
    if (profile.trimIncome && isPlainIncome(id))return true;
    if (cards[id].singleUse) return p.bank + cards[id].value >= s.config.goal;
    if (p.bank + p.treasure + cards[id].value >= s.config.goal) return true;
    // Keep a functioning travel deck until the final scoring push.
    if (cards[id].movement && totalMovement - cards[id].movement < 5)
      return false;
    if (["wander","strike","barter"].includes(id)) return id !== "wander"; // trim starter combat/income only near the finish
    return count(id) > (profile.keep[id] || 0);
  };
  const depositable =
    strategy === "courierReplacement"
      ? [
          ...courierDeposits(p),
          ...all.filter(
            (id) =>
              cards[id].singleUse && p.bank + cards[id].value >= s.config.goal,
          ),
        ]
      : all.filter(
          (id) =>
            canDeposit(id) &&
            (!["wander","strike","barter"].includes(id) || (profile.trimIncome && isPlainIncome(id)) || p.bank >= s.config.goal - 5),
        );
  const depositValue = depositable.reduce((n, id) => n + cards[id].value, 0);
  const deposit = actions
    .filter((a) => a.type === "deposit" && depositable.includes(depositedId(a)))
    .sort(
      (a, b) => cards[depositedId(b)].value - cards[depositedId(a)].value,
    )[0];
  const bank = actions.find((a) => a.type === "bank");
  const convertTreasureNow =
    !investing ||
    p.bank + p.treasure >= s.config.goal ||
    p.treasure >= s.config.carry;
  if (bank && convertTreasureNow) return bank;
  if (deposit) {
    const id = depositedId(deposit),
      card = cards[id];
    // A numeric-effect card can be used before its permanent deposit. A
    // teleport would leave base, so never trigger it merely to cash it out.
    if (
      !deposit.zone &&
      !card.teleport &&
      !card.singleUse &&
      !card.destroyOnPlay &&
      p.bank + card.value < s.config.goal &&
      (card.movement || card.power || card.health || card.treasure)
    ) {
      const play = actions.find(
        (a) => a.type === "play" && a.index === deposit.index && !a.tile,
      );
      if (play) return play;
    }
    return deposit;
  }
  const plays = actions.filter((a) => a.type === "play");
  const playWhere = (predicate) =>
    plays.find(
      (a) =>
        !cards[p.hand[a.index]].teleport && !cards[p.hand[a.index]].destroyHand && !cards[p.hand[a.index]].discardHand && !cards[p.hand[a.index]].discardAny && !cards[p.hand[a.index]].returnBase &&
        predicate(cardEffect(cards[p.hand[a.index]],a), a),
    );
  const find=id=>plays.find(a=>p.hand[a.index]===id);
  if(find("echo")&&plays.some(a=>a.index!==find("echo").index))return find("echo");
  if(find("royalShipment")&&p.position!=="t:"+p.base&&(p.treasure>=5||p.bank+p.treasure>=s.config.goal))return find("royalShipment");
  if(find("gatheringStrength")&&s.turn.plays.length&&s.encounter)return find("gatheringStrength");
  if(find("prophecy"))return find("prophecy");
  if(find("ancientMap")&&!s.encounter)return find("ancientMap");
  const destroy=plays.find(a=>cards[p.hand[a.index]].destroyHand && (
    (profile.trimIncome && (p.hand.some((id,index)=>index!==a.index && isPlainIncome(id)) || (cards[p.hand[a.index]].destroyPlayed && s.turn.playedCards.some(isPlainIncome)))) ||
    p.hand.some((id,index)=>index!==a.index && ["wander","strike","barter"].includes(id) && (id!=="wander" || totalMovement>6)) ||
    (cards[p.hand[a.index]].destroyPlayed && (s.turn.playedCards.some(id=>["wander","strike","barter"].includes(id) && (id!=="wander" || totalMovement>6)) || all.filter(id=>["wander","strike","barter"].includes(id)).length===0))
  ));
  if(destroy)return destroy;
  const discard=plays.find(a=>cards[p.hand[a.index]].discardHand);
  if(discard)return discard;
  const timeLord = playWhere((card) => card.extraTurn);
  if (timeLord) return timeLord;
  const drawCards = playWhere((card) => card.draw);
  if (drawCards) return drawCards;
  if (s.encounter) {
    // Only spend enough combat cards to guarantee victory; retain Energy/treasure
    // in hand until the world window returns (unless attached to a needed buff).
    if (combatOdds(playerStats(p).power+s.turn.power,playerStats(p).health+s.turn.health,playerStats(p).speed+s.turn.speed,s.encounter,cards[p.Weapon]?.firstPower)<1) {
      const buff = playWhere((card) => card.power || card.health || card.speed);
      if (buff) return buff;
    }
    return actions.find((a) => a.type === "resolveCombat");
  }
  const atBase = p.position === `t:${p.base}`;
  const riches = playWhere(
    (card) =>
      card.treasure &&
      s.config.carry - p.treasure >= card.treasure &&
      (!card.destroyOnPlay ||
        (!atBase &&
          !s.turn.remoteBanking &&
          p.bank + card.value < s.config.goal &&
          !p.hand.some((id) => cards[id].remoteBanking))),
  );
  if (riches) return riches;
  const banker = playWhere((card) => card.remoteBanking);
  const potentialMove =
    s.turn.movement +
    p.hand.reduce((n, id) => n + cardEnergy(cards[id]), 0);
  if (
    banker &&
    !atBase &&
    !s.turn.remoteBanking &&
    ((p.treasure >= profile.bankAt && convertTreasureNow) ||
      p.bank + p.treasure >= s.config.goal ||
      (depositValue >= profile.homeValue && potentialMove > 0))
  )
    return banker;
  const desiredTroop = "scout";
  const seize = plays
    .filter((a) => cards[p.hand[a.index]].seize)
    .map((a) => {
      const tile = s.board.tiles[a.tile],
        owner = s.owners[a.tile];
      const rival = owner !== undefined && owner !== s.active;
      if (tile.type === "recruit" && a.troop !== desiredTroop)
        return { a, score: 0 };
      const gain =
        tile.type === "training"
          ? !p.camp
          : !p.recruitSite;
      return {
        a,
        score:
          (gain ? 25 : 0) +
          (rival ? (strategy === "opportunist" ? 20 : 10) : 0),
      };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)[0];
  if (seize) return seize.a;
  const mayRecruit = (id) => {
    const owner = s.owners[id];
    if (owner === s.active) return false;
    return (
      !p.recruitSite || (strategy === "opportunist" && owner !== undefined)
    );
  };
  const recruit = actions.find(
    (a) =>
      a.type === "recruit" &&
      a.troop === desiredTroop &&
      mayRecruit(p.position.slice(2)),
  );
  const claim = actions.find((a) => a.type === "claim");
  if ((!isCourier || investing) && recruit) return recruit;
  const mayClaim = (tileId) =>
    !p.camp ||
    (strategy === "opportunist" &&
      s.owners[tileId] !== undefined &&
      s.owners[tileId] !== s.active);
  if (claim && mayClaim(p.position.slice(2))) return claim;
  const incomeCard = playWhere((card) => card.treasure && !card.destroyOnPlay && !card.singleUse && p.treasure < s.config.carry);
  const onRecruit =
    p.position.startsWith("t:") &&
    s.board.tiles[p.position.slice(2)].type === "recruit";
  const onCamp =
    p.position.startsWith("t:") &&
    s.board.tiles[p.position.slice(2)].type === "training";
  const atMarket =
    !p.position.startsWith("t:") &&
    s.board.vertices[p.position].tiles.some(
      (id) => s.board.tiles[id].type === "market",
    );
  const marketPriorities = investing
    ? {
        banker: 20,
        journey: 22,
        timeLord: 24,
        omnipotence: 24,
        seizeControl: 28,
      }
    : isCourier
      ? {
          banker: 28,
          journey: 20,
          timeLord: 24,
          omnipotence: 20,
          seizeControl: 18,
        }
      : strategy === "opportunist"
        ? {
            banker: 24,
            journey: 20,
            timeLord: 26,
            omnipotence: 22,
            seizeControl: 32,
          }
        : strategy === "delver"
          ? {
              banker: 26,
              journey: 24,
              timeLord: 24,
              omnipotence: 24,
              seizeControl: 18,
            }
          : {
              banker: 20,
              journey: 20,
              timeLord: 28,
              omnipotence: 26,
              seizeControl: 26,
            };
  marketPriorities.tectonicShift=8;marketPriorities.unburden=20;marketPriorities.homeSweetHome=24;
  const marketOptions = s.market.offers.filter(
    (id) => id && !(profile.trimIncome && isPlainIncome(id)) && cards[id].cost <= spendable,
  );
  const wantsPurchase =
    marketOptions.length > 0 && p.bank + p.treasure < s.config.goal;
  if (
    incomeCard &&
    ((onRecruit &&
      (!isCourier || investing) &&
      mayRecruit(p.position.slice(2)) &&
      (s.owners[p.position.slice(2)] === undefined || spendable >= s.config.takeoverCost)) ||
      (onCamp &&
        s.owners[p.position.slice(2)] !== s.active &&
        mayClaim(p.position.slice(2)) &&
        spendable >= s.config.takeoverCost) ||
      (atMarket && wantsPurchase))
  )
    return incomeCard;
  const buy = actions
    .filter((a) => a.type === "buy" && !(profile.trimIncome && isPlainIncome(s.market.offers[a.index])))
    .sort(
      (a, b) =>
        marketPriorities[s.market.offers[b.index]] -
        marketPriorities[s.market.offers[a.index]],
    )[0];
  if (buy && wantsPurchase) return buy;
  // At home, generate Movement before consuming a valuable card for its effect.
  if (
    (atBase || s.turn.remoteBanking) &&
    all.some((id) => depositable.includes(id))
  ) {
    const move = playWhere((card) => card.movement);
    if (move) return move;
  }
  // All owned cards are available at base. If no Movement can be generated,
  // end the turn here rather than leaving and routing back to the same goal.
  if ((atBase || s.turn.remoteBanking) && depositable.length)
    return { type: "end" };

  const power =
    playerStats(p).power +
    s.turn.power +
    p.hand.reduce((n, id) => n + (cards[id].power || 0), 0);
  const health =
    playerStats(p).health +
    s.turn.health +
    p.hand.reduce((n, id) => n + (cards[id].health || 0), 0);
  const allowedFight = (type) => {
    const speed=playerStats(p).speed+s.turn.speed+p.hand.reduce((sum,id)=>sum+(cards[id].speed || 0),0);
    const odds=combatOdds(power,health,speed,guardians[type],cards[p.Weapon]?.firstPower);
    return profile.risk ? odds>=.5 : odds===1;
  };
  // Only public information influences routing. Treat objectives as incentives
  // alongside each strategy's priorities, without overriding combat safety.
  const progress=s.turn.commission;
  const open=id=>s.commissions.offers.includes(id)&&!progress.claimed.includes(id);
  const supplyRun=open("supply") && p.treasure>=10;
  const urgentHome =
    p.bank + p.treasure + depositValue >= s.config.goal ||
    p.treasure >= s.config.carry;
  const returnHome =
    urgentHome || supplyRun ||
    p.treasure >= profile.bankAt ||
    depositValue >= profile.homeValue;
  const home=plays.find(a=>cards[p.hand[a.index]].returnBase);
  if(home && returnHome && !atBase)return home;
  const targetValue = (tile) => {
    if(!isRevealed(s,tile.id))return 0;
    if (tile.id === p.base)
      return returnHome
        ? urgentHome
          ? 1000
          : 35
        : p.treasure || depositValue
          ? 2
          : 0;
    if (urgentHome) return 0;
    if (resources[tile.type] && s.resourceDecks[tile.type].length && !isExplored(s,tile.id,s.active))
    {
      const wanted=resourceRow(s,tile.type).some(id=>(profile.keep?.[id]||0)>count(id));
      const commission=(tile.type==="mine" && open("royal") && !isExplored(s,tile.id) ? 6 : 0)
        +(tile.type==="guild" && open("relations") ? 4 : 0)
        +(open("master") && progress.types.length && !progress.types.includes(tile.type) ? 6 : 0);
      const priority=tile.type==="ruins" ? (profile.farmResource ? 6 : profile.mine+5) : profile[tile.type];
      return priority+(wanted?3:0)+commission;
    }
    if (
      tile.type === "training" &&
      s.owners[tile.id] !== s.active &&
      mayClaim(tile.id) &&
      (s.owners[tile.id] === undefined || spendable >= s.config.takeoverCost)
    )
      return (
        profile.training + (open("military") ? 2 : 0) +
        (strategy === "opportunist" && s.owners[tile.id] !== undefined ? 8 : 0)
      );
    if (
      tile.type === "recruit" &&
      mayRecruit(tile.id) &&
      (s.owners[tile.id] === undefined || spendable >= s.config.takeoverCost) &&
      (!isCourier || investing)
    )
      return (
        profile.recruit +
        (strategy === "opportunist" &&
        s.owners[tile.id] !== undefined &&
        s.owners[tile.id] !== s.active
          ? 8
          : 0)
      );
    if (
      hazards.has(tile.type) &&
      !s.cleared.includes(tile.id) &&
      allowedFight(tile.type)
    )
      return (tile.type===profile.farmForest ? 55 : profile.fight)+(open("frontier") && progress.victories ? 5 : 0);
    return 0;
  };
  const tiles = Object.values(s.board.tiles);
  const blocked = (vertex) =>
    !s.board.vertices[vertex].tiles.some((id) => s.board.tiles[id].town) &&
    s.players.some((other, i) => i !== s.active && other.position === vertex);
  const neighbors = (at) =>
    !at.startsWith("t:") && at!==p.position && isFrontier(s,at) ? [] : at.startsWith("t:")
      ? s.board.tiles[at.slice(2)].vertices
          .filter((id) => !blocked(id))
          .map((to) => ({ at: to, action: { type: "exit", to }, cost: 1 }))
      : [
          ...s.board.vertices[at].neighbors
            .filter((id) => !blocked(id))
            .map((to) => ({ at: to, action: { type: "move", to }, cost: 1 })),
          ...s.board.vertices[at].tiles
            .filter((id) => {
              const tile = s.board.tiles[id];
              return (
                isRevealed(s,id) && tile.type !== "mountain" &&
                (!hazards.has(tile.type) ||
                  s.cleared.includes(id) ||
                  allowedFight(tile.type))
              );
            })
            .map((id) => ({
              at: `t:${id}`,
              action: { type: "enter", tile: id },
              cost: 1,
            })),
        ];
  // Dijkstra distances use the same Movement cost for every tile. Teleports are
  // candidate first steps, so their destinations compete with walking routes.
  const queue = [{ at: p.position, cost: 0, first: null }];
  for(const a of actions.filter(a=>a.climb))queue.push({at:a.to,cost:1,first:a});
  const bestCost = new Map();
  for (const a of plays.filter((a) => cards[p.hand[a.index]].teleport))
    queue.push({ at: `t:${a.tile}`, cost: 0.25, first: a });
  let best = null;
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const node = queue.shift();
    if (bestCost.has(node.at) && bestCost.get(node.at) <= node.cost) continue;
    bestCost.set(node.at, node.cost);
    if (
      isFrontier(s,node.at) || node.at.startsWith("t:") ||
      (wantsPurchase &&
        !urgentHome &&
        s.board.vertices[node.at]?.tiles.some(
          (id) => s.board.tiles[id].type === "market",
        ))
    ) {
      const value = isFrontier(s,node.at) ? (urgentHome?0:open("pathfinder")?26:22) : node.at.startsWith("t:")
        ? targetValue(s.board.tiles[node.at.slice(2)])
        : Math.max(...marketOptions.map((id) => marketPriorities[id]));
      const score = value / (node.cost + 2);
      if (value > 0 && node.first && (!best || score > best.score))
        best = { score, action: node.first };
    }
    for (const step of neighbors(node.at)) {
      if (
        bestCost.has(step.at) &&
        bestCost.get(step.at) <= node.cost + step.cost
      )
        continue;
      queue.push({
        at: step.at,
        cost: node.cost + step.cost,
        first: node.first || step.action,
      });
    }
  }
  if (best) {
    const exact = actions.find(
      (a) => JSON.stringify(a) === JSON.stringify(best.action),
    );
    if (exact) return exact;
    const movement = playWhere((card) => card.movement);
    if (movement) return movement;
    const unburden=plays.find(a=>cards[p.hand[a.index]].discardAny && p.hand.length>1);
    if(unburden)return unburden;
  }
  return find("preservation")||find("ropeBridge")||find("tectonicShift")||{ type: "end" };
}
