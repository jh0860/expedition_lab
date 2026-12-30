import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyAction} from './game-fixture.js';
import {acquiredCards} from '../src/acquisition-feedback.js';
for(const type of ['forage','guild','ruins'])test(`${type}: reveal is not acquisition; chosen pioneer reward is confirmed exactly once`,()=>{
 let s=createGame();const tile=Object.values(s.board.tiles).find(t=>t.type===type);
 s.players[0].position=tile.vertices[0];s.turn.movement=1;
 let before=s,action={type:'enter',tile:tile.id};s=applyAction(s,action);
 assert.deepEqual(acquiredCards(before,s,action),[]);
 before=s;const id=s.harvestChoice.cards[1];action={type:'chooseHarvest',index:1};s=applyAction(s,action);
 assert.deepEqual(acquiredCards(before,s,action).map(({id,player,source})=>({id,player,source})),[{id,player:0,source:{forage:'Foraging Site',guild:'Guild',ruins:'Ruins'}[type]}]);
});
test('ordinary harvest, shared-Guild teleport harvest, and repeat visits are distinguished',()=>{
 let s=createGame();const guild=Object.values(s.board.tiles).find(t=>t.type==='guild');
 s.players[1].visited.push(guild.id);s.harvested.push(guild.id);s.players[0].hand=['arcanePassage'];
 const top=s.resourceDecks.guild.at(-1),before=s,action={type:'play',index:0,tile:guild.id};
 s=applyAction(s,action);assert.deepEqual(acquiredCards(before,s,action),[]);
 const pending=s,choose={type:"chooseHarvest",index:0};s=applyAction(s,choose);
 assert.equal(acquiredCards(pending,s,choose)[0].id,top);
 assert.equal(acquiredCards(pending,s,choose)[0].source,'Guild');
 s.players[0].hand=['arcanePassage'];const repeat=s;s=applyAction(s,action);assert.deepEqual(acquiredCards(repeat,s,action),[]);
});
test('purchases confirm the actual offer and drawing owned cards does not create acquisition popups',()=>{
 let s=createGame();const market=Object.values(s.board.tiles).find(t=>t.type==='market');
 s.players[0].position=market.vertices[0];s.players[0].treasure=7;
 const id=s.market.offers[0],before=s,action={type:'buy',index:0};s=applyAction(s,action);
 assert.deepEqual(acquiredCards(before,s,action).map(({id,player,source})=>({id,player,source})),[{id,player:0,source:'Marketplace'}]);
 s.players[0].hand=['sereneFocus'];s.players[0].deck=['hike','barter'];const drawBefore=s,draw={type:'play',index:0};
 s=applyAction(s,draw);assert.deepEqual(acquiredCards(drawBefore,s,draw),[]);
});
test('an exhausted resource pile never announces a nonexistent card',()=>{
 let s=createGame();const tile=Object.values(s.board.tiles).find(t=>t.type==='forage');
 s.resourceDecks.forage=[];s.players[0].position=tile.vertices[0];s.turn.movement=1;
 const before=s,action={type:'enter',tile:tile.id};s=applyAction(s,action);assert.deepEqual(acquiredCards(before,s,action),[]);
});
