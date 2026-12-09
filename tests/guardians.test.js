import test from "node:test";
import assert from "node:assert/strict";
import {createGame,applyAction,legalActions,loadGame} from "./game-fixture.js";
import {guardians} from "../src/content.js";
for(const [type,power,health,loot,energy] of [['forest',1,3,2,1],['dark',3,6,3,1],['black',6,10,10,1]]) {
  test(`${type} guardian has requested stats and grants capped treasure plus immediate Energy once`,()=>{
    let s=createGame();
    const tile=Object.values(s.board.tiles).find(t=>t.type===type);
    s.players[0].position=tile.vertices[0];s.players[0].treasure=19;
    s.turn.movement=1;s.turn.power=20;s.turn.health=20;
    s=applyAction(s,{type:'enter',tile:tile.id});
    assert.deepEqual(s.encounter,{tile:tile.id,name:guardians[type].name,power,health,speed:guardians[type].speed,loot,energy});
    assert.equal(s.turn.movement,0);
    s=applyAction(s,{type:'resolveCombat'});
    assert.equal(s.players[0].treasure,20);
    assert.equal(s.turn.movement,energy);
    assert.equal(s.turn.rewardEnergy,energy);
    const exit=legalActions(s).find(a=>a.type==='exit');assert.ok(exit);
    s=applyAction(s,exit);
    s.turn.movement=1;
    s=applyAction(s,{type:'enter',tile:tile.id});
    assert.equal(s.encounter,null);
    assert.equal(s.turn.rewardEnergy,energy);
    assert.equal(s.players[0].treasure,20);
    s=applyAction(s,{type:'end'});
    assert.equal(s.turn.rewardEnergy,0);
  });
}
for(const [type,action] of [['training',{type:'claim'}],['recruit',{type:'recruit',troop:'scout'}]]) test(`${type} is free unowned and costs exactly 3 to take over`,()=>{
  let s=createGame();
  const site=Object.values(s.board.tiles).find(t=>t.type===type);
  s.players[0].position=`t:${site.id}`;
  s=applyAction(s,action);
  assert.equal(s.players[0].treasure,0);
  s=applyAction(s,{type:'end'});
  s.players[1].position=`t:${site.id}`;
  s.players[1].treasure=2;
  assert.throws(()=>applyAction(s,action));
  s.players[1].treasure=3;
  s=applyAction(s,action);
  assert.equal(s.players[1].treasure,0);
  assert.equal(s.owners[site.id],1);
  assert.equal(s.players[0][type==='training'?'camp':'recruitSite'],null);
});
test('old saves upgrade pending guardians and takeover costs, retaining resources and cleared tiles',()=>{
  const s=createGame();
  const tile=Object.values(s.board.tiles).find(t=>t.type==='black');
  s.config.takeoverCost=2;
  s.encounter={tile:tile.id,name:'Old guardian',power:3,health:6,loot:5,speed:2};
  s.players[0].position=`t:${tile.id}`;
  const loaded=loadGame({version:7,state:s});
  assert.equal(loaded.config.takeoverCost,3);
  assert.deepEqual(loaded.encounter,{tile:tile.id,...guardians.black});
  assert.equal(s.encounter.power,3);
  assert.deepEqual(loadGame({version:8,state:loaded}),loaded);
});
