// The face-up row is the top of the finite pile, in draw order. During a
// choice those cards have been lifted from the pile and are counted once.
export function draftRow(state,type) {
  if(state.publicDraft)return state.publicDraft[type];
  const pending=state.harvestChoice;
  if(pending && state.board.tiles[pending.tile].type===type)return pending.cards.slice();
  return state.resourceDecks[type].slice(-2).reverse();
}
