import {finish} from './bot-finish.js';
import {cards,cardEffect,guardians,resources,playerStats} from './content.js';
import {cardEnergy} from './card-definitions.js';
import {specialists} from './specialists.js';
import {battle,loadout} from './bot-combat.js';
import {bestRoute,bridgeStarts} from './bot-routes.js';
import {mountainEdges,crossings} from './traversal.js';

const best=(list,score)=>{
  let found,max=-Infinity;
  for(const item of list){
    const n=score(item);
    if(n>max){found=item;max=n;}
  }
  return found;
};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bias={forager:'pathfinder',guildFarmer:'guildCombo',mineFarmer:'armorer',delver:'ruinsHunter',builder:'armorer',opportunist:'pathfinder'};
const preference={
  pathfinder:{forage:23,guild:3,mine:2,ruins:5},
  guildCombo:{forage:4,guild:45,mine:4,ruins:3},
  armorer:{forage:1,guild:3,mine:40,ruins:6},
  ruinsHunter:{forage:2,guild:3,mine:16,ruins:75}
};

function context(s,actions,strategy,mode){
  const p=s.players[s.active],t=s.turn,adaptive=mode==='adaptive';
  const plays=actions.filter(a=>a.type==='play');
  const id=a=>p.hand[a.index],play=key=>plays.find(a=>id(a)===key&&a.mode!=='power');
  const all=[...p.hand,...p.deck,...p.discard];
  const source=type=>all.some(key=>cards[key].source===type);
  const lowEnergy=all.reduce((n,key)=>n+cardEnergy(cards[key]),0)<.44*all.length;
  const opponents=s.players.filter(o=>o!==p);
  const pressure=adaptive&&opponents.some(o=>o.bank+o.treasure>=s.config.goal-7);
  const needed=s.config.goal-p.bank;
  const values=all.map(key=>cards[key].value).sort((a,b)=>b-a);
  const reserve=values.slice(0,3).reduce((n,x)=>n+x,0);
  const home=p.position==='t:'+p.base||t.remoteBanking;
  const income=p.hand.reduce((n,k)=>n+(cards[k].destroyOnPlay||cards[k].discardHand?0:cards[k].treasure||0),0);
  const urgent=Math.min(s.config.carry,p.treasure+income)+reserve>=needed||p.treasure>=s.config.carry||all.includes('relic')||
    (pressure&&p.treasure+reserve>=Math.min(9,needed));
  const threshold=['courier','courierAggressive','courierReplacement'].includes(strategy)?7:12;
  const cash=urgent||p.treasure>=threshold||(p.treasure>=10&&s.commissions.offers.includes('supply'));
  const homeScore=urgent?450:cash?88:0;
  const fights={};
  const combat=type=>fights[type]??=battle(s,guardians[type],plays);
  const canClimb=Math.min(2,t.climbs+plays.filter(a=>id(a)==='mountaineer').length);
  const visible=Object.values(s.board.tiles);
  const preferred=specialists[strategy]?strategy:bias[strategy]||'pathfinder';
  let focus=preferred;
  let motive=specialists[preferred].name;
  if(adaptive&&!s.setup){
    // A hidden preferred site is not evidence that its supply is exhausted.
    // Use straight-line distance only to screen alternatives. Route choice
    // below still uses actual legal edges and blockers.
    const origin=s.board.vertices[p.position]||s.board.tiles[p.position.slice(2)];
    const nearest={forage:Infinity,mine:Infinity,guild:Infinity,ruins:Infinity};
    for(const tile of visible){
      if(resources[tile.type]&&s.publicDraft[tile.type].length&&!p.visited.includes(tile.id))
        nearest[tile.type]=Math.min(nearest[tile.type],distance(origin,tile));
    }
    const primary=({pathfinder:'forage',guildCombo:'guild',armorer:'mine',ruinsHunter:'ruins'})[preferred];
    const near=(type,reach=5)=>nearest[type]<=Math.min(reach,nearest[primary]+1.5);
    const gear=s.publicDraft.mine.some(k=>cards[k].slot&&!p[cards[k].slot]);
    const draw=s.publicDraft.guild.some(k=>cards[k].draw>=2||['echo','refresh','arcaneMomentum'].includes(k));
    const ready=all.includes('echo')||source('mine')&&source('forage');
    if((near('ruins',6)&&(combat('black').odds===1||play('camouflage')))||(play('ancientMap')&&Number.isFinite(nearest.ruins))){
      focus='ruinsHunter';motive='Ruins access';
    }else if(lowEnergy&&near('forage',6)){
      focus='pathfinder';motive='Low Energy density';
    }else if(gear&&(s.harvestChoice&&s.board.tiles[s.harvestChoice.tile].type==='mine'||near('mine'))){
      focus='armorer';motive='Open equipment slot';
    }else if(ready&&draw&&near('guild')){
      focus='guildCombo';motive='Combo pieces ready';
    }else if(!s.publicDraft[primary].length||nearest[primary]>6&&Math.min(...Object.values(nearest))<=2){
      if(nearest.mine<=2)focus='armorer';
      else if(nearest.guild<=2)focus='guildCombo';
      else if(!s.publicDraft[primary].length)focus=best(['armorer','guildCombo','pathfinder'],key=>
        -nearest[({armorer:'mine',guildCombo:'guild',pathfinder:'forage'})[key]])||preferred;
      if(focus!==preferred)motive='Pivot to '+specialists[focus].name;
    }
    if(cash)motive=pressure?'Rival near victory':'Conversion run';
  }
  const gearDelta=key=>loadout({...p,[cards[key].slot]:key})-loadout(p);
  // The same valuation ranks public rows before travelling and the actual
  // choice after entry, including the extra card only a pioneer can see.
  const value=key=>{
    const c=cards[key];
    if(c.slot){
      if(p[c.slot]&&gearDelta(key)<=0)return -5;
      return 7+gearDelta(key)+(focus==='armorer'?16:focus==='ruinsHunter'?8:0);
    }
    const count=all.filter(x=>x===key).length;
    const wanted=Math.max(specialists[focus].keep[key]||0,specialists[preferred].keep[key]||0)>count;
    let n=c.value*(pressure||needed<14?2:1)+(c.draw||0)*3+cardEnergy(c)*(lowEnergy?5:2)
      +(c.power||0)+(c.speed||0)+(c.treasure||0)*.5+(wanted?10:0);
    if(key==='echo')n+=all.some(k=>cards[k].draw>=2)?9:4;
    if(key==='arcaneMomentum')n+=source('forage')&&source('mine')?6:-4;
    if(key==='recycle'&&all.some(k=>k==='barter'))n+=4;
    if(key==='camouflage'&&focus==='ruinsHunter')n+=5;
    if(key==='gatheringStrength'&&all.filter(k=>cards[k].draw).length>=3)n+=9;
    if(key==='arcanePassage'&&s.harvested.some(id=>s.board.tiles[id].type==='guild'))n+=5;
    if(key==='royalShipment'&&p.treasure>=5)n+=6;
    if(key==='relic')n+=12;
    if(preferred==='ruinsHunter'&&key==='camouflage'&&!count)n+=26;
    if(preferred==='guildCombo'&&['echo','refresh','sereneFocus','prophecy','arcaneMomentum'].includes(key))n+=12;
    if(preferred==='pathfinder'&&!count&&['mountaineer','ropeBridge','camouflage'].includes(key))n+=9;
    if(key==='ropeBridge'&&count)n-=6;
    return n;
  };
  const resourceScore={};
  for(const type of Object.keys(resources)){
    const row=Math.max(0,...s.publicDraft[type].map(value));
    resourceScore[type]=({forage:9,guild:12,mine:14,ruins:28})[type]+row*.7+
      preference[preferred][type]+(preferred!==focus?preference[focus][type]*.7:0);
  }
  const canSlip=p.hand.includes('camouflage')&&p.hand.length>=2;
  const readySoon=p.deck.some(k=>k==='camouflage'||k==='ancientBlessing')||
    (p.Weapon&&p.Armor&&p.deck.some(k=>['magicalImbuement','wildMight','empower'].includes(k)));
  const pick=(action,reason)=>({action,reason:motive+' · '+reason});
  return {s,p,t,actions,plays,id,play,all,source,adaptive,pressure,needed,cash,home,urgent,homeScore,combat,canClimb,canSlip,readySoon,preferred,
    focus,mode,resourceScore,value,gearDelta,pick,lowEnergy};
}

