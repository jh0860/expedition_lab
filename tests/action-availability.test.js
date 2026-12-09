import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,legalActions} from './game-fixture.js';
import {unavailableActions} from '../src/action-menu.js';
test('unaffordable site takeover remains a disabled presentation option, never a legal action',()=>{
 for(const type of ['training','recruit']) {
  const s=createGame(),site=Object.values(s.board.tiles).find(t=>t.type===type);
  s.players[0].position=`t:${site.id}`;s.owners[site.id]=1;s.players[0].treasure=2;
  const actionType=type==='training'?'claim':'recruit';
  assert.ok(!legalActions(s).some(a=>a.type===actionType));
  assert.equal(unavailableActions(s,legalActions(s)).find(row=>row.action.type===actionType).reason,'Need 1 more carried treasure');
  s.players[0].treasure=3;
  assert.ok(legalActions(s).some(a=>a.type===actionType));
  assert.ok(!unavailableActions(s,legalActions(s)).some(row=>row.action.type===actionType));
 }
});
test('zero Energy exposes exits and card conversions with a reason; combat suppresses unavailable world actions',()=>{
 const s=createGame();
 const rows=unavailableActions(s,legalActions(s));
 assert.ok(rows.some(row=>row.action.type==='exit' && row.reason==='Need 1 Energy'));
 assert.ok(rows.some(row=>row.action.type==='deposit' && row.reason==='Need 1 Energy'));
 assert.ok(rows.every(row=>!legalActions(s).some(a=>JSON.stringify(a)===JSON.stringify(row.action))));
 s.turn.movement=1;
 assert.ok(!unavailableActions(s,legalActions(s)).some(row=>['exit','deposit'].includes(row.action.type)));
 s.encounter={};assert.deepEqual(unavailableActions(s,legalActions(s)),[]);
});
test('market purchases at the current location show the treasure shortfall',()=>{
 const s=createGame(),market=Object.values(s.board.tiles).find(t=>t.type==='market');
 s.players[0].position=market.vertices[0];s.players[0].treasure=0;
 assert.equal(unavailableActions(s,legalActions(s)).filter(row=>row.action.type==='buy').length,2);
 s.players[0].treasure=20;
 assert.equal(unavailableActions(s,legalActions(s)).filter(row=>row.action.type==='buy').length,0);
});
