import test from 'node:test';
import assert from 'node:assert/strict';
import {combatSequence} from '../src/combat.js';
import {createGame,previewCombat,applyAction} from './game-fixture.js';
import {guardians,combatOdds} from '../src/content.js';
test('strike playback clamps health, alternates, and stops immediately at lethal damage',()=>{
 const fight=combatSequence({power:2,health:4},{power:1,health:3},true);
 assert.deepEqual(fight.strikes,[
  {attacker:'troop',target:'guardian',damage:2,health:{troop:4,guardian:1}},
  {attacker:'guardian',target:'troop',damage:1,health:{troop:3,guardian:1}},
  {attacker:'troop',target:'guardian',damage:2,health:{troop:3,guardian:0}},
 ]);assert.equal(fight.won,true);
 assert.deepEqual(combatSequence({power:1,health:2},{power:6,health:10},false).health,{troop:0,guardian:10});
});
test('sequence winner agrees with combat thresholds across guardian tiers and initiatives',()=>{
 for(const monster of Object.values(guardians))for(let power=1;power<=12;power++)for(let health=1;health<=18;health++)for(const first of [true,false]) {
  const result=combatSequence({power,health},monster,first);
  assert.equal(result.won,Boolean(combatOdds(power,health,monster.speed+(first?1:-1),monster)));
  assert.equal(result.strikes.at(-1).health[result.won?'guardian':'troop'],0);
 }
});
test('preview includes buffs, never consumes RNG, and matches resolution for win/loss and tie outcomes',()=>{
 for(const [speed,rng] of [[2,0],[2,1000],[0,0]]) {
  const s=createGame();const tile=Object.values(s.board.tiles).find(t=>t.type==='dark');
  s.players[0].position=`t:${tile.id}`;s.encounter={tile:tile.id,...guardians.dark};
  s.turn.power=2;s.turn.health=2;s.turn.speed=speed;s.rng=rng;
  const original=structuredClone(s),fight=previewCombat(s);
  assert.deepEqual(s,original);assert.deepEqual(fight,previewCombat(s));
  assert.equal(fight.troop.health,4);assert.equal(fight.troop.power,3);
  const after=applyAction(s,{type:'resolveCombat'});
  assert.equal(after.cleared.includes(tile.id),fight.won);
  assert.deepEqual(s,original);
 }
});
