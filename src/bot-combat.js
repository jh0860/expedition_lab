import {cards,cardEffect,combatOdds,playerStats,guardians} from './content.js';

// Look for the smallest reliable set of buffs. A Speed tie is a coin flip,
// not a win. Damage already suffered is included in turn.health.
export function battle(s,monster,plays){
  const p=s.players[s.active],base=playerStats(p),t=s.turn;
  const chance=n=>combatOdds(n.power,n.health,n.speed,monster,cards[p.Weapon]?.firstPower);
  const buffs=plays.filter(a=>{
    const id=p.hand[a.index],c=cardEffect(cards[id],a);
    return id==='gatheringStrength'||c.power||c.speed||c.health;
  });
  buffs.sort((a,b)=>Number(p.hand[a.index]==='gatheringStrength')-Number(p.hand[b.index]==='gatheringStrength'));
  const echo=plays.find(a=>p.hand[a.index]==='echo');
  let best;
  function consider(n){
    const odds=chance(n);
    const score=1000*odds-10*n.steps.length-n.cost;
    if(!best||score>best.score)best={...n,odds,score};
  }
  const start={power:base.power+t.power,health:base.health+t.health,speed:base.speed+t.speed,
    steps:[],cost:0,repeat:t.echo};
  consider(start);
  if(best.odds===1)return best;
  const paths=[start];
  if(echo&&!t.echo)paths.push({...start,steps:[echo],repeat:1});
  // Try different first cards when an Echo can double one of them.
  for(const a of buffs){
    const id=p.hand[a.index],c=cardEffect(cards[id],a);
    for(const prev of paths.slice()){
      if(best.odds===1&&prev.steps.length>=best.steps.length)continue;
      if(prev.steps.some(b=>b.index===a.index))continue;
      if(c.discardHand&&p.hand.length<=prev.steps.length+1)continue;
      const count=prev.repeat+1;
      const next={steps:[...prev.steps,a],repeat:0,
        cost:prev.cost+(c.discardHand?3:0)+(c.choice?1:0),
        power:prev.power+count*(id==='gatheringStrength'?t.plays.length+prev.steps.length:c.power||0),
        health:prev.health+count*(c.health||0),speed:prev.speed+count*(c.speed||0)};
      consider(next);
      if(paths.length<128)paths.push(next);
    }
  }
  return best;
}

// Equipment is permanent until replaced. Compare initiative and actual
// guardian thresholds both unassisted and with a common combat boost.
export function loadout(p){
  const {power,health,speed}=playerStats(p);
  let score=power+health*.5+speed*.6;
  for(const m of Object.values(guardians))for(const boost of [0,1,2]){
    score+=2*combatOdds(power+boost,health+boost,speed,m,cards[p.Weapon]?.firstPower);
  }
  return score;
}
