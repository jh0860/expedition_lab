import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyAction,legalActions,loadGame} from '../src/game.js';
import {cards,resourceStock,cardEffect,marketDeck} from '../src/content.js';
import {describeCard} from '../src/card-hand.js';
import {effectMessages} from '../src/turn-feedback.js';
for(const id of ['toss','recycle'])for(const index of [0,1])test(`${id} destroys the selected other card when its own hand index is ${index}`,()=>{
 let s=createGame();s.players[0].hand=index?['wander',id]:[id,'wander'];s.players[0].deck=['barter'];
 const before=s,stock=structuredClone(s.resourceDecks),action={type:'play',index,destroyIndex:1-index};
 assert.ok(legalActions(s).some(a=>JSON.stringify(a)===JSON.stringify(action)));
 s=applyAction(s,action);
 assert.deepEqual(s.destroyed,['wander']);assert.equal(s.players[0].bank,0);
 assert.deepEqual(s.players[0].hand,id==='recycle'?['barter']:[]);
 assert.deepEqual(s.players[0].discard,[id]);
 assert.deepEqual(s.resourceDecks,stock);
 assert.ok(effectMessages(before,s,action).lines.includes('Destroyed Wander'));
 if(id==='recycle')assert.ok(effectMessages(before,s,action).lines.includes('+1 cards drawn'));
 assert.deepEqual(loadGame({version:10,state:s}),s);
});
test('destruction requires another hand card and works inside combat',()=>{
 let s=createGame();s.players[0].hand=['recycle'];
 assert.ok(!legalActions(s).some(a=>a.type==='play'));
 assert.throws(()=>applyAction(s,{type:'play',index:0,destroyIndex:0}));
 s.players[0].hand=['toss','barter'];s.players[0].deck=[];
 const tile=Object.values(s.board.tiles).find(t=>t.type==='forest');
 s.players[0].position=tile.vertices[0];s.turn.movement=1;
 s=applyAction(s,{type:'enter',tile:tile.id});
 s=applyAction(s,{type:'play',index:0,destroyIndex:1});
 assert.deepEqual(s.destroyed,['barter']);assert.ok(s.encounter);
});
test('every destroy-on-use card describes self-destruction inside its rules text',()=>{
 for(const id of ['trinket','relic',...marketDeck])assert.ok(describeCard(cards[id]).includes('Destroy this card after use.'),id);
 assert.ok(!describeCard(cards.toss).some(text=>text.includes('this card after use')));
 assert.match(describeCard(cards.recycle).join(' '),/Destroy a card from your hand\. Draw 1 card/);
});
test('combat card changes add Health but never add Power to a Health-only card',()=>{
 const expected={strike:[2,1],wildMight:[3,1],supplyCache:[0,3],healer:[0,6],magicalImbuement:[2,1],ancientBlessing:[6,6],bolster:[2,1],empower:[3,1]};
 for(const [id,stats] of Object.entries(expected))assert.deepEqual([cards[id].power||0,cards[id].health||0],stats,id);
 assert.deepEqual([cardEffect(cards.clearTheWay,{mode:'power'}).power,cardEffect(cards.clearTheWay,{mode:'power'}).health],[2,1]);
 assert.equal(cardEffect(cards.clearTheWay,{mode:'energy'}).health,0);
 assert.equal(resourceStock.forage.filter(id=>id==='toss').length,3);
 assert.equal(resourceStock.guild.filter(id=>id==='recycle').length,3);
});
