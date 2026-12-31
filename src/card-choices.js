import {cards,playerStats,resources} from './content.js';
import {isRevealed,revealAtVertex} from './discovery.js';
import {mountainEdges,bridge,crossings,chartedFlowers,swapFlowers} from './traversal.js';

export function canResolve(s,id,playing=true){
  const p=s.players[s.active],card=cards[id],others=p.hand.length-Number(playing);
  if(card.slot)return false;
  if(s.encounter&&['ancientMap','camouflage','tectonicShift','ropeBridge'].includes(id))return false;
  if(card.healthCost>=playerStats(p).health+s.turn.health||card.treasureCost>p.treasure)return false;
  if(others<1&&((card.discardHand&&!card.drawBeforeDiscard)||(card.destroyHand&&(!card.destroyPlayed||(!playing&&!s.turn.playedCards.length)))||['preservation','philosophersStone'].includes(id)))return false;
  if(id==='ropeBridge')return mountainEdges(s).length>0;
  if(id==='camouflage')return crossings(s).length>0;
  if(id==='tectonicShift')return chartedFlowers(s).length>=2;
  if(id==='royalShipment')return p.treasure>0;
  if(id==='prophecy')return p.deck.length+p.discard.length>s.turn.playedCards.length;
  return true;
}
export function effectActions(s){
  const c=s.effectChoice,p=s.players[s.active];
  const act=fields=>({type:'effect',...fields});
  switch(c.card){
    case 'ropeBridge':return mountainEdges(s).map(({tile,side})=>act({tile,side}));
    case 'camouflage':return crossings(s).map(({tile,to})=>act({tile,to}));
    case 'tectonicShift':return chartedFlowers(s).filter(f=>f.id!==c.first).map(f=>act({tile:f.id}));
    case 'ancientMap':return Object.keys(s.board.tiles).filter(id=>isRevealed(s,id)).map(tile=>act({tile}));
    case 'prophecy':return c.peek.map((_,index)=>act({index}));
    case 'preservation':case 'philosophersStone':return p.hand.map((_,index)=>act({index}));
    case 'royalShipment':return Array.from({length:Math.min(5,p.treasure)+1},(_,amount)=>act({amount}));
    case 'seizeControl':return Object.values(s.board.tiles).filter(t=>['training','recruit'].includes(t.type)&&isRevealed(s,t.id)&&s.owners[t.id]!==s.active).map(t=>act({tile:t.id}));
    case 'arcanePassage':return Object.values(s.board.tiles).filter(t=>t.type==='guild'&&s.harvested.includes(t.id)&&isRevealed(s,t.id)).map(t=>act({tile:t.id}));
    default:if(cards[c.card]?.slot)return [act({equip:true}),act({equip:false})];
  }
  throw Error('Unknown card choice');
}
export function acquire(s,p,id,say){
  const {slot,name}=cards[id];
  if(!slot)p.discard.push(id);
  else if(p[slot])s.effectChoice={card:id};
  else {p[slot]=id;say('equipped '+name+'.');}
}
export function resolveChoice(s,a,say,{enter,draw,convert,seize}){
  const p=s.players[s.active],c=s.effectChoice,id=c.card;
  s.effectChoice=null;
  switch(id){
    case 'prophecy':{
      const [chosen]=c.peek.splice(a.index,1);
      if(!c.order){
        p.hand.push(chosen);
        if(c.peek.length>1){s.effectChoice={...c,order:true};break;}
        p.deck.push(...c.peek);
      }else p.deck.push(...c.peek,chosen);
      break;
    }
    case 'royalShipment':
      p.treasure-=a.amount;p.bank+=a.amount;say('converted '+a.amount+' treasure with Royal Shipment.');break;
    case 'preservation':
      s.turn.preserved.push(p.hand.splice(a.index,1)[0]);say('saved a card for the next hand.');break;
    case 'philosophersStone':
      convert(a.index,'hand',0);draw(s,p,1);break;
    case 'camouflage':
      p.position=a.to;revealAtVertex(s,a.to);say('slipped past a Forest guardian.');break;
    case 'ropeBridge':
      bridge(s,{tile:a.tile,side:a.side});say('built a permanent Rope Bridge at '+a.tile+'.');break;
    case 'tectonicShift':
      if(!c.first)s.effectChoice={card:id,first:a.tile};
      else {swapFlowers(s,c.first,a.tile);say('swapped flowers '+c.first+' and '+a.tile+'.');}
      break;
    case 'ancientMap':case 'arcanePassage':enter(a.tile);break;
    case 'seizeControl':seize(a.tile);break;
    default:{
      const slot=cards[id].slot,old=p[slot];
      // Switching to lighter armor must never kill a wounded troop.
      if(a.equip){
        p[slot]=id;
        const remaining=playerStats(p).health+s.turn.health;
        if(remaining<1){s.turn.health+=1-remaining;s.turn.damage-=1-remaining;}
      }
      s.destroyed.push(a.equip?old:id);
      say('kept '+cards[p[slot]].name+' and retired '+cards[s.destroyed.at(-1)].name+'.');
    }
  }
}
export function chooseEffect(s){
  const p=s.players[s.active],c=s.effectChoice,options=effectActions(s);
  const score=a=>{
    if(c.peek||a.index!==undefined){
      const id=(c.peek||p.hand)[a.index],card=cards[id];
      if(c.card==='philosophersStone')return card.value;
      return (card.draw||0)*3+(card.movement||0)*2+card.value+(card.treasure||0);
    }
    if(a.amount!==undefined)return a.amount;
    if(a.equip!==undefined)return Number(a.equip&&c.card!==p[cards[c.card].slot]);
    if(c.card==='ancientMap'||c.card==='arcanePassage'){
      if(a.tile===p.base&&(p.bank+p.treasure>=s.config.goal||p.treasure>=10))return 100;
      const t=s.board.tiles[a.tile];
      return resources[t.type]&&!p.visited.includes(t.id)&&s.resourceDecks[t.type].length?
        ({ruins:50,mine:30,guild:20,forage:10})[t.type]:a.tile===p.base?5:0;
    }
    if(a.to)return s.board.vertices[a.to].tiles.filter(id=>isRevealed(s,id)&&resources[s.board.tiles[id].type]&&!p.visited.includes(id)).length;
    return 0;
  };
  return options.sort((a,b)=>score(b)-score(a))[0];
}
