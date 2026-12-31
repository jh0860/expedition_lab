import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,legalActions,applyAction,chooseBot} from '../src/game.js';
import {specialistRoster} from '../src/specialists.js';
import {decision,selectAction} from '../src/tactics.js';
import {isRevealed} from '../src/discovery.js';
import {guardians} from '../src/content.js';
import {schedule,simulate,replay} from '../scripts/lab/runner.js';
import {mountainEdges,edge} from '../src/traversal.js';

function game(bot='guildCombo',mode='classic',fog=false){
  const s=createGame({seed:12,bots:[bot,'builder'],botModes:[mode],fog});
  const p=s.players[0];
  Object.assign(p,{hand:[],deck:[],discard:[]});
  s.commissions.offers=[];
  return {s,p};
}
const step=s=>applyAction(s,selectAction(s));
const tile=(s,type)=>Object.values(s.board.tiles).find(t=>t.type===type);
const playId=s=>{
  const a=selectAction(s);
  assert.equal(a.type,'play');
  return s.players[s.active].hand[a.index];
};

test('specialists are distinct legal seats in both rotations and direct bot selection',()=>{
  const games=schedule(1,12,'specialists');
  assert.equal(games.length,16);
  assert.equal(new Set(games.slice(0,12).map(g=>g.config.bots.join())).size,12);
  assert.deepEqual(games.slice(-4).map(g=>g.config.bots[0]),specialistRoster);
  assert.throws(()=>schedule(1,1,'armorer,armorer,builder,basic'));
  for(const bot of specialistRoster){
    const {s,p}=game(bot);
    p.hand=['wander'];
    assert.deepEqual(chooseBot(s),selectAction(s));
    assert.equal(playId(s),'wander');
  }
});

test('a specialist favors its own pieces in a shared choice',()=>{
  for(const [bot,offered,want] of [
    ['pathfinder',['trinket','mountaineer'],'mountaineer'],
    ['guildCombo',['empower','echo'],'echo'],
    ['armorer',['preciousCache','sword'],'sword'],
    ['ruinsHunter',['hike','camouflage'],'camouflage']
  ]){
    const {s}=game(bot);
    s.harvestChoice={cards:offered,tile:tile(s,'mine').id};
    assert.equal(offered[selectAction(s).index],want);
    assert.deepEqual(chooseBot(s),selectAction(s));
  }
});

test('Echo repeats the stronger effect even when a starter precedes it',()=>{
  const {s,p}=game();
  p.hand=['wander','echo','sereneFocus'];
  p.deck=['wander','strike','hike','strike'];
  assert.equal(playId(s),'echo');
  const next=step(s);
  assert.equal(playId(next),'sereneFocus');
  assert.equal(step(next).players[0].hand.length,5);
});

test('Arcane Momentum waits for both sources and earns the extra Energy',()=>{
  const {s,p}=game();
  p.hand=['arcaneMomentum','wildMight','hike'];
  assert.equal(playId(s),'wildMight');
  const second=step(s);
  assert.equal(playId(second),'hike');
  const third=step(second);
  assert.equal(playId(third),'arcaneMomentum');
  assert.equal(step(third).turn.movement,4);
});

test('Armorer values actual loadout upgrades, including a choice to pass',()=>{
  const {s,p}=game('armorer');
  p.Weapon='sword';
  s.effectChoice={card:'sword'};
  assert.equal(selectAction(s).equip,false);
  s.effectChoice={card:'leatherArmor'};
  assert.equal(selectAction(s).equip,true);
});

test('gear, initiative, this turn’s wounds and Gathering Strength affect a fight',()=>{
  const {s,p}=game('armorer');
  const dark=tile(s,'dark');
  p.position='t:'+dark.id;
  s.encounterEntry=dark.vertices[0];
  s.encounter={...guardians.dark,tile:dark.id};
  p.Weapon='sword';p.Armor='leatherArmor';p.recruitSite='scout';p.camp='camp';
  assert.equal(selectAction(s).type,'resolveCombat');
  s.turn.health=-2;s.turn.damage=2;
  assert.equal(selectAction(s).type,'flee');
  p.hand=['gatheringStrength'];s.turn.plays=['wander','wander'];
  assert.equal(playId(s),'gatheringStrength');
  assert.equal(selectAction(step(s)).type,'resolveCombat');
});

