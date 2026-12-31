import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyAction,legalActions,loadGame} from './game-fixture.js';
import {resourceStock,legacyResourceStock,cards} from '../src/content.js';
import {describeCard} from '../src/card-hand.js';
import {effectMessages} from '../src/turn-feedback.js';
for(const combat of [false,true])test(`Transmute draws before choosing a discard${combat?' in combat':''}`,()=>{
 let s=createGame();s.players[0].hand=['alchemy','strike'];s.players[0].deck=['wander'];s.players[0].discard=[];
 if(combat){const tile=Object.values(s.board.tiles).find(t=>t.type==='forest');s.players[0].position=tile.vertices[0];s.turn.movement=1;s=applyAction(s,{type:'enter',tile:tile.id});}
 const before=s;s=applyAction(s,{type:'play',index:0});
 assert.equal(s.players[0].treasure,2);assert.deepEqual(s.players[0].hand,['strike','wander']);
 assert.deepEqual(s.handChoice,{card:'alchemy',kind:'discard',draw:0});
 assert.ok(effectMessages(before,s,{type:'play',index:0}).lines.includes('+1 cards drawn'));
 assert.throws(()=>applyAction(s,{type:'end'}));
 assert.deepEqual(loadGame({version:15,state:s}),s);
 s=applyAction(s,{type:'chooseHandCard',index:1});
 assert.deepEqual(s.players[0].hand,['strike']);assert.deepEqual(s.players[0].discard,['alchemy','wander']);assert.equal(s.handChoice,null);
});
test('Transmute can be the only hand card and cannot draw itself from discard',()=>{
 let s=createGame();s.players[0].hand=['alchemy'];s.players[0].deck=[];s.players[0].discard=['wander'];
 assert.ok(legalActions(s).some(a=>a.type==='play'));
 s=applyAction(s,{type:'play',index:0});assert.deepEqual(s.players[0].hand,['wander']);
 s=applyAction(s,{type:'chooseHandCard',index:0});assert.deepEqual(s.players[0].hand,[]);assert.equal(s.players[0].treasure,2);
 s=createGame();s.players[0].hand=['alchemy'];s.players[0].deck=[];s.players[0].discard=[];
 const before=s;s=applyAction(s,{type:'play',index:0});
 assert.equal(s.handChoice,null);assert.equal(s.players[0].treasure,2);assert.deepEqual(s.players[0].hand,[]);
 assert.ok(legalActions(s).some(a=>a.type==='end'));
 assert.ok(!effectMessages(before,s,{type:'play',index:0}).lines.some(l=>l.includes('Choose')));
 assert.deepEqual(describeCard(cards.alchemy),['Gain 2 carried treasure.','Draw 1 card.','Discard a card from your hand.']);
});
test('new resource counts match every requested copy count',()=>{
 const expected={forage:{hike:2,recycle:2,goldPanning:2,bolster:2,momentum:2,trinket:2,clearTheWay:3,toss:3,mountaineer:3,ropeBridge:1,camouflage:2},
 guild:{supplyCache:2,alchemy:3,transmutate:2,empower:2,refresh:2,arcanePassage:3,sereneFocus:2,echo:1,arcaneMomentum:2,preservation:2,prophecy:2,transfiguration:2,bloodMagic:2,forbiddenKnowledge:2,royalShipment:1},
 mine:{preciousCache:2,magicalImbuement:2,wildMight:2,sword:2,longbow:1,plateArmor:1,leatherArmor:2,prospector:2,gemstone:3,smelter:2,gatheringStrength:2},ruins:{ancientBlessing:2,relic:2,philosophersStone:1,ancientMap:1,crumblingTome:2}};
 for(const [type,counts] of Object.entries(expected))assert.deepEqual(Object.fromEntries(Object.keys(counts).map(id=>[id,resourceStock[type].filter(x=>x===id).length])),counts);
});
test('version 14 finite piles and starter decks persist through new save format',()=>{
 const old=createGame({radius:1});delete old.resourceStockVersion;delete old.resourceTaken.ruins;
 old.resourceDecks=structuredClone(legacyResourceStock);
 const before=structuredClone(old);
 const loaded=loadGame({version:14,state:old});
 assert.equal(loaded.resourceStockVersion,1);assert.deepEqual(loaded.resourceDecks,legacyResourceStock);assert.deepEqual(loaded.players,before.players);
 assert.deepEqual(loadGame({version:15,state:loaded}),loaded);assert.deepEqual(old,before);
 const bad=structuredClone(loaded);bad.resourceDecks.mine.push('relic');assert.throws(()=>loadGame({version:15,state:bad}),/rarity counts/);
});
test('old pending Recycle choices use the new draw-two effect after loading',()=>{
 let s=createGame();s.players[0].hand=['recycle','wander'];s.players[0].deck=['barter','strike'];s.players[0].discard=[];
 s=applyAction(s,{type:'play',index:0});s.handChoice.draw=1;
 s=loadGame({version:14,state:s});assert.equal(s.handChoice.draw,2);
 s=applyAction(s,{type:'chooseHandCard',index:0});assert.deepEqual(s.players[0].hand,['strike','barter']);assert.deepEqual(s.destroyed,['wander']);
});
