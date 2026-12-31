import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,chooseBot,legalActions,applyAction} from '../src/game.js';
import {guardians} from '../src/content.js';
import {decision,observations,selectAction} from '../src/tactics.js';
import {isRevealed} from '../src/discovery.js';
import {simulate,replay} from '../scripts/lab/runner.js';

function game(mode='tactical'){
  return createGame({seed:3,botModes:[mode],bots:['forager','mineFarmer'],fog:false});
}
test('classic defaults to the previous policy, and setup preference is per seat',()=>{
  const s=createGame({setup:true});
  assert.deepEqual(selectAction(s),chooseBot(s));
  s.config.botPriority=Array(2).fill('first');
  assert.deepEqual(selectAction(s),{type:'choosePlacement',order:'first'});
  s.config.botModes=Array(2).fill('tactical');
  assert.equal(selectAction(s).order,'first');
});
test('an immediate win outranks a purchase, even if it requires playing and converting the same card',()=>{
  let s=game();
  Object.assign(s.players[0],{bank:40,hand:['preciousCache','wander'],deck:[],discard:[],treasure:0});
  for(let i=0;i<5&&s.winner===null;i++)s=applyAction(s,selectAction(s));
  assert.equal(s.winner,0);
  assert.equal(s.players[0].bank,50);
});
test('route planner can walk home to win and can choose remote conversion',()=>{
  const s=game(),p=s.players[0];
  p.position=s.board.tiles[p.base].vertices[0];
  p.bank=40;p.treasure=10;p.hand=['wander'];
  s.turn.movement=1;
  assert.deepEqual(selectAction(s),{type:'enter',tile:p.base});
  s.turn.movement=0;p.hand=['banker','barter'];
  assert.deepEqual(selectAction(s),{type:'play',index:0});
});
test('the planner can guarantee a fight using the right mode, or flee a lethal one',()=>{
  const s=game(),p=s.players[0];
  const tile=Object.values(s.board.tiles).find(t=>t.type==='forest');
  s.encounterEntry=tile.vertices[0];p.position='t:'+tile.id;
  s.encounter={...guardians.forest,tile:tile.id};
  p.hand=['clearTheWay','wander','empower'];
  assert.deepEqual(selectAction(s),{type:'play',index:0,mode:'power'});
  const ready=applyAction(s,selectAction(s));
  assert.equal(selectAction(ready).type,'resolveCombat');
  s.encounter={...guardians.black,tile:tile.id};p.hand=['wander'];
  assert.equal(selectAction(s).type,'flee');
});
test('hidden state cannot influence a tactical choice or its explanation',()=>{
  const s=createGame({botModes:['tactical'],bots:['opportunist','forager']});
  const t=structuredClone(s);
  t.config.seed=123;t.rng=23;t.players[1].hand=['relic'];t.players[0].deck.reverse();
  t.market.deck.reverse();t.commissions.deck.reverse();
  for(const [key,pile] of Object.entries(t.resourceDecks))t.resourceDecks[key]=[...pile.slice(0,-2).reverse(),...pile.slice(-2)];
  for(const tile of Object.values(t.board.tiles))if(!isRevealed(t,tile.id))tile.type='mountain';
  assert.deepEqual(observations(s),observations(t));
  assert.deepEqual(decision(s),decision(t));
});
test('a chosen deck conversion is located by card identity, never draw order',()=>{
  for(const deck of [['wander','relic'],['relic','wander']]){
    const s=game(),p=s.players[0];
    Object.assign(p,{bank:25,deck,hand:[],discard:[]});s.turn.movement=1;
    const a=selectAction(s);
    assert.equal(a.zone,'deck');assert.equal(deck[a.index],'relic');
    assert.equal(applyAction(s,a).winner,0);
  }
});
test('denial can take a contested site, and a commission racer prioritizes a reachable Guild',()=>{
  const s=game('denial'),p=s.players[0];
  const camps=Object.values(s.board.tiles).filter(t=>t.type==='training');
  p.camp=camps[0].id;s.owners[p.camp]=0;
  p.position='t:'+camps[1].id;s.owners[camps[1].id]=1;p.treasure=3;p.hand=[];
  assert.equal(selectAction(s).type,'claim');
  const g=game('commission'),guild=Object.values(g.board.tiles).find(t=>t.type==='guild');
  g.players[0].position=guild.vertices[0];g.turn.movement=1;
  g.players[0].hand=[];g.commissions.offers=['relations'];
  assert.deepEqual(selectAction(g),{type:'enter',tile:guild.id});
});
test('record a mixed style opening with decision notes and play it without rerunning the bots',()=>{
  const {state,tape}=simulate({players:4,seed:8,botModes:['commission','denial','adaptive','tactical']},{limits:{rounds:2},
    onStep:(s,a)=>assert.ok(legalActions(s).some(b=>JSON.stringify(a)===JSON.stringify(b)))});
  assert.ok(tape.steps.every(step=>step.reason));
  assert.deepEqual(replay(tape),state);
});
