// Local and headless policies. The rules, old decision functions and room fallback stay unchanged.
import {chooseBot,legalActions} from './game.js';
import {cards,cardEffect,combatOdds,guardians,playerStats,resources} from './content.js';
import {cardEnergy} from './card-definitions.js';
import {isFrontier} from './discovery.js';
import {decideVisible} from './bot-view.js';
export {observations} from './bot-view.js';
import {specialists} from './specialists.js';
import {specialistPlan} from './planner.js';
import {commissions} from './commissions.js';

export const modes={classic:'Classic',tactical:'Tactical',commission:'Commission racer',adaptive:'Adaptive',denial:'Denial'};
export const priorities={last:'First turn',first:'First hut'};
const pick=(action,reason)=>({action,reason});
const orderBy=(list,value)=>[...list].sort((a,b)=>value(b)-value(a));
const open=(s,id)=>s.commissions.offers.includes(id)&&!s.turn.commission.claimed.includes(id);
const here=p=>p.position==='t:'+p.base;
const stats=(s,p)=>Object.fromEntries(['power','health','speed'].map(k=>[k,playerStats(p)[k]+s.turn[k]]));
function combatPlan(s,p,actions){
  const base=stats(s,p);
  const chance=({power,health,speed})=>combatOdds(power,health,speed,s.encounter,cards[p.Weapon]?.firstPower);
  const strength=actions.find(a=>a.type==='play'&&p.hand[a.index]==='gatheringStrength');
  if(strength&&s.turn.plays.length&&chance(base)<1)return pick(strength,'Use earlier plays to power Gathering Strength.');
  const fight=actions.find(a=>a.type==='resolveCombat');
  if(chance(base)===1)return pick(fight,'Already guaranteed to win. Keep the remaining cards.');
  // Try small sets first. Each physical card can contribute one mode.
  const buffs=actions.filter(a=>a.type==='play'&&['power','health','speed'].some(k=>cardEffect(cards[p.hand[a.index]],a)[k]));
  let paths=[{...base,steps:[]}],best=paths[0];
  for(const a of buffs){
    const card=cardEffect(cards[p.hand[a.index]],a);
    for(const prev of [...paths]){
      if(prev.steps.length>=best.steps.length&&chance(best)===1)continue;
      if(prev.steps.some(b=>a.index===b.index))continue;
      const node={steps:[...prev.steps,a]};
      for(const k of ['power','health','speed'])node[k]=prev[k]+(card[k]||0);
      if(chance(node)>chance(best)||(chance(node)===chance(best)&&node.steps.length<best.steps.length))best=node;
      if(paths.length<128)paths.push(node);
    }
  }
  if(chance(best)===1)return pick(best.steps[0],'Guarantee victory with '+best.steps.length+' combat card(s).');
  const draw=actions.find(a=>a.type==='play'&&cards[p.hand[a.index]].draw&&!cards[p.hand[a.index]].discardHand&&!cards[p.hand[a.index]].destroyHand);
  if(draw)return pick(draw,'Draw before risking an uncertain fight.');
  const flee=actions.find(a=>a.type==='flee');
  if(flee&&(!chance(best)||p.treasure>=s.encounter.loot))return pick(flee,'Return to the entry vertex and protect carried treasure.');
  return pick(best.steps[0]||fight,'Best available combat odds are '+chance(best)*100+'%.');
}

// Find shortest walks through known safe terrain. The final step may be
// a reward or a fight. Stop at any decision that might change the plan.
function routes(s,p,budget){
  const queue=[{at:p.position,d:0}],seen=new Set([p.position]),goals=[];
  const occupied=new Set(s.players.filter(other=>other!==p).map(other=>other.position));
  for(let i=0;i<queue.length;i++){
    const node=queue[i],{at,d}=node;
    const tile=at.startsWith('t:')?s.board.tiles[at.slice(2)]:null;
    if(d){
      if(!tile&&isFrontier(s,at))continue;
      if(tile){
        goals.push({...node,tile});
        if(tile.type==='unknown'||(guardians[tile.type]&&!s.cleared.includes(tile.id))||
           (resources[tile.type]&&!p.visited.includes(tile.id)))continue;
      }
    }
    if(d>=budget)continue;
    const append=(dest,action)=>{
      if(seen.has(dest))return;
      seen.add(dest);
      queue.push({at:dest,d:d+1,first:node.first||action});
    };
    const v=s.board.vertices[at];
    for(const to of tile?tile.vertices:v.neighbors){
      if(occupied.has(to)&&!s.board.vertices[to].tiles.some(t=>s.board.tiles[t].town))continue;
      append(to,{type:tile?'exit':'move',to});
    }
    if(!tile)for(const id of v.tiles){
      if(!['unknown','mountain'].includes(s.board.tiles[id].type))append('t:'+id,{type:'enter',tile:id});
    }
  }
  return goals;
}

