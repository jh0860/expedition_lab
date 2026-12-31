import {commissionAwards} from "./commissions.js";
import {cards} from './content.js';

// Visual transactions use actual state changes: capped rewards, spending, and
// card conversion never masquerade as newly acquired coins.
export function treasureTransactions(before,after,action) {
  const player=before.active,p=before.players[player],next=after.players[player];
  const treasure=next.treasure-p.treasure, standing=next.bank-p.bank, events=[];
  const awards=commissionAwards(before,after);
  if(awards.length)events.push({kind:'commission',player,amount:standing,from:p.bank,to:next.bank,
    label:awards.map(a=>a.name+" +"+a.points).join(" · "),converted:action.type==="bank"?p.treasure:0});
  else if(standing>0)events.push({kind:action.type==='deposit'||before.effectChoice?.card==='philosophersStone'?'card':'convert',player,amount:standing,from:p.bank,to:next.bank,treasure:next.treasure});
  if(treasure>0)events.push({kind:'gain',player,amount:treasure,from:p.treasure,to:next.treasure});
  else if(treasure<0 && action.type!=='bank'&&before.effectChoice?.card!=='royalShipment')events.push({kind:action.type==='resolveCombat'?'lost':'spend',player,amount:-treasure,from:p.treasure,to:next.treasure});
  const offered=(after.turn.generated-before.turn.generated)||(action.type==='resolveCombat'&&after.cleared.includes(before.encounter?.tile)?before.encounter.loot:0);
  if(offered>Math.max(0,treasure))events.push({kind:'capacity',player,amount:offered-Math.max(0,treasure),to:next.treasure});
  return events;
}
function node(tag,cls,text) {const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;}
export function renderCoinSupply(root,amount,capacity,player) {
  root.dataset.treasurePurse=player;
  const supply=node('div','coin-supply');supply.setAttribute('aria-hidden','true');
  for(let i=0;i<capacity;i++) {
    const coin=node('span',`table-coin coin-slot${i<amount?' is-filled':''}`,'✦');
    supply.append(coin);
  }
  root.append(supply);
}
export function renderStandingScore(root,player,index,goal) {
  root.dataset.standingPlayer=index;
  const label=node('div','standing-owner',`Player ${index+1} · ${[player.recruitSite?'Scout':null,player.camp?'Fighter':null,cards[player.Weapon]?.name,cards[player.Armor]?.name].filter(Boolean).join(' + ')||'No bonuses'}`);
  const row=node('div','standing-row');
  const dial=node('span','standing-dial');dial.append(node('strong','standing-number',player.bank));
  dial.setAttribute('aria-label',`${player.bank} Standing`);
  const detail=node('span','standing-caption','Standing');detail.append(node('small','',`/${goal}`));row.append(dial,detail);
  root.append(label,row);
}
function visibleRect(element) {
  if(!element)return null;const r=element.getBoundingClientRect();
  return r.width && r.height && r.bottom>0 && r.top<innerHeight && r.right>0 && r.left<innerWidth?r:null;
}
function center(r) {return {x:r.left+r.width/2,y:r.top+r.height/2};}
export function createTreasureFeedback() {
  let effects=[],finishers=[];
  const clear=()=>{for(const finish of finishers)finish();finishers=[];for(const effect of effects)effect();effects=[];};
  function animate(el,frames,options) {
    if(!el.animate)return;
    const a=el.animate(frames,options);effects.push(()=>a.cancel());a.finished.catch(()=>{});return a;
  }
  return {
    clear,
    capture(action,state) {
      const source=action.type==='resolveCombat'?document.querySelector('.combatant.guardian'):
        action.type==='bank'?document.querySelector(`[data-treasure-purse="${state.active}"]`):
        document.querySelector('#combat[open] .hand-card.is-selected, #hand .hand-card.is-selected');
      const r=visibleRect(source)||visibleRect(document.querySelectorAll('#board .piece')[state.active])||visibleRect(document.getElementById('hand'));
      return r?center(r):{x:innerWidth*.5,y:innerHeight*.5};
    },
    show(before,after,action,source) {
      clear();const events=treasureTransactions(before,after,action);if(!events.length)return;
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      // A dialog is a browser top layer, so its feedback must live inside it.
      const host=document.querySelector('#combat[open]')||document.body;
      const layer=node('div','treasure-effects');host.append(layer);effects.push(()=>layer.remove());
      const receipt=node('div','treasure-receipt');receipt.setAttribute('role','status');
      for(const event of events) {
        const text=event.kind==='commission'?`♛ ${event.label} Standing${event.converted?" · Converted "+event.converted+" treasure":""}`:
          event.kind==='gain'?`+${event.amount} treasure · Carried ${event.to} / ${after.config.carry}`:
          event.kind==='convert'?`Converted ${event.amount} treasure · +${event.amount} Standing`:
          event.kind==='card'?`Card converted · +${event.amount} Standing`:
          event.kind==='capacity'?`${event.amount} treasure left behind · Carry limit ${after.config.carry}`:
          event.kind==='lost'?`Lost ${event.amount} carried treasure`:`Spent ${event.amount} treasure · ${event.to} remaining`;
        receipt.append(node('div',`transaction-${event.kind}`,text));
        if(['convert','card','commission'].includes(event.kind))receipt.append(node('small','',`Player ${event.player+1} · Standing ${event.from} → ${event.to}`));
        if(event.kind==='capacity')continue;
        const isStanding=['convert','card','commission'].includes(event.kind);
        const target=isStanding?document.querySelector(`[data-standing-player="${event.player}"] .standing-dial`):
          document.querySelector(`#combat[open] [data-treasure-purse="${event.player}"], #details [data-treasure-purse="${event.player}"]`);
        const targetRect=visibleRect(target),end=targetRect?center(targetRect):{x:innerWidth-65,y:80};
        const start=source||{x:innerWidth*.5,y:innerHeight*.5};
        if(!reduced) {
          const count=Math.min(event.amount,8);
          for(let i=0;i<count;i++) {
            const token=node('span',`table-coin flying-coin${event.kind==='card'?' conversion-seal':''}`,event.kind==='card'?'✧':'✦');
            layer.append(token);
            const from=event.kind==='spend'||event.kind==='lost'?end:start,to=event.kind==='spend'||event.kind==='lost'?start:end;
            token.style.left=`${from.x}px`;token.style.top=`${from.y}px`;
            animate(token,[{transform:'translate(-50%,-50%) scale(.65)',opacity:0},{transform:`translate(${(to.x-from.x)*.5-12+(i%3)*10}px,${(to.y-from.y)*.5-48}px) rotate(${i*37}deg)`,opacity:1,offset:.45},{transform:`translate(${to.x-from.x-12}px,${to.y-from.y-12}px) rotate(${i*70}deg) scale(.75)`,opacity:0}],{duration:650,delay:i*45,fill:'both',easing:'ease-in-out'});
          }
          if(targetRect)animate(target,[{filter:'brightness(1)'},{filter:'brightness(1.65)'},{filter:'brightness(1)'}],{duration:650});
        }
        const number=isStanding?target?.querySelector('.standing-number'):target?.querySelector('.expedition-treasure-value strong');
        if(number && !reduced) {
          number.textContent=event.from;
          const startTime=performance.now();let frame;
          const finish=()=>{cancelAnimationFrame(frame);number.textContent=event.to;};finishers.push(finish);
          const tick=now=>{const progress=Math.min(1,(now-startTime)/750);number.textContent=Math.round(event.from+(event.to-event.from)*(1-(1-progress)**3));if(progress<1)frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);
        }
      }
      layer.append(receipt);
      if(!reduced)animate(receipt,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)',offset:.12},{opacity:1,offset:.85},{opacity:0}],{duration:2000,fill:'both'});
      const timer=setTimeout(clear,2100);effects.push(()=>clearTimeout(timer));
    },
  };
}