function setup(ctx){
  const {s,actions,resourceScore,pick}=ctx,tiles=Object.values(s.board.tiles);
  const center=tiles.find(t=>t.type==='market');
  if(s.setup.phase==='reveal'){
    const first=s.board.tiles[s.setup.revealed[0]];
    const action=best(actions,a=>{
      const tile=s.board.tiles[a.tile];
      return -distance(center,tile)-(first?distance(first,tile)*.2:0);
    });
    return pick(action,'Reveal near the encampment before placing a hut.');
  }
  const score=a=>tiles.reduce((sum,t)=>sum+(resourceScore[t.type]||0)/(1+distance(s.board.tiles[a.tile],t))**2,0);
  return pick(best(actions,score),'Choose a hut near useful charted resources.');
}

function targets(ctx){
  const {s,p,t,actions,id,pick,value,gearDelta,cash,lowEnergy,resourceScore,homeScore}=ctx;
  if(s.harvestChoice){
    const offered=s.harvestChoice.cards,a=best(actions,a=>value(offered[a.index]));
    return pick(a,'Take '+cards[offered[a.index]].name+' from the shared display.');
  }
  if(s.handChoice||s.discardChoice){
    const key=a=>a.type==='choosePlayedCard'?p.discard[a.index]:id(a);
    const score=a=>{
      if(a.type==='finishDiscard')return t.movement>=5?100:0;
      const k=key(a),c=cards[k],spent=a.type==='choosePlayedCard';
      const fuel=s.handChoice?.card==='smelter'?Math.min(4,c.value)*2:0;
      const combat=s.encounter&&(c.power||c.health||c.speed)?10:0;
      const penalty=(k==='wander'&&lowEnergy?10:0)+(k==='barter'?0:k==='strike'?2:4);
      if(s.discardChoice)return c.draw||cardEnergy(c)>=2||c.treasure||combat?-1:1;
      return fuel-penalty-(spent?0:combat+2)-(c.source==='starter'?0:value(k));
    };
    const a=best(actions,score);
    return pick(a,a.type==='finishDiscard'?'Keep the remaining hand.':'Use '+cards[key(a)].name+' for '+cards[s.handChoice?.card||'unburden'].name+'.');
  }
  const c=s.effectChoice;
  if(!c)return;
  const name=cards[c.card].name;
  let a;
  switch(c.card){
    case 'prophecy':a=best(actions,x=>value(c.peek[x.index]));break;
    case 'preservation':a=best(actions,x=>value(id(x)));break;
    case 'philosophersStone':a=best(actions,x=>cards[id(x)].value*10-value(id(x))*.2);break;
    case 'royalShipment':a=best(actions,x=>x.amount);break;
    case 'seizeControl':a=best(actions,x=>siteValue(ctx,x));break;
    case 'arcanePassage':case 'ancientMap':
      a=best(actions,x=>{
        const tile=s.board.tiles[x.tile],key=tile.type;
        if(tile.id===p.base&&cash)return homeScore+100;
        if(resources[key]&&!p.visited.includes(tile.id)&&s.publicDraft[key].length)return resourceScore[key]+10;
        if(['recruit','training'].includes(key)&&s.owners[tile.id]===undefined)return siteValue(ctx,x);
        if(tile.id===p.base)return 1;
        return -distance(tile,s.board.tiles[p.base]);
      });break;
    case 'camouflage':case 'ropeBridge':{
      const starts=c.card==='ropeBridge'?bridgeStarts(s,actions):actions.map(first=>({first,at:first.to}));
      const route=bestRoute(ctx,starts);
      a=actions.includes(route?.first)?route.first:best(actions,x=>x.to?localValue(ctx,x.to):0);break;
    }
    case 'tectonicShift':{
      const pos=s.board.vertices[p.position]||s.board.tiles[p.position.slice(2)];
      a=best(actions,x=>{
        const tile=s.board.tiles[x.tile],d=distance(tile,pos);
        return c.first?-d:(!p.visited.includes(tile.id)?resourceScore[tile.type]||0:0)+d;
      });break;
    }
    default:if(cards[c.card].slot)a=actions.find(x=>x.equip===(gearDelta(c.card)>0));
  }
  return pick(a||actions[0],'Resolve '+name+(a?.equip===false?' by keeping the current equipment.':'.'));
}
function siteValue({s,p},a){
  const scout=s.board.tiles[a.tile].type==='recruit';
  return (s.owners[a.tile]!==undefined?6:0)+((scout?p.recruitSite:p.camp)?0:scout?15:12);
}
function localValue({s,p,resourceScore,homeScore},at){
  return Math.max(0,...s.board.vertices[at].tiles.map(id=>id===p.base?homeScore:
    p.visited.includes(id)?0:resourceScore[s.board.tiles[id].type]||0));
}