// Evaluate several ways home. Count reusable cards after their effects,
// but remove any consumed market card from the available conversions.
function finish(s,p,actions,paths){
  const hand=p.hand.map((id,index)=>({id,index,card:cards[id]}));
  const income=hand.filter(x=>x.card.treasure&&!x.card.destroyOnPlay&&!x.card.discardHand);
  const money=income.reduce((n,x)=>n+x.card.treasure,p.treasure);
  const all=[...p.deck,...p.discard,...p.hand];
  const value=id=>cards[id].value;
  if(p.bank+money+all.reduce((n,id)=>n+value(id),0)+2<s.config.goal)return;
  const energy=hand.filter(x=>cardEnergy(x.card)&&!x.card.discardHand);
  const play=x=>actions.find(a=>a.type==='play'&&a.index===x.index&&(!a.mode||a.mode==='energy'));
  const options=[];
  if(here(p)||s.turn.remoteBanking)options.push({d:0});
  else{
    const path=paths.find(g=>g.tile.id===p.base);
    if(path)options.push(path);
    for(const x of hand)if(x.card.returnBase||x.card.remoteBanking)options.push({d:0,use:x});
  }
  for(const route of options){
    for(const useJourney of [false,true]){
      const boosts=energy.filter(x=>!x.card.singleUse||useJourney);
      const available=boosts.reduce((n,x)=>n+cardEnergy(x.card),s.turn.movement);
      const slots=available-route.d;
      if(slots<0)continue;
      const consumed=[...boosts,route.use].filter(x=>x?.card.singleUse).map(x=>x.id);
      const stack=orderBy(all.filter(id=>!consumed.includes(id)),value).slice(0,slots);
      const supply=open(s,'supply')&&(here(p)||route.d||route.use?.card.returnBase)&&p.treasure>=10?2:0;
      if(p.bank+money+supply+stack.reduce((n,id)=>n+value(id),0)<s.config.goal)continue;
      const reason='Finish this turn with '+money+' treasure and up to '+slots+' card conversion(s).';
      if(route.use)return pick(play(route.use),reason);
      if(route.d&&s.turn.movement)return pick(route.first,reason);
      const bank=actions.find(a=>a.type==='bank');
      if(bank)return pick(bank,reason);
      if(!route.d&&income.length)return pick(play(income[0]),reason);
      const convert=actions.find(a=>a.type==='deposit'&&p[a.zone||'hand'][a.index]===stack[0]);
      if(convert&&(!boosts.some(x=>x.id===stack[0])||p.bank+value(stack[0])>=s.config.goal))return pick(convert,reason);
      if(boosts.length)return pick(play(boosts[0]),reason);
      if(convert)return pick(convert,reason);
    }
  }
}

