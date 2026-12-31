import {cards} from './content.js';
import {commissionAwards} from "./commissions.js";
import {siteNames} from './discovery.js';
import {cardFace} from './card-hand.js';

// Rewards become acquisitions when awarded, not when pioneer options are
// revealed or when an already-owned card is drawn into the hand.
export function acquiredCards(before,after,action) {
  const player=before.active;
  if(action.type==='buy') {
    const id=before.market.offers[action.index];
    return id?[{id,player,source:'Marketplace'}]:[];
  }
  const result=[],awards=commissionAwards(before,after);
  for(const pile of Object.keys(before.resourceDecks)) {
    const previous=before.resourceTaken[pile].length;
    for(const id of after.resourceTaken[pile].slice(previous))result.push({id,player,...(awards.length?{awards}:{}),source:siteNames[pile]});
  }
  return result;
}
export function showAcquisitions(dialog,events) {
  if(!events.length)return;
  const title=dialog.querySelector('#acquired-title'),note=dialog.querySelector('#acquired-note'),gallery=dialog.querySelector('#acquired-cards');
  title.textContent=events.length===1?'Card acquired':'Cards acquired';
  note.textContent=events.some(e=>cards[e.id]?.slot)?'Equipment stays face up beside your troop. Keep one weapon and one armor.':'Added to your discard pile. You can draw these cards on a later draw or reshuffle.';
  const awards=events.flatMap(event=>event.awards||[]);
  if(awards.length)note.textContent+=" ♛ "+awards.map(a=>a.name+" +"+a.points+" Standing").join(" · ");
  gallery.replaceChildren();
  for(const {id,source,player} of events) {
    const figure=document.createElement('figure');figure.className='acquired-card';
    const caption=document.createElement('figcaption');caption.textContent=`Player ${player+1} · ${source}`;
    const face=document.createElement('article'),{fragment,type}=cardFace(id);face.className='game-card acquisition-face';face.dataset.type=type;face.append(fragment);
    figure.append(caption,face);gallery.append(figure);
  }
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('#dismiss-acquired').focus();
}
