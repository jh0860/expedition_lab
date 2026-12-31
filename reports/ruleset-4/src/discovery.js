import {flowerOutlines} from './flower-outlines.js';
const cache=new WeakMap();
export function flowerIndex(board){
 if(cache.has(board))return cache.get(board);
 const flowers=flowerOutlines(board),byTile=new Map(),byVertex=new Map();
 for(const f of flowers)for(const id of f.tiles){
  byTile.set(id,f.id);
  for(const v of board.tiles[id].vertices){if(!byVertex.has(v))byVertex.set(v,new Set());byVertex.get(v).add(f.id);}
 }
 const index={flowers,byTile,byVertex};cache.set(board,index);return index;
}
export function isRevealed(state,tileId){
 if(!state.config.fog)return true;
 return state.revealedFlowers?.includes(flowerIndex(state.board).byTile.get(tileId)) || false;
}
export function initializeDiscovery(state){
 const {flowers}=flowerIndex(state.board);
 state.revealedFlowers=flowers.filter(f=>!state.config.fog || state.board.tiles[f.id].town).map(f=>f.id);
}
export function revealAtVertex(state,vertex){
 const added=[...(flowerIndex(state.board).byVertex.get(vertex)||[])].filter(id=>!state.revealedFlowers.includes(id));
 state.revealedFlowers.push(...added);return added;
}
export function isFrontier(state,vertex){
 return Boolean(state.config.fog && [...(flowerIndex(state.board).byVertex.get(vertex)||[])].some(id=>!state.revealedFlowers.includes(id)) && state.board.vertices[vertex].tiles.some(id=>isRevealed(state,id)));
}
export const siteNames={market:'Encampment',forage:'Foraging Site',guild:'Guild',mine:'Mine',ruins:'Ruins',dark:'Foraging flower',training:'Training Camp',recruit:'Recruitment Site'};