function fight(ctx){
  const {s,p,plays,pick,actions,id}=ctx;
  const result=battle(s,s.encounter,plays);
  const resolve=actions.find(a=>a.type==='resolveCombat');
  if(result.odds===1)return pick(result.steps[0]||resolve,result.steps.length?
    'Secure the fight with '+cards[id(result.steps[0])].name+'.':'Resolve a guaranteed victory.');
  const draw=plays.find(a=>cards[id(a)].draw&&!cards[id(a)].healthCost&&!cards[id(a)].treasureCost&&!cards[id(a)].discardHand&&!cards[id(a)].destroyHand);
  if(draw)return pick(draw,'Draw before deciding whether to flee.');
  const flee=actions.find(a=>a.type==='flee');
  if(flee&&(result.odds===0||p.treasure>=s.encounter.loot))return pick(flee,'Protect the troop and carried treasure.');
  return pick(result.steps[0]||resolve,'Best projected win chance is '+result.odds*100+'%.');
}

function sequence(ctx){
  const {s,t,p,id,play,plays,pick,cash,urgent,home,needed}=ctx;
  const played=source=>t.plays.some(k=>cards[k].source===source);
  const ready=played('forage')&&played('mine');
  const safe=plays.filter(a=>a.mode!=='power'&&!cards[id(a)].destroyOnPlay);
  const benefit=a=>{
    const key=id(a),c=cards[key];
    if(key==='timeLord')return 40;
    if(key==='arcaneMomentum')return ready?12:0;
    if(key==='royalShipment')return p.treasure>=8?15:0;
    if(key==='philosophersStone')return p.hand.length>=3?13:0;
    if(c.healthCost||c.treasureCost||c.discardHand||c.destroyHand||c.returnBase)return 0;
    return 4*(c.draw||0)+2*cardEnergy(c)+Math.min(c.treasure||0,s.config.carry-p.treasure);
  };
  const target=best(safe,benefit);
  if(target&&benefit(target)>0){
    if(t.echo)return pick(target,'Repeat '+cards[id(target)].name+' with Echo.');
    if(play('echo')&&benefit(target)>=2)return pick(play('echo'),'Set up Echo for '+cards[id(target)].name+'.');
  }
  if(play('timeLord')&&!urgent)return pick(play('timeLord'),'Take a fresh turn after this one.');
  if(play('arcaneMomentum')){
    if(ready)return pick(play('arcaneMomentum'),'Both sources played. Draw and gain 2 Energy.');
    const prep=safe.find(a=>{
      const key=id(a),c=cards[key];
      return ['forage','mine'].includes(c.source)&&!played(c.source)&&!c.discardHand&&!c.destroyHand&&
        (c.draw||cardEnergy(c)||c.power||c.treasure||key==='gatheringStrength');
    });
    if(prep)return pick(prep,'Play a '+cards[id(prep)].source+' card before Arcane Momentum.');
  }
  if(play('royalShipment')&&!home&&(p.treasure>=5||p.treasure>=needed))
    return pick(play('royalShipment'),'Convert treasure remotely before risking it.');
  const draw=best(safe.filter(a=>{
    const key=id(a),c=cards[key];
    return (c.draw||key==='prophecy')&&!c.returnBase&&!c.healthCost&&!c.treasureCost&&!c.discardHand&&!c.destroyHand&&
      (key!=='philosophersStone'||p.hand.some(k=>k!==key&&(cards[k].value>=3||k==='barter')))&&
      (!c.treasure||p.treasure<s.config.carry);
  }),benefit);
  if(draw)return pick(draw,'Play '+cards[id(draw)].name+' and reassess after drawing.');
  const weak=p.hand.some(k=>k==='barter'||k==='strike'||(k==='wander'&&!ctx.lowEnergy));
  if(weak&&play('recycle'))return pick(play('recycle'),'Trade a starter for two draws.');
  if(play('toss')&&(weak||t.playedCards.includes('barter')))return pick(play('toss'),'Thin a starter to improve future hands.');
  if(play('preservation')&&p.hand.some(k=>k==='camouflage'||k==='echo'||k==='gatheringStrength')&&!t.movement&&
     !p.hand.some(k=>cardEnergy(cards[k]))&&!play('camouflage'))
    return pick(play('preservation'),'Carry a combo piece into a fresh hand.');
  const filter=safe.find(a=>['supplyCache','alchemy','smelter','transfiguration'].includes(id(a)));
  if(filter&&(weak||p.hand.length>3))return pick(filter,'Filter the hand with '+cards[id(filter)].name+'.');
  if(play('bloodMagic')&&!urgent&&playerStats(p).health+t.health>=4&&t.movement<2)
    return pick(play('bloodMagic'),'Spend surplus Health for two draws.');
  if(play('forbiddenKnowledge')&&!cash&&p.treasure>=7&&t.movement===0&&!p.hand.some(k=>cardEnergy(cards[k])))
    return pick(play('forbiddenKnowledge'),'Spend treasure to recover a stalled hand.');
}

