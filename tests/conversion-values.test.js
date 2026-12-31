import test from 'node:test';
import assert from 'node:assert/strict';
import {cards,resources,marketDeck} from '../src/content.js';
import {createGame,applyAction} from './game-fixture.js';
import {describeCard} from '../src/card-hand.js';
test('source-based conversion values apply to every card from every owned zone, preserving exceptions and costs',()=>{
 const expected={wander:1,strike:1,barter:1};
 for(const [pile,ids] of Object.entries(resources))for(const id of ids)expected[id]={forage:1,guild:2,mine:4,ruins:10}[pile];
 for(const id of marketDeck)expected[id]=cards[id].cost;
 expected.preciousCache=5;
 for(const id of ['sword','longbow','leatherArmor','plateArmor'])expected[id]=0;
 expected.trinket=7;expected.relic=25;
 assert.deepEqual(Object.keys(expected).sort(),Object.keys(cards).sort());
 for(const [id,value] of Object.entries(expected)) {
  assert.equal(cards[id].value,value,id);
  if(cards[id].slot)continue;
  for(const zone of ['hand','deck','discard']) {
   let s=createGame({goal:1000});const p=s.players[0];p.hand=[];p.deck=[];p.discard=[];p[zone]=[id];p.bank=4;p.treasure=6;s.turn.movement=1;
   s=applyAction(s,{type:'deposit',...(zone==='hand'?{}:{zone}),index:0});
   assert.equal(s.players[0].bank,4+value,`${id} from ${zone}`);assert.equal(s.turn.movement,0);
   assert.equal(s.players[0][zone].length,0);assert.equal(s.players[0].treasure,6);assert.equal(s.turn.power,0);assert.equal(s.turn.health,0);
  }
 }
 assert.ok(describeCard(cards.trinket).includes('Gain 5 carried treasure.'));
 assert.ok(describeCard(cards.relic).includes('Gain 20 carried treasure.'));
});
