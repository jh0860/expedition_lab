import { cardFace } from "./card-hand.js";

export function setupPlanning(getState, getSeat = () => null) {
  const get = id => document.getElementById(id);
  const dialog = get("planning");
  const seat = get("planning-player");
  const hand = get("planning-hand");
  const privatePlan = get("private-plan");
  const reveal = get("reveal-plan");
  const fields = [get("primary-plan"), get("fallback-plan")];
  const notes = new Map();
  let revealedSeat = null;

  function hide() {
    revealedSeat = null;
    privatePlan.hidden = true;
    hand.replaceChildren();
    for (const field of fields) field.value = "";
    reveal.hidden = false;
  }

  get("open-planning").onclick = () => {
    hide();
    const state = getState();
    const own=getSeat();
    const allowed=own===null?state.players.map((_,index)=>index):[own];
    seat.replaceChildren(...allowed.map(index=>new Option(`Player ${index + 1}`,index)));
    seat.value = own===null?(state.active+1)%state.players.length:own;
    seat.disabled=own!==null;
    dialog.showModal();
    seat.focus();
  };
  seat.onchange = hide;
  dialog.addEventListener("close", hide);
  reveal.onclick = () => {
    revealedSeat = Number(seat.value);
    if(getSeat()!==null && revealedSeat!==getSeat())return;
    const state = getState();
    get("planning-hand-title").textContent = revealedSeat === state.active
      ? "Current hand" : "Next hand";
    for (const id of state.players[revealedSeat].hand) {
      const {fragment, type} = cardFace(id);
      const card = document.createElement("article");
      card.className = "game-card market-card";
      card.dataset.type = type;
      card.append(fragment);
      hand.append(card);
    }
    if (!hand.childElementCount) hand.textContent = "No cards in hand.";
    fields.forEach((field, index) => field.value = notes.get(revealedSeat)?.[index] ?? "");
    reveal.hidden = true;
    privatePlan.hidden = false;
    fields[0].focus();
  };
  for (const field of fields) field.oninput = () => {
    if (revealedSeat !== null) notes.set(revealedSeat, fields.map(input => input.value));
  };
  return {reset: () => { notes.clear(); hide(); if (dialog.open) dialog.close(); }};
}
