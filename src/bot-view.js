import {isRevealed} from './discovery.js';
import {resourceRow} from './resource-display.js';
const boards=new WeakMap();
function visibleBoard(s){
  if(!boards.has(s.board))boards.set(s.board,new Map());
  const cache=boards.get(s.board),key=s.revealedFlowers.join('|');
  if(!cache.has(key)){
    const tiles={};
    for(const [id,t] of Object.entries(s.board.tiles))tiles[id]=isRevealed(s,id)?t:{...t,type:'unknown'};
    // A frontier is a destination. Never consult connectivity beyond it.
    const vertices={};
    for(const [id,v] of Object.entries(s.board.vertices)){
      vertices[id]=v.tiles.some(t=>tiles[t].type==='unknown')?{...v,neighbors:[]}:v;
    }
    cache.set(key,{tiles,vertices});
  }
  return cache.get(key);
}

export function observations(s){
  const players=s.players.map((p,i)=>i===s.active?{...p,deck:[...p.deck].sort()}:
    {position:p.position,base:p.base,bank:p.bank,treasure:p.treasure,camp:p.camp,recruitSite:p.recruitSite,
      Weapon:p.Weapon,Armor:p.Armor,visited:p.visited,hand:[],deck:[],discard:[]});
  const resourceDecks={},publicDraft={};
  for(const [source,pile] of Object.entries(s.resourceDecks)){
    resourceDecks[source]=Array(pile.length).fill(null);
    publicDraft[source]=resourceRow(s,source);
  }
  const {seed,...config}=s.config;
  return {config,board:visibleBoard(s),players,active:s.active,winner:s.winner,round:s.round,
    setup:s.setup,turn:s.turn,encounter:s.encounter,encounterEntry:s.encounterEntry,
    effectChoice:s.effectChoice,bridges:s.bridges,handChoice:s.handChoice,discardChoice:s.discardChoice,harvestChoice:s.harvestChoice,
    owners:s.owners,cleared:s.cleared,harvested:s.harvested,revealedFlowers:s.revealedFlowers,
    market:{offers:s.market.offers},commissions:{offers:s.commissions.offers},resourceDecks,publicDraft};
}

// A policy can choose a known card for conversion, never its draw position.
export function decideVisible(state,policy){
  const view=observations(state),result=policy(view);
  if(result.action.zone==='deck'){
    const id=view.players[state.active].deck[result.action.index];
    result.action={...result.action,index:state.players[state.active].deck.indexOf(id)};
  }
  return result;
}
