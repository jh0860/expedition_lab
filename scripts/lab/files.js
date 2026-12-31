import {gunzipSync,gzipSync} from 'node:zlib';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

export const baseline='reports/classic-02';
export const readBundle=path=>JSON.parse(gunzipSync(readFileSync(path)));
export const saveBundle=(path,value)=>writeFileSync(path,gzipSync(JSON.stringify(value)));
export function tapesIn(directory){
  const path=join(directory,'replays.json.gz');
  if(existsSync(path)){
    const tapes=new Map(readBundle(path).map(tape=>[tape.id,tape]));
    return id=>tapes.get(id);
  }
  return id=>readBundle(join(directory,'games',id+'.json.gz'));
}