function conversion(ctx){
  const {p,t,pick,actions,all,needed,urgent,home,play,id,plays,lowEnergy}=ctx;
  const bank=actions.find(a=>a.type==='bank');
  if(bank)return pick(bank,'Convert '+p.treasure+' treasure at no Energy cost.');
  const zoneId=a=>p[a.zone||'hand'][a.index];
  const deposit=best(actions.filter(a=>a.type==='deposit'),a=>cards[zoneId(a)].value*100-ctx.value(zoneId(a)));

  if(!home)return;
  if(play('echo')&&plays.some(a=>cards[id(a)].treasure>=2&&!cards[id(a)].destroyOnPlay))
    return pick(play('echo'),'Repeat treasure income before converting.');
  if(t.echo){
    const target=best(plays.filter(a=>!cards[id(a)].destroyOnPlay),a=>cards[id(a)].treasure||0);
    if(target&&cards[id(target)].treasure)return pick(target,'Double the treasure before conversion.');
  }
  const income=plays.find(a=>cards[id(a)].treasure&&!cards[id(a)].destroyOnPlay&&!cards[id(a)].discardHand);
  if(income)return pick(income,'Collect treasure while conversion is free.');
  if(!deposit)return;
  const key=zoneId(deposit),c=cards[key];
  const remaining=all.reduce((sum,k)=>sum+cardEnergy(cards[k]),0)-cardEnergy(c);
  if(!urgent&&c.value<4)return;
  if(!urgent){
    // Keep scarce enablers through the investment phase. Value alone
    // would otherwise sell Wild Might before using Arcane Momentum.
    const wanted=specialists[ctx.preferred].keep[key]||0;
    if(all.filter(k=>k===key).length<=wanted||
       (c.source==='mine'&&all.includes('arcaneMomentum')&&all.filter(k=>cards[k].source==='mine').length===1)||
       ['ancientBlessing','magicalImbuement','crumblingTome','philosophersStone','ancientMap'].includes(key))return;
  }
  if(play(key)&&cardEnergy(c))return pick(play(key),'Use the Energy before converting the card.');
  if(cardEnergy(c)&&remaining<3&&!p.recruitSite&&lowEnergy&&
    needed>all.map(k=>cards[k].value).sort((a,b)=>b-a).slice(0,t.movement).reduce((a,b)=>a+b,0))return;
  return pick(deposit,'Spend 1 Energy to convert '+c.name+' for '+c.value+' Standing.');
}

