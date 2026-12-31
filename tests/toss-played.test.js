import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyAction,legalActions,loadGame,chooseBot,playedCardIndices} from './game-fixture.js';
import {cards} from '../src/content.js';
import {describeCard} from '../src/card-hand.js';
for(const combat of [false,true])test(`Toss alone can destroy itself with no draw${combat?' during combat':''}`,()=>{
 let s=createGame();s.players[0].hand=['toss'];s.players[0].deck=['hike'];s.players[0].discard=[];
 if(combat){const tile=Object.values(s.board.tiles).find(t=>t.type==='forest');s.players[0].position=tile.vertices[0];s.turn.movement=1;s=applyAction(s,{type:'enter',tile:tile.id});}
 s=applyAction(s,{type:'play',index:0});assert.deepEqual(legalActions(s),[{type:'choosePlayedCard',index:0}]);
 s=loadGame({version:14,state:s});assert.deepEqual(chooseBot(s),{type:'choosePlayedCard',index:0});
 s=applyAction(s,{type:'choosePlayedCard',index:0});
 assert.deepEqual(s.destroyed,['toss']);assert.deepEqual(s.players[0].hand,[]);assert.deepEqual(s.players[0].deck,['hike']);
 assert.deepEqual(s.players[0].discard,[]);assert.deepEqual(s.turn.playedCards,[]);assert.equal(s.handChoice,null);assert.equal(Boolean(s.encounter),combat);
});
test('Toss destroys a played buff without undoing its bonuses or awarding Standing',()=>{
 let s=createGame();s.players[0].hand=['wildMight','wander','toss'];s.players[0].discard=[];
 s=applyAction(s,{type:'play',index:0});s=applyAction(s,{type:'play',index:0});s=applyAction(s,{type:'play',index:0});
 const before=structuredClone(s),index=s.players[0].discard.indexOf('wildMight');
 s=applyAction(s,{type:'choosePlayedCard',index});
 assert.equal(s.turn.power,2);assert.equal(s.turn.health,1);assert.equal(s.turn.speed,1);assert.equal(s.turn.movement,1);
 assert.equal(s.players[0].bank,before.players[0].bank);assert.deepEqual(s.destroyed,['wildMight']);
 assert.deepEqual(s.turn.playedCards,['wander','toss']);assert.ok(s.players[0].discard.includes('toss'));
 assert.deepEqual(s.resourceDecks,before.resourceDecks);
 assert.throws(()=>applyAction(s,{type:'choosePlayedCard',index:0}));
});
test('only current-turn played copies are eligible; older discard, deck and destroyed cards are excluded',()=>{
 let s=createGame();s.players[0].hand=['wander','trinket','toss'];s.players[0].deck=['empower'];s.players[0].discard=['wander','barter'];
 s=applyAction(s,{type:'play',index:0});s=applyAction(s,{type:'play',index:0});s=applyAction(s,{type:'play',index:0});
 assert.deepEqual(playedCardIndices(s),[2,3]);
 assert.throws(()=>applyAction(s,{type:'choosePlayedCard',index:0}));assert.throws(()=>applyAction(s,{type:'choosePlayedCard',index:1}));
 s=applyAction(s,{type:'choosePlayedCard',index:2});
 assert.deepEqual(s.players[0].discard,['wander','barter','toss']);assert.deepEqual(s.turn.playedCards,['toss']);
 assert.deepEqual(s.destroyed,['trinket','wander']);assert.deepEqual(s.players[0].deck,['empower']);
});
test('Toss text exposes optional self-targeting without adding a draw effect',()=>{
 assert.equal(cards.toss.draw,undefined);assert.match(describeCard(cards.toss).join(' '),/including Toss/);
 assert.equal(cards.toss.value,1);assert.equal(cards.toss.rarity,'common');
});
