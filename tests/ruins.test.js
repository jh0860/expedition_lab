import test from "node:test";
import assert from "node:assert/strict";
import {createGame,applyAction,loadGame,legalActions} from "../src/game.js";
import {cacheStock,resourceStock,previousResourceStock} from "../src/content.js";
import {flowerIndex,revealAtVertex} from "../src/discovery.js";
import {projectGame,actionsFor} from "../backend/rooms.js";
import {acquiredCards} from "../src/acquisition-feedback.js";
import {applyTableAction} from "../src/table-history.js";
import {resourceRow} from "../src/resource-display.js";
import {tileColors,drawIcon} from "../src/tile-art.js";

const site=(s,type)=>Object.values(s.board.tiles).find(t=>t.type===type);
function position(s,tile) {
  s.players[s.active].position=tile.vertices[0];
  s.turn.movement=1;
  return {type:"enter",tile:tile.id};
}

test("a legacy fixed Mine gain is public, confirmed once and depletes a six-Cache supply",()=>{
  let s=createGame({fog:false,players:3});
  s.resourceStockVersion=3;s.resourceDecks=structuredClone(cacheStock);
  const mines=Object.values(s.board.tiles).filter(t=>t.type==="mine");
  for(let visit=0;visit<7;visit++){
    if(visit && visit%3===0)s=applyAction(s,{type:"end"});
    const action=position(s,mines[visit%3]);
    const next=applyTableAction(s,action);
    assert.equal(next.harvestChoice,null);
    assert.equal(next.resourceDecks.mine.length,Math.max(5-visit,0));
    const events=acquiredCards(s,next,action);
    assert.deepEqual(events.map(e=>[e.id,e.source]),visit<6?[["preciousCache","Mine"]]:[]);
    if(visit<6)assert.match(next.tableHistory.at(-1).events.at(-1).label,/Precious Cache/);
    s=loadGame({version:21,state:next});
  }
});

test("off-center Foraging Sites reveal together but each has its own pioneer and harvest history",()=>{
  let s=createGame();
  const {flowers,byTile}=flowerIndex(s.board);
  const flower=flowers.find(f=>s.board.tiles[f.id].type==="dark");
  const sites=flower.tiles.map(id=>s.board.tiles[id]).filter(t=>t.type==="forage");
  assert.equal(sites.length,2);
  assert.equal(byTile.size,133);
  const hidden=projectGame(s,1);
  assert.equal(flowerIndex(hidden.board).flowers.length,19);
  for(const t of sites)assert.equal(hidden.board.tiles[t.id].type,"uncharted");
  revealAtVertex(s,sites[0].vertices[0]);
  for(const t of sites){
    assert.equal(projectGame(s,1).board.tiles[t.id].type,"forage");
    const action=position(s,t);
    s=applyAction(s,action);
    assert.ok(s.harvestChoice.pioneer);
    s=applyAction(s,{type:"chooseHarvest",index:0});
  }
  assert.equal(s.resourceTaken.forage.length,2);
  const repeat=position(s,sites[0]);
  s=applyAction(s,repeat);
  assert.equal(s.harvestChoice,null);
  assert.equal(s.resourceTaken.forage.length,2);
});

test("Ruins have a separate display, with private reserves and a resumable mandatory pioneer choice",()=>{
  let s=createGame({fog:false});
  assert.deepEqual([...s.resourceDecks.ruins].sort(),[...resourceStock.ruins].sort());
  const action=position(s,site(s,"ruins"));
  s=applyAction(s,action);
  const viewer=projectGame(s,1);
  assert.equal(viewer.harvestChoice,null);
  assert.deepEqual(resourceRow(viewer,"ruins"),s.harvestChoice.cards);
  assert.deepEqual(viewer.resourceDecks.ruins,Array(8).fill(null));
  assert.equal(actionsFor(s,1).length,0);
  assert.equal(actionsFor(s,0).length,3);
  const resumed=loadGame({version:21,state:s});
  assert.ok(legalActions(resumed).every(a=>a.type==="chooseHarvest"));
  const done=applyAction(resumed,{type:"chooseHarvest",index:2});
  assert.equal(done.resourceTaken.ruins.length,1);
  assert.deepEqual(done.resourceDecks.mine,s.resourceDecks.mine);
  assert.deepEqual(done.turn.commission.types,["ruins"]);
  done.resourceDecks.mine[0]="relic";
  assert.throws(()=>loadGame({version:21,state:done}),/resource piles/);
});

test("old mixed Mine choices survive migration while retired Campfires become Grassland",()=>{
  const old=createGame({radius:3,fog:false});
  old.resourceStockVersion=2;
  old.resourceDecks=structuredClone(previousResourceStock);
  delete old.resourceTaken.ruins;
  const retired=site(old,"grassland");
  retired.type="campfire";
  old.players[0].campfiresUsed=[retired.id];
  const action=position(old,site(old,"mine"));
  const pending=applyAction(old,action);
  const s=loadGame({version:20,state:pending});
  assert.equal(s.board.tiles[retired.id].type,"grassland");
  assert.ok(!("campfiresUsed" in s.players[0]));
  assert.deepEqual(s.harvestChoice,pending.harvestChoice);
  const index=s.harvestChoice.cards.indexOf("relic");
  const done=applyAction(s,{type:"chooseHarvest",index});
  assert.deepEqual(done.resourceTaken.mine,["relic"]);
  assert.deepEqual(loadGame({version:21,state:done}),done);
  assert.deepEqual(acquiredCards(s,done,{}).map(e=>e.id),["relic"]);
});

test("Ruins have a distinct tile color and a drawable broken temple icon",()=>{
  assert.notEqual(tileColors.ruins,tileColors.black);
  const blocks=[];
  drawIcon({save(){},restore(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},
    fillRect(...args){blocks.push(args);}},"RUINS",32,32,32);
  assert.ok(blocks.length>=3 && blocks.flat().every(Number.isFinite));
});