function travel(ctx){
  const {s,p,t,plays,play,id,actions,pick,cash,home,canClimb,resourceScore}=ctx;
  if(cash&&!home){
    const back=play('banker')||play('homeSweetHome')||play('ancientMap');
    if(back)return pick(back,'Skip the return walk to convert now.');
  }
  if(play('ancientMap')&&Object.values(s.board.tiles).some(tile=>resources[tile.type]&&
       !p.visited.includes(tile.id)&&s.publicDraft[tile.type].length&&resourceScore[tile.type]>20))
    return pick(play('ancientMap'),'Jump directly to a charted reward.');
  const starts=[];
  for(const a of plays)if(id(a)==='arcanePassage'&&p.position!=='t:'+a.tile)
    starts.push({at:'t:'+a.tile,first:a,penalty:.3});
  const camo=play('camouflage');
  if(camo)for(const {to} of crossings(s))starts.push({at:to,first:camo,penalty:.75});
  if(play('ropeBridge')&&s.board.vertices[p.position])
    starts.push(...bridgeStarts(s,mountainEdges(s,p.position),play('ropeBridge')));
  const route=bestRoute(ctx,starts);
  if(!route){
    // A bypass can leave a troop inside a ring of undefeated guardians.
    // No walk reaches a scoring target, but Camouflage needs a vertex.
    // Stage there even when the crossing card is still in the draw pile.
    if(ctx.all.includes('camouflage')){
      const exit=best(actions.filter(a=>a.type==='exit'&&s.board.vertices[a.to].tiles.some(k=>guardians[s.board.tiles[k].type])),
        a=>-distance(s.board.vertices[a.to],s.board.tiles[p.base]));
      if(exit)return pick(exit,'Leave the enclosed tile to prepare a Camouflage crossing.');
    }
    return;
  }
  const first=route.first;
  if(first.type==='end')return pick(first,route.label+'.');
  if(first.type==='play')return pick(first,'Use '+cards[id(first)].name+' to '+route.label+'.');
  if(first.climb&&canClimb&&!t.climbs&&play('mountaineer'))return pick(play('mountaineer'),'Unlock a Mountain edge to '+route.label+'.');
  if(t.movement>0){
    const step=actions.find(a=>a.type===first.type&&a.tile===first.tile&&a.to===first.to&&a.climb===first.climb);
    if(step)return pick(step,'Plan to '+route.label+' in '+route.d+' step(s).');
  }
}

