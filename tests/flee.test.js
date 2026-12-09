import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyAction,legalActions,loadGame} from './game-fixture.js';
for(const tier of ['forest','dark','black'])test(`${tier}: flee returns only to the exact entry vertex and preserves the turn`,()=>{
 let s=createGame();const tile=Object.values(s.board.tiles).find(t=>t.type===tier),entry=tile.vertices[3];
 s.players[0].position=entry;s.players[0].treasure=7;s.players[0].hand=['wildMight'];s.turn.movement=1;
 const rng=s.rng,round=s.round;
 s=applyAction(s,{type:'enter',tile:tile.id});assert.equal(s.turn.movement,0);assert.equal(s.encounterEntry,entry);
 assert.throws(()=>applyAction(s,{type:'exit',to:tile.vertices[0]}));
 assert.throws(()=>applyAction(s,{type:'flee',to:tile.vertices[0]}));
 s=applyAction(s,{type:'play',index:0});
 s=loadGame({version:14,state:s});assert.equal(s.encounterEntry,entry);
 s=applyAction(s,{type:'flee'});
 assert.equal(s.players[0].position,entry);assert.equal(s.encounter,null);assert.equal(s.encounterEntry,null);
 assert.equal(s.turn.movement,0);assert.equal(s.turn.power,2);assert.equal(s.turn.health,1);assert.equal(s.turn.speed,1);
 assert.equal(s.players[0].treasure,7);assert.equal(s.active,0);assert.equal(s.round,round);assert.equal(s.rng,rng);
 assert.ok(!s.cleared.includes(tile.id));assert.deepEqual(s.players[0].discard,['wildMight']);
 assert.ok(!legalActions(s).some(a=>a.type==='flee'));assert.throws(()=>applyAction(s,{type:'enter',tile:tile.id}));
 s.turn.movement=1;s=applyAction(s,{type:'enter',tile:tile.id});assert.equal(s.encounterEntry,entry);assert.equal(s.encounter.loot,tier==='forest'?2:tier==='dark'?3:10);
});
test('legacy pending encounters never invent an entry vertex; malformed saved origins are rejected',()=>{
 let s=createGame();const tile=Object.values(s.board.tiles).find(t=>t.type==='forest');
 s.players[0].position=tile.vertices[0];s.turn.movement=1;s=applyAction(s,{type:'enter',tile:tile.id});
 const bad=structuredClone(s);bad.encounterEntry='missing';assert.throws(()=>loadGame({version:14,state:bad}),/entry vertex/);
 delete s.encounterEntry;s=loadGame({version:13,state:s});assert.equal(s.encounterEntry,null);
 assert.ok(!legalActions(s).some(a=>a.type==='flee'));assert.ok(legalActions(s).some(a=>a.type==='resolveCombat'));
});
