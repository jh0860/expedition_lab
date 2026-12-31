import {specialistRoster} from '../../src/specialists.js';
import {botStrategies} from '../../src/bots.js';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {applyAction, createGame} from '../../src/game.js';
import {decision} from '../../src/tactics.js';
import {ruleset} from '../../src/room-version.js';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const source = name => readFileSync(new URL('../../src/'+name+'.js', import.meta.url),'utf8').replaceAll('\r\n','\n');
export const revisions = {
  ruleset,
  engine: hash(['game','card-choices','traversal','setup','combat','commissions','content','board','discovery','flower-outlines'].map(source)),
  cards: hash(source('card-definitions')),
  bots: hash(['bots','tactics','specialists','bot-view','bot-combat','bot-finish','bot-routes','planner','resource-display','setup','game'].map(source)),
};
const format = 1;
export const defaultLimits = {rounds:150, actions:30000, perTurn:500};
export function closesTurn(before,action,after) {
  return !before.setup && (action.type==='end' || after.winner!==null ||
    (action.type==='resolveCombat' && !after.cleared.includes(before.encounter.tile)));
}
// The board is immutable. Cover it in the opening and final checks, and
// check the smaller changing state (including RNG and log) after every action.
const fingerprint = state => hash({...state,board:null}).slice(0,16);
function stopReason(state,limits,actions,turnActions) {
  if(state.winner!==null)return 'victory';
  if(state.round>limits.rounds)return 'round limit';
  if(actions>=limits.actions)return 'action limit';
  if(turnActions>=limits.perTurn)return 'turn limit';
  return null;
}

export function simulate(config, {record=true, limits={}, decide, onStep, id}={}) {
  const caps={...defaultLimits,...limits};
  if(Object.values(caps).some(x=>!Number.isSafeInteger(x)||x<1))throw Error('Invalid simulation limits');
  let state=createGame({...config,setup:true});
  const tape=record ? {format,id,revisions:{...revisions},config:state.config,limits:caps,
    initial:hash(state),steps:[]} : null;
  let actions=0, turnActions=0, stop, steps=0;
  while(!(stop=stopReason(state,caps,actions,turnActions))){
    const before=state, {action,reason}=decide?{action:decide(before)}:decision(before);
    state=applyAction(before,action);
    if(!before.setup){
      actions++;
      turnActions=closesTurn(before,action,state)?0:turnActions+1;
    }
    if(tape)tape.steps.push({n:tape.steps.length+1,seat:before.active,action,check:fingerprint(state),...(reason&&reason!=='Classic strategy'?{reason}:{})});
    onStep?.(before,action,state,++steps);
  }
  if(tape)Object.assign(tape,{stop,final:hash(state)});
  return {state,actions,stop,tape};
}

// Replays use only the recorded choices. A new decision policy never gets
// a chance to rewrite an old game.
export function replay(tape, {onStep,onStart}={}) {
  if(tape?.format!==format || !Array.isArray(tape.steps))throw Error('Unsupported replay format');
  for(const key of ['ruleset','engine','cards']){
    if(tape.revisions?.[key]!==revisions[key])throw Error('Incompatible '+key+' revision. Use the original game release.');
  }
  let state=createGame(tape.config);
  if(hash(state)!==tape.initial)throw Error('Replay opening mismatch');
  onStart?.(state);
  let actions=0,turnActions=0;
  for(const [i,step] of tape.steps.entries()){
    const before=state;
    try{
      if(stopReason(state,tape.limits,actions,turnActions))throw Error('unexpected action after stop');
      if(step.n!==i+1 || step.seat!==state.active)throw Error('sequence or acting seat mismatch');
      state=applyAction(state,step.action);
      if(fingerprint(state)!==step.check)throw Error('state mismatch');
    }catch(error){throw Error('Replay diverged at action '+(i+1)+': '+error.message);}
    if(!before.setup){
      actions++;
      turnActions=closesTurn(before,step.action,state)?0:turnActions+1;
    }
    onStep?.(before,step.action,state,step.n);
  }
  if(hash(state)!==tape.final || stopReason(state,tape.limits,actions,turnActions)!==tape.stop)
    throw Error('Replay end mismatch after action '+tape.steps.length);
  return state;
}

const standard=['forager','guildFarmer','mineFarmer','opportunist'];
export function schedule(seeds=10,start=1,group='standard'){
  const roster=group==='standard'?standard:group==='specialists'?specialistRoster:group.split(',');
  if(roster.length!==4||new Set(roster).size!==4||roster.some(id=>id!=='basic'&&!Object.hasOwn(botStrategies,id)))
    throw Error('Choose standard, specialists or four different comma-separated bot IDs.');
  const games=[];
  for(let seed=start;seed<start+seeds;seed++){
    let pair=0;
    for(const a of roster)for(const b of roster)if(a!==b)
      games.push({id:'duel-'+seed+'-'+(++pair),config:{seed,players:2,bots:[a,b]}});
    for(let i=0;i<4;i++)games.push({id:'four-'+seed+'-'+(i+1),
      config:{seed,players:4,bots:roster.slice(i).concat(roster.slice(0,i))}});
  }
  return games;
}