function plan(s,mode,priority){
  const p=s.players[s.active],actions=legalActions(s);
  if(s.setup?.phase==='priority')return pick(actions.find(a=>a.order===priority),'Prefer '+priorities[priority].toLowerCase()+'.');
  if(s.setup||s.effectChoice||s.handChoice||s.discardChoice||s.harvestChoice)
    return pick(chooseBot(s),'Use the strategy’s setup or card preference.');
  if(s.encounter)return combatPlan(s,p,actions);
  const plays=actions.filter(a=>a.type==='play');
  const energy=s.turn.movement+p.hand.reduce((n,id)=>n+cardEnergy(cards[id]),0);
  const paths=routes(s,p,energy);
  const win=finish(s,p,actions,paths);
  if(win)return win;
  const bank=actions.find(a=>a.type==='bank');
  if(bank&&(p.treasure===s.config.carry||(open(s,'supply')&&p.treasure>=10)))
    return pick(bank,'Convert before collecting more treasure.');
  const echo=actions.find(a=>a.type==='play'&&p.hand[a.index]==='echo');
  if(echo&&plays.some(a=>a.index!==echo.index))return pick(echo,'Repeat the next card.');
  const freeDraw=orderBy(plays.filter(a=>{
    const c=cards[p.hand[a.index]];
    return c.draw&&!c.healthCost&&!c.treasureCost&&!c.returnBase&&!c.destroyHand&&!c.discardHand&&(!c.treasure||p.treasure+c.treasure<=s.config.carry);
  }),a=>cards[p.hand[a.index]].draw)[0];
  if(freeDraw)return pick(freeDraw,'Draw first, then reconsider the route with the new hand.');
  if(here(p)||s.turn.remoteBanking){
    const cache=plays.find(a=>p.hand[a.index]==='preciousCache');
    if(cache)return bank?pick(bank,'Make room for Precious Cache.'):pick(cache,'Collect treasure before converting the Cache.');
  }
  if(mode==='denial'&&p.position.startsWith('t:')&&s.owners[p.position.slice(2)]!==undefined){
    const takeover=actions.find(a=>a.type==='claim'||a.type==='recruit');
    if(takeover)return pick(takeover,'Take the rival bonus at this site.');
  }
  const base=chooseBot(s);
  if(!['enter','exit','move','end'].includes(base.type)&&!(base.type==='play'&&cardEnergy(cards[p.hand[base.index]])))
    return pick(base,'Keep the strategy’s preferred card or site action.');
  const desired=[];
  function aim(path,score,reason){desired.push({path,score:score/(path.d+1),reason});}
  const urgent=p.bank+p.treasure>=s.config.goal||p.treasure>=s.config.carry;
  for(const path of paths){
    const t=path.tile;
    if(t.id===p.base&&(urgent||(open(s,'supply')&&p.treasure>=10)))
      aim(path,urgent?500:45,'Return to convert carried treasure.');
    if(urgent)continue;
    if(resources[t.type]&&!p.visited.includes(t.id)&&s.resourceDecks[t.type].length){
      if(t.type==='ruins')aim(path,90,'Collect an accessible Ruins reward before leaving.');
      const objective=t.type==='mine'&&!s.harvested.includes(t.id)&&open(s,'royal')?'royal':
        t.type==='guild'&&open(s,'relations')?'relations':
        s.turn.commission.types.length&&!s.turn.commission.types.includes(t.type)&&open(s,'master')?'master':null;
      if(objective&&mode!=='tactical')aim(path,mode==='commission'?95:35,'Pursue '+commissions[objective].name+'.');
      if(mode==='denial'&&s.players.some(o=>o!==p&&s.board.vertices[o.position]?.tiles.includes(t.id)))
        aim(path,55,'Reach a disputed resource before a nearby rival.');
    }
    if(['training','recruit'].includes(t.type)&&s.owners[t.id]!==s.active){
      const rival=s.owners[t.id]!==undefined;
      if(rival&&p.treasure<s.config.takeoverCost)continue;
      if(mode==='denial'&&rival)aim(path,62,'Contest the opposing bonus.');
      if(mode==='commission'&&t.type==='training'&&open(s,'military')&&!p.camp)
        aim(path,85,'Fulfill Military Presence.');
    }
  }
  const goal=orderBy(desired,item=>item.score)[0];
  if(goal){
    const first=s.turn.movement?goal.path.first:plays.find(a=>cardEnergy(cards[p.hand[a.index]])&&(!a.mode||a.mode==='energy'));
    if(first)return pick(first,goal.reason+' '+goal.path.d+' step(s) away.');
  }
  return pick(base,'Follow the '+p.bot+' route.');
}

export function decision(state){
  if(state.winner!==null)return pick({type:'end'},'Game over.');
  const seat=state.active,mode=state.config.botModes?.[seat]||'classic';
  const priority=state.config.botPriority?.[seat]||'last';
  if(!Object.hasOwn(modes,mode)||!Object.hasOwn(priorities,priority))throw Error('Unknown bot policy');
  const specialist=Object.hasOwn(specialists,state.players[seat].bot);
  if(mode==='classic'&&!specialist){
    if(state.setup?.phase==='priority'&&priority==='first')return pick({type:'choosePlacement',order:'first'},'Prefer first hut.');
    return pick(chooseBot(state),'Classic strategy');
  }
  return decideVisible(state,view=>{
    if((specialist||mode==='adaptive')&&view.setup?.phase!=='priority')
      return specialistPlan(view,legalActions(view),view.players[seat].bot,mode);
    return plan(view,mode,priority);
  });
}
export const selectAction=s=>decision(s).action;
