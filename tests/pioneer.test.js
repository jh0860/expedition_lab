import test from "node:test";
import assert from "node:assert/strict";
import {createGame,applyAction,legalActions,chooseBot,loadGame} from "./game-fixture.js";
import {resources} from "../src/content.js";
import {botStrategies} from "../src/bots.js";
function arrive(s,tile) {
  s.players[s.active].position=tile.vertices[0];
  s.turn.movement=2;
  return applyAction(s,{type:"enter",tile:tile.id});
}
for(const type of ["forage","guild","ruins"]) test(`${type}: pioneer chooses from three, later visitors choose between the remaining two`,()=>{
  let s=createGame();
  const tile=Object.values(s.board.tiles).find(t=>t.type===type);
  const before=structuredClone(s);
  s=arrive(s,tile);
  assert.equal(before.harvested.length,0);
  assert.equal(s.players[0].discard.length,0);
  const [first,second,third]=s.harvestChoice.cards;
  assert.deepEqual(s.harvestChoice.cards,before.resourceDecks[type].slice(-3).reverse());
  assert.ok(resources[type].includes(first) && resources[type].includes(second));

  assert.deepEqual(legalActions(s),[{type:"chooseHarvest",index:0},{type:"chooseHarvest",index:1},{type:"chooseHarvest",index:2}]);
  assert.throws(()=>applyAction(s,{type:"end"}));
  assert.throws(()=>applyAction(s,{type:"chooseHarvest",index:3}));
  const energy=s.turn.movement;
  s=applyAction(s,{type:"chooseHarvest",index:1});
  assert.equal(s.players[0].discard.at(-1),second);
  assert.equal(s.resourceDecks[type].at(-1),first);
  assert.deepEqual(loadGame({version:19,state:s}).resourceDecks[type].slice(-2).reverse(),[first,third]);
  assert.equal(s.turn.movement,energy);
  s=applyAction(s,{type:"end"});
  s=arrive(s,tile);
  assert.deepEqual(s.harvestChoice.cards,[first,third]);
  assert.equal(s.harvestChoice.pioneer,false);
  assert.throws(()=>applyAction(s,{type:"end"}));
  s=applyAction(s,{type:"chooseHarvest",index:1});
  assert.equal(s.players[1].discard.at(-1),third);
  assert.deepEqual(s.resourceDecks[type].slice(-2).reverse(),[first,before.resourceDecks[type].at(-4)]);
});

test("unselected top card is shown by a pioneer at another site of the same type",()=>{
  let s=createGame();
  const tiles=Object.values(s.board.tiles).filter(t=>t.type==='forage');
  s=arrive(s,tiles[0]);
  const leftover=s.harvestChoice.cards[1];
  s=applyAction(s,{type:'chooseHarvest',index:0});
  s=arrive(s,tiles[1]);
  assert.equal(s.harvestChoice.cards[0],leftover);
  assert.equal(s.harvestChoice.cards.length,3);
  const replacement=s.harvestChoice.cards[1];
  s=applyAction(s,{type:"chooseHarvest",index:0});
  assert.equal(s.resourceDecks.forage.at(-1),replacement);
});

test("pioneer choice and pile order survive saves; old visits do not grant retroactive pioneers",()=>{
  let s=createGame();
  const tile=Object.values(s.board.tiles).find(t=>t.type==='guild');
  s=arrive(s,tile);
  assert.deepEqual(loadGame({version:7,state:s}),s);
  const bad=structuredClone(s);bad.harvestChoice.cards[0]='relic';
  assert.throws(()=>loadGame({version:7,state:bad}),/pioneer/);
  const legacy=createGame();
  legacy.players[1].visited.push(tile.id);
  delete legacy.harvested;delete legacy.resourceDecks;delete legacy.harvestChoice;delete legacy.resourceTaken;
  s=loadGame({version:6,state:legacy});
  s=arrive(s,tile);
  assert.equal(s.harvestChoice.pioneer,false);
  s=applyAction(s,{type:"chooseHarvest",index:0});
  assert.ok(resources.guild.includes(s.players[0].discard.at(-1)));
});

test("all bot strategies resolve a pioneer choice through the legal action API",()=>{
  let s=createGame();
  s=arrive(s,Object.values(s.board.tiles).find(t=>t.type==='ruins'));
  for(const strategy of [...Object.keys(botStrategies),'basic']) {
    const a=chooseBot(s,strategy);
    assert.ok(legalActions(s).some(x=>JSON.stringify(x)===JSON.stringify(a)));
    assert.equal(applyAction(s,a).harvestChoice,null);
  }
});

test("finite resource piles retain the card left on top while sites remain",()=>{
  let s=createGame({radius:3});
  const tiles=Object.values(s.board.tiles).filter(t=>t.type==='forage');
  let top;
  for(const tile of tiles.slice(0,5)) {
    s=arrive(s,tile);
    if(top) assert.equal(s.harvestChoice.cards[0],top);
    top=s.harvestChoice.cards[1];
    s=applyAction(s,{type:'chooseHarvest',index:0});
    assert.equal(s.resourceDecks.forage.at(-1),top);
  }
});