export function specialistPlan(s,actions,strategy,mode){
  const ctx=context(s,actions,strategy,mode);
  const {p,t,plays,id,play,pick,home,cash,urgent,needed}=ctx;
  if(s.setup)return setup(ctx);
  const pending=targets(ctx);
  if(pending)return pending;
  if(s.encounter)return fight(ctx);
  const win=finish(ctx);
  if(win)return win;
  if(!urgent&&play('arcaneMomentum')&&['mine','forage'].every(source=>t.plays.some(k=>cards[k].source===source)))
    return pick(play('arcaneMomentum'),'Both sources played. Draw and gain 2 Energy.');
  const convert=conversion(ctx);
  if(convert)return convert;

  const claim=actions.find(a=>['claim','recruit'].includes(a.type));
  if(claim&&(!urgent||s.owners[p.position.slice(2)]===undefined))return pick(claim,'Secure the site bonus.');
  if(urgent&&!home){
    const remote=play('homeSweetHome')||play('banker')||play('ancientMap');
    if(remote)return pick(remote,'Return or convert remotely before taking another risk.');
    if(t.movement&&s.board.vertices[p.position]?.tiles.includes(p.base))
      return pick(actions.find(a=>a.type==='enter'&&a.tile===p.base),'Enter the hut to score now.');
  }
  if(play('camouflage')&&p.hand.length===2){
    const sneak=travel(ctx);
    if(sneak?.action===play('camouflage'))return sneak;
  }
  const chain=sequence(ctx);
  if(chain)return chain;
  const seize=best(plays.filter(a=>id(a)==='seizeControl'),a=>siteValue(ctx,a));
  if(seize&&siteValue(ctx,seize)>0&&!urgent)return pick(seize,'Take the most useful site remotely.');
  const buy=best(actions.filter(a=>a.type==='buy'),a=>({banker:10,timeLord:9,homeSweetHome:8,omnipotence:7,journey:6,seizeControl:5,unburden:4}[s.market.offers[a.index]]||0));
  if(buy&&!cash&&!ctx.pressure&&s.market.offers[buy.index]!=='tectonicShift'&&p.deck.length<=5)
    return pick(buy,'Buy '+cards[s.market.offers[buy.index]].name+' before the next shuffle.');
  const income=plays.find(a=>cards[id(a)].treasure&&!cards[id(a)].destroyOnPlay&&!cards[id(a)].discardHand);
  if(income&&p.treasure<s.config.carry)return pick(income,'Collect treasure before travelling.');
  const fuel=best(plays.filter(a=>a.mode!=='power'&&cardEnergy(cards[id(a)])&&!cards[id(a)].discardHand),a=>cardEnergy(cards[id(a)]));
  if(!t.movement&&fuel)return pick(fuel,'Generate Energy with '+cards[id(fuel)].name+'.');
  if(t.movement||cash||play('ancientMap')||play('arcanePassage')||play('camouflage')){
    const route=travel(ctx);
    if(route)return route;
  }
  if(!t.movement&&play('unburden')&&p.hand.includes('strike'))return pick(play('unburden'),'Turn unused combat cards into Energy.');
  if(!t.movement&&play('transfiguration'))return pick(play('transfiguration'),'Discard for Energy and a new card.');
  if(play('preservation'))return pick(play('preservation'),'Set aside a useful card for next turn.');
  return pick(actions.find(a=>a.type==='end'),'End the turn and refresh the hand.');
}
