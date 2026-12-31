import {legalActions, random, previewCombat} from '../../src/game.js';
import {cards,cardEffect,resources} from '../../src/content.js';
import {commissions} from '../../src/commissions.js';
import {closesTurn} from './runner.js';

export const cardMetrics=['offered','chosen','automatic','bought','drawn','played','discarded','unused',
  'destroyed','converted','convertedUnplayed','playedThenConverted','neverDrawn','neverPlayed','standing','early','middle','late'];
const zero = names=>Object.fromEntries(names.map(key=>[key,0]));
const count=(obj,key)=>obj[key]=(obj[key]||0)+1;
const cardRow=(player,id)=>player.cards[id]??=zero(cardMetrics);
const piles=()=>zero(Object.keys(resources));
const forests=()=>zero(['forest','dark','black']);
const zoneSize=p=>p.deck.length+p.hand.length+p.discard.length;
function playerStats(p,seat){
  return {
    seat,bot:p.bot,hut:p.base,turns:0,actions:0,decisions:0,forced:0,peakTurnActions:0,
    peakTurnPlays:0,peakTurnStanding:0,travelOnly:0,longestTravelRun:0,extraTurns:0,
    moves:0,entries:0,exits:0,teleports:0,flowers:0,reusedClearings:0,
    scoutTurns:0,fighterTurns:0,scouts:0,fighters:0,scoutTakeovers:0,fighterTakeovers:0,
    claims:{},firstGain:null,firstGainPlayed:null,firstByPile:{},gains:piles(),pioneers:piles(),
    emptySites:piles(),openingTurns:0,openingGains:0,openingWithGain:0,turnsWithGain:0,
    choices:0,nearbyRivalChoices:0,alternatives:{},cards:{},cycles:0,conversionShuffles:0,
    encounters:forests(),clears:forests(),defeats:forests(),fled:forests(),
    generated:0,overflow:0,lost:0,marketSpent:0,takeoverSpent:0,remaining:0,
    treasureStanding:0,commissionStanding:0,cardStanding:0,bySource:{},remoteStanding:0,
    standing:0,peakDeficit:0,deficitAction:null,finalDeckSize:0,
  };
}

