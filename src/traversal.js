import {blockingTerrain} from './board.js';
import {flowerIndex,isRevealed} from './discovery.js';
import {hazards} from './content.js';

// A bridge marker sits on a particular side of a Mountain tile. That side
// travels with the Mountain when a flower moves.
export function edge(s,{tile,side}){
  const ring=s.board.tiles[tile].vertices;
  return [ring[side],ring[(side+1)%6]];
}
const edgeKey=(a,b)=>[a,b].sort().join('|');
export function mountainEdges(s,from){
  const list=[],seen=new Set(),{tiles,vertices}=s.board;
  for(const id of from?vertices[from].tiles:Object.keys(tiles)){
    if(tiles[id].type!=='mountain'||!isRevealed(s,id))continue;
    for(let side=0;side<6;side++){
      const marker={tile:id,side},[a,b]=edge(s,marker),key=edgeKey(a,b);
      if((from&&from!==a&&from!==b)||seen.has(key)||vertices[a].neighbors.includes(b))continue;
      const other=vertices[a].tiles.find(t=>t!==id&&vertices[b].tiles.includes(t));
      if(!other||!isRevealed(s,other)||!blockingTerrain.has(tiles[other].type))continue;
      list.push({...marker,to:a===from?b:a});seen.add(key);
    }
  }
  return list;
}
function connect(vertices,a,b){
  if(!vertices[a].neighbors.includes(b))vertices[a].neighbors.push(b);
  if(!vertices[b].neighbors.includes(a))vertices[b].neighbors.push(a);
}
export function bridge(s,marker){
  s.bridges.push(marker);
  s.board=structuredClone(s.board);
  connect(s.board.vertices,...edge(s,marker));
}
export function crossings(s){
  const from=s.players[s.active].position,v=s.board.vertices[from];
  if(!v)return [];
  return v.tiles.filter(id=>hazards.has(s.board.tiles[id].type)&&isRevealed(s,id))
    .flatMap(tile=>s.board.tiles[tile].vertices.filter(to=>!s.players.some(p=>p.position===to)).map(to=>({tile,to})));
}
export const chartedFlowers=s=>flowerIndex(s.board).flowers.filter(f=>!s.board.tiles[f.id].town&&isRevealed(s,f.id));
export function swapFlowers(s,left,right){
  const flowers=chartedFlowers(s),a=flowers.find(f=>f.id===left),b=flowers.find(f=>f.id===right);
  const map=new Map();
  a.tiles.forEach((id,i)=>{map.set(id,b.tiles[i]);map.set(b.tiles[i],id);});
  const move=id=>map.get(id)??id;
  const old=s.board.tiles;
  s.board=structuredClone(s.board);
  const {tiles,vertices}=s.board;
  for(const [id,dest] of map)tiles[dest].type=old[id].type;
  for(const p of s.players){
    if(p.position.startsWith('t:'))p.position='t:'+move(p.position.slice(2));
    p.visited=p.visited.map(move);
    p.camp=move(p.camp);p.recruitSite=move(p.recruitSite);
  }
  s.owners=Object.fromEntries(Object.entries(s.owners).map(([id,seat])=>[move(id),seat]));
  for(const key of ['harvested','cleared'])s[key]=s[key].map(move);
  for(const v of Object.values(vertices))v.neighbors=[];
  for(const t of Object.values(tiles))t.vertices.forEach((a,i)=>{
    const b=t.vertices[(i+1)%6],shared=vertices[a].tiles.filter(id=>vertices[b].tiles.includes(id));
    if(shared.length!==2||!shared.every(id=>blockingTerrain.has(tiles[id].type)))connect(vertices,a,b);
  });
  for(const m of s.bridges){m.tile=move(m.tile);connect(vertices,...edge(s,m));}
}
