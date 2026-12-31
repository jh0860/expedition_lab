import test from 'node:test';
import assert from 'node:assert/strict';
import {treasureTransactions} from '../src/treasure-feedback.js';
import {createGame,applyAction} from './game-fixture.js';
import {guardians} from '../src/content.js';
test('coin pickup shows the actual gain and distinguishes overflow at the carry limit',()=>{
 const s=createGame();s.players[0].hand=['barter'];s.players[0].treasure=19;
 let after=applyAction(s,{type:'play',index:0});
 assert.deepEqual(treasureTransactions(s,after,{type:'play',index:0}),[{kind:'gain',player:0,amount:1,from:19,to:20}]);
 s.players[0].hand=['relic'];after=applyAction(s,{type:'play',index:0});
 assert.deepEqual(treasureTransactions(s,after,{type:'play',index:0}).map(e=>[e.kind,e.amount]),[['gain',1],['capacity',19]]);
 s.players[0].treasure=20;after=applyAction(s,{type:'play',index:0});
 assert.deepEqual(treasureTransactions(s,after,{type:'play',index:0}).map(e=>[e.kind,e.amount]),[['capacity',20]]);
});
test('treasure conversion moves coins into Standing; card conversion creates Standing without coins',()=>{
 const s=createGame();s.players[0].treasure=8;s.players[0].bank=4;
 let after=applyAction(s,{type:'bank'});
 assert.deepEqual(treasureTransactions(s,after,{type:'bank'}),[{kind:'convert',player:0,amount:8,from:4,to:12,treasure:0}]);
 s.players[0].hand=['relic'];s.turn.movement=1;after=applyAction(s,{type:'deposit',index:0});
 assert.deepEqual(treasureTransactions(s,after,{type:'deposit',index:0}),[{kind:'card',player:0,amount:25,from:4,to:29,treasure:8}]);
});
test('guardian rewards and defeat track the original player even when defeat advances the turn',()=>{
 const s=createGame();const tile=Object.values(s.board.tiles).find(t=>t.type==='dark');
 s.players[0].position=`t:${tile.id}`;s.encounter={tile:tile.id,...guardians.dark};s.players[0].treasure=4;
 let after=applyAction(s,{type:'resolveCombat'});
 assert.notEqual(after.active,s.active);
 assert.deepEqual(treasureTransactions(s,after,{type:'resolveCombat'}),[{kind:'lost',player:0,amount:4,from:4,to:0}]);
 s.turn.power=20;s.turn.health=20;after=applyAction(s,{type:'resolveCombat'});
 assert.deepEqual(treasureTransactions(s,after,{type:'resolveCombat'}),[{kind:'gain',player:0,amount:3,from:4,to:7}]);
});
test('site takeover is spending, while ordinary turn changes produce no false transactions',()=>{
 const s=createGame();s.commissions.offers=["royal","relations"];const tile=Object.values(s.board.tiles).find(t=>t.type==='training');
 s.players[0].position=`t:${tile.id}`;s.players[0].treasure=5;s.owners[tile.id]=1;
 let after=applyAction(s,{type:'claim'});
 assert.deepEqual(treasureTransactions(s,after,{type:'claim'}),[{kind:'spend',player:0,amount:3,from:5,to:2}]);
 after=applyAction(s,{type:'end'});assert.deepEqual(treasureTransactions(s,after,{type:'end'}),[]);
});
