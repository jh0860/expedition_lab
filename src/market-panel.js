import {cards} from "./content.js";
import {cardFace} from "./card-hand.js";

export function marketAccess(state, actions) {
  if (state.winner !== null) return "Expedition complete";
  if (state.handChoice) return "Choose a hand card first";
  if (state.discardChoice) return "Finish discarding first";
  if (state.encounter) return "Resolve combat first";
  if(!state.market.deck.length && !state.market.offers.some(Boolean))return "Sold out";
  const p=state.players[state.active];
  const vertex=state.board.vertices[p.position];
  const nearby=vertex?.tiles.some(id=>state.board.tiles[id].type === "market");
  if (!nearby) return "Visit a market to buy";
  if (actions.some(a=>a.type === "buy")) return "Market in reach · buy available";
  if (!state.market.offers.some(Boolean)) return "Restocks at turn end";
  return "In reach · need more treasure";
}
export function renderMarket(root, state, actions, onAction) {
  root.replaceChildren();
  let reserve=state.market.deck.length;
  state.market.offers.forEach((id,index)=>{
    const offer=document.createElement("div");
    offer.className="market-offer";
    if (id) {
      const face=document.createElement("div"), {fragment,type}=cardFace(id);
      face.className="game-card market-card";
      face.dataset.type=type;
      face.append(fragment);
      offer.append(face);
      const buy=actions.find(a=>a.type === "buy" && a.index === index);
      const button=document.createElement("button");
      button.textContent=`Buy · ${cards[id].cost} treasure`;
      button.disabled=!buy;
      const shortfall=cards[id].cost-state.players[state.active].treasure;
      button.title=buy ? "Purchase into your discard pile" :
        shortfall>0 && actions.some(a=>a.type==="buy") ? `Need ${shortfall} more carried treasure` : marketAccess(state,actions);
      button.onclick=()=>{if(buy) onAction(buy);};
      offer.append(button);
    } else {
      offer.classList.add("empty-offer");
      offer.textContent=reserve-- > 0 ? "Restocking at turn end" : "Sold out";
    }
    root.append(offer);
  });
}
