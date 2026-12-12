import test from "node:test";
import assert from "node:assert/strict";
import {createGame,createSimulationGame,applyAction,legalActions,loadGame,chooseBot} from "../src/game.js";
import {flowerIndex,isRevealed} from "../src/discovery.js";
import {actionsFor,projectGame} from "../backend/rooms.js";
// Independent axial-coordinate reference; the six physical huts clockwise.
const hutRing=["1,0","0,1","-1,1","-1,0","0,-1","1,-1"];
function expectedClockwise(s,first){
  const start=hutRing.indexOf(s.players[first].base);
  return [...hutRing.slice(start),...hutRing.slice(0,start)].map(hut=>s.players.findIndex(p=>p.base===hut)).filter(i=>i>=0);
}
for(const players of [2,3,4])for(const order of ["first","last"])test(`${players} players: winner chooses ${order}, first selector reveals any two and clockwise hut order determines turn order`,()=>{
  let s=createGame({players,seed:42,setup:true});
  const winner=s.setup.ranking[0],ranking=[...s.setup.ranking];
  assert.equal(s.active,winner);assert.equal(s.revealedFlowers.length,1);
  assert.ok(s.players.every(p=>p.hand.length===0&&p.base===null));
  assert.throws(()=>applyAction(s,{type:"end"}),/Illegal action/);
  assert.deepEqual(loadGame({version:18,state:s}),s);
  s=applyAction(s,{type:"choosePlacement",order});
  const expected=order==="first"?ranking:[...ranking.slice(1),winner];
  assert.equal(s.active,expected[0]);assert.deepEqual(s.setup.placementOrder,expected);
  assert.equal(legalActions(s).length,18);
  // Any wilderness flower, even the most distant, is legal.
  const target=[...legalActions(s)].sort((a,b)=>Math.hypot(s.board.tiles[b.tile].x,s.board.tiles[b.tile].y)-Math.hypot(s.board.tiles[a.tile].x,s.board.tiles[a.tile].y))[0];
  s=applyAction(s,target);assert.equal(s.revealedFlowers.length,2);
  assert.ok(isRevealed(s,target.tile));assert.ok(!legalActions(s).some(a=>a.tile===target.tile));
  assert.equal(projectGame(s,expected.at(-1)).board.tiles[target.tile].type,s.board.tiles[target.tile].type);
  assert.deepEqual(loadGame({version:18,state:s}),s);
  assert.throws(()=>applyAction(s,{type:"chooseHut",tile:Object.values(s.board.tiles).find(t=>t.type==="town").id}));
  s=applyAction(s,legalActions(s)[0]);assert.equal(s.revealedFlowers.length,3);
  for(let i=0;i<players;i++){
    assert.equal(s.active,expected[i]);assert.equal(legalActions(s).length,6-i);
    assert.equal(s.players[i].hand.length,0);
    const a=legalActions(s).find(a=>a.tile===hutRing[[0,2,4,1][i]]);
    assert.ok(a);s=applyAction(s,a);
    if(s.setup)assert.deepEqual(loadGame({version:18,state:s}),s);
  }
  assert.equal(s.setup,undefined);assert.equal(s.active,expected.at(-1));
  assert.deepEqual(s.turnOrder,expectedClockwise(s,expected.at(-1)));
  if(players>=3)assert.notDeepEqual(s.turnOrder,[...expected].reverse());
  assert.equal(s.round,1);assert.equal(new Set(s.players.map(p=>p.base)).size,players);
  assert.ok(s.players.every(p=>p.hand.length===5&&p.position===`t:${p.base}`&&p.treasure===0));
  assert.equal(s.revealedFlowers.length,3);
  for(const seat of s.turnOrder){assert.equal(s.active,seat);assert.equal(s.round,1);s=applyAction(s,{type:"end"});}
  assert.equal(s.round,2);assert.equal(s.active,s.turnOrder[0]);
  assert.deepEqual(loadGame({version:18,state:s}),s);
});
test("bots resolve the real setup, with deterministic decisions and no extra turns or cards",()=>{
  for(let seed=1;seed<=30;seed++){
    const s=createSimulationGame({seed,players:4});
    assert.equal(s.revealedFlowers.length,3);assert.equal(s.round,1);
    assert.ok(s.players.every(p=>p.hand.length===5&&p.deck.length===5));
    assert.equal(s.setup,undefined);assert.equal(new Set(s.turnOrder).size,4);assert.deepEqual(s.turnOrder,expectedClockwise(s,s.active));
  }
});
test("setup actions never leak the hidden types or unrevealed flowers to observers",()=>{
  let s=createGame({setup:true,players:4});
  s=applyAction(s,{type:"choosePlacement",order:"first"});
  const a=legalActions(s)[0],other=(s.active+1)%4;
  assert.deepEqual(actionsFor(s,other),[]);
  assert.equal(projectGame(s,other).board.tiles[a.tile].type,"uncharted-center");
  s=applyAction(s,a);assert.equal(projectGame(s,other).board.tiles[a.tile].type,s.board.tiles[a.tile].type);
  assert.equal(flowerIndex(projectGame(s,other).board).flowers.length,19);
});
