import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyAction,legalActions,loadGame} from './game-fixture.js';
import {cards,resources,resourceStock,rarityCopies} from '../src/content.js';
import {describeCard} from '../src/card-hand.js';
const count=(list,id)=>list.filter(x=>x===id).length;
function visit(s,tile){s.players[s.active].position=tile.vertices[0];s.turn.movement=1;return applyAction(s,{type:'enter',tile:tile.id});}
test('finite setup has exact rarity multiplicities and fixed starter/market counts',()=>{
 const s=createGame();
 for(const [type,total] of [['forage',20],['guild',20],['mine',6],['ruins',4]]) {
  assert.equal(s.resourceDecks[type].length,total);
  for(const id of resources[type])assert.equal(count(s.resourceDecks[type],id),id==="preciousCache"?6:rarityCopies[cards[id].rarity]);
 }
 assert.equal(s.players[0].hand.length+s.players[0].deck.length,10);
 assert.equal(s.market.deck.length+s.market.offers.filter(Boolean).length,7);
 assert.ok(Object.values(cards).every(card=>rarityCopies[card.rarity]));
});
test('pioneer takes the final card directly and empty piles never refill for another visitor',()=>{
 let s=createGame();const tile=Object.values(s.board.tiles).find(t=>t.type==='ruins');
 s.resourceDecks.ruins=['relic'];s.resourceTaken.ruins=resourceStock.ruins.filter(id=>id!=='relic');
 s=visit(s,tile);
 assert.equal(s.harvestChoice,null);assert.deepEqual(s.players[0].discard,['relic']);
 assert.equal(s.resourceDecks.ruins.length,0);
 s=applyAction(s,{type:'end'});s=visit(s,tile);
 assert.equal(s.harvestChoice,null);assert.equal(s.players[1].discard.length,0);
 assert.equal(s.resourceDecks.ruins.length,0);
 assert.deepEqual(loadGame({version:9,state:s}),s);
});
test('pioneer may see identical copies and only the chosen copy leaves the finite stock',()=>{
 let s=createGame();const tile=Object.values(s.board.tiles).find(t=>t.type==='forage');
 s.resourceDecks.forage=['hike','hike'];s.resourceTaken.forage=[...resourceStock.forage];
 s.resourceTaken.forage.splice(s.resourceTaken.forage.indexOf('hike'),2);
 s=visit(s,tile);assert.deepEqual(s.harvestChoice.cards,['hike','hike']);
 s=applyAction(s,{type:'chooseHarvest',index:1});
 assert.deepEqual(s.resourceDecks.forage,['hike']);assert.deepEqual(s.players[0].discard,['hike']);
 assert.deepEqual(loadGame({version:9,state:s}),s);
});
for(const [id,stat,value,draw] of [['goldPanning','treasure',1,1],['bolster','power',1,1],['momentum','movement',1,1],['sereneFocus',null,0,2],['transmutate','treasure',2,1],['empower','power',2,1],['refresh','movement',2,1]])test(`${id} grants its resource and draws the requested cards`,()=>{
 let s=createGame();s.players[0].hand=[id];s.players[0].deck=['barter','strike','wander'];
 s=applyAction(s,{type:'play',index:0});
 assert.equal(s.players[0].hand.length,draw);
 if(stat)assert.equal(stat==='treasure'?s.players[0].treasure:s.turn[stat],value);
 assert.ok(s.players[0].discard.includes(id));
});
test('Clear the Way requires exactly one explicit mode, on the map and in combat',()=>{
 for(const combat of [false,true])for(const mode of ['energy','power']) {
  let s=createGame();s.players[0].hand=['clearTheWay'];
  if(combat){const tile=Object.values(s.board.tiles).find(t=>t.type==='forest');s=visit(s,tile);}
  const plays=legalActions(s).filter(a=>a.type==='play');
  assert.deepEqual(plays,[{type:'play',index:0,mode:'energy'},{type:'play',index:0,mode:'power'}]);
  assert.throws(()=>applyAction(s,{type:'play',index:0}));
  s=applyAction(s,{type:'play',index:0,mode});
  assert.equal(s.turn.movement,mode==='energy'?1:0);assert.equal(s.turn.power,mode==='power'?1:0);
 }
 assert.match(describeCard(cards.clearTheWay).join(' '),/Choose one/);
});
test('draw cards cannot recycle cards already played this turn but may draw older discards',()=>{
 let s=createGame();s.players[0].hand=['momentum'];s.players[0].deck=[];s.players[0].discard=['barter'];
 s=applyAction(s,{type:'play',index:0});
 assert.deepEqual(s.players[0].hand,['barter']);assert.deepEqual(s.players[0].discard,['momentum']);
 s=applyAction(s,{type:'play',index:0});
 assert.equal(s.players[0].hand.length,0);
 s=applyAction(s,{type:'end'});
 assert.deepEqual(s.players[0].hand.sort(),['barter','momentum']);
});
test('converting a played card removes its reshuffle protection without returning it to resource stock',()=>{
 let s=createGame();s.players[0].hand=['momentum'];s.players[0].deck=[];s.players[0].discard=[];
 const stock=[...s.resourceDecks.forage];
 s=applyAction(s,{type:'play',index:0});assert.deepEqual(s.turn.playedCards,['momentum']);
 s=applyAction(s,{type:'deposit',zone:'discard',index:0});
 assert.deepEqual(s.turn.playedCards,[]);assert.equal(s.players[0].bank,1);
 assert.deepEqual(s.resourceDecks.forage,stock);
});
test('legacy stock migration counts owned cards and keeps the previous next reward on top',()=>{
 const old=createGame();delete old.resourceTaken;
 old.players[0].hand=['healer'];old.players[0].deck=[];old.resourceDecks.guild=['healer','arcanePassage'];
 const s=loadGame({version:8,state:old});
 assert.equal(s.resourceDecks.guild.at(-1),'arcanePassage');
 assert.equal(count(s.resourceTaken.guild,'healer'),1);assert.equal(count(s.resourceDecks.guild,'healer'),1);
 assert.deepEqual(loadGame({version:9,state:s}),s);
});
