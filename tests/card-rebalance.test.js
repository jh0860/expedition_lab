import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyAction,legalActions,loadGame,chooseBot} from '../src/game.js';
import {cards,marketDeck,resourceStock,playerStats} from '../src/content.js';
import {effectMessages} from '../src/turn-feedback.js';
function give(s,id){s.market.offers=s.market.offers.map(x=>x===id?null:x);s.market.deck=s.market.deck.filter(x=>x!==id);s.players[0].hand=[id];}
for(const index of [0,1])test(`Supply Cache discards another hand card before drawing two (index ${index})`,()=>{
 let s=createGame();s.players[0].hand=index?['strike','supplyCache']:['supplyCache','strike'];s.players[0].deck=['wander','barter'];s.players[0].discard=[];
 const a={type:'play',index};
 s=applyAction(s,a);
 assert.deepEqual(s.players[0].hand,['strike']);assert.equal(s.players[0].deck.length,2);
 const before=s,choice={type:'chooseHandCard',index:0};s=applyAction(s,choice);
 assert.deepEqual(s.players[0].hand,['barter','wander']);
 assert.deepEqual(s.players[0].discard,['supplyCache','strike']);assert.equal(s.turn.health,0);assert.deepEqual(s.destroyed,[]);
 assert.ok(effectMessages(before,s,choice).lines.includes('+2 cards drawn'));
});
test('Supply Cache needs a different card in hand; discarded targets may be drawn again on a reshuffle',()=>{
 let s=createGame();s.players[0].hand=['supplyCache'];assert.ok(!legalActions(s).some(a=>a.type==='play'));
 s.players[0].hand.push('wander');s.players[0].deck=[];s.players[0].discard=[];
 s=applyAction(s,{type:'play',index:0});
 s=applyAction(s,{type:'chooseHandCard',index:0});
 assert.deepEqual(s.players[0].hand,['wander']);assert.deepEqual(s.players[0].discard,['supplyCache']);
});
test('Unburden supports zero or multiple discards, locks other actions, destroys itself, and saves mid-choice',()=>{
 let s=createGame();give(s,'unburden');
 s=applyAction(s,{type:'play',index:0});assert.deepEqual(legalActions(s),[{type:'finishDiscard'}]);
 s=applyAction(s,{type:'finishDiscard'});assert.equal(s.turn.movement,0);assert.deepEqual(s.destroyed,['unburden']);
 s=createGame();give(s,'unburden');s.players[0].hand.push('wander','strike','barter');
 s=applyAction(s,{type:'play',index:0});
 assert.throws(()=>applyAction(s,{type:'end'}));
 s=applyAction(s,{type:'discardForEnergy',index:1});
 assert.equal(s.turn.movement,2);assert.deepEqual(s.players[0].hand,['wander','barter']);assert.deepEqual(s.players[0].discard,['strike']);
 assert.deepEqual(loadGame({version:11,state:s}),s);
 s=applyAction(s,{type:'discardForEnergy',index:0});
 assert.equal(s.turn.movement,4);assert.equal(s.turn.cardEnergy,4);
 s=applyAction(s,{type:'finishDiscard'});assert.equal(s.discardChoice,null);assert.deepEqual(s.players[0].hand,['barter']);
});
test('Unburden can be resolved in combat and bots select valid discard/finish choices',()=>{
 let s=createGame();give(s,'unburden');s.players[0].hand.push('barter');
 const tile=Object.values(s.board.tiles).find(t=>t.type==='forest');s.players[0].position=tile.vertices[0];s.turn.movement=1;
 s=applyAction(s,{type:'enter',tile:tile.id});s=applyAction(s,{type:'play',index:0});
 const choice=chooseBot(s);assert.ok(legalActions(s).some(a=>JSON.stringify(a)===JSON.stringify(choice)));
 s=applyAction(s,choice);if(s.discardChoice)s=applyAction(s,{type:'finishDiscard'});assert.ok(s.encounter);
});
test('Home Sweet Home returns with treasure, draws one and is unavailable as a combat escape',()=>{
 let s=createGame();give(s,'homeSweetHome');s.players[0].deck=['wander'];s.players[0].treasure=10;
 const tile=Object.values(s.board.tiles).find(t=>t.type==='forage');s.players[0].position=`t:${tile.id}`;
 s=applyAction(s,{type:'play',index:0});
 assert.equal(s.players[0].position,`t:${s.players[0].base}`);assert.equal(s.players[0].treasure,10);assert.equal(s.players[0].bank,0);
 assert.deepEqual(s.players[0].hand,['wander']);assert.deepEqual(s.destroyed,['homeSweetHome']);assert.equal(s.turn.movement,0);
 s=createGame();give(s,'homeSweetHome');const forest=Object.values(s.board.tiles).find(t=>t.type==='forest');s.players[0].position=forest.vertices[0];s.turn.movement=1;
 s=applyAction(s,{type:'enter',tile:forest.id});assert.ok(!legalActions(s).some(a=>a.type==='play'));
});
test('requested stat values, name-only swap, common Passage and uniform market prices are exact',()=>{
 for(const [id,e,p,h] of [['strike',0,1,1],['wildMight',0,2,1],['bolster',0,1,1],['healer',0,0,5],['magicalImbuement',2,2,2],['empower',0,2,2],['ancientBlessing',6,5,5]])
   assert.deepEqual([cards[id].movement||0,cards[id].power||0,cards[id].health||0],[e,p,h],id);
 assert.equal(cards.alchemy.name,'Transmute');assert.equal(cards.alchemy.rarity,'common');assert.equal(cards.alchemy.draw,undefined);
 assert.equal(cards.transmutate.name,'Alchemy');assert.equal(cards.transmutate.rarity,'rare');assert.equal(cards.transmutate.draw,1);
 assert.equal(resourceStock.guild.filter(id=>id==='arcanePassage').length,3);assert.equal(resourceStock.guild.length,19);
 assert.equal(marketDeck.length,8);for(const id of marketDeck){assert.equal(cards[id].cost,5);assert.equal(cards[id].value,5);assert.equal(cards[id].singleUse,true);}
 const s=createGame();assert.equal(playerStats(s.players[0]).health+cards.healer.health,7);
});
test('legacy saves receive the two new market cards and the extra common Passage once',()=>{
 const s=createGame();s.market.deck=s.market.deck.filter(id=>!['unburden','homeSweetHome'].includes(id));s.market.offers=s.market.offers.map(id=>['unburden','homeSweetHome'].includes(id)?null:id);
 s.resourceDecks.guild.splice(s.resourceDecks.guild.indexOf('arcanePassage'),1);
 const loaded=loadGame({version:10,state:s});
 assert.equal([...loaded.market.deck,...loaded.market.offers].filter(id=>id==='unburden').length,1);
 assert.equal([...loaded.market.deck,...loaded.market.offers].filter(id=>id==='homeSweetHome').length,1);
 assert.equal(loaded.resourceDecks.guild.filter(id=>id==='arcanePassage').length,3);
 assert.deepEqual(loadGame({version:11,state:loaded}),loaded);
});