// Physical copies have no IDs in saves. Follow zone indices locally and mirror
// the engine shuffle with a private RNG copy so identical acquisitions stay distinct.
function trackCopies(stats,p){
  const copies=[];
  function add(id){
    const copy={id,draws:0,plays:0};
    copies.push(copy);
    return copy;
  }
  function drawn(copy){
    copy.draws++;
    cardRow(stats,copy.id).drawn++;
    return copy;
  }
  const preserved=[],peek=[];
  const zones={deck:p.deck.map(add),discard:p.discard.map(add),hand:p.hand.map(add).map(drawn)};
  function observe(before,a,after,acquired,cleanup){
    const player=after.players[before.active],rng={rng:a.type==='resolveCombat'&&cleanup?previewCombat(before).rng:before.rng};
    function shuffle(deck){
      for(let i=deck.length-1;i>0;i--){
        const j=Math.floor(random(rng)*(i+1));
        [deck[i],deck[j]]=[deck[j],deck[i]];
      }
    }
    if(a.type==='deposit'||before.effectChoice?.card==='philosophersStone'){
      const [copy]=zones[a.zone||'hand'].splice(a.index,1);
      if(!copy.plays)cardRow(stats,copy.id).convertedUnplayed++;
      if(copy.lastPlayed===stats.turns)cardRow(stats,copy.id).playedThenConverted++;
      if(zones.deck.length>1)stats.conversionShuffles++;
      shuffle(zones.deck);
    }
    if(a.type==='play'){
      const [copy]=zones.hand.splice(a.index,1);
      copy.plays++;copy.lastPlayed=stats.turns;
      const card=cards[copy.id];
      if(!card.singleUse&&!card.destroyOnPlay)zones.discard.push(copy);
      if(card.source!=='starter')stats.firstGainPlayed??=stats.turns;
    }
    if(a.type==='choosePlayedCard')zones.discard.splice(a.index,1);
    if(a.type==='chooseHandCard'||a.type==='discardForEnergy'){
      const [copy]=zones.hand.splice(a.index,1);
      if(before.handChoice?.kind!=='destroy')zones.discard.push(copy);
    }
    if(acquired&&!cards[acquired].slot)zones.discard.push(add(acquired));
    if(before.effectChoice?.card==='preservation')preserved.push(zones.hand.splice(a.index,1)[0]);
    if(before.effectChoice?.card==='prophecy'){
      const [chosen]=peek.splice(a.index,1);
      if(before.effectChoice.order)zones.deck.push(...peek.splice(0),chosen);
      else {
        zones.hand.push(drawn(chosen));
        if(peek.length<=1)zones.deck.push(...peek.splice(0));
      }
    }
    if(cleanup){
      for(const copy of zones.hand)cardRow(stats,copy.id).unused++;
      zones.discard.push(...zones.hand.splice(0));
    }
    const nPeek=after.effectChoice?.peek?.length||0;
    const ordinary=player.hand.length-(cleanup?preserved.length:0);
    while(zones.hand.length<ordinary||peek.length<nPeek){
      if(!zones.deck.length){
        const held={};
        if(!cleanup)for(const id of after.turn.playedCards)count(held,id);
        const keep=[];
        for(let i=zones.discard.length-1;i>=0;i--){
          const copy=zones.discard[i];
          if(held[copy.id]>0){keep.push(copy);held[copy.id]--;}
          else zones.deck.push(copy);
        }
        zones.discard=keep.reverse();
        zones.deck.reverse();
        shuffle(zones.deck);
        stats.cycles++;
      }
      if(peek.length<nPeek)peek.push(zones.deck.pop());
      else zones.hand.push(drawn(zones.deck.pop()));
    }
    if(cleanup)zones.hand.push(...preserved.splice(0));
    for(const [zone,list] of Object.entries(zones)){
      if(list.length!==player[zone].length||list.some((copy,i)=>copy.id!==player[zone][i]))
        throw Error('Copy tracking mismatch in '+zone+' after '+a.type);
    }
  }
  function finish(){
    for(const copy of copies){
      const row=cardRow(stats,copy.id);
      if(!copy.draws)row.neverDrawn++;
      if(!copy.plays)row.neverPlayed++;
    }
  }
  return {observe,finish};
}

