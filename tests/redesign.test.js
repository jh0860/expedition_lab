import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,legalActions,applyAction,loadGame,previewCombat} from '../src/game.js';
import {cards,playerStats,resourceStock,cacheStock} from '../src/content.js';
import {mountainEdges,edge,chartedFlowers} from '../src/traversal.js';
import {flowerIndex,isRevealed} from '../src/discovery.js';
import {projectGame,actionsFor} from '../backend/rooms.js';

function fixture(...hand){
  const s=createGame({fog:false,goal:200});
  Object.assign(s.players[0],{hand,deck:['barter','strike','wander','hike','barter','wander'],discard:[]});
  return s;
}
const play=(s,index=0,mode)=>applyAction(s,{type:'play',index,...(mode?{mode}:{})});
const end=s=>applyAction(s,{type:'end'});
const choose=(s,index=0)=>applyAction(s,legalActions(s)[index]);
const tile=(s,type)=>Object.values(s.board.tiles).find(t=>t.type===type&&!s.cleared.includes(t.id));
const resume=s=>loadGame({version:22,state:s});
function arrive(s,type){
  const t=tile(s,type);
  s.players[0].position=t.vertices[0];s.turn.movement++;
  return applyAction(s,{type:'enter',tile:t.id});
}
test('Mountaineer crosses one Mountain–Forest edge for one Energy without opening it permanently',()=>{
  let s=fixture('mountaineer');
  const m=mountainEdges(s).find(m=>{
    const [a,b]=edge(s,m).map(id=>s.board.vertices[id]);
    return a.tiles.some(id=>b.tiles.includes(id)&&s.board.tiles[id].type==='dark');
  });
  const [a,b]=edge(s,m);s.players[0].position=a;
  s=play(s);
  const climb=legalActions(s).find(x=>x.to===b);
  assert.ok(climb.climb);s=applyAction(s,climb);
  assert.equal(s.turn.movement,0);assert.equal(s.turn.climbs,0);
  assert.ok(!s.board.vertices[b].neighbors.includes(a));
});
test('Rope Bridge opens both directions, survives loading and never mutates a past board',()=>{
  const initial=fixture('ropeBridge');
  const s=play(initial),a=legalActions(s)[0],[x,y]=edge(s,a);
  const next=resume(applyAction(s,a));
  assert.ok(!initial.board.vertices[x].neighbors.includes(y));
  assert.ok(next.board.vertices[x].neighbors.includes(y)&&next.board.vertices[y].neighbors.includes(x));
  assert.deepEqual(next.destroyed,['ropeBridge']);
  assert.equal(end(next).bridges.length,1);
});
test('Camouflage discards once then crosses for free without loot or clearing even a Black Forest',()=>{
  let s=fixture('camouflage','strike');
  const t=tile(s,'black');s.players[0].position=t.vertices[0];s.players[1].position=t.vertices[1];
  s=choose(play(s));
  assert.ok(legalActions(s).every(a=>!t.vertices.slice(0,2).includes(a.to)));
  s=applyAction(s,legalActions(s).find(a=>a.to===t.vertices[3]));
  assert.equal(s.players[0].position,t.vertices[3]);
  assert.deepEqual(s.players[0].discard,['camouflage','strike']);assert.equal(s.encounter,null);
  assert.equal(s.players[0].treasure+s.cleared.length+s.turn.movement,0);
});
test('Echo resolves one physical consumable twice and resets at cleanup',()=>{
  let s=play(play(fixture('echo','journey')));
  assert.equal(s.turn.movement,10);assert.deepEqual(s.destroyed,['journey']);
  assert.deepEqual(s.turn.plays,['echo','journey']);
  s=play(play(fixture('echo','timeLord')));
  assert.equal(s.players[0].extraTurns,2);
  assert.equal(end(end(s)).active,0);assert.equal(end(end(end(s))).active,1);
  assert.equal(end(play(fixture('echo'))).turn.echo,0);
});
test('Echo repeats a discard and draw only with a valid target, and pays spell costs twice',()=>{
  let s=play(play(fixture('echo','supplyCache','strike')));
  s=choose(s);assert.equal(s.handChoice.card,'supplyCache');
  s=choose(resume(s));assert.equal(s.players[0].hand.length,3);assert.equal(s.repeat,null);
  s=fixture('echo','forbiddenKnowledge');s.players[0].treasure=5;
  s=play(play(s));assert.equal(s.players[0].treasure,2);assert.equal(s.players[0].hand.length,2);
  s=fixture('echo','forbiddenKnowledge');s.players[0].treasure=6;
  s=play(play(s));assert.equal(s.players[0].treasure,0);assert.equal(s.players[0].hand.length,4);
});
test('Arcane Momentum and Gathering Strength count physical plays, including cards that left play',()=>{
  let s=fixture('trinket','wildMight','arcaneMomentum','gatheringStrength');
  s=play(play(play(s)));assert.equal(s.turn.movement,2);assert.equal(s.players[0].hand.length,2);
  s=play(s);assert.equal(s.turn.power,5);
  assert.equal(play(fixture('arcaneMomentum')).turn.movement,0);
});
test('Preservation adds a sixth card after cleanup and hides it from the other seat',()=>{
  let s=choose(play(fixture('preservation','relic')));
  assert.deepEqual(projectGame(s,1).turn.preserved,[null]);
  s=end(resume(s));assert.equal(s.players[0].hand.length,6);assert.equal(s.players[0].hand.at(-1),'relic');
});
test('Prophecy peeks privately and chooses the next draw, including across a reshuffle',()=>{
  let s=play(fixture('prophecy'));
  assert.deepEqual(s.effectChoice.peek,['wander','barter','hike']);
  assert.equal(projectGame(s,1).effectChoice,null);assert.deepEqual(actionsFor(s,1),[]);
  s=choose(s,1);s=choose(resume(s),1);
  assert.deepEqual(s.players[0].hand,['barter']);assert.deepEqual(s.players[0].deck.slice(-2),['wander','hike']);
  s=fixture('prophecy');s.players[0].deck=['strike'];s.players[0].discard=['hike'];
  s=choose(play(s));assert.deepEqual(s.players[0].deck,['hike']);assert.equal(s.effectChoice,null);
});
test('Transfiguration uses either stat mode, pays the discard and draws once',()=>{
  for(const mode of ['power','energy']){
    let s=play(fixture('transfiguration','barter'),0,mode);
    assert.equal(s.handChoice.kind,'discard');s=choose(s);
    assert.equal(s.players[0].hand.length,1);
    assert.deepEqual([s.turn.movement,s.turn.power,s.turn.health],mode==='energy'?[2,0,0]:[0,2,2]);
  }
});
test('Blood Magic and combat wounds reduce current Health until the next turn',()=>{
  let s=fixture('bloodMagic');
  assert.throws(()=>play(s),/Illegal/);
  s.players[0].Armor='plateArmor';
  s=play(s);assert.equal(s.players[0].hand.length,2);
  s.turn.power=1;s=arrive(s,'forest');
  assert.equal(previewCombat(s).troop.health,4);
  s=applyAction(s,{type:'resolveCombat'});
  assert.equal(s.turn.damage,4);
  s=arrive(resume(s),'forest');assert.equal(previewCombat(s).troop.health,2);
  s=applyAction(s,{type:'flee'});assert.equal(s.turn.health,-4);
  s=end(end(s));assert.equal(s.turn.damage,0);assert.equal(s.turn.health,0);
  assert.equal(playerStats(s.players[0]).health,6);
});
test('Prospector counts distinct explored resource types, Gemstone checks starting treasure and Smelter caps at four',()=>{
  let s=fixture('prospector','gemstone','smelter','relic');s.turn.commission.types=['guild','mine'];s.players[0].treasure=7;
  s=play(s);assert.equal(s.players[0].treasure,10);
  s=play(s);assert.equal(s.players[0].treasure,15);
  s=choose(play(s));assert.equal(s.players[0].treasure,19);assert.ok(s.players[0].discard.includes('relic'));
  assert.equal(play(fixture('gemstone')).players[0].treasure,3);
});
test('Royal Shipment and Philosopher’s Stone convert remotely with separate limits, Stone draws and stays',()=>{
  let s=fixture('royalShipment','philosophersStone','trinket');
  s.players[0].position=tile(s,'town').vertices[0];s.players[0].treasure=8;
  s=play(s);assert.equal(legalActions(s).length,6);
  s=choose(s,4);assert.equal(s.players[0].treasure,4);assert.equal(s.players[0].bank,4);
  s=choose(play(s));assert.equal(s.players[0].bank,11);assert.equal(s.players[0].hand.length,1);
  assert.equal(s.players[0].treasure,4);assert.ok(s.players[0].discard.includes('philosophersStone'));
  assert.equal(play(fixture('crumblingTome')).players[0].hand.length,3);
});
test('Mine equipment is face up immediately, one per slot, replaceable, and persists across turns',()=>{
  let s=fixture();s.resourceDecks.mine=['longbow','leatherArmor','sword'];
  s=choose(arrive(s,'mine'));assert.equal(s.players[0].Weapon,'sword');assert.equal(s.players[0].discard.length,0);
  const nextMine=()=>Object.values(s.board.tiles).find(t=>t.type==='mine'&&!s.harvested.includes(t.id));
  const visit=()=>{const t=nextMine();s.players[0].position=t.vertices[0];s.turn.movement=1;return applyAction(s,{type:'enter',tile:t.id});};
  s=choose(visit());assert.deepEqual(playerStats(s.players[0]),{power:3,health:3,speed:3,movement:0});
  s=visit();assert.equal(s.effectChoice.card,'longbow');
  const keep=choose(s,1);assert.equal(keep.players[0].Weapon,'sword');
  s=choose(resume(s));assert.deepEqual(s.destroyed,['sword']);
  s=arrive(end(end(s)),'forest');assert.equal(previewCombat(s).troop.power,4);
  s.players[0].Armor='plateArmor';assert.equal(previewCombat(s).troop.power,2);
});
test('Ancient Map reaches charted unexplored sites and triggers encounters, with no hidden targets',()=>{
  let s=createGame();s.players[0].hand=['ancientMap'];s=play(s);
  assert.equal(legalActions(s).length,7);assert.ok(legalActions(s).every(a=>isRevealed(s,a.tile)));
  s=play(fixture('ancientMap'));
  const go=type=>applyAction(s,legalActions(s).find(a=>a.tile===tile(s,type).id));
  assert.ok(go('guild').harvestChoice.pioneer);
  assert.ok(go('mountain').players[0].position.startsWith('t:'));
  const fight=resume(go('black'));
  assert.equal(applyAction(fight,{type:'flee'}).players[0].position,s.players[0].position);
});
test('Tectonic Shift moves terrain, site markers, troops inside and clearings while preserving vertex occupants',()=>{
  let s=fixture('tectonicShift');
  const flowers=chartedFlowers(s),find=type=>flowers.find(f=>s.board.tiles[f.id].type===type);
  const a=find('training'),b=find('mine'),v=b.vertices[0];
  const old=s.board;s.players[0].position=v;s.players[1].position='t:'+a.id;
  s.players[1].camp=a.id;s.owners[a.id]=1;s.harvested=[b.id];s.players[0].visited=[b.id];
  const cleared=b.tiles.find(id=>old.tiles[id].type==='dark');s.cleared=[cleared];
  s=play(s);assert.equal(legalActions(s).length,18);
  s=applyAction(s,{type:'effect',tile:a.id});assert.equal(legalActions(s).length,17);
  s=applyAction(resume(s),{type:'effect',tile:b.id});
  assert.equal(s.board.tiles[a.id].type,'mine');assert.equal(old.tiles[a.id].type,'training');
  assert.equal(s.players[0].position,v);assert.equal(s.players[1].position,'t:'+b.id);
  assert.deepEqual(s.harvested,[a.id]);assert.deepEqual(s.players[0].visited,[a.id]);
  assert.equal(s.owners[b.id],1);assert.equal(s.players[1].camp,b.id);
  assert.equal(s.cleared[0],a.tiles[b.tiles.indexOf(cleared)]);
  for(let i=0;i<7;i++)assert.equal(old.tiles[a.tiles[i]].type,s.board.tiles[b.tiles[i]].type);
  for(const v of Object.values(s.board.vertices))for(const n of v.neighbors)assert.ok(s.board.vertices[n].neighbors.includes(v.id));
  assert.equal(flowerIndex(s.board).flowers.length,19);assert.deepEqual(s.destroyed,['tectonicShift']);
});
test('older fixed Mine saves keep their remaining stock and exchange retired Healers for Empower',()=>{
  const s=fixture('healer');s.resourceStockVersion=3;s.resourceDecks=structuredClone(cacheStock);
  s.resourceDecks.guild[s.resourceDecks.guild.indexOf('empower')]='healer';
  const loaded=loadGame({version:21,state:s});
  assert.deepEqual(loaded.players[0].hand,['empower']);assert.equal(cards.healer,undefined);
  assert.equal(loaded.resourceDecks.mine.length,6);assert.equal(resourceStock.mine.length,21);
});
