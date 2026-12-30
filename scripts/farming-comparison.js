import {writeFileSync,mkdirSync} from 'node:fs';
import {createSimulationGame as createGame,applyAction,chooseBot} from '../src/game.js';
import {cards,resources} from '../src/content.js';
import {botStrategies,isPlainIncome} from '../src/bots.js';
const seeds=Number(process.argv[2]||50),start=Number(process.argv[3]||1);
if(!Number.isInteger(seeds)||seeds<1||!Number.isInteger(start))throw Error('Use a positive seed count and integer start seed');
const roster=['forager','guildFarmer','mineFarmer','opportunist'];
const results=[];
for(let seed=start;seed<start+seeds;seed++)for(let rotation=0;rotation<4;rotation++){
 const bots=roster.slice(rotation).concat(roster.slice(0,rotation));
 let s=createGame({seed,players:4,bots});
 const stats=bots.map(bot=>({bot,turns:0,harvests:Object.fromEntries(Object.keys(resources).map(type=>[type,0])),clears:{forest:0,dark:0,black:0},defeats:0,firstTargetHarvest:null,firstTargetClear:null,incomeConverted:0,incomeDestroyed:0,treasureConverted:0,cardStanding:0,purchases:0}));
 stats[s.active].turns=1;
 const events=[];let actions=0,turnActions=0,stop=null;
 while(s.winner===null && s.round<=150 && actions<30000){
  const actor=s.active,p=s.players[actor],stat=stats[actor],action=chooseBot(s),before=s;
  const played=action.type==='play'?p.hand[action.index]:null;
  const converted=action.type==='deposit'?p[action.zone||'hand'][action.index]:null;
  const target=action.type==='chooseHandCard'?p.hand[action.index]:action.type==='choosePlayedCard'?p.discard[action.index]:null;
  s=applyAction(s,action);actions++;turnActions++;
  for(const type of Object.keys(resources)){
   const n=s.resourceTaken[type].length-before.resourceTaken[type].length;
   if(n){stat.harvests[type]+=n;if(type===botStrategies[stat.bot].farmResource && stat.firstTargetHarvest===null)stat.firstTargetHarvest=stat.turns;events.push({round:before.round,turn:stat.turns,bot:stat.bot,event:`harvest ${type}`,card:s.resourceTaken[type].at(-1)});}
  }
  if(action.type==='resolveCombat'){
   const type=before.board.tiles[before.encounter.tile].type;
   if(s.cleared.includes(before.encounter.tile)){stat.clears[type]++;if(type===botStrategies[stat.bot].farmForest && stat.firstTargetClear===null)stat.firstTargetClear=stat.turns;events.push({round:before.round,turn:stat.turns,bot:stat.bot,event:`clear ${type}`});}
   else {stat.defeats++;events.push({round:before.round,turn:stat.turns,bot:stat.bot,event:'defeat'});}
  }
  if(action.type==='bank'){stat.treasureConverted+=p.treasure;events.push({round:before.round,turn:stat.turns,bot:stat.bot,event:'convert treasure',amount:p.treasure,standing:s.players[actor].bank});}
  if(converted){stat.cardStanding+=cards[converted].value;if(isPlainIncome(converted))stat.incomeConverted++;}
  if(target && before.handChoice?.kind==='destroy' && isPlainIncome(target))stat.incomeDestroyed++;
  if(played && cards[played].destroyOnPlay && isPlainIncome(played))stat.incomeDestroyed++;
  if(action.type==='buy')stat.purchases++;
  const ended=action.type==='end'||(action.type==='resolveCombat'&&!s.cleared.includes(before.encounter.tile));
  if(ended && s.winner===null){stats[s.active].turns++;turnActions=0;}
  if(turnActions>=500){stop='500-action single-turn cap';break;}
 }
 if(s.winner===null && !stop)stop=s.round>150?'150-round cap':'30000-action cap';
 results.push({seed,rotation,bots,turnOrder:s.turnOrder,winner:s.winner===null?null:bots[s.winner],winningSeat:s.winner,round:s.round,winningTurn:s.winner===null?null:stats[s.winner].turns,actions,stop,players:stats.map((st,i)=>({...st,standing:s.players[i].bank,treasure:s.players[i].treasure,remainingPlainIncome:[...s.players[i].hand,...s.players[i].deck,...s.players[i].discard].filter(isPlainIncome).length})),events});
 if(results.length%4===0)console.error(`Finished ${results.length} games (seed ${seed})`);
 // Checkpoint after each game so partial runs are reviewable.
 mkdirSync('reports',{recursive:true});writeFileSync('reports/farming-comparison.json',JSON.stringify({setup:{roster,seeds,start,radius:2,goal:50,maxRounds:150,maxActions:30000,rotations:4},results},null,2));
}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const median=a=>{const b=[...a].sort((a,b)=>a-b);return b.length?(b[Math.floor((b.length-1)/2)]+b[Math.ceil((b.length-1)/2)])/2:null;};
const summary=roster.map(bot=>{
 const wins=results.filter(r=>r.winner===bot),losses=results.filter(r=>r.winner!==null&&r.winner!==bot).map(r=>r.players.find(p=>p.bot===bot)),all=results.map(r=>r.players.find(p=>p.bot===bot));
 return {bot,wins:wins.length,winRate:wins.length/results.length,winRoundMean:mean(wins.map(r=>r.round)),winRoundMedian:median(wins.map(r=>r.round)),winRoundRange:wins.length?[Math.min(...wins.map(r=>r.round)),Math.max(...wins.map(r=>r.round))]:null,winPersonalTurnMean:mean(wins.map(r=>r.winningTurn)),lossStandingMean:mean(losses.map(p=>p.standing)),lossStandingMedian:median(losses.map(p=>p.standing)),lossStandingRange:losses.length?[Math.min(...losses.map(p=>p.standing)),Math.max(...losses.map(p=>p.standing))]:null,meanHarvests:Object.fromEntries(Object.keys(resources).map(t=>[t,mean(all.map(p=>p.harvests[t]))])),meanClears:Object.fromEntries(['forest','dark','black'].map(t=>[t,mean(all.map(p=>p.clears[t]))])),targetHarvestGames:all.filter(p=>p.firstTargetHarvest!==null).length,targetFirstHarvestMean:mean(all.map(p=>p.firstTargetHarvest).filter(x=>x!==null)),targetClearGames:all.filter(p=>p.firstTargetClear!==null).length,targetFirstClearMean:mean(all.map(p=>p.firstTargetClear).filter(x=>x!==null)),defeats:all.reduce((n,p)=>n+p.defeats,0),incomeCutsMean:mean(all.map(p=>p.incomeConverted+p.incomeDestroyed)),treasureStandingMean:mean(all.map(p=>p.treasureConverted)),cardStandingMean:mean(all.map(p=>p.cardStanding))};
});
writeFileSync('reports/farming-summary.json',JSON.stringify({games:results.length,completed:results.filter(r=>r.winner!==null).length,summary},null,2));
console.log(JSON.stringify({games:results.length,completed:results.filter(r=>r.winner!==null).length,summary},null,2));
