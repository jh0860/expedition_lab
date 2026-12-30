// A narrow playtest of opening access. Each player heads for a fresh visible
// resource or explores a nearby frontier. This policy never fights or scores.
import {createSimulationGame, chooseBot, applyAction, legalActions} from "../src/game.js";
import {isRevealed, isFrontier} from "../src/discovery.js";
import {cards, resources} from "../src/content.js";
import {blockingTerrain} from "../src/board.js";

function decide(state) {
  const player=state.players[state.active];
  const {tiles,vertices}=state.board;
  if(state.harvestChoice || state.handChoice) return chooseBot(state,"forager");
  const actions=legalActions(state);
  const play=actions.find(action=>{
    if(action.type!=="play")return false;
    const card=cards[player.hand[action.index]];
    return action.mode==="energy" || card.movement || (card.draw && !card.destroyHand && !card.discardHand);
  });
  if(play)return play;
  const scout=actions.find(action=>action.type==="recruit");
  if(scout)return scout;
  const end={type:"end"};
  if(!state.turn.movement)return end;

  const occupied=new Set(state.players.filter(p=>p!==player).map(p=>p.position));
  const open=id=>!occupied.has(id)||vertices[id].tiles.some(t=>tiles[t].town);
  const queue=[[player.position,null,0]],seen=new Set();
  let frontier;
  for(let i=0;i<queue.length;i++){
    const [position,first,distance]=queue[i];
    if(seen.has(position))continue;
    seen.add(position);
    // Prefer a known site within this turn's reach or two steps beyond
    // the nearest frontier. Stop each path at the first unknown flower.
    if(frontier && distance>Math.max(state.turn.movement,frontier.distance+2)) break;
    if(position.startsWith("t:")){
      const tile=tiles[position.slice(2)];
      if(first && resources[tile.type] && state.resourceDecks[tile.type].length && !player.visited.includes(tile.id))
        return first;
      for(const to of tile.vertices)if(open(to))queue.push([to,first||{type:"exit",to},distance+1]);
    }else{
      if(first && isFrontier(state,position)){
        frontier??={first,distance};
        continue;
      }
      for(const tile of vertices[position].tiles)
        if(isRevealed(state,tile) && !blockingTerrain.has(tiles[tile].type))
          queue.push(["t:"+tile,first||{type:"enter",tile},distance+1]);
      for(const to of vertices[position].neighbors)if(open(to))queue.push([to,first||{type:"move",to},distance+1]);
    }
  }
  return frontier?.first||end;
}

const games=Number(process.argv[2]??50);
if(!Number.isInteger(games)||games<1)throw Error("Enter a positive number of games.");
const rounds=Array.from({length:5},(_,i)=>({round:i+1,turns:0,cards:0,turnsWithCards:0}));
const piles=Object.fromEntries(Object.keys(resources).map(type=>[type,0]));
for(let i=0;i<games;i++){
  let state=createSimulationGame({players:4,bots:Array(4).fill("forager"),seed:Math.imul(i+1,2654435761)>>>0});
  let actions=0,gains=0;
  while(state.winner===null && state.round<=rounds.length){
    if(++actions>12000)throw Error("Unfinished opening in game "+(i+1));
    const before=state,action=decide(state);
    state=applyAction(state,action);
    for(const [type,taken] of Object.entries(state.resourceTaken)){
      const count=taken.length-before.resourceTaken[type].length;
      gains+=count;
      piles[type]+=count;
    }
    if(action.type==="end"||state.active!==before.active||state.winner!==null){
      const row=rounds[before.round-1];
      row.turns++;
      row.cards+=gains;
      if(gains)row.turnsWithCards++;
      gains=0;
    }
  }
}
console.table(rounds);
const sum=key=>rounds.reduce((n,row)=>n+row[key],0);
console.log({games,piles,cardsPerTurn:sum("cards")/sum("turns"),shareWithCards:sum("turnsWithCards")/sum("turns")});
