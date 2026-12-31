import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {cards} from '../../src/card-definitions.js';
import {cardMetrics} from './statistics.js';

const sum=values=>values.reduce((a,b)=>a+b,0);
const total=(rows,key)=>sum(rows.map(r=>r[key]||0));
const ratio=(n,d)=>d?+(n/d).toFixed(3):null;
const mean=values=>ratio(sum(values),values.length);
const median=values=>{
  if(!values.length)return null;
  const v=[...values].sort((a,b)=>a-b);
  return (v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2;
};
const winner=g=>g.players[g.winner];
const percent=v=>v===null?'—':+(v*100).toFixed(1)+'%';
const table=(head,rows)=>[head,head.map(()=>'---'),...rows].map(row=>'| '+row.map(x=>x??'—').join(' | ')+' |').join('\n');
const round=v=>v===null?'—':+v.toFixed(1);
const name=bot=>({guildFarmer:'Guild farmer',mineFarmer:'Mine farmer',forager:'Forager',opportunist:'Opportunist'})[bot]||bot;
const csv=rows=>[Object.keys(rows[0]),...rows.map(r=>Object.values(r))].map(row=>
  row.map(value=>'"'+String(value??'').replaceAll('"','""')+'"').join(',')).join('\n')+'\n';

function byStrategy(rows){
  const won=rows.filter(p=>p.won),lost=rows.filter(p=>!p.won&&p.finished);
  const seeds=[...new Set(rows.map(p=>p.seed))];
  const rates=seeds.map(seed=>rows.filter(p=>p.seed===seed)).map(group=>group.filter(p=>p.won).length/group.length);
  const avg=key=>mean(rows.map(p=>p[key]));
  return {
    appearances:rows.length,wins:won.length,winRate:ratio(won.length,rows.length),
    seeds:seeds.length,seedWinRateRange:[Math.min(...rates),Math.max(...rates)],
    medianWinRound:median(won.map(p=>p.rounds)),medianWinTurn:median(won.map(p=>p.turns)),
    meanLossStanding:mean(lost.map(p=>p.standing)),meanStanding:avg('standing'),
    firstGainTurn:median(rows.map(p=>p.firstGain).filter(t=>t!==null)),
    noResource:rows.filter(p=>p.firstGain===null).length,
    openingGainsPerTurn:ratio(total(rows,'openingGains'),total(rows,'openingTurns')),
    openingHitRate:ratio(total(rows,'openingWithGain'),total(rows,'openingTurns')),
    meanGains:Object.fromEntries(Object.keys(rows[0].gains).map(k=>[k,mean(rows.map(p=>p.gains[k]))])),
    meanCardStanding:avg('cardStanding'),meanTreasureStanding:avg('treasureStanding'),
    meanCommissionStanding:avg('commissionStanding'),meanRemoteStanding:avg('remoteStanding'),
    meanTravelOnly:avg('travelOnly'),meanDecisions:avg('decisions'),meanTurns:avg('turns'),
    meanTakeovers:mean(rows.map(p=>p.scoutTakeovers+p.fighterTakeovers)),
    meanMoves:avg('moves'),meanCycles:avg('cycles'),meanDeckSize:avg('finalDeckSize'),
  };
}

export function summarize(games){
  const completed=games.filter(g=>g.winner!==null);
  const players=games.flatMap(g=>g.players.map(p=>({...p,seed:g.seed,rounds:g.rounds,
    won:g.winner===p.seat,finished:g.winner!==null})));
  const bots=[...new Set(players.map(p=>p.bot))];
  const groups=bots.map(bot=>[bot,players.filter(p=>p.bot===bot)]);
  const perBot=Object.fromEntries(groups.map(([bot,rows])=>[bot,byStrategy(rows)]));
  const cardsByBot=[];
  for(const [bot,group] of [['all',players],...groups]){
    for(const [id,card] of Object.entries(cards)){
      const rows=group.map(p=>p.cards[id]).filter(Boolean);
      const totals=Object.fromEntries(cardMetrics.map(k=>[k,total(rows,k)]));
      cardsByBot.push({players:games[0].players.length,bot,id,name:card.name,source:card.source,...totals,
        pickRate:ratio(totals.chosen,totals.offered),playPerDraw:ratio(totals.played,totals.drawn)});
    }
  }
  const first=completed.filter(g=>g.firstTo25!==null);
  const races=completed.map(g=>g.rounds);
  const stopCounts={};
  for(const g of games)stopCounts[g.stop]=(stopCounts[g.stop]||0)+1;
  const examples=[];
  const highlight=(label,values,score)=>{
    if(!values.length)return;
    const best=values.reduce((a,b)=>score(a)>=score(b)?a:b);
    examples.push({label,id:best.id,rounds:best.rounds,bot:winner(best)?.bot,
      scores:best.players.map(p=>p.standing),at:best.turns.at(-1)?.end});
  };
  highlight('Fastest win',completed,g=>-g.rounds);
  highlight('Slowest win',completed,g=>g.rounds);
  const comeback=completed.reduce((best,g)=>!best||winner(g).peakDeficit>winner(best).peakDeficit?g:best,null);
  if(comeback && winner(comeback).peakDeficit){
    const p=winner(comeback);
    examples.push({label:'Largest deficit overcome',id:comeback.id,bot:p.bot,value:p.peakDeficit,
      scores:comeback.players.map(r=>r.standing),at:p.deficitAction,round:comeback.turns.find(t=>t.end>=p.deficitAction).round});
  }
  for(const [key,label] of [['standing','Most Standing in a turn'],['plays','Most cards played in a turn'],['treasureConverted','Most treasure converted in a turn']]){
    let best;
    for(const g of games)for(const t of g.turns){
      const value=t[key]-(key==='standing'?t.startStanding:0);
      if(!best||value>best.value)best={label,value,id:g.id,rounds:g.rounds,bot:g.players[t.seat].bot,
        scores:g.players.map(p=>p.standing),at:t.start,round:t.round,seat:t.seat};
    }
    if(best)examples.push(best);
  }
  const tiers=Object.fromEntries(['forest','dark','black'].map(tier=>[tier,
    Object.fromEntries(['encounters','clears','defeats','fled'].map(k=>[k,sum(players.map(p=>p[k][tier]))]))]));
  return {games:games.length,completed:completed.length,stopCounts,distinctSeeds:new Set(games.map(g=>g.seed)).size,
    totalActions:total(games,'actions'),medianRounds:median(races),range:races.length?[Math.min(...races),Math.max(...races)]:[],
    winByPlayOrder:games[0].players.map((_,i)=>completed.filter(g=>g.setup.order[i]===g.winner).length),
    winsByFirstTo25:first.filter(g=>g.firstTo25===g.winner).length,reached25:first.length,
    meanLeadChanges:mean(completed.map(g=>g.leadChanges)),tiers,perBot,examples,cardsByBot,
    duels:games[0].players.length===2?bots.map(bot=>bots.map(other=>
      completed.filter(g=>winner(g).bot===bot&&g.players.some(p=>p.bot===other&&p.seat!==g.winner)).length)):null};
}

export function writeReport(directory,results,benchmark=false){
  const summary={},cardsCSV=[],seats=[];
  const out=['# Expedition Lab playtest baseline',
    'All '+results.length+' recordings were replayed through the rules engine with setup, acting seats, legal actions, per-action state checks and final state verified. These are bot games. Rounds measure pace, not minutes at a physical table.',
    benchmark?'Each seed uses the same map for every matchup. Duels swap seats, and four-player games rotate the four strategies. Repeated games on one seed share map conditions. The dice winner always chooses last placement in these policies, so these results cannot compare first and last placement.':'Custom schedule. See schedule.json for the seeds and bot assignments.'];
  for(const size of [2,3,4]){
    const games=results.filter(g=>g.players.length===size);
    if(!games.length)continue;
    const r=summarize(games);
    const {cardsByBot,...stats}=r;
    summary[size]=stats;cardsCSV.push(...cardsByBot);
    const entries=Object.entries(r.perBot).sort((a,b)=>b[1].winRate-a[1].winRate);
    for(const g of games)for(const p of g.players){
      const flat={game:g.id,seed:g.seed,players:size,seat:p.seat+1,bot:p.bot,playOrder:g.setup.order.indexOf(p.seat)+1,
        placement:g.setup.huts.findIndex(h=>h.seat===p.seat)+1,priority:g.setup.ranking.indexOf(p.seat)+1,
        rounds:g.rounds,stop:g.stop,won:p.seat===g.winner,leadChanges:g.leadChanges,firstTo25:g.firstTo25===p.seat};
      for(const [key,value] of Object.entries(p))if(!(key in flat)&&(value===null||typeof value!=='object'))flat[key]=value;
      for(const key of ['gains','pioneers','emptySites','encounters','clears','defeats','fled'])
        for(const [id,v] of Object.entries(p[key]))flat[key+'_'+id]=v;
      seats.push(flat);
    }
    out.push('## '+(size===2?'Duels':size===3?'Three players':'Four players'),
      r.completed+' of '+r.games+' games finished on '+r.distinctSeeds+' map seeds. Median finish was round '+(r.medianRounds??'—')+' (range '+r.range.join('–')+'). The first player to reach 25 Standing won '+r.winsByFirstTo25+' of '+r.reached25+' completed races. Wins by actual turn order were '+r.winByPlayOrder.join(' / ')+'.',
      table(['Strategy','Wins / games','Win rate','Median win round','Median personal turn to win','Mean Standing on loss'],
        entries.map(([b,x])=>[name(b),x.wins+' / '+x.appearances,percent(x.winRate),x.medianWinRound,x.medianWinTurn,round(x.meanLossStanding)])),
      '### Access and scoring',
      'Opening gains count resource cards per personal turn over turns 1–5. Hit rate counts turns with any resource gain. Standing columns are means across all appearances, including losses.',
      table(['Strategy','Opening gains','Hit rate','Cards','Treasure','Commissions','Takeovers per game'],
        entries.map(([b,x])=>[name(b),x.openingGainsPerTurn,percent(x.openingHitRate),round(x.meanCardStanding),round(x.meanTreasureStanding),round(x.meanCommissionStanding),round(x.meanTakeovers)])),
      '### Mean resource cards gained per player',
      table(['Strategy','Foraging','Guild','Mine','Ruins'],entries.map(([b,x])=>[name(b),...['forage','guild','mine','ruins'].map(k=>x.meanGains[k])])),
      table(['Guardian','Encounters','Cleared','Defeats','Fled'],Object.entries(r.tiers).map(([k,v])=>[k,...Object.values(v)])));
    if(r.duels){
      const bots=Object.keys(r.perBot);
      out.push('### Duel wins by opponent','Each row shows wins against each column.',
        table(['Winner',...bots.map(name)],r.duels.map((row,i)=>[name(bots[i]),...row.map((v,j)=>i===j?'—':v)])));
    }
    const cache=cardsByBot.find(x=>x.bot==='all'&&x.id==='preciousCache');
    const ruins=cardsByBot.filter(x=>x.bot==='all'&&x.source==='ruins');
    if(ruins.length&&!ruins.some(x=>x.chosen+x.automatic)){
      out.push('No player acquired a Ruins card. These matches provide no evidence about the strength of Ruins rewards once acquired.');
    }
    const above=games.filter(g=>g.turns.some(t=>t.treasureConverted>20)).length;
    out.push('### Card decisions',
      'Across all seats, '+above+' games included a player converting more than 20 treasure within a single turn.'+
        (cache?.converted?' Of '+cache.converted+' Precious Caches converted, '+cache.playedThenConverted+' were played and converted on the same turn.':''),
      'The most frequently offered choices appear below. Each distinct card counts once per decision. Automatic gains and displays with one distinct option are excluded.',
      table(['Card','Offered','Chosen','Pick rate','Plays','Conversions'],
        cardsByBot.filter(x=>x.bot==='all'&&x.offered).sort((a,b)=>b.offered-a.offered).slice(0,8)
          .map(x=>[x.name,x.offered,x.chosen,percent(x.pickRate),x.played,x.converted])));
    out.push('### Replays to inspect',table(['Reason','Game','Strategy','Round','Final Standing in seat order','Action'],
      r.examples.map(x=>[x.label+(x.value===undefined?'':' ('+x.value+')'),x.id,name(x.bot),x.round??x.rounds,x.scores.join(' / '),x.at])));
    const swing=r.examples.find(x=>x.label==='Most Standing in a turn');
    if(swing){
      const game=games.find(g=>g.id===swing.id),turn=game.turns.find(t=>t.start===swing.at);
      out.push('In '+swing.id+', P'+(turn.seat+1)+' went from '+turn.startStanding+' to '+turn.standing+
        ' Standing in round '+turn.round+'. Treasure conversion contributed '+turn.treasureConverted+
        ' points. Inspect actions '+turn.start+'–'+turn.end+' to see the sequence.');
    }
    const missed=games.filter(g=>g.stop!=='victory');
    if(missed.length)out.push('Unfinished games included in win-rate denominators',...missed.map(g=>g.id+' — '+g.stop));
  }
  out.push('## Reading the data',
    'A strategy can win because it reaches strong cards early, uses them well or faces weak opposition. Check a replay before interpreting a win rate as the effect of one card.',
    'Run `npm run replay -- '+results[0].id+' --dir "'+directory+'"` from the project to read a game. Use `--action 42 --options` to inspect one decision. See SIMULATIONS.md for definitions and verification instructions.');
  writeFileSync(join(directory,'summary.json'),JSON.stringify(summary,null,2)+'\n');
  writeFileSync(join(directory,'cards.csv'),csv(cardsCSV));
  writeFileSync(join(directory,'players.csv'),csv(seats));
  writeFileSync(join(directory,'Expedition-Lab-Baseline.md'),out.join('\n\n')+'\n');
}
