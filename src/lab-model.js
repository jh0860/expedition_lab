import {createGame,applyAction,legalActions} from './game.js';
import {cards,playerStats} from './content.js';
import {describe} from './replay-label.js';
import {current} from './lab-version.js';

export const colors=['#f0bd62','#7ac9d6','#de91b1','#adce77'];
export const label=bot=>{const [base,...extras]=bot.split(' / ');return base.replace(/([A-Z])/g,c=>' '+c.toLowerCase()).replace(/^./,c=>c.toUpperCase())+extras.filter(x=>x!=='tactical').map(x=>' · '+x).join('');};
const sum=(rows,key)=>rows.reduce((n,p)=>n+(p[key]||0),0);
const avg=(rows,key)=>rows.length?sum(rows,key)/rows.length:null;
export function median(values){
  if(!values.length)return null;
  const a=values.toSorted?values.toSorted((x,y)=>x-y):[...values].sort((x,y)=>x-y);
  return (a[(a.length-1)>>1]+a[a.length>>1])/2;
}
export function overview(games){
  const players=games.flatMap(g=>g.players.map(p=>({...p,win:g.winner===p.seat,finished:g.winner!==null,round:g.rounds})));
  const groups=[...new Set(players.map(p=>p.bot))].map(bot=>{
    const seats=players.filter(p=>p.bot===bot),wins=seats.filter(p=>p.win),loss=seats.filter(p=>!p.win&&p.finished);
    return {bot,seats,wins:wins.length,rate:wins.length/seats.length,round:median(wins.map(p=>p.round)),loss:avg(loss,'standing'),
      income:['treasureStanding','cardStanding','commissionStanding'].map(k=>avg(seats,k)),
      opening:sum(seats,'openingGains')/sum(seats,'openingTurns'),actions:avg(seats,'actions'),decisions:avg(seats,'decisions')};
  }).sort((a,b)=>b.rate-a.rate);
  const finished=games.filter(g=>g.winner!==null);
  const records=games.flatMap(g=>g.turns.map(t=>({game:g,turn:t,points:t.standing-t.startStanding})));
  const max=(rows,score)=>rows.reduce((best,r)=>!best||score(r)>score(best)?r:best,null);
  const biggest=max(records,r=>r.points);
  const earliest=max(finished,g=>-g.rounds);
  const recovery=max(finished,g=>g.players[g.winner].peakDeficit);
  const longest=max(records,r=>r.turn.plays);
  const stalled=max(players,p=>p.longestTravelRun);
  const rare=games.find(g=>g.players.some(p=>p.gains.ruins));
  const slow=games.find(g=>g.players.some(p=>p.longestTravelRun===stalled.longestTravelRun));
  function streakStart(game){
    const runs=[],starts=[];
    for(const t of game.turns){
      if(!t.steps||t.productive){runs[t.seat]=0;continue;}
      if(!runs[t.seat])starts[t.seat]=t.start;
      runs[t.seat]=(runs[t.seat]||0)+1;
      if(runs[t.seat]===stalled.longestTravelRun)return starts[t.seat];
    }
  }
  const ruinTurn=rare?.turns.find(t=>t.personal===rare.players[t.seat].firstByPile.ruins);
  const highlights=[
    ['Largest gain','+'+biggest.points+' Standing',biggest.game,biggest.turn.start],
    ['Fastest victory','Round '+earliest?.rounds,earliest,earliest?.turns.at(-1).start],
    ['Comeback',recovery?.players[recovery.winner].peakDeficit+' behind',recovery,recovery?.players[recovery.winner].deficitAction],
    ['Most cards played',longest.turn.plays+' in one turn',longest.game,longest.turn.start],
    ['Travel streak',stalled.longestTravelRun+' turns',stalled.longestTravelRun?slow:null,streakStart(slow)],
    ['Ruins discovery','Round '+ruinTurn?.round,rare,ruinTurn?.start],
  ].filter(x=>x[2]);
  return {groups,players,highlights,rounds:median(finished.map(g=>g.rounds)),finished:finished.length,
    seeds:new Set(games.map(g=>g.seed)).size,actions:sum(games,'actions')};
}
export function cardStats(players){
  return Object.entries(cards).map(([id,card])=>{
    const rows=players.map(p=>p.cards[id]).filter(Boolean);
    const result={id,name:card.name,source:card.source};
    for(const key of ['offered','chosen','automatic','bought','drawn','played','converted','destroyed','neverDrawn','playedThenConverted','standing'])
      result[key]=sum(rows,key);
    result.rate=result.offered?result.chosen/result.offered:null;
    result.use=result.drawn?result.played/result.drawn:null;
    return result;
  });
}
const encoder=new TextEncoder();
async function hash(state){
  if(!globalThis.crypto?.subtle)throw Error('Use HTTPS or localhost to verify recordings.');
  const digest=await crypto.subtle.digest('SHA-256',encoder.encode(JSON.stringify(state)));
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function timeline(tape){
  if(tape.format!==1||!Array.isArray(tape.steps)||!tape.config?.setup||
     !['engine','cards','ruleset'].every(k=>tape.revisions?.[k]===current[k]))throw Error('This recording needs its original game release.');
  let state=createGame(tape.config);
  if(await hash(state)!==tape.initial)throw Error('Opening state does not match this release.');
  const states=new Map([[0,state]]),turns=[],events=[],checks=[];
  const count=tape.steps.length;
  let start=true;
  for(const [i,step] of tape.steps.entries()){
    const s=state,seat=s.active,a=step.action;
    if(step.n!==i+1||step.seat!==seat)throw Error('Wrong seat or sequence at action '+(i+1));
    if(!s.setup&&start)turns.push({at:i+1,seat,round:s.round,points:s.players.map(p=>p.bank)});
    state=applyAction(s,a);
    const lost=a.type==='resolveCombat'&&!state.cleared.includes(s.encounter.tile);
    start=!!s.setup||a.type==='end'||lost;
    const event={seat,round:s.setup?0:s.round,text:describe(s,a),action:a,reason:step.reason};
    if(a.type==='resolveCombat')event.text+=lost?' · defeat':' · victory';
    if(a.type!=='chooseHarvest')for(const [key,list] of Object.entries(state.resourceTaken)){
      if(list.length>s.resourceTaken[key].length)event.text+=' · gained '+cards[list.at(-1)].name;
    }
    events.push(event);
    if(i%24===23||i===count-1)states.set(i+1,state);
    checks.push(hash({...state,board:null}).then(value=>value.slice(0,16)===step.check));
    if(checks.length===48||i===count-1){
      const first=i+2-checks.length;
      const bad=(await Promise.all(checks.splice(0))).indexOf(false);
      if(bad>=0)throw Error('State mismatch at action '+(first+bad));
      if(typeof window!=='undefined')await new Promise(resolve=>setTimeout(resolve,0));
    }
  }
  if(await hash(state)!==tape.final)throw Error('The final state did not verify.');
  function at(n){
    if(!Number.isInteger(n)||n<0||n>count)throw Error('Invalid step');
    if(states.has(n))return states.get(n);
    let i=n-n%24,s=states.get(i);
    while(i<n)s=applyAction(s,events[i++].action);
    return s;
  }
  return {count,events,turns,at};
}
export function eventLabel(event,seat){
  if(!event)return 'Opening dice roll';
  if(seat!==null&&event.seat!==seat&&['chooseHandCard','discardForEnergy','effect'].includes(event.action.type))return 'Resolved a hand choice';
  return event.text;
}
export function inspect(line,n,seat){
  const before=line.at(Math.max(0,n-1)),state=n?applyAction(before,line.events[n-1].action):before;
  const event=line.events[n-1],actor=before.active,view=seat??actor;
  const allowed=seat===null||seat===actor;
  const legal=allowed&&n?[...new Set(legalActions(before).map(a=>
    a.type==='revealSetupFlower'?'Reveal flower '+a.tile:describe(before,a)))]:[];
  const values=s=>{
    const p=s.players[actor],stats=playerStats(p);
    const stillActive=s.active===actor&&!(s===state&&n&&event.action.type==='end');
    return [stillActive?s.turn.movement:0,...['power','health','speed'].map(k=>stats[k]+(stillActive?s.turn[k]:0)),p.treasure,p.bank];
  };
  return {state,before,actor,view,legal,hand:state.players[view].hand,
    reason:allowed?event?.reason:null,previous:values(before),next:values(state),title:eventLabel(event,seat)};
}
