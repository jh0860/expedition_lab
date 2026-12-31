// Compare each specialist against itself. Preserve all settings except style
// and reverse the seats on each seed to control for the opening roll.
import {simulate} from './runner.js';
import {specialistRoster} from '../../src/specialists.js';

const [count=12,start=5]=process.argv.slice(2).map(Number);
if(![count,start].every(n=>Number.isSafeInteger(n)&&n>0)||count>1000||start+count-1>4294967295)
  throw Error('Expected 1–1000 seeds and a positive first seed in range.');
const results=[];
for(const bot of specialistRoster){
  const result={bot,classic:0,adaptive:0,unfinished:0};
  for(let seed=start;seed<start+count;seed++){
    for(const botModes of [['classic','adaptive'],['adaptive','classic']]){
      const {state}=simulate({seed,players:2,bots:[bot,bot],botModes},{record:false});
      result[state.winner===null?'unfinished':botModes[state.winner]]++;
    }
  }
  results.push(result);
}
console.log(JSON.stringify({count,start,results},null,2));
