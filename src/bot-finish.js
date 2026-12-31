import {cards,cardEffect} from './content.js';
import {bestRoute} from './bot-routes.js';

// Lower bound on a closing turn. Don't assume a draw, a successful fight,
// an unknown flower or a particular opponent response. Cards played for
// income or movement remain convertible unless their effect consumes them.
export function finish(ctx){
  const {s,t,p,home,all,plays,play,id,actions,needed,pick}=ctx;
  const bank=actions.find(a=>a.type==='bank');
  if(bank&&p.treasure>=needed)return pick(bank,'Convert treasure to win.');
  if(play('royalShipment')&&Math.min(5,p.treasure)>=needed)return pick(play('royalShipment'),'Convert the last treasure remotely.');
  if(play('philosophersStone')&&p.hand.some(k=>k!=='philosophersStone'&&cards[k].value>=needed))
    return pick(play('philosophersStone'),'Convert a winning card from hand for free.');
  const deposit=actions.find(a=>a.type==='deposit'&&cards[p[a.zone||'hand'][a.index]].value>=needed);
  if(deposit)return pick(deposit,'Convert '+cards[p[deposit.zone||'hand'][deposit.index]].name+' to win.');
  const boosts=plays.filter(a=>{
    const c=cardEffect(cards[id(a)],a);
    return !c.singleUse&&!c.destroyOnPlay&&!c.discardHand&&(c.treasure||c.movement);
  });
  const income=boosts.filter(a=>cards[id(a)].treasure);
  const total=income.reduce((n,a)=>n+cards[id(a)].treasure,p.treasure);
  const energy=a=>cardEffect(cards[id(a)],a).movement||0;
  const fuel=boosts.filter(energy);
  const potential=fuel.reduce((n,a)=>n+energy(a),t.movement);
  const stack=[...all].sort((a,b)=>cards[b].value-cards[a].value);
  const extra=play('journey');
  const echo=t.echo||Number(!!play('echo'));
  const maxSlots=potential+(extra?5:0)+6*echo;
  if(total+echo*5+2+stack.slice(0,maxSlots).reduce((n,k)=>n+cards[k].value,0)<needed)return;
  const ways=[];
  if(home)ways.push({d:0});
  else{
    if(maxSlots){
      const walk=bestRoute({...ctx,closing:true,urgent:true,homeScore:1e6,canClimb:t.climbs,canSlip:false});
      if(walk?.at==='t:'+p.base&&walk.d<=maxSlots)ways.push(walk);
    }
    for(const k of ['ancientMap','homeSweetHome','banker'])if(play(k))ways.push({d:0,use:play(k)});
  }
  for(const route of ways)for(const journey of extra?[null,extra]:[null]){
    const boostsUsed=journey?[...boosts,journey]:boosts;
    const consume=[journey,route.use].filter(a=>a&&cards[id(a)].singleUse).map(id);
    const convertible=stack.filter(k=>!consume.includes(k));
    for(const doubled of echo?[null,...boostsUsed]:[null]){
      const slots=potential+(journey?5:0)+(doubled?energy(doubled)*echo:0)-route.d;
      if(slots<0)continue;
      const money=Math.min(s.config.carry,total+(doubled?(cards[id(doubled)].treasure||0)*echo:0));
      const supply=money>=10&&s.commissions.offers.includes('supply')&&!t.commission.claimed.includes('supply')&&
        (p.position==='t:'+p.base||route.d||route.use&&id(route.use)!=='banker')?2:0;
      const target=convertible.slice(0,slots);
      if(money+supply+target.reduce((n,k)=>n+cards[k].value,0)<needed)continue;
      const reason='Winning line with '+money+' treasure, '+supply+' commission Standing and up to '+slots+' card conversions.';
      if(doubled)return pick(t.echo?doubled:play('echo'),reason);
      if(route.use)return pick(route.use,reason);
      if(route.d&&t.movement)return pick(route.first,reason);
      if(route.d)return pick(fuel[0]||journey,reason);
      if(bank&&(!supply||p.treasure>=10))return pick(bank,reason);
      if(income.length)return pick(income[0],reason);
      const convert=actions.find(a=>a.type==='deposit'&&p[a.zone||'hand'][a.index]===target[0]);
      if(convert&&!fuel.some(a=>id(a)===target[0]))return pick(convert,reason);
      if(fuel.length||journey)return pick(fuel[0]||journey,reason);
      if(convert)return pick(convert,reason);
    }
  }
}
