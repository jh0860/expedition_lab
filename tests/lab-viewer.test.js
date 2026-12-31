import test from 'node:test';
import assert from 'node:assert/strict';
import {overview,cardStats,timeline,inspect,eventLabel} from '../src/lab-model.js';
import {readBundle,tapesIn,baseline} from '../scripts/lab/files.js';
import {mapMarkup} from '../src/replay-map.js';
import {simulate,revisions} from '../scripts/lab/runner.js';
import {current} from '../src/lab-version.js';

test('browser compatibility fingerprints match the packaged simulator',()=>{
  assert.deepEqual(current,revisions);
});
test('browser can seek in both directions across sparse checkpoints and restore the true final state',async()=>{
  const {state,tape}=simulate({seed:9,players:2,bots:['mineFarmer','forager'],botModes:['tactical','adaptive']},{limits:{actions:71}});
  const line=await timeline(tape);
  assert.deepEqual(line.at(line.count),state);
  for(const n of [50,2,25,24,1,0,49]){
    const frame=inspect(line,n,null);
    assert.deepEqual(frame.state,line.at(n));
    if(n)assert.ok(frame.legal.length>0);
  }
  tape.steps[6].check='incorrect';
  await assert.rejects(timeline(tape),/action 7/);
});
test('viewer conceals alternate hand choices, private notes and future terrain',async()=>{
  const {tape}=simulate({seed:7,players:2,botModes:['tactical','tactical']},{limits:{actions:8}});
  const line=await timeline(tape);
  const n=line.turns[0].at;
  const other=1-line.events[n-1].seat;
  const hidden=inspect(line,n,other),full=inspect(line,n,null);
  assert.deepEqual(hidden.legal,[]);assert.equal(hidden.reason,null);
  assert.deepEqual(hidden.hand,hidden.state.players[other].hand);
  assert.ok(full.reason);assert.ok(full.legal.length);
  const icon=type=>type;
  const initial=line.at(0);
  assert.doesNotMatch(mapMarkup(initial,initial,0,false,icon),/tile-mine/);
  assert.match(mapMarkup(initial,initial,0,true,icon),/tile-mine/);
  assert.equal(eventLabel({action:{type:'chooseHandCard'},seat:1,text:'Destroy Relic'},0),'Resolved a hand choice');
});
test('dashboard reproduces the redesigned win rate and distinguishes mandatory gains',()=>{
  const stats=readBundle(baseline+'/statistics.json.gz');
  const duels=overview(stats.filter(g=>g.players.length===2));
  assert.equal(duels.finished,24);assert.equal(duels.seeds,2);assert.equal(duels.rounds,32.5);
  assert.equal(duels.groups.find(g=>g.bot==='mineFarmer').rate,.5);
  assert.equal(duels.highlights[0][2].id,'duel-1-4');
  const cache=cardStats(duels.players).find(c=>c.id==='preciousCache');
  assert.equal(cache.offered,32);assert.equal(cache.automatic,0);assert.equal(cache.playedThenConverted,0);
});
test('both published datasets have recordings for every dashboard row and identical seed assignments',()=>{
  const take=dir=>{
    const stats=readBundle(dir+'/statistics.json.gz'),read=tapesIn(dir);
    assert.equal(stats.length,32);
    return stats.map(g=>{
      const tape=read(g.id);
      assert.equal(tape.stop,'victory');
      assert.equal(g.turns.at(-1).end,tape.steps.length);
      return [g.id,tape.config.seed,tape.config.bots];
    });
  };
  assert.deepEqual(take(baseline),take('reports/tactical-02'));
});

test('the specialist comparison uses matching maps, seats and bot revisions',()=>{
  const schedules=['specialists','adaptive'].map((set,i)=>{
    const dir='reports/'+set;
    const games=readBundle(dir+'/statistics.json.gz'),read=tapesIn(dir);
    assert.equal(games.length,64);
    return games.map(g=>{
      const tape=read(g.id);
      for(const key of ['engine','ruleset','cards'])assert.equal(tape.revisions[key],revisions[key]);
      assert.equal(tape.stop,'victory');
      assert.equal(tape.steps.length>0,true);
      assert.ok(tape.steps.every(step=>step.reason));
      const {bots,seed,botModes}=tape.config;
      assert.ok(bots.every((_,seat)=>(botModes?.[seat]||'classic')===(i?'adaptive':'classic')));
      return [g.id,seed,bots,tape.revisions.bots];
    });
  });
  assert.deepEqual(schedules[0],schedules[1]);
});
