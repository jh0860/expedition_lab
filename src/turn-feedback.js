import {siteNames} from "./discovery.js";
import {cards,playerStats,cardEffect} from "./content.js";

export function effectMessages(before,after,action) {
  const p=before.players[before.active], next=after.players[before.active];
  const lines=[];
  const found=(after.revealedFlowers||[]).filter(id=>!(before.revealedFlowers||[]).includes(id));
  if(found.length)return {title:"Land charted",lines:found.map(id=>`${siteNames[after.board.tiles[id].type]} discovered`)};
  const amount=(value,label)=>{if(value>0)lines.push(`+${value} ${label}`);};
  if(action.type === "play") {
    const card=cardEffect(cards[p.hand[action.index]],action);
    for(const [key,name] of Object.entries({movement:"Energy",power:"Power",health:"Health",speed:"Speed"})){
      const delta=after.turn[key]-before.turn[key];
      if(delta<0)lines.push(delta+" "+name);else amount(delta,name);
    }
    if(card.climb)lines.push("Mountain crossing ready");
    if(card.treasureCost)lines.push((next.treasure-p.treasure)+" treasure");
    if(after.turn.echo)lines.push("Echo ready");
    if(before.turn.echo)lines.push("Echo · repeat effect");
    amount(next.treasure-p.treasure,"carried treasure");
    if(card.treasure && next.treasure===p.treasure) lines.push("Treasure capacity full");
    if(card.draw && !card.destroyHand && (!card.discardHand || card.drawBeforeDiscard)) amount(next.hand.length-p.hand.length+1,"cards drawn");
    if(card.discardHand && after.handChoice) lines.push("Choose a hand card to discard");
    if(card.discardAny) lines.push(`Choose cards to discard for +${card.energyPerDiscard} Energy each`);
    if(card.returnBase) lines.push("Returned to your home hut");
    if(card.destroyHand) lines.push(card.destroyPlayed?"Choose a hand or played card to destroy":"Choose a hand card to destroy");
    if(card.extraTurn) lines.push("Extra turn queued");
    if(card.remoteBanking) lines.push("Convert anywhere this turn");
    if(card.teleport) lines.push("Moved to Guild");
    if(card.seize) lines.push("Site ownership secured");
    return {title:card.name,lines};
  }
  if(action.type==="effect"){
    const {card,order}=before.effectChoice;
    const message={
      prophecy:order?"Draw order set":"Card taken",preservation:"Added to next hand",ropeBridge:"Bridge built",
      camouflage:"Crossed without fighting",ancientMap:"Arrived at "+after.board.tiles[action.tile]?.type,
      royalShipment:"+"+action.amount+" Standing",philosophersStone:"+"+(next.bank-p.bank)+" Standing",
      tectonicShift:after.effectChoice?.first?"Choose the other flower":"Flowers exchanged"
    }[card];
    return {title:cards[card].name,lines:[message||(action.equip===undefined?"Resolved":action.equip?"Equipped":"Kept previous item")]};
  }
  if(action.type === "flee")return {title:"Fled",lines:["Returned to entry vertex","No additional Energy cost; entry stays spent"]};
  if(action.type === "choosePlayedCard")return {title:cards[before.handChoice.card].name,lines:[`Destroyed ${cards[p.discard[action.index]].name}`,"Played effects remain this turn"]};
  if(action.type === "chooseHandCard") {
    const pending=before.handChoice;
    const output=[`${pending.kind === "destroy"?"Destroyed":"Discarded"} ${cards[p.hand[action.index]].name}`];
    if(pending.card==="smelter")output.push("+"+(next.treasure-p.treasure)+" treasure");
    const drawn=next.hand.length-p.hand.length+1;if(pending.draw && drawn>0)output.push(`+${drawn} cards drawn`);
    return {title:cards[pending.card].name,lines:output};
  }
  if(action.type === "discardForEnergy")return {title:cards.unburden.name,lines:[`Discarded ${cards[p.hand[action.index]].name}`,`+${cards.unburden.energyPerDiscard} Energy`]};
  if(action.type === "resolveCombat" && after.cleared.includes(before.encounter.tile)) {
    amount(next.treasure-p.treasure,"carried treasure");
    amount(before.encounter.energy || 0,"Energy");
    const lost=before.turn.health-after.turn.health;
    if(lost>0)lines.push("−"+lost+" Health until turn end");
    return {title:"Guardian defeated",lines};
  }
  if(["claim","recruit"].includes(action.type)) {
    const a=playerStats(p),b=playerStats(next);
    amount(b.power-a.power,"Power");amount(b.health-a.health,"Health");amount(b.speed-a.speed,"Speed");
    amount(after.turn.movement-before.turn.movement,"Energy");
    return {title:action.type === "claim" ? "Fighter bonus secured" : "Scout bonus secured",lines};
  }
  return null;
}
export function turnSummary(state) {
  const p=state.players[state.active], stats=playerStats(p);
  return {
    energy:state.turn.movement,power:stats.power+state.turn.power,health:stats.health+state.turn.health,speed:stats.speed+state.turn.speed,treasure:p.treasure,
    effects:[
      state.turn.power ? `+${state.turn.power} Power this turn` : null,
      state.turn.speed ? `+${state.turn.speed} Speed this turn` : null,
      state.turn.health ? `${state.turn.health>0?"+":""}${state.turn.health} Health this turn` : null,
      state.turn.echo?"Echo ready":null,
      state.turn.climbs?state.turn.climbs+" Mountain crossing(s)":null,
      state.turn.preserved?.length?state.turn.preserved.length+" preserved":null,
      p.Weapon?cards[p.Weapon].name:null,p.Armor?cards[p.Armor].name:null,
      state.turn.cardEnergy ? `Cards: +${state.turn.cardEnergy} Energy gained` : null,
      state.turn.rewardEnergy ? `Guardians: +${state.turn.rewardEnergy} Energy gained` : null,
      p.recruitSite ? "Scout: +1 Energy / +1 Speed" : null,
      p.camp ? "Fighter: +1 Power / +1 Health" : null,
      state.turn.remoteBanking ? "Banker: convert anywhere" : null,
      p.extraTurns ? `${p.extraTurns} extra turn${p.extraTurns===1?"":"s"} queued` : null,
    ].filter(Boolean),
  };
}
export function renderTurnStatus(root,state) {
  const summary=turnSummary(state);root.replaceChildren();
  const row=document.createElement("div");row.className="turn-status-values";
  for(const [key,label] of [["energy","Energy"],["power","Power"],["health","Health"],["speed","Speed"],["treasure","Treasure"]]) {
    const cell=document.createElement("span"),value=document.createElement("strong"),name=document.createElement("span");
    value.textContent=summary[key];name.textContent=label;cell.append(value,name);row.append(cell);
  }
  root.append(row);
  if(summary.effects.length) {
    const effects=document.createElement("div");effects.className="turn-status-effects";
    for(const text of summary.effects) {const badge=document.createElement("span");badge.textContent=text;effects.append(badge);}
    root.append(effects);
  }
}
export function createEffectToasts(getRoot) {
  const live=new Set();
  return {
    clear(){for(const {node,timer} of live){clearTimeout(timer);node.remove();}live.clear();},
    show(message){
      if(!message || !message.lines.length)return;
      const root=getRoot(),node=document.createElement("div");node.className="effect-toast";node.setAttribute("role","status");
      const title=document.createElement("span");title.textContent=message.title;
      const text=document.createElement("strong");text.textContent=message.lines.join(" · ");node.append(title,text);root.append(node);
      const item={node,timer:setTimeout(()=>{node.remove();live.delete(item);},3600)};live.add(item);
      while(live.size>3){const first=live.values().next().value;clearTimeout(first.timer);first.node.remove();live.delete(first);}
    },
  };
}
