import {resources} from './content.js';
import {cardFace} from './card-hand.js';

// Rewards become acquisitions when awarded, not when pioneer options are
// revealed or when an already-owned card is drawn into the hand.
export function acquiredCards(before,after,action) {
  const player=before.active;
  if(action.type==='buy') {
    const id=before.market.offers[action.index];
    return id?[{id,player,source:'Marketplace'}]:[];
  }
  const result=[];
  for(const pile of Object.keys(resources)) {
    const previous=before.resourceTaken[pile].length;
    for(const id of after.resourceTaken[pile].slice(previous))result.push({id,player,source:{forage:'Foraging Site',guild:'Guild',mine:'Mine'}[pile]});
  }
  return result;
}
export function showAcquisitions(dialog,events) {
  if(!events.length)return;
  const title=dialog.querySelector('#acquired-title'),note=dialog.querySelector('#acquired-note'),gallery=dialog.querySelector('#acquired-cards');
  title.textContent=events.length===1?'Card acquired':'Cards acquired';
  note.textContent='Added to your discard pile. You can draw these cards on a later draw or reshuffle.';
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