test('Camouflage can reach a Ruin while reserving a second card to pay for the crossing',()=>{
  const {s,p}=game('ruinsHunter');
  const ruin=tile(s,'ruins');
  const gate=Object.values(s.board.tiles).find(t=>t.type==='black'&&t.vertices.some(v=>ruin.vertices.includes(v)));
  p.position=gate.vertices.find(v=>!ruin.vertices.includes(v));
  p.hand=['camouflage','barter'];
  s.turn.movement=1;
  assert.equal(playId(s),'camouflage');
  const crossed=step(step(step(s)));
  assert.ok(ruin.vertices.includes(crossed.players[0].position));
  assert.deepEqual(selectAction(crossed),{type:'enter',tile:ruin.id});
  assert.equal(crossed.cleared.length,0);
});

test('Pathfinder uses a blocked edge to reach an adjacent resource by climbing or bridging',()=>{
  for(const key of ['mountaineer','ropeBridge']){
    const {s,p}=game('pathfinder');
    const marker=mountainEdges(s).find(a=>{
      const [from,to]=edge(s,a);
      return s.board.vertices[to].tiles.some(id=>!s.board.vertices[from].tiles.includes(id)&&s.board.tiles[id].type==='mine');
    });
    assert.ok(marker);
    const [from,to]=edge(s,marker);
    p.position=from;p.hand=[key];
    s.turn.movement=2;
    p.visited=Object.keys(s.board.tiles).filter(id=>!s.board.vertices[to].tiles.includes(id));
    assert.equal(playId(s),key);
    const ready=key==='mountaineer'?step(s):step(step(s));
    assert.equal(selectAction(ready).to,to);
  }
});

test('a rival near victory changes the route from expansion to conversion',()=>{
  const {s,p}=game('pathfinder','adaptive');
  p.position=s.board.tiles[p.base].vertices[1];
  p.treasure=7;p.deck=['hike','wander','wander'];
  s.turn.movement=1;
  const home={type:'enter',tile:p.base};
  assert.notDeepEqual(selectAction(s),home);
  s.players[1].bank=43;
  assert.deepEqual(selectAction(s),home);
  assert.match(decision(s).reason,/Rival near victory/);
});

test('an Adaptive seat changes acquisition when low on Energy or when equipment is offered',()=>{
  const {s,p}=game('builder','adaptive');
  s.harvestChoice={tile:tile(s,'forage').id,cards:['mountaineer','trinket']};
  p.deck=['strike','strike','wander'];
  assert.equal(selectAction(s).index,0);
  assert.match(decision(s).reason,/Low Energy/);
  p.deck=['wander','wander','hike'];
  p.position=tile(s,'mine').vertices[0];
  s.resourceDecks.mine=['sword','gemstone'];
  assert.match(decision(s).reason,/Open equipment/);
  assert.equal(selectAction(s).index,1);
});

test('closing plans protect the Energy and market card needed to convert, including remote wins',()=>{
  for(const hand of [['banker','preciousCache','wander'],['homeSweetHome','preciousCache','wander']]){
    const {s,p}=game('armorer','adaptive');
    p.position='t:'+tile(s,'mine').id;p.hand=hand;p.bank=40;
    assert.equal(playId(s),hand[0]);
    let next=s;
    for(let i=0;i<6&&next.winner===null;i++)next=step(next);
    assert.equal(next.winner,0);
  }
});

test('Echo on income and the supply commission enable a win before banking',()=>{
  const {s,p}=game();
  s.commissions.offers=['supply'];
  p.hand=['echo','gemstone'];p.treasure=5;p.bank=37;
  assert.equal(playId(s),'echo');
  const ready=step(step(s));
  assert.equal(ready.players[0].treasure,11);
  assert.equal(step(ready).winner,0);
});

