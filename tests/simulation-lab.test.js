import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate, replay, revisions, schedule} from '../scripts/lab/runner.js';
import {tapesIn,baseline} from '../scripts/lab/files.js';
import {analyze} from '../scripts/lab/analyze.js';
import {summarize} from '../scripts/lab/report.js';
import {applyAction, chooseBot, createSimulationGame} from '../src/game.js';

test('the baseline balances opponents and rotates all four seats on every map',()=>{
  const games=schedule();
  assert.equal(new Set(games.map(g=>g.id)).size,160);
  for(let seed=1;seed<=10;seed++){
    const group=games.filter(g=>g.config.seed===seed);
    const duels=group.filter(g=>g.config.players===2);
    assert.equal(new Set(duels.map(g=>g.config.bots.join())).size,12);
    const fours=group.filter(g=>g.config.players===4);
    assert.equal(fours.length,4);
    for(let i=0;i<4;i++)assert.equal(new Set(fours.map(g=>g.config.bots[i])).size,4);
  }
});

for(const players of [2,4])test('recording preserves the original '+players+'-player opening and every later action',()=>{
  const config={seed:3,players,bots:['forager','guildFarmer','mineFarmer','opportunist'].slice(0,players)};
  const limits={actions:18};
  const {state,tape}=simulate(config,{limits});
  let legacy=createSimulationGame(config);
  for(let i=0;i<limits.actions;i++)legacy=applyAction(legacy,chooseBot(legacy));
  assert.deepEqual(state,legacy);
  assert.deepEqual(simulate(config,{limits,record:false}).state,state);
  assert.equal(tape.steps[0].action.type,'choosePlacement');
  assert.equal(tape.steps.filter(s=>s.action.type==='chooseHut').length,players);
  const saved=JSON.parse(JSON.stringify(tape));
  saved.revisions.bots='later policy';
  assert.deepEqual(replay(saved),state);
  assert.equal(tape.stop,'action limit');
  assert.equal(analyze(tape).actions,limits.actions);
});

test('invalid choices, seats, revisions, state checks and truncation are detected',()=>{
  const {tape}=simulate({seed:2},{limits:{actions:2}});
  const corrupt=fn=>{const copy=structuredClone(tape);fn(copy);return ()=>replay(copy);};
  assert.throws(corrupt(t=>t.steps[1].seat=9),/action 2/);
  assert.throws(corrupt(t=>t.steps[1].action={type:'end'}),/action 2: Illegal/);
  assert.throws(corrupt(t=>t.steps[3].check='bad'),/action 4: state/);
  assert.throws(corrupt(t=>t.steps.pop()),/end mismatch/);
  assert.throws(corrupt(t=>t.revisions.cards='changed'),/Incompatible cards/);
  assert.throws(corrupt(t=>t.config.seed++),/opening mismatch/);
  assert.throws(corrupt(t=>t.final='bad'),/end mismatch/);
});

test('a round cutoff reports completed rounds and never counts an unfinished seat as a loss',()=>{
  const {tape}=simulate({seed:1,players:2,bots:['forager','opportunist']},{limits:{rounds:1}});
  const r=analyze(tape);
  assert.equal(r.stop,'round limit');
  assert.equal(r.rounds,1);
  assert.equal(r.winner,null);
  const stats=summarize([r]);
  assert.equal(stats.completed,0);
  assert.equal(stats.perBot.forager.meanLossStanding,null);
  assert.equal(stats.perBot.opportunist.medianWinRound,null);
});

const read=tapesIn(baseline);
function historical(id,check){
  test('full baseline replay '+id,t=>{
    const tape=read(id);
    if(['ruleset','engine','cards'].some(key=>revisions[key]!==tape.revisions[key]))
      return t.skip('This baseline requires the archived release');
    const r=analyze(tape);
    assert.equal(r.stop,'victory');
    assert.equal(r.turns.reduce((n,turn)=>n+turn.actions,0),r.actions);
    for(const p of r.players){
      assert.equal(p.actions,p.decisions+p.forced);
      assert.equal(p.turns,r.turns.filter(turn=>turn.seat===p.seat).length);
      assert.equal(p.standing,p.treasureStanding+p.cardStanding+p.commissionStanding);
      assert.equal(p.choices,Object.values(p.cards).reduce((n,row)=>n+row.chosen,0));
    }
    check(r);
  });
}
historical('duel-1-3',r=>{
  assert.equal(r.winner,1);
  assert.deepEqual(r.players.map(p=>p.standing),[37,50]);
  assert.equal(r.players[0].choices,20);
});
historical('four-2-1',r=>{
  assert.equal(r.winner,1);
  assert.equal(r.players[2].cards.preciousCache.offered,1);
  assert.deepEqual(r.players.map(p=>p.standing),[23,50,3,2]);
});