export function collector(){
  const players=[], trackers=[],turns=[],clearedBy=new Map(),travelRuns=[];
  const setup={huts:[],reveals:[]};
  let turn=null,leader=null,leadChanges=0,firstTo25=null,actions=0;
  function observe(before,a,after,n){
    const seat=before.active,p=before.players[seat],q=after.players[seat];
    if(before.setup){
      if(a.type==='choosePlacement')Object.assign(setup,{rolls:before.setup.rolls,ranking:before.setup.ranking,priority:a.order});
      if(a.type==='revealSetupFlower')setup.reveals.push(a.tile);
      if(a.type==='chooseHut')setup.huts.push({seat,tile:a.tile});
      if(!after.setup){
        setup.order=after.turnOrder;
        setup.openingHands=after.players.map(p=>p.hand);
        setup.openingMarket=after.market.offers;
        setup.commissions=after.commissions.offers;
        for(const [index,player] of after.players.entries()){
          const stats=playerStats(player,index);
          const mode=after.config.botModes?.[index]||'classic';
          if(mode!=='classic')stats.bot+=' / '+mode;
          if(after.config.botPriority?.[index]==='first')stats.bot+=' / first hut';
          players.push(stats);
          trackers.push(trackCopies(stats,player));
          travelRuns.push(0);
        }
      }
      return;
    }
    const s=players[seat];
    if(!turn){
      s.turns++;
      if(s.turns<=5)s.openingTurns++;
      if(p.camp)s.fighterTurns++;
      if(p.recruitSite)s.scoutTurns++;
      turn={start:n,seat,round:before.round,personal:s.turns,actions:0,plays:0,gains:0,steps:0,treasureConverted:0,
        productive:false,startStanding:p.bank,deckSize:zoneSize(p)};
      turns.push(turn);
    }
    actions++;s.actions++;turn.actions++;
    const options=legalActions(before);
    // Identical copies in the same zone with the same mode/target are one option.
    const kinds=new Set(options.map(option=>{
      if(option.index===undefined)return JSON.stringify(option);
      const id=before.effectChoice?.peek?.[option.index]??(option.type==='chooseHarvest'?before.harvestChoice.cards[option.index]:
        option.type==='buy'?before.market.offers[option.index]:
        p[option.type==='choosePlayedCard'?'discard':option.zone||'hand'][option.index]);
      return JSON.stringify({...option,index:id});
    }));
    if(kinds.size>1)s.decisions++;else s.forced++;
    const played=a.type==='play'?p.hand[a.index]:null;
    const effect=played?cardEffect(cards[played],a):null;
    const loss=a.type==='resolveCombat'&&!after.cleared.includes(before.encounter.tile);
    const cleanup=loss||a.type==='end';
    if(played){
      turn.plays++;cardRow(s,played).played++;
      if(effect.teleport||effect.returnBase)s.teleports++;
      if(effect.extraTurn)s.extraTurns++;
    }
    if(a.type==='discardForEnergy'||(a.type==='chooseHandCard'&&before.handChoice.kind==='discard'))
      cardRow(s,p.hand[a.index]).discarded++;
    for(const id of after.destroyed.slice(before.destroyed.length))cardRow(s,id).destroyed++;
    if(a.type==='move'||a.type==='exit'||a.type==='enter'){
      turn.steps++;
      if(a.type==='move')s.moves++;
      if(a.type==='exit')s.exits++;
      if(a.type==='enter'){
        s.entries++;
        const tier=before.board.tiles[a.tile].type;
        if(after.encounter)s.encounters[tier]++;
        if(clearedBy.has(a.tile)&&clearedBy.get(a.tile)!==seat)s.reusedClearings++;
      }
    }
    s.flowers+=after.revealedFlowers.length-before.revealedFlowers.length;
    const tier=before.board.tiles[before.encounter?.tile]?.type;
    if(a.type==='resolveCombat'){
      if(loss){s.defeats[tier]++;s.lost+=p.treasure;}
      else {s.clears[tier]++;clearedBy.set(before.encounter.tile,seat);}
    }
    if(a.type==='flee')s.fled[tier]++;
    const shifted=before.effectChoice?.card==='tectonicShift'&&before.effectChoice.first;
    if(shifted){
      const moved=new Map();
      for(const [id,seat] of clearedBy)moved.set(after.cleared[before.cleared.indexOf(id)],seat);
      clearedBy.clear();
      for(const [id,seat] of moved)clearedBy.set(id,seat);
    }
    if(before.effectChoice?.card==='ancientMap'){
      s.teleports++;
      if(after.encounter)s.encounters[before.board.tiles[a.tile].type]++;
    }
    if(effect?.treasureCost)s.spellSpent=(s.spellSpent||0)+p.treasure-q.treasure;
    const generated=(cleanup?0:after.turn.generated-before.turn.generated)+(a.type==='resolveCombat'&&!loss?before.encounter.loot:0);
    s.generated+=generated;
    if(generated)s.overflow+=generated-(q.treasure-p.treasure);
    for(const [site,total,takeovers] of [['camp','fighters','fighterTakeovers'],['recruitSite','scouts','scoutTakeovers']]){
      if(!shifted&&q[site]&&q[site]!==p[site]){
        s[total]++;
        if(before.owners[q[site]]!==undefined)s[takeovers]++;
        if(!played)s.takeoverSpent+=p.treasure-q.treasure;
        turn.productive=true;
      }
    }
    let acquired=null;
    if(a.type==='buy'){
      acquired=before.market.offers[a.index];
      s.marketSpent+=p.treasure-q.treasure;
      cardRow(s,acquired).bought++;
    }
    if(q.visited.length>p.visited.length){
      const tile=q.visited.at(-1),source=before.board.tiles[tile].type;
      if(!before.harvested.includes(tile))s.pioneers[source]++;
      if(!before.resourceDecks[source].length)s.emptySites[source]++;
    }
    for(const source of Object.keys(resources)){
      if(after.resourceTaken[source].length===before.resourceTaken[source].length)continue;
      acquired=after.resourceTaken[source].at(-1);
      s.gains[source]++;turn.gains++;
      if(turn.gains===1){
        s.turnsWithGain++;
        if(s.turns<=5)s.openingWithGain++;
      }
      s.firstGain??=s.turns;
      s.firstByPile[source]??=s.turns;
      if(s.turns<=5)s.openingGains++;
      if(a.type==='chooseHarvest'){
        const alternatives=[...new Set(before.harvestChoice.cards)];
        if(alternatives.length>1){
          s.choices++;
          for(const id of alternatives)cardRow(s,id).offered++;
          cardRow(s,acquired).chosen++;
          const pairs=s.alternatives[acquired]??={};
          for(const other of alternatives)if(other!==acquired)count(pairs,other);
          if(before.players.some((r,i)=>i!==seat&&before.board.vertices[r.position]?.tiles.some(t=>
            before.board.tiles[t].type===source&&!r.visited.includes(t))))s.nearbyRivalChoices++;
        }else cardRow(s,acquired).automatic++;
      }else cardRow(s,acquired).automatic++;
    }
    if(acquired)cardRow(s,acquired)[s.turns<=5?'early':s.turns<=15?'middle':'late']++;
    trackers[seat].observe(before,a,after,acquired,cleanup);
    let points=0;
    if(a.type==='bank'||before.effectChoice?.card==='royalShipment'){
      points=p.treasure-q.treasure;
      s.treasureStanding+=points;
      turn.treasureConverted+=points;
    }
    if(a.type==='deposit'||before.effectChoice?.card==='philosophersStone'){
      const id=p[a.zone||'hand'][a.index],{value,source}=cards[id],row=cardRow(s,id);
      row.converted++;row.standing+=value;
      s.bySource[source]=(s.bySource[source]||0)+value;
      s.cardStanding+=value;points=value;
    }
    if(p.position!=='t:'+p.base)s.remoteStanding+=points;
    if(!cleanup)for(const id of after.turn.commission.claimed){
      if(before.turn.commission.claimed.includes(id))continue;
      count(s.claims,id);s.commissionStanding+=commissions[id].points;
    }
    if(q.bank!==p.bank){
      const top=Math.max(...after.players.map(p=>p.bank));
      const leaders=after.players.filter(p=>p.bank===top);
      if(leaders.length===1){
        const next=after.players.indexOf(leaders[0]);
        if(leader!==null&&leader!==next)leadChanges++;
        leader=next;
      }
      if(q.bank>=25)firstTo25??=seat;
      after.players.forEach((r,i)=>{
        if(top-r.bank>players[i].peakDeficit){
          players[i].peakDeficit=top-r.bank;
          players[i].deficitAction=n;
        }
      });
    }
    if(acquired||generated||q.bank!==p.bank||after.destroyed.length>before.destroyed.length||
       a.type==='resolveCombat'||after.revealedFlowers.length>before.revealedFlowers.length)turn.productive=true;
    turn.standing=q.bank;turn.end=n;
    s.peakTurnStanding=Math.max(s.peakTurnStanding,q.bank-turn.startStanding);
    s.peakTurnActions=Math.max(s.peakTurnActions,turn.actions);
    s.peakTurnPlays=Math.max(s.peakTurnPlays,turn.plays);
    if(closesTurn(before,a,after)){
      if(!turn.productive&&turn.steps){
        s.travelOnly++;s.longestTravelRun=Math.max(s.longestTravelRun,++travelRuns[seat]);
      }else travelRuns[seat]=0;
      turn=null;
    }
  }
  function finish(state,tape){
    for(const [seat,s] of players.entries()){
      trackers[seat].finish();
      const p=state.players[seat];
      s.standing=p.bank;s.remaining=p.treasure;s.finalDeckSize=zoneSize(p);
      if(s.standing!==s.cardStanding+s.treasureStanding+s.commissionStanding ||
         s.generated!==s.overflow+(s.spellSpent||0)+s.marketSpent+s.takeoverSpent+s.lost+s.treasureStanding+s.remaining)
        throw Error('Score or treasure mismatch for seat '+seat);
    }
    return {id:tape.id,seed:state.config.seed,stop:tape.stop,setup,actions,
      rounds:turns.at(-1)?.round||0,winner:state.winner,leadChanges,firstTo25,players,turns};
  }
  return {observe,finish};
}
