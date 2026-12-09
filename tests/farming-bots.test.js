import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,chooseBot,applyAction,legalActions} from './game-fixture.js';
import {botStrategies,choosePioneer,isPlainIncome} from '../src/bots.js';
for(const bot of ['forager','guildFarmer','mineFarmer']){
 test(`${bot} aggressively converts Barter from every owned zone`,()=>{
  for(const zone of ['hand','deck','discard']){
   let s=createGame({bots:[bot,'opportunist']});const p=s.players[0];p.hand=[];p.deck=Array(6).fill('wander');p.discard=[];p[zone].push('barter');s.turn.movement=1;
   let a=chooseBot(s);for(let i=0;i<3 && a.type!=='deposit';i++){assert.ok(['play','bank'].includes(a.type));s=applyAction(s,a);a=chooseBot(s);}
   assert.equal(a.type,'deposit');assert.equal(s.players[0][a.zone||'hand'][a.index],'barter');
  }
 });
 test(`${bot} prefers destroying plain income over engine cards and keeps cantrip income`,()=>{
  let s=createGame({bots:[bot,'opportunist']});s.players[0].hand=['recycle','goldPanning','preciousCache'];s.players[0].deck=[];s.players[0].discard=[];
  s=applyAction(s,{type:'play',index:0});const a=chooseBot(s);assert.equal(a.type,'chooseHandCard');assert.equal(s.players[0].hand[a.index],'preciousCache');
  const profile=botStrategies[bot];assert.ok(profile[profile.farmResource]>profile.forage || profile.farmResource==='forage');
  const before=JSON.stringify(s);assert.ok(legalActions(s).some(x=>JSON.stringify(x)===JSON.stringify(a)));assert.equal(JSON.stringify(s),before);
 });
 test(`${bot} prefers an engine reward to non-cantrip income`,()=>{
  const s=createGame({bots:[bot,'opportunist']});s.harvestChoice={cards:['trinket','hike']};
  assert.deepEqual(choosePioneer(s,[{type:'chooseHarvest',index:0},{type:'chooseHarvest',index:1}],bot),{type:'chooseHarvest',index:1});
 });
}
test('plain-income classification includes Barter and Precious Cache but excludes cantrips',()=>{
 assert.equal(isPlainIncome('barter'),true);assert.equal(isPlainIncome('preciousCache'),true);assert.equal(isPlainIncome('relic'),true);
 for(const id of ['goldPanning','alchemy','transmutate'])assert.equal(isPlainIncome(id),false);
});
