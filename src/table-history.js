import {commissionAwards} from "./commissions.js";
// Public table actions are independent of discard protection and the private
// hand. Record at resolution so a short turn can pass entirely between polls.
import {applyAction} from "./game.js";
import {cards} from "./content.js";
import {siteNames} from "./discovery.js";
import {turnSummary} from "./turn-feedback.js";

const terrain={...siteNames,town:"Hut",forest:"Forest",dark:"Dark Forest",black:"Black Forest",grassland:"Grassland"};
export const metrics={energy:"Energy",power:"Power",health:"Health",speed:"Speed",treasure:"Treasure",standing:"Standing"};
export function totals(state) {
  const {energy,power,health,speed,treasure}=turnSummary(state);
  return {energy,power,health,speed,treasure,standing:state.players[state.active].bank};
}

function publicEvent(before,action,after) {
  const p=before.players[before.active],next=after.players[before.active];
  const lost=action.type==="resolveCombat"&&!after.cleared.includes(before.encounter.tile);
  const closed=lost||action.type==="end";
  const event={};
  switch(action.type) {
    case "play":
      event.card=p.hand[action.index];
      event.label=cards[event.card].name;
      if(action.tile)event.label+=" → "+terrain[before.board.tiles[action.tile].type];
      break;
    case "effect":
      event.label=cards[before.effectChoice.card].name;
      if(action.tile)event.label+=" → "+terrain[before.board.tiles[action.tile].type];
      if(action.equip!==undefined)event.label+=action.equip?" equipped":" declined";
      break;
    case "move": event.label="Moved one vertex";break;
    case "exit": event.label="Left "+terrain[before.board.tiles[p.position.slice(2)].type];break;
    case "enter": event.label="Entered "+terrain[before.board.tiles[action.tile].type];break;
    case "flee": event.label="Fled from "+before.encounter.name;break;
    case "resolveCombat": event.label=lost?"Defeated · returned home":"Defeated "+before.encounter.name;break;
    case "claim": event.label="Claimed Fighter";break;
    case "recruit": event.label="Claimed Scout";break;
    case "bank": event.label="Converted treasure";break;
    case "deposit": event.label="Converted "+cards[p[action.zone||"hand"][action.index]].name;break;
    case "buy": event.label="Bought "+cards[before.market.offers[action.index]].name;break;
    case "chooseHarvest": event.label="Chose "+cards[before.harvestChoice.cards[action.index]].name;break;
    case "choosePlayedCard": event.label="Destroyed "+cards[p.discard[action.index]].name;break;
    case "chooseHandCard": event.label=before.handChoice.kind==="destroy"?"Destroyed a card":"Discarded a card";break;
    case "discardForEnergy": event.label="Discarded for Energy";break;
    case "finishDiscard": event.label="Finished discarding";break;
    case "end": event.label="Ended turn";break;
    default: return;
  }
  if(after.harvestChoice)event.label+=" · choosing a reward";
  else if(action.type==="enter" && next.discard.length>p.discard.length)
    event.label+=" · gained "+cards[next.discard.at(-1)].name;
  else if(after.encounter&&action.type==="enter")event.label+=" · in combat";
  for(const award of commissionAwards(before,after))event.label+=" · ♛ "+award.name;
  const start=totals(before);
  // A defeat or End turn already has the next player's stats in 'after'.
  const end=closed?{...start,treasure:next.treasure}:totals(after);
  event.changes=Object.keys(metrics).filter(key=>end[key]!==start[key]).map(key=>{
    const delta=end[key]-start[key];
    return (delta>0?"+":"")+delta+" "+metrics[key];
  });
  const drawn=next.hand.length-p.hand.length+1;
  if((action.type==="play"||action.type==="chooseHandCard")&&drawn>0)
    event.changes.push(`Drew ${drawn}`);
  if(action.type==="play"){
    const card=cards[event.card];
    if(card.treasure&&next.treasure===p.treasure)event.changes.push("Treasure full");
    if(card.extraTurn)event.changes.push("Extra turn");
    if(card.returnBase)event.changes.push("Returned home");
    if(card.remoteBanking)event.changes.push("Remote conversion");
  }
  return {event,closed};
}

export function applyTableAction(before,action) {
  const after=applyAction(before,action);
  if(before.setup)return after;
  const change=publicEvent(before,action,after);
  if(!change)return after;
  const history=after.tableHistory??=[];
  if(!history.length&&before.turn.playedCards.length)
    history.push({seat:before.active,round:before.round,events:currentEvents(before)});
  let turn=history.at(-1);
  if(!turn||turn.closed||turn.seat!==before.active||turn.round!==before.round) {
    turn={seat:before.active,round:before.round,events:[]};
    history.push(turn);
  }
  turn.events.push(change.event);
  turn.closed=change.closed;
  // Bound room snapshots and saves even for repeated extra turns.
  turn.events=turn.events.slice(-80);
  after.tableHistory=history.slice(-6);
  return after;
}

export function currentEvents(state) {
  const last=state.tableHistory?.at(-1);
  if(last&&!last.closed&&last.seat===state.active&&last.round===state.round)return last.events;
  // Rooms still running the previous Worker can show non-consumed plays.
  return state.turn.playedCards.map(card=>({card,label:cards[card].name,changes:[]}));
}
