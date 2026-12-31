import {gzipSync} from 'node:zlib';
import {mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {simulate} from './runner.js';

export function recordGame(directory,{config,id,limits}){
  const {tape}=simulate(config,{id,limits});
  const path=join(directory,'games',id+'.json.gz');
  mkdirSync(join(directory,'games'),{recursive:true});
  writeFileSync(path+'.tmp',gzipSync(JSON.stringify(tape)));
  renameSync(path+'.tmp',path);
  return tape.stop;
}
