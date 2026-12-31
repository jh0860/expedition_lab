import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {simulate,defaultLimits,revisions} from './lab/runner.js';
import {saveBundle} from './lab/files.js';
import {verify} from './lab/analyze.js';
import {defaults} from '../src/content.js';

const count=Number(process.argv[2]||10);
if(!Number.isInteger(count)||count<1||count>10000)throw Error('Use a game count from 1 to 10000.');
const specs=process.argv[3]?.split(',')||Array(defaults.players).fill('courier');
const bots=specs.map(spec=>spec.split(':')[0]);
const policies=specs.some(spec=>spec.includes(':'))?{
  botModes:specs.map(spec=>spec.split(':')[1]||'classic'),
  botPriority:specs.map(spec=>spec.split(':')[2]||'last')
}:{};
const directory=process.argv[4];
const games=Array.from({length:count},(_,i)=>({
  id:'game-'+(i+1),config:{seed:i+1,players:bots.length,bots,...policies}
}));
const limits={...defaultLimits,actions:15000};
if(directory){
  mkdirSync(join(directory,'games'),{recursive:true});
  writeFileSync(join(directory,'schedule.json'),JSON.stringify({games,limits,revisions},null,2),{flag:'wx'});
}
const results=[];
for(const {config,id} of games){
  const {state,actions,tape,stop}=simulate(config,{record:Boolean(directory),limits,id});
  if(tape)saveBundle(join(directory,'games',id+'.json.gz'),tape);
  results.push({seed:config.seed,turnOrder:state.turnOrder,winner:state.winner===null?null:state.winner+1,
    rounds:state.round,actions,scores:state.players.map(p=>p.bank),stop});
}
if(directory)verify(directory,{publish:true});
console.log(JSON.stringify({games:count,completed:results.filter(r=>r.winner!==null).length,results},null,2));
