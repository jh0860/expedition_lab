import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyAction,loadGame} from './game-fixture.js';
import {guardians,playerStats,combatOdds,cards} from '../src/content.js';
import {turnSummary} from '../src/turn-feedback.js';
test('Speed determines initiative and ties alone use the coin flip',()=>{
 for(const [speed,rng,win] of [[4,1000,true],[2,0,false],[3,0,true],[3,1000,false]]) {
  let s=createGame(),tile=Object.values(s.board.tiles).find(t=>t.type==='dark');
  s.players[0].position=`t:${tile.id}`;s.encounter={tile:tile.id,...guardians.dark};
  s.turn.power=2;s.turn.health=2;s.turn.speed=speed-2;s.rng=rng;
  assert.equal(combatOdds(3,4,speed,guardians.dark),speed===3?.5:Number(win));
  s=applyAction(s,{type:'resolveCombat'});
  assert.equal(s.cleared.includes(tile.id),win);
 }
});
test('Scout has independent permanent Speed and Energy bonuses; card Speed stacks only for the current turn',()=>{
 let s=createGame();const recruit=Object.values(s.board.tiles).find(t=>t.type==='recruit');
 s.players[0].position=`t:${recruit.id}`;s=applyAction(s,{type:'recruit',troop:'scout'});
 assert.equal(playerStats(s.players[0]).speed,3);assert.equal(s.turn.movement,1);
 s.players[0].hand=['wildMight','magicalImbuement','ancientBlessing'];
 for(let i=0;i<3;i++)s=applyAction(s,{type:'play',index:0});
 assert.equal(s.turn.speed,5);assert.equal(turnSummary(s).speed,8);
 s=applyAction(s,{type:'end'});s=applyAction(s,{type:'end'});
 assert.equal(s.active,0);assert.equal(s.turn.speed,0);assert.equal(turnSummary(s).speed,3);
});
test('all forest victories grant one Energy, with existing treasure and distinct Speed tiers',()=>{
 assert.deepEqual(Object.values(guardians).map(g=>[g.speed,g.loot,g.energy]),[[2,2,1],[3,3,1],[4,10,1]]);
 assert.deepEqual([cards.wildMight.speed,cards.magicalImbuement.speed,cards.ancientBlessing.speed],[1,1,3]);
});
test('legacy saves upgrade pending guardian initiative/rewards and retain a valid current Speed bonus',()=>{
 let s=createGame();const tile=Object.values(s.board.tiles).find(t=>t.type==='black');
 s.encounter={tile:tile.id,name:'Black Forest guardian',power:6,health:10,speed:2,loot:10,energy:2};
 delete s.turn.speed;
 s=loadGame({version:12,state:s});assert.equal(s.turn.speed,0);assert.equal(s.encounter.speed,4);assert.equal(s.encounter.energy,1);
 assert.deepEqual(loadGame({version:13,state:s}),s);
});

test('pending Dark Forest fights in current saves use the reduced treasure reward',()=>{
 const s=createGame();const tile=Object.values(s.board.tiles).find(t=>t.type==='dark');
 s.encounter={tile:tile.id,...guardians.dark,loot:5};
 const loaded=loadGame({version:13,state:s});
 assert.equal(loaded.encounter.loot,3);assert.equal(loaded.encounter.energy,1);
});
