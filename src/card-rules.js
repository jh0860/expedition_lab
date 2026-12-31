// Shared by the table, catalog and generated reference. No browser dependencies.
export function cardArtType(card) {
  if (card.art) return card.art;
  if (card.treasure) return "treasure";
  if (card.choice) return "energy";
  if (card.teleport || card.returnBase || card.discardAny || card.extraTurn || card.seize || card.remoteBanking) return "arcane";
  if (card.movement) return "energy";
  if (card.power) return "power";
  if (card.health) return "health";
  if (card.draw) return "arcane";
  return "coin";
}
const stats={movement:"Energy",power:"Power",health:"Health",speed:"Speed"};
const bonuses = effect => Object.keys(stats).filter(k=>effect[k]).map(k=>`${effect[k]>0?"+":""}${effect[k]} ${stats[k]}`);
export const modeLabel = effect => bonuses(effect).join(" and ");

export function describeCard(card) {
  if(card.text)return [card.text,...(card.singleUse||card.destroyOnPlay?["Destroy this card after use."]:[])];
  if(card.slot)return [card.slot+" · "+bonuses(card).join(", ")];
  const lines = bonuses(card);
  if (card.choice) lines.push("Choose one: "+Object.values(card.choice).map(modeLabel).join(" or ")+".");
  if (card.discardHand && !card.drawBeforeDiscard) lines.push("Discard a card from your hand.");
  if (card.discardAny) lines.push(`Discard any number of cards from your hand. +${card.energyPerDiscard} Energy for each card discarded.`);
  if (card.returnBase) lines.push("Return to your home hut.");
  if (card.destroyHand) lines.push(card.destroyPlayed ? `Destroy a card from your hand or cards played this turn, including ${card.name}.` : "Destroy another card from your hand.");
  if (card.teleport) lines.push("Move to any explored Guild.");
  if (card.extraTurn) lines.push("Take an extra turn after this turn ends.");
  if (card.treasure) lines.push(`Gain ${card.treasure} carried treasure.`);
  if (card.draw) lines.push(`Draw ${card.draw} card${card.draw === 1 ? "" : "s"}.`);
  if (card.drawBeforeDiscard) lines.push("Discard a card from your hand.");
  if (card.seize) lines.push("Take ownership of any revealed Recruitment Site or Training Camp you do not own.");
  if (card.remoteBanking) lines.push("Convert treasure and cards anywhere this turn. Pay normal conversion costs.");
  if (card.singleUse || card.destroyOnPlay) lines.push("Destroy this card after use.");
  return lines;
}
