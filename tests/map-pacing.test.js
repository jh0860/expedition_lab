import test from "node:test";
import assert from "node:assert/strict";
import {createGame,applyAction,legalActions,loadGame} from "../src/game.js";
import {flowerIndex} from "../src/discovery.js";
import {blockingTerrain} from "../src/board.js";
import {projectGame,actionsFor} from "../backend/rooms.js";
import {travelDescription} from "../src/action-menu.js";
import {tileColors} from "../src/tile-art.js";
const expected={market:1,town:6,forage:8,training:2,recruit:2,guild:3,mine:3,forest:24,grassland:40,campfire:8,dark:9,black:6,mountain:21};
const rings={
  forage:["forest","forest","grassland","grassland","grassland","campfire"],
  training:["forest","forest","grassland","grassland","grassland","grassland"],
  recruit:["forest","forest","grassland","grassland","grassland","grassland"],
  guild:["dark","dark","dark","mountain","mountain","mountain"],
  mine:["black","black","mountain","mountain","mountain","mountain"]
};
const directions=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
function flowerDistance(t){const q=(-3*t.q-2*t.r)/7,r=(t.q+3*t.r)/7;return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));}
function reachable(s,allowFight){
  const {tiles,vertices}=s.board,seen=new Set(),queue=[`t:${s.players[0].base}`];
  for(let i=0;i<queue.length;i++){
    const at=queue[i];if(seen.has(at))continue;seen.add(at);
    if(at.startsWith("t:"))queue.push(...tiles[at.slice(2)].vertices);
    else {
      const v=vertices[at];
      queue.push(...v.neighbors,...v.tiles.filter(id=>tiles[id].type!=="mountain"&&(allowFight||!blockingTerrain.has(tiles[id].type))).map(id=>`t:${id}`));
    }
  }
  return seen;
}
test("fully shuffled board inventory, flower rings, normal travel and gated resource centers across 100 seeds",()=>{
  const innerForageCounts=new Set(),typesBySlot=new Map();
  for(let seed=1;seed<=100;seed++){
    const s=createGame({seed:Math.imul(seed,2654435761)>>>0,fog:false}), counts={};
    for(const tile of Object.values(s.board.tiles))counts[tile.type]=(counts[tile.type]||0)+1;
    assert.deepEqual(counts,expected);
    const centers=flowerIndex(s.board).flowers.map(f=>s.board.tiles[f.id]);
    innerForageCounts.add(centers.filter(t=>t.type==="forage"&&flowerDistance(t)===1).length);
    for(const c of centers.filter(t=>t.type!=="market")){
      if(!typesBySlot.has(c.id))typesBySlot.set(c.id,new Set());
      typesBySlot.get(c.id).add(c.type);
    }
    const safe=reachable(s,false),all=reachable(s,true);
    for(const c of centers.filter(t=>rings[t.type])){
      const ring=directions.map(([q,r])=>s.board.tiles[`${c.q+q},${c.r+r}`].type);
      assert.deepEqual([...ring].sort(),[...rings[c.type]].sort());
      if(c.type==="guild")assert.ok(ring.every((type,i)=>type!==ring[(i+1)%6]));
      if(c.type==="mine")assert.equal(ring[(ring.indexOf("black")+3)%6],"black");
      assert.ok(all.has(`t:${c.id}`),`seed ${seed}: ${c.id} unreachable even with combat`);
      if(c.type==="guild"||c.type==="mine")assert.ok(!safe.has(`t:${c.id}`),`seed ${seed}: combat gate bypassed`);
      if(c.type==="forage"&&flowerDistance(c)===1)assert.ok(safe.has(`t:${c.id}`),`seed ${seed}: early forage inaccessible safely`);
    }
  }
  assert.ok([...innerForageCounts].some(n=>n<3));
  assert.ok([...innerForageCounts].some(n=>n>3));
  for(const types of typesBySlot.values())assert.equal(types.size,5,"every wilderness position can receive every flower type");
});
test("all newly generated shared edges between blocking terrain are closed; passable and boundary edges stay open",()=>{
  let ordinary=0;
  for(let seed=1;seed<=10;seed++){
    const s=createGame({seed,fog:false});
    for(const tile of Object.values(s.board.tiles))tile.vertices.forEach((from,i)=>{
      const to=tile.vertices[(i+1)%6],v=s.board.vertices[from],w=s.board.vertices[to];
      const shared=v.tiles.filter(id=>w.tiles.includes(id));
      const blocked=shared.length===2&&shared.every(id=>blockingTerrain.has(s.board.tiles[id].type));
      assert.equal(v.neighbors.includes(to),!blocked);
      assert.equal(w.neighbors.includes(from),!blocked);
      if(blocked&&shared.some(id=>s.board.tiles[id].type==="forest"))ordinary++;
    });
  }
  assert.ok(ordinary>0);
});
test("ordinary forest barriers are enforced by legal and online actions; cleared centers remain traversable",()=>{
  let s=createGame({fog:false});
  const pair=Object.values(s.board.vertices).flatMap(v=>v.tiles.filter(id=>s.board.tiles[id].type==="forest").flatMap(id=>{
    const tile=s.board.tiles[id],i=tile.vertices.indexOf(v.id),to=tile.vertices[(i+1)%6];
    return v.neighbors.includes(to)?[]:[{tile,from:v.id,to}];
  }))[0];
  assert.ok(pair);
  const {tile,from,to}=pair;s.players[0].position=from;s.turn.movement=5;
  assert.ok(!legalActions(s).some(a=>a.type==="move"&&a.to===to));
  assert.ok(!actionsFor(s,0).some(a=>a.type==="move"&&a.to===to));
  assert.throws(()=>applyAction(s,{type:"move",to}),/Illegal action/);
  assert.ok(!projectGame(s,0).board.vertices[from].neighbors.includes(to));
  s=applyAction(s,{type:"enter",tile:tile.id});
  assert.equal(s.encounter.tile,tile.id);
  s.turn.power=10;s.turn.health=10;s.turn.speed=10;
  s=applyAction(s,{type:"resolveCombat"});
  assert.ok(s.cleared.includes(tile.id));assert.equal(s.turn.movement,5);
  s=applyAction(s,{type:"exit",to});assert.equal(s.turn.movement,4);
  assert.ok(!legalActions(s).some(a=>a.type==="move"&&a.to===from));
  s=applyAction(s,{type:"enter",tile:tile.id});assert.equal(s.encounter,null);
});
test("grassland is a rendered, normal two-Energy crossing without reward or encounter",()=>{
  let s=createGame({fog:false});
  const tile=Object.values(s.board.tiles).find(t=>t.type==="grassland");
  assert.ok(tileColors.grassland);s.players[0].position=tile.vertices[0];s.turn.movement=2;
  assert.equal(travelDescription(s,{type:"enter",tile:tile.id}),"Enter Grassland");
  s=applyAction(s,{type:"enter",tile:tile.id});assert.equal(s.encounter,null);assert.equal(s.turn.movement,1);assert.equal(s.players[0].treasure,0);
  assert.deepEqual(s.players[0].visited,[]);
  s=applyAction(s,{type:"exit",to:tile.vertices[3]});assert.equal(s.turn.movement,0);
  assert.deepEqual(loadGame({version:17,state:s}).board,s.board);
});
