import {cards} from './content.js';
const name=id=>cards[id].name;
export function describe(s,a){
  const p=s.players[s.active];
  const tile=id=>{
    const type=s.board.tiles[id].type;
    return ({town:'Hut',training:'Training Camp',recruit:'Recruitment Site',forage:'Foraging Site',market:'Marketplace',
      dark:'Dark Forest',black:'Black Forest'}[type]||type[0].toUpperCase()+type.slice(1))+' '+id;
  };
  switch(a.type){
    case 'choosePlacement':return 'Place '+a.order;
    case 'revealSetupFlower':return 'Reveal '+tile(a.tile);
    case 'chooseHut':return 'Choose hut '+a.tile;
    case 'move':case 'exit':return (a.type==='move'?'Move':'Exit')+' to '+a.to;
    case 'enter':return 'Enter '+tile(a.tile);
    case 'play':return 'Play '+name(p.hand[a.index])+(a.mode?' ('+a.mode+')':'')+(a.tile?' → '+tile(a.tile):'');
    case 'effect':{
      const c=s.effectChoice;
      const target=c.peek?(c.order?'put on top':'take a card'):a.index!==undefined?name(p.hand[a.index]):
        a.amount!==undefined?a.amount+' treasure':a.equip!==undefined?(a.equip?'equip':'keep current item'):
        tile(a.tile)+(a.side!==undefined?' · edge '+(a.side+1):'')+(a.to?' → '+a.to:'');
      return name(c.card)+' · '+target;
    }
    case 'chooseHarvest':return 'Take '+name(s.harvestChoice.cards[a.index])+' from ['+s.harvestChoice.cards.map(name).join(', ')+']';
    case 'choosePlayedCard':return 'Destroy played '+name(p.discard[a.index]);
    case 'chooseHandCard':return s.handChoice.kind+' '+name(p.hand[a.index]);
    case 'discardForEnergy':return 'Discard '+name(p.hand[a.index])+' for Energy';
    case 'deposit':return 'Convert '+name(p[a.zone||'hand'][a.index])+' from '+(a.zone||'hand');
    case 'bank':return 'Convert '+p.treasure+' treasure';
    case 'buy':return 'Buy '+name(s.market.offers[a.index]);
    case 'resolveCombat':return 'Fight '+s.encounter.name;
    case 'claim':case 'recruit':return a.type==='claim'?'Claim Fighter':'Claim Scout';
    case 'end':return 'End turn';
    default:return a.type;
  }
}
