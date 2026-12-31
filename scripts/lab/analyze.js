import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {replay} from './runner.js';
import {collector} from './statistics.js';
import {readBundle,saveBundle,tapesIn} from './files.js';
import {writeReport} from './report.js';

export function analyze(tape){
  const stats=collector();
  const end=replay(tape,{onStep:stats.observe});
  return stats.finish(end,tape);
}

export function verify(directory,{publish=false}={}){
  const {games,revisions,limits,benchmark}=JSON.parse(readFileSync(join(directory,'schedule.json')));
  const read=tapesIn(directory);
  const results=[];
  for(const {id,config} of games){
    const tape=read(id);
    if(tape?.id!==id||!isDeepStrictEqual(tape.revisions,revisions)||!isDeepStrictEqual(tape.limits,limits)||
        Object.entries(config).some(([k,v])=>!isDeepStrictEqual(tape.config[k],v)))
      throw Error('Schedule mismatch for '+id);
    try{results.push(analyze(tape));}
    catch(err){throw Error('Invalid replay '+id,{cause:err});}
    if(results.length%20===0)console.error('Verified '+results.length+' games');
  }
  const path=join(directory,'statistics.json.gz');
  if(publish){
    const bundle=join(directory,'replays.json.gz');
    if(!existsSync(bundle))saveBundle(bundle,games.map(({id})=>read(id)));
    saveBundle(path,results);
    writeReport(directory,results,benchmark);
  }else if(!isDeepStrictEqual(results,readBundle(path)))throw Error('Statistics do not match recorded results');
  console.error('Verified '+results.length+' full replays in '+directory);
  return results;
}