test('a remote Stone conversion outranks buying or walking',()=>{
  const {s,p}=game('ruinsHunter','adaptive');
  p.position='t:'+tile(s,'mine').id;
  p.hand=['philosophersStone','relic'];p.bank=25;
  assert.equal(playId(s),'philosophersStone');
  assert.equal(step(step(s)).winner,0);
});

test('Adaptive is invariant to hidden flowers, opponents’ hands, seed and shuffle order',()=>{
  for(const bot of [...specialistRoster,'opportunist']){
    const {s,p}=game(bot,'adaptive',true);
    p.hand=['strike','camouflage'];p.deck=['wander','sereneFocus','wander'];s.turn.movement=2;
    const other=structuredClone(s);
    other.players[1].hand=['ancientBlessing'];
    other.config.seed=94;other.rng=777;other.players[0].deck.reverse();
    for(const t of Object.values(other.board.tiles))if(!isRevealed(other,t.id))t.type='ruins';
    for(const [k,pile] of Object.entries(other.resourceDecks))other.resourceDecks[k]=[...pile.slice(0,-2).reverse(),...pile.slice(-2)];
    assert.deepEqual(decision(s),decision(other));
  }
});

test('specialist recordings are deterministic and every recorded choice is legal',()=>{
  const config={players:4,seed:4,bots:specialistRoster,botModes:['classic','adaptive','commission','denial']};
  const {state,tape}=simulate(config,{limits:{rounds:3},onStep:(s,a)=>assert.ok(legalActions(s).some(b=>JSON.stringify(a)===JSON.stringify(b)))});
  assert.deepEqual(replay(tape),state);
  assert.deepEqual(simulate(config,{limits:{rounds:3}}).tape,tape);
  assert.ok(tape.steps.every(x=>x.reason));
});

test('unrevealed Guilds do not make a combo player abandon its specialty',()=>{
  const {s,p}=game('guildCombo','adaptive',true);
  p.hand=['wander','strike','wander'];
  s.turn.movement=1;
  assert.match(decision(s).reason,/^Guild combo/);
});

test('a remote card conversion chooses by name, independently of the actual shuffle',()=>{
  for(const deck of [['relic','wander'],['wander','relic']]){
    const {s,p}=game('ruinsHunter','adaptive');
    p.position='t:'+tile(s,'guild').id;
    p.deck=deck;p.bank=25;
    s.turn.movement=1;s.turn.remoteBanking=true;
    const a=selectAction(s);
    assert.equal(a.zone,'deck');
    assert.equal(deck[a.index],'relic');
    assert.equal(step(s).winner,0);
  }
});

test('a loaded adaptive bot compares safe steps home against consuming a Banker',()=>{
  const {s,p}=game('armorer','adaptive');
  p.position=s.board.tiles[p.base].vertices[1];
  p.bank=36;p.treasure=9;
  p.hand=['banker'];s.turn.movement=2;
  assert.deepEqual(selectAction(s),{type:'enter',tile:p.base});
  const scored=step(step(step(s)));
  assert.equal(scored.winner,0);
  assert.equal(scored.destroyed.includes('banker'),false);
});

test('a hunter inside sealed Ruins exits to set up the return crossing even before drawing Camouflage',()=>{
  const {s,p}=game('ruinsHunter','adaptive');
  p.position='t:'+tile(s,'ruins').id;
  p.visited=[tile(s,'ruins').id];p.treasure=20;
  p.deck=['camouflage','wander'];s.turn.movement=1;
  assert.equal(selectAction(s).type,'exit');
  const out=step(s);
  out.players[0].hand=out.players[0].deck.splice(0);
  assert.equal(playId(out),'camouflage');
  const far=step(step(step(out)));
  assert.ok(!tile(s,'ruins').vertices.includes(far.players[0].position));
});
