import {Worker} from 'node:worker_threads';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {availableParallelism} from 'node:os';
import {schedule,revisions,defaultLimits} from './runner.js';

const [directory='reports/local',count='10',start='1',threads=String(Math.min(4,availableParallelism()))]=process.argv.slice(2);
if(![count,start,threads].every(v=>Number.isSafeInteger(+v)&&+v>0) || +count>1000 || +start>4294967295 || +threads>32)throw Error('Expected output folder, 1–1000 seeds, first seed and 1–32 workers');
const games=schedule(+count,+start,process.argv[7]);
const mode=process.argv[6]||'classic';
if(mode!=='classic'){
  const {modes}=await import('../../src/tactics.js');
  if(!Object.hasOwn(modes,mode))throw Error('Unknown bot policy');
  for(const g of games)g.config.botModes=Array(g.config.players).fill(mode);
}
mkdirSync(join(directory,'games'),{recursive:true});
writeFileSync(join(directory,'schedule.json'),JSON.stringify({benchmark:true,revisions,limits:defaultLimits,games},null,2),{flag:'wx'});
let next=0, done=0;
const workers=Array.from({length:Math.min(+threads,games.length)},()=>new Worker(new URL('./worker.js',import.meta.url),{workerData:directory}));
try{
  await Promise.all(workers.map(worker=>new Promise((resolve,reject)=>{
    function assign(){
      if(next===games.length)return resolve();
      worker.postMessage(games[next++]);
    }
    worker.on('error',reject);
    worker.on('message',stop=>{
      done++;
      if(done%8===0 || stop!=='victory')console.error(done+'/'+games.length+' recorded, '+stop);
      assign();
    });
    assign();
  })));
}finally{await Promise.all(workers.map(w=>w.terminate()));}

const {verify}=await import('./analyze.js');
verify(directory,{publish:true});
