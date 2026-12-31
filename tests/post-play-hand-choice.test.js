import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyAction,legalActions,loadGame,chooseBot} from './game-fixture.js';
for(const [id,kind,drawCount] of [['supplyCache','discard',2],['toss','destroy',0],['recycle','destroy',2]])for(const combat of [false,true])test(`${id} chooses a remaining hand card after play${combat?' in combat':''}`,()=>{
 let s=createGame();s.players[0].hand=[id,'wander','barter'];s.players[0].deck=['hike','empower'];s.players[0].discard=[];
 if(combat){const tile=Object.values(s.board.tiles).find(t=>t.type==='forest');s.players[0].position=tile.vertices[0];s.turn.movement=1;s=applyAction(s,{type:'enter',tile:tile.id});}
 assert.ok(legalActions(s).some(a=>JSON.stringify(a)===JSON.stringify({type:'play',index:0})));
 s=applyAction(s,{type:'play',index:0});
 assert.deepEqual(s.handChoice,{card:id,kind,draw:drawCount});
 assert.deepEqual(s.players[0].hand,['wander','barter']);assert.deepEqual(s.players[0].deck,['hike','empower']);
 assert.deepEqual(legalActions(s),[{type:'chooseHandCard',index:0},{type:'chooseHandCard',index:1},...(id==='toss'?[{type:'choosePlayedCard',index:0}]:[])]);
 assert.throws(()=>applyAction(s,{type:'end'}));assert.throws(()=>applyAction(s,{type:'play',index:0}));
 if(combat)assert.throws(()=>applyAction(s,{type:'resolveCombat'}));
 assert.deepEqual(loadGame({version:12,state:s}),s);
 const bot=chooseBot(s);assert.ok(legalActions(s).some(a=>JSON.stringify(a)===JSON.stringify(bot)));
 s=applyAction(s,{type:'chooseHandCard',index:1});
 assert.equal(s.handChoice,null);assert.equal(s.players[0].hand[0],'wander');assert.equal(s.players[0].hand.length,1+drawCount);
 assert.equal(s.destroyed.includes('barter'),kind==='destroy');assert.equal(s.players[0].discard.includes('barter'),kind==='discard');
 assert.equal(Boolean(s.encounter),combat);
});
test('invalid pending hand selections are rejected without altering the state',()=>{
 let s=createGame();s.players[0].hand=['recycle','wander'];s=applyAction(s,{type:'play',index:0});
 const before=JSON.stringify(s);
 assert.throws(()=>applyAction(s,{type:'chooseHandCard',index:1}));assert.equal(JSON.stringify(s),before);
 const bad=structuredClone(s);bad.handChoice.draw=20;assert.throws(()=>loadGame({version:12,state:bad}),/pending hand choice/);
});
