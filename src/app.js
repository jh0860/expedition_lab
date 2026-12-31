import {showEffect} from "./effect-panel.js";
import {edge} from "./traversal.js";
import {modeLabel} from "./card-rules.js";
import {renderPublicTable} from "./public-table.js";
import {resourceRow,pileLabels} from "./resource-display.js";
import {blockingTerrain} from "./board.js";
import {isRevealed,flowerIndex,siteNames} from "./discovery.js";
import {
  createGame,
  previewCombat,
  playedCardIndices,
  legalActions,

  loadGame,
} from "./game.js";
import { effectMessages, renderTurnStatus, createEffectToasts } from "./turn-feedback.js";
import { marketAccess, renderMarket } from "./market-panel.js";
import { renderActionMenu, travelDescription, travelKey } from "./action-menu.js";
import {selectAction as chooseBot, decision, modes, priorities} from "./tactics.js";
import { botStrategies } from "./bots.js";
import { cards, playerStats, guardians, resources, isExplored } from "./content.js";
import { tileColors, tileIconUrl } from "./tile-art.js";
import { renderExpedition } from "./expedition-panel.js";
import { createCardHand, cardFace } from "./card-hand.js";
import { renderCombatTable, updateCombatHealth, animateStrike } from "./combat-table.js";
import {createTreasureFeedback,renderStandingScore,renderCoinSupply} from "./treasure-feedback.js";
import {createBoardView,setupPlayerDrawer} from "./responsive-table.js";
import {setupPlanning} from "./planning.js";
import {createHarvestDialog} from "./harvest-dialog.js";
import {renderSetupPanel} from "./setup-panel.js";
import {applyTableAction as applyAction} from "./table-history.js";
import {renderActivity,renderJournal} from "./turn-strip.js";
import {setupOnline} from "./online-client.js";
import {acquiredCards,showAcquisitions} from "./acquisition-feedback.js";
const treasureFeedback=createTreasureFeedback();
let state = createGame({setup:true});
let online=null, localState=null;
const ownSeat=()=>online?.seat??null;
const isOnline=()=>ownSeat()!==null;
const canAct=()=>!isOnline()||(!online.covered&&ownSeat()===state.active);
const getActions=()=>isOnline()?online.actions:legalActions(state);
const planning = setupPlanning(() => state, ownSeat);
let combatPlaying=false, combatSkip=false;
const colors = ["#f0bd62", "#7ac9d6", "#de91b1", "#adce77"];
const $ = (id) => document.getElementById(id);
let touchSelected=null;
const boardView=createBoardView($("board"),{getTroop:()=>{
  const p=state.players[ownSeat()??state.active];if(!p.position)return null;return p.position.startsWith("t:")?state.board.tiles[p.position.slice(2)]:state.board.vertices[p.position];
},isMobile:()=>!state.setup&&window.matchMedia("(max-width:700px), (pointer:coarse) and (max-width:950px)").matches,onNavigate:()=>{touchSelected=null;$("destination").classList.remove("previewing");$("destination").textContent=destinationHint();$("board").querySelector(".move-preview")?.replaceChildren();}});
setupPlayerDrawer();
const phone=window.matchMedia("(max-width:700px), (max-height:500px) and (max-width:950px)");
const panels=[document.querySelector(".expedition-status"),document.querySelector(".board-options")];
function positionTools(){
  const toggle=$("toggle-players");
  toggle.textContent=phone.matches?"Menu":"Players & stats";
  toggle.setAttribute("aria-label",phone.matches?"Menu and players":"Players and stats");
  (phone.matches?$("phone-tools"):$("board-navigation")).append(toggle);
  if(phone.matches)$("drawer-tools").append(...panels);
  else document.querySelector(".map").prepend(...panels);
}
phone.addEventListener("change",positionTools);
positionTools();
for(const id of ["open-public","phone-public","public-summary"])$(id).onclick=()=>{
  closeMarket();closeActions();$("public-table").showModal();$("public-table").scrollTop=0;
};
$("phone-room").onclick=()=>$("online-room").showModal();
$("phone-market").onclick=()=>$("toggle-market").click();
$("turn-strip").onclick=()=>{closeActions();closeMarket();renderJournal(state,colors);$("turn-journal").showModal();$("turn-journal").scrollTop=0;};
$("close-history").onclick=()=>$("turn-journal").close();
const harvestDialog=createHarvestDialog({
  dialog:$("harvest"),reopen:$("reopen-harvest"),hideButton:$("hide-harvest"),
  canFocus:()=>!document.querySelector("dialog[open]"),
});
const needsHarvest=()=>canAct()&&Boolean(state.harvestChoice);
function destinationHint(){
  if(!canAct())return "";
  if(state.setup)return "Setup: follow the placement instructions." ;
  if(needsHarvest())return "Resource reward pending — choose a card before continuing.";
  return window.matchMedia("(pointer: coarse)").matches ? "Tap a destination to preview; tap again to move." : "Hover over a destination to preview your move.";
}
function resetGameView(){harvestDialog.reset();boardView.reset();}
const toasts=createEffectToasts(()=>{
  const dialog=document.querySelector("dialog[open]");
  let root=dialog?.querySelector(".effect-toast-stack");
  if(dialog && !root) {root=document.createElement("div");root.className="effect-toast-stack in-dialog";dialog.prepend(root);}
  return root || $("effect-toasts");
});
function targetLabel(action) {
  if(action.mode) return modeLabel(cards[state.players[state.active].hand[action.index]].choice[action.mode]);
  const tile = state.board.tiles[action.tile];
  return cards[state.players[state.active].hand[action.index]].seize
    ? `${tile.type === "training" ? "Training Camp" : "Recruitment Site"} ${tile.id} · ${state.owners[tile.id] === undefined ? "unowned" : `Player ${state.owners[tile.id] + 1}`}`
    : `Guild ${tile.id} · ${isExplored(state,tile.id,state.active) ? "explored by you" : "explored by another player"}`;
}
const worldHand = createCardHand($("hand"), {onPlay: act, targetLabel, dropTarget: () => $("world-playzone"),alwaysExpanded:true});
const combatHand = createCardHand($("combat-hand"), {onPlay: act, targetLabel, dropTarget: () => $("combat-playzone"),alwaysExpanded:true});
$("dismiss-acquired").onclick=()=>$("acquired").close();
$("acquired").addEventListener('close',()=>$("toggle-actions").focus({preventScroll:true}));
function handContext(actions) {
  const seat=ownSeat()??state.active, p=state.players[seat];
  return {hand:p.hand, actions, watching:!canAct(), owner:`${seat}:${state.round}`, playerLabel:`Player ${seat+1}'s hand`, deckCount:p.deck.length, discardCount:p.discard.length};
}
function closeActions() {
  $("action-menu").hidden = true;
  $("toggle-actions").setAttribute("aria-expanded", "false");
  const preview = $("board").querySelector(".move-preview");
  preview?.replaceChildren();
  $("destination").classList.remove("previewing");
  $("destination").textContent = destinationHint();
}
function closeMarket() {
  $("market-tray").classList.remove("is-expanded");
  $("toggle-market").setAttribute("aria-expanded", "false");
  $("close-market").hidden = true;
  $("market-content").inert = true;
}
function resetTable() { treasureFeedback.clear();toasts.clear(); worldHand.reset(); combatHand.reset(); closeActions(); closeMarket(); }
function act(action) {
  if(combatPlaying || $("acquired").open)return;
  if(isOnline()){if(canAct())void online.send(action);return;}
  if(state.setup){
    try {state=applyAction(state,action);if(!state.setup)boardView.reset();render();}
    catch(error){alert(error.message);}
    return;
  }
  if(action.type==="resolveCombat") { void resolveAnimatedCombat();return; }
  try {
    const before = state;
    const treasureSource=treasureFeedback.capture(action,before);
    state = applyAction(state, action);
    closeActions();
    if (before.encounter && !state.encounter) toasts.clear();
    if (action.type === "buy") closeMarket();
    if (state.active !== before.active || state.round !== before.round || action.type === "end" || (action.type === "resolveCombat" && !state.cleared.includes(before.encounter.tile))) resetTable();
    render();
    toasts.show(effectMessages(before,state,action));
    treasureFeedback.show(before,state,action,treasureSource);
    showAcquisitions($("acquired"),acquiredCards(before,state,action));
    if (action.type === "enter"||before.effectChoice?.card==="ancientMap"&&!state.effectChoice) showSiteClaim(action.tile);
  } catch (error) {
    alert(error.message);
  }
}
function label(a) {
  if (["move", "exit", "enter"].includes(a.type)) return travelDescription(state, a);
  return (
    {
      end: "End turn",
      resolveCombat: "Resolve combat",
      bank: "Convert treasure to Standing (free)",
      claim: `Claim Training Camp / Fighter bonus (${state.owners[state.players[state.active].position.slice(2)] === undefined ? "free" : `${state.config.takeoverCost} treasure`})`,
      buy: `Buy ${cards[state.market.offers[a.index]]?.name} (${cards[state.market.offers[a.index]]?.cost} treasure)`,
      recruit: `Claim Recruitment Site / Scout bonus (${state.owners[state.players[state.active].position.slice(2)] === undefined ? "free" : `${state.config.takeoverCost} treasure`})`,
      deposit: `Convert ${cards[state.players[state.active][a.zone || "hand"][a.index]]?.name} (${a.zone || "hand"}) · 1 Energy`,
      move: "Move",
      exit: "Exit",
      enter: `Enter ${state.board.tiles[a.tile]?.type}`,
    }[a.type] || a.type
  );
}
function button(text, action, parent) {
  const b = document.createElement("button");
  b.textContent = text;
  b.onclick = () => act(action);
  parent.append(b);
}
function showBotPlan(){
  if(!$("bot-options").open||isOnline())return;
  $("bot-plan").textContent=state.winner===null?decision(state).reason:"Game over";
}
$("bot-options").addEventListener("toggle",showBotPlan);
function render() {
  const p = state.players[state.active], viewer=state.players[ownSeat()??state.active],
    actions = getActions();
  $("game-options").hidden=isOnline();$("bot-options").hidden=isOnline();
  $("action-dock").classList.toggle("is-setup",Boolean(state.setup));
  $("open-planning").disabled=Boolean(state.setup);
  $("market-tray").hidden=Boolean(state.setup);
  renderSetupPanel($("setup-panel"),state,actions,act);
  $("toggle-actions").hidden=Boolean(state.setup)||!canAct();
  $("end-turn").hidden=Boolean(state.setup)||!canAct();
  $("bot-mode").value=state.config.botModes?.[state.active]||"classic";
  $("bot-priority").value=state.config.botPriority?.[state.active]||"last";
  $("priority-setting").hidden=state.setup?.phase!=="priority";
  $("bot-strategy").value = p.bot || "courier";
  showBotPlan();
  $("table-readout").textContent=`${canAct()?state.turn.movement+" Energy":"Waiting"} · ${viewer.treasure} Treasure · ${viewer.bank}/${state.config.goal} Standing`;
  $("status").textContent = state.setup? `Setup · Player ${state.active+1}${isOnline()&&canAct()?" · Your choice":""}` :
    state.winner === null
      ? `Round ${state.round} · Player ${state.active + 1}${isOnline()?(canAct()?" · Your turn":` · You are P${ownSeat()+1}`):""}`
      : `Player ${state.winner + 1} has earned the Crown’s favor!`;
  $("phone-status").textContent=state.setup?(isOnline()&&canAct()?"Your choice":`Setup · P${state.active+1}`):
    state.winner!==null?`P${state.winner+1} wins!`:`R${state.round} · ${isOnline()&&canAct()?"Your turn":"P"+(state.active+1)}`;
  $("phone-status").style.color=colors[state.active];
  $("phone-room").textContent=isOnline()?`Room · P${ownSeat()+1}`:"Online room";
  $("phone-market").hidden=Boolean(state.setup);
  $("phone-market").classList.toggle("can-buy",actions.some(a=>a.type==="buy"));
  $("board-scroll").classList.toggle("placing",Boolean(state.setup));
  $("board-scroll").classList.toggle("watching",!canAct()&&!state.setup);
  $("board-scroll").classList.toggle("empty-hand",!viewer.hand.length);
  renderActivity(state,colors);
  $("standing-help").textContent=`Standing represents favor with the Crown. The first explorer to reach ${state.config.goal} Standing wins. Your home hut and the marketplace are in the central encampment.`;
  $("scores").replaceChildren();
  state.players.forEach((player, i) => {
    const div = document.createElement("div");
    div.className = "score";
    div.style.setProperty("--player", colors[i]);
    renderStandingScore(div,player,i,state.config.goal);
    $("scores").append(div);
  });
  renderExpedition($("details"), state, colors[state.active]);
  renderTurnStatus($("turn-status"),state);
  renderPublicTable(state);
  $("resource-stock").textContent=Object.entries(state.resourceDecks).map(([type,deck])=>`${pileLabels[type]}: ${deck.length+(state.harvestChoice && state.board.tiles[state.harvestChoice.tile].type===type ? state.harvestChoice.cards.length : 0)} left`).join(" · ");
  renderMarket($("market"), state, actions, act);
  $("market-access").textContent = canAct()?marketAccess(state, actions):"Waiting for your turn";
  $("market-tray").classList.toggle("can-buy", actions.some(a=>a.type === "buy"));
  const reserve=state.market.deck.length;
  $("market-stock").textContent = (reserve ? `${reserve} in reserve · Restocks at turn end.` : "No reserve left.")+
    " Pay with carried treasure. Unused cards convert for their price in Standing.";
  if (state.encounter || state.winner !== null) closeMarket();
  $("hand").hidden = Boolean(state.setup) || canAct() && Boolean(state.effectChoice || state.encounter || state.harvestChoice || state.discardChoice || state.handChoice);
  worldHand.update(handContext(actions));
  if(state.setup){closeActions();$("actions").replaceChildren();}
  else if(needsHarvest())$("actions").textContent="Choose your resource reward before taking any other action.";
  else if(canAct())renderActionMenu($("actions"), state, actions, {onAction: act, label});
  else {$("actions").textContent=`Player ${state.active+1} is taking their turn. You can inspect your hand and plan your next turn.`;}
  const playable=new Set(actions.filter(a=>a.type === "play").map(a=>a.index)).size;
  const mapOptions=$("actions").querySelectorAll(".action-menu-option:not(:disabled)").length;
  const availableCount=needsHarvest()?1:state.effectChoice || state.encounter || state.harvestChoice || state.handChoice || state.discardChoice ? 0 : mapOptions+playable;
  $("action-count").textContent=availableCount || "";
  $("action-count").hidden=!availableCount;
  $("toggle-actions").classList.toggle("has-actions",availableCount>0);
  $("toggle-actions").title=needsHarvest()?"Choose your mandatory resource reward":availableCount?`${mapOptions} available map/conversion options and ${playable} playable hand cards`:"No actions currently available";
  if(playable && !state.encounter) {
    const open=document.createElement("button");open.className="open-hand-action";open.textContent=`Play cards from hand (${playable} playable)`;open.onclick=()=>{closeActions();worldHand.open();$("hand").querySelector(".hand-card")?.focus({preventScroll:true});};$("actions").prepend(open);
  }
  const end = actions.find(a => a.type === "end");
  $("end-turn").disabled = !end;
  $("end-turn").title = state.handChoice ? "Choose a hand card first" : state.discardChoice ? "Finish discarding for Unburden first" : state.harvestChoice ? "Choose your resource card first" : state.encounter ? "Resolve combat before ending your turn" : state.winner !== null ? "Game finished" : "Finish your turn and draw a new hand";
  if (state.encounter || state.winner !== null) closeActions();
  $("log").replaceChildren();
  state.log
    .slice(-12)
    .reverse()
    .forEach((text) => {
      const li = document.createElement("li");
      // Older saves and ruleset 2 Workers may still use the original log wording.
      li.textContent = text.replace(/( · P[1-4] )drafted /, "$1chose ");
      $("log").append(li);
    });
  renderCombat();
  renderHarvest();
  renderDiscardChoice();
  const svg = $("board");
  svg.replaceChildren();
  $("destination").classList.remove("previewing");
  $("destination").textContent = destinationHint();
  const tiles = Object.values(state.board.tiles),
    xs = tiles.map((t) => t.x),
    ys = tiles.map((t) => t.y);
  boardView.setBounds({x:Math.min(...xs)-1.15,y:Math.min(...ys)-1.15,width:Math.max(...xs)-Math.min(...xs)+2.3,height:Math.max(...ys)-Math.min(...ys)+2.3});
  const element = (tag, attrs) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    svg.append(el);
    return el;
  };
  const defs = element("defs", {});
  defs.innerHTML =
    '<linearGradient id="tile-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="white" stop-opacity=".07"/><stop offset=".65" stop-color="white" stop-opacity="0"/></linearGradient>';
  for (const t of tiles) {
    const a = actions.find((a) => a.type === "enter" && a.tile === t.id);
    const poly = element("polygon", {
      points: t.vertices
        .map((id) => {
          const v = state.board.vertices[id];
          return `${v.x},${v.y}`;
        })
        .join(" "),
      fill: !isRevealed(state,t.id)?"#35372e":t.id===viewer.base ? "#39342b" : tileColors[t.type],
      class: `tile terrain-${isRevealed(state,t.id)?t.type:"uncharted"} ${t.id===viewer.base?"active-base":""} ${a ? "legal" : ""}`,
    });

    const title = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "title",
    );
    title.textContent = !isRevealed(state,t.id)?"Uncharted land":t.id===viewer.base ? `Player ${(ownSeat()??state.active)+1} home hut · Convert treasure here for free; cards cost 1 Energy` : guardians[t.type]
      ? `${guardians[t.type].name} · ${guardians[t.type].power} Power / ${guardians[t.type].health} Health · ${guardians[t.type].speed} Speed · ${guardians[t.type].loot} treasure + ${guardians[t.type].energy} Energy${state.cleared.includes(t.id) ? " · Cleared" : ""}`
      : t.type === "mountain" ? "Mountain · Impassable" : t.type === "grassland" ? "Grassland · Open terrain, no encounter or reward" : t.type === "town" ? "Encampment hut" : t.type === "market" ? "Encampment marketplace" : siteNames[t.type] ?? t.type;
    if(isRevealed(state,t.id) && resources[t.type] && !isExplored(state,t.id,ownSeat()??state.active))
      title.textContent+=" · "+(resourceRow(state,t.type).map(id=>cards[id].name).join(" / ")||"Pile exhausted");
    if(isRevealed(state,t.id) && resources[t.type])title.textContent += isExplored(state,t.id,ownSeat()??state.active) ? " · Explored by you" : isExplored(state,t.id) ? " · Explored · Not explored by you" : " · Unexplored";
    poly.append(title);
    if(!isRevealed(state,t.id))continue;
    element("polygon", {
      points: poly.getAttribute("points"),
      fill: "url(#tile-light)",
      class: "tile-light",
    });
    if (resources[t.type] || ["training", "recruit"].includes(t.type)) {
      element("polygon", {
        points: t.vertices
          .map((id) => {
            const vertex = state.board.vertices[id];
            return `${t.x + (vertex.x - t.x) * 0.8},${t.y + (vertex.y - t.y) * 0.8}`;
          })
          .join(" "),
        class: "tile-inset",
      });
    }
    element("image", {
      href: tileIconUrl(t.type),
      x: t.x - 1,
      y: t.y - 1,
      width: 2,
      height: 2,
      class: `terrain-icon ${t.id===viewer.base?"active-base-icon":""}`,
      "aria-hidden": "true",
    });

    if(resources[t.type]) {
      const visitors=state.players.map((player,index)=>isExplored(state,t.id,index)?index:null).filter(index=>index!==null);
      for(const [order,index] of visitors.entries()) {
        const dot=element("circle",{cx:t.x+(order-(visitors.length-1)/2)*.25,cy:t.y+.52,r:.09,fill:colors[index],class:"visited-site-marker","data-player":index+1});
        const description=document.createElementNS("http://www.w3.org/2000/svg","title");description.textContent=`Player ${index+1} explored this site`;dot.append(description);
      }
    }
    if (state.cleared.includes(t.id))
      element("text", { x: t.x, y: t.y + 0.68, class: "cleared" }).textContent =
        "✓";
    if (state.owners[t.id] !== undefined)
      element("circle", {
        cx: t.x,
        cy: t.y - 0.4,
        r: 0.14,
        fill: colors[state.owners[t.id]],
      });
  }
  // Flower silhouettes sit above tile borders and below all movement targets.
  for (const flower of flowerIndex(state.board).flowers) {
    element("polygon", {
      points: flower.vertices.map(id => {
        const v = state.board.vertices[id];
        return `${v.x},${v.y}`;
      }).join(" "),
      class: "flower-outline",
      "data-flower": flower.id,
      "aria-hidden": "true",
    });
  }
  for(const f of flowerIndex(state.board).flowers.filter(f=>!isRevealed(state,f.id))){
    const center=state.board.tiles[f.id];
    element("text",{x:center.x,y:center.y-.1,class:"uncharted-symbol","aria-hidden":"true"}).textContent="✧";
    element("text",{x:center.x,y:center.y+.35,class:"uncharted-label","aria-hidden":"true"}).textContent="Uncharted";
  }
  // One overlay above every terrain/flower border. Use actual hex edges and
  // Mountain perimeters indicate forbidden centers; shared impassable edges
  // also mark forests. Only show known edges, including in online fog views.
  const impassableEdges=new Map();
  for(const tile of tiles.filter(t=>isRevealed(state,t.id) && blockingTerrain.has(t.type))) {
    tile.vertices.forEach((from,index,vertices)=>{
      const to=vertices[(index+1)%vertices.length];
      const v=state.board.vertices[from],w=state.board.vertices[to];
      const shared=v.tiles.filter(id=>w.tiles.includes(id));
      // Older saved maps retain their original movement graph.
      const blocked=shared.length===2 && shared.every(id=>isRevealed(state,id)) && !v.neighbors.includes(to);
      if(tile.type==="mountain" || blocked)impassableEdges.set([from,to].sort().join("|"),[from,to]);
    });
  }
  const borderOverlay=element("g",{class:"impassable-border-layer","aria-hidden":"true","pointer-events":"none"});
  const greyEdges=element("path",{
    d:[...impassableEdges.values()].map(([from,to])=>{
      const a=state.board.vertices[from],b=state.board.vertices[to];
      return `M${a.x},${a.y}L${b.x},${b.y}`;
    }).join(" "),
    class:"impassable-outline",
  });
  borderOverlay.append(greyEdges);
  // Only explicit destination targets receive clicks. Tile faces are passive.
  for(const marker of state.bridges||[]){
    const [a,b]=edge(state,marker).map(id=>state.board.vertices[id]);
    for(const [stroke,width] of [["#201406",.21],["#f6c762",.13]])
      element("line",{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke,"stroke-width":width,"stroke-linecap":"round","pointer-events":"none"});
  }
  const preview = element("g", {
    class: "move-preview",
    "pointer-events": "none",
  });
  function clearPreview() {
    $("destination").classList.remove("previewing");
    preview.replaceChildren();
    $("destination").textContent =
      window.matchMedia("(pointer: coarse)").matches ? "Tap a destination to preview; tap again to move." : "Hover over a destination to preview your move.";
  }
  function bindDestination(target, action, destination, description) {
    target.setAttribute("role", "button");
    target.setAttribute("tabindex", "0");
    target.setAttribute("aria-label", description);
    function showPreview() {
      clearPreview();
      $("destination").classList.add("previewing");
      const from = p.position.startsWith("t:")
        ? state.board.tiles[p.position.slice(2)]
        : state.board.vertices[p.position];
      const line = element("line", {
        x1: from.x,
        y1: from.y,
        x2: destination.x,
        y2: destination.y,
        class: "preview-line",
      });
      const ring = element("circle", {
        cx: destination.x,
        cy: destination.y,
        r: 0.32,
        class: "preview-ring",
      });
      preview.append(line, ring);
      // Keep overlays above the board while allowing targets to receive input.
      svg.append(preview);
      $("destination").textContent = description;
    }
    target.onpointerenter = showPreview;
    target.onpointerleave = event=>{if(event.pointerType!=="touch")clearPreview();};
    target.onfocus = showPreview;
    target.onblur = clearPreview;
    target.onclick = (event) => {
      event.stopPropagation();
      if(target.ownerSVGElement && (event.pointerType==="touch" || (window.matchMedia("(pointer: coarse)").matches && event.detail!==0)) && touchSelected!==target){
        touchSelected=target;showPreview();$("destination").textContent=description+" · Tap again to move";return;
      }
      touchSelected=null;act(action);
    };
    target.onkeydown = (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        act(action);
      }
    };
  }
  for (const action of actions.filter((action) => action.type === "enter")) {
    const tile = state.board.tiles[action.tile];
    const target = element("circle", {
      cx: tile.x,
      cy: tile.y,
      r: 0.34,
      class: "tile-target",
    });
    const description = `${travelDescription(state, action)} · 1 Energy`;
    bindDestination(target, action, tile, description);
    for (const option of $("actions").querySelectorAll("[data-travel-key]"))
      if (option.dataset.travelKey === travelKey(action)) bindDestination(option, action, tile, description);
  }
  for (const action of actions.filter(
    (action) => action.type === "move" || action.type === "exit",
  )) {
    const vertex = state.board.vertices[action.to];
    const target = element("circle", {
      cx: vertex.x,
      cy: vertex.y,
      r: 0.28,
      class: "vertex-target",
    });
    element("circle", {
      cx: vertex.x,
      cy: vertex.y,
      r: 0.18,
      class: "vertex",
    });
    const cost = "1 Energy";
    const description = `${travelDescription(state, action)} · ${cost}`;
    bindDestination(target, action, vertex, description);
    for (const option of $("actions").querySelectorAll("[data-travel-key]"))
      if (option.dataset.travelKey === travelKey(action)) bindDestination(option, action, vertex, description);
  }
  state.players.forEach((player, i) => {
    if(!player.position)return;
    const pos = player.position.startsWith("t:")
      ? state.board.tiles[player.position.slice(2)]
      : state.board.vertices[player.position];
    const occupants = state.players.filter(other => other.position === player.position);
    const seat = occupants.indexOf(player);
    const shared = occupants.length > 1;
    element("circle", {
      cx: pos.x + (shared ? (seat % 2 - 0.5) * 0.62 : 0),
      cy: pos.y - 0.13 + (shared ? (Math.floor(seat / 2) - (Math.ceil(occupants.length / 2) - 1) / 2) * 0.62 : 0),
      r: 0.27,
      fill: colors[i],
      class: "piece",
    });
  });
  // Setup selects whole face-down flowers or individual unclaimed huts.
  for(const action of actions.filter(a=>a.type==="revealSetupFlower"||a.type==="chooseHut")){
    const isFlower=action.type==="revealSetupFlower";
    const points=isFlower?flowerIndex(state.board).flowers.find(f=>f.id===action.tile).vertices:state.board.tiles[action.tile].vertices;
    const target=element("polygon",{points:points.map(id=>{const v=state.board.vertices[id];return `${v.x},${v.y}`;}).join(" "),class:"setup-target",role:"button",tabindex:0,"aria-label":isFlower?`Reveal uncharted flower ${action.tile}`:`Choose hut ${action.tile}`});
    target.onclick=event=>{event.stopPropagation();act(action);};
    target.onkeydown=event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();act(action);}};
  }
}
function renderDiscardChoice() {
  const dialog=$("discard-choice"),single=state.handChoice;
  if(canAct()&&state.effectChoice&&state.winner===null){
    closeActions();closeMarket();worldHand.reset();combatHand.reset();
    showEffect(state,getActions(),act);
    if(!dialog.open)dialog.showModal();
    return;
  }
  if(!canAct() || (!state.discardChoice && !single)) {if(dialog.open)dialog.close();return;}
  closeActions();closeMarket();worldHand.reset();combatHand.reset();
  $("discard-choice-title").textContent=single?cards[single.card].name:"Unburden";
  $("discard-choice-note").textContent=single
    ? single.card==="camouflage"?"Discard a card, then choose an empty vertex around the adjacent Forest.":single.card==="smelter"?"Discard a card to gain its value in treasure (up to 4), then draw one.":`Choose a card from ${cards[single.card].destroyPlayed?`your hand or cards played this turn (including ${cards[single.card].name})`:"your hand"} to ${single.kind}.${single.draw?` Then draw ${single.draw} card${single.draw===1?"":"s"}.`:""}`
    : `Discarded ${state.discardChoice.discarded} cards · gained ${state.discardChoice.discarded*cards.unburden.energyPerDiscard} Energy. Choose more cards, or finish.`;
  $("finish-discard").hidden=Boolean(single);
  $("discard-choice-cards").replaceChildren();
  const appendTarget=(id,index,played=false)=>{
    const button=document.createElement("button"),{fragment,type}=cardFace(id);
    button.className="game-card market-card";button.dataset.type=type;button.append(fragment);
    const text=single?`${single.kind === "destroy"?"Destroy":"Discard"} ${cards[id].name} · ${played?"Played this turn":"In hand"}`:`Discard ${cards[id].name} for +${cards.unburden.energyPerDiscard} Energy`;
    button.setAttribute("aria-label",text);
    const caption=document.createElement("span");caption.className="harvest-select";caption.textContent=text;button.append(caption);
    button.onclick=()=>act({type:played?"choosePlayedCard":single?"chooseHandCard":"discardForEnergy",index});
    $("discard-choice-cards").append(button);
  };
  state.players[state.active].hand.forEach((id,index)=>appendTarget(id,index));
  if(single && cards[single.card].destroyPlayed)for(const index of playedCardIndices(state))appendTarget(state.players[state.active].discard[index],index,true);
  if(!dialog.open)dialog.showModal();
}
$("discard-choice").addEventListener("cancel",event=>event.preventDefault());
$("finish-discard").onclick=()=>act({type:"finishDiscard"});
function showSiteClaim(tileId) {
  const tile = state.board.tiles[tileId];
  if (!["training", "recruit"].includes(tile.type)) return;

  const owner = state.owners[tileId];
  if (owner === state.active) return;
  const player = state.players[state.active];
  const training = tile.type === "training";
  const siteName = training ? "Training Camp" : "Recruitment Site";
  const cost = owner === undefined ? 0 : state.config.takeoverCost;
  const action = getActions().find(option => option.type === (training ? "claim" : "recruit"));
  const dialog = $("site-claim");
  const confirm = $("confirm-site-claim");
  const replacement = $("site-claim-replacement");

  $("site-claim-title").textContent = siteName;
  $("site-claim-bonus").textContent = training
    ? "Fighter bonus: +1 Power and +1 Health."
    : "Scout bonus: +1 Energy per turn and +1 Speed.";
  $("site-claim-cost").textContent = owner === undefined
    ? "Unclaimed. Claim for free."
    : `Player ${owner + 1} owns this site. Takeover costs ${cost} carried treasure. You have ${player.treasure}.`;
  replacement.hidden = !(training ? player.camp : player.recruitSite);
  replacement.textContent = `Claiming this site releases your previous ${siteName}.`;
  confirm.textContent = owner === undefined ? "Claim for free" : `Take over for ${cost} treasure`;
  confirm.disabled = !action;
  confirm.onclick = () => {
    dialog.close();
    act(action);
  };
  dialog.showModal();
}

$("skip-site-claim").onclick = () => $("site-claim").close();
$("site-claim").addEventListener("close", () => {
  if (!document.querySelector("dialog[open]")) $("toggle-actions").focus({preventScroll: true});
});

function renderHarvest() {
  if(!needsHarvest()){harvestDialog.update(null);return;}
  const choice=state.harvestChoice;
  const key=JSON.stringify([state.active,choice.tile,choice.cards]);
  harvestDialog.update(key,()=>{
    closeActions();closeMarket();worldHand.reset();
    const name=pileLabels[state.board.tiles[choice.tile].type];
    $("harvest-title").textContent=name+" · Choose a card"+(choice.pioneer?" · Pioneer":"");
    $("harvest-help").textContent=(choice.cards.length===3?"You revealed a third card. ":"")+"Choose one. Equipment goes on your troop. Other cards go to discard.";
    $("harvest").classList.toggle("three-choices",choice.cards.length===3);
    $("harvest-cards").replaceChildren();
    for(const [index,id] of choice.cards.entries()){
      const button=document.createElement("button"),{fragment,type}=cardFace(id);
      button.className="game-card market-card";button.dataset.type=type;
      button.setAttribute("aria-label",`Choose ${cards[id].name}`);
      button.append(fragment);
      const caption=document.createElement("span");caption.className="harvest-select";caption.textContent="Choose this card";
      button.append(caption);button.onclick=()=>act({type:"chooseHarvest",index});
      $("harvest-cards").append(button);
    }
  });
}
function renderCombat() {
  const dialog = $("combat");
  $("combat-hand").hidden = !state.encounter;
  if (!state.encounter || !canAct()) {
    combatHand.reset();
    if (dialog.open) dialog.close();
    return;
  }
  const monster = state.encounter;
  const player = state.players[state.active];
  const troop = playerStats(player);
  $("combat-title").textContent = monster.name;
  renderCombatTable($("combat-arena"), {
    troop:{power:troop.power+state.turn.power,health:troop.health+state.turn.health,speed:troop.speed+state.turn.speed},
    monster,tier:state.board.tiles[monster.tile].type,player:state.active,bonuses:state.turn,weapon:cards[player.Weapon],
  });
  $("combat-wallet").replaceChildren();
  const walletLabel=document.createElement('span');walletLabel.className='expedition-treasure-value';
  walletLabel.innerHTML='<strong></strong>';walletLabel.querySelector('strong').textContent=player.treasure;
  walletLabel.append(document.createTextNode(` / ${state.config.carry} carried treasure`));
  $("combat-wallet").append(walletLabel);renderCoinSupply($("combat-wallet"),player.treasure,state.config.carry,state.active);
  $("combat-status").textContent="Prepare your troop. Damage lasts until turn end.";
  $("flee-combat").hidden=false;
  $("flee-combat").disabled=!getActions().some(a=>a.type==="flee");
  $("flee-combat").title=state.encounterEntry?"Return to your previous position. Entry cost stays spent.":"This older saved encounter has no recorded entry vertex. Resolve this fight; future encounters support fleeing.";
  $("resolve-combat").textContent="Fight";$("resolve-combat").disabled=false;
  $("skip-combat").hidden=true;
  combatHand.update(handContext(getActions()));
  if (!dialog.open) dialog.showModal();
}
async function resolveAnimatedCombat() {
  if(combatPlaying || !state.encounter)return;
  const before=state, fight=previewCombat(before);
  // Validate and resolve exactly once before playback; apply after review.
  const after=applyAction(before,{type:"resolveCombat"});
  combatPlaying=true;combatSkip=false;$("flee-combat").hidden=true;
  $("combat-hand").hidden=true;$("resolve-combat").disabled=true;
  $("skip-combat").hidden=false;$("skip-combat").disabled=false;
  $("combat-status").textContent=fight.first?"Your troop attacks first.":"The guardian attacks first.";
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  $("combat-arena").querySelector(".troop .combat-value.power strong").textContent=fight.troop.power;
  const max={troop:fight.troop.health+(before.turn.damage||0),guardian:before.encounter.health};
  try {
    for(const strike of fight.strikes) {
      if(!combatSkip) {
        const animation=await animateStrike($("combat-arena"),strike,{reducedMotion});
        updateCombatHealth($("combat-arena"),strike.health,max);
        $("combat-status").textContent=`${strike.attacker==='troop'?'Your troop':'The guardian'} deals ${strike.damage} damage.`;
        await animation.finished;
      } else updateCombatHealth($("combat-arena"),strike.health,max);
    }
  } catch(error) {
    // Unsupported/interrupted animations must never strand a resolved fight.
    console.warn('Combat playback unavailable',error);
    updateCombatHealth($("combat-arena"),fight.health,max);
  }
  $("skip-combat").hidden=true;
  $("combat-status").textContent=fight.won
    ? `Victory! +${before.encounter.loot} treasure (carry limit applies), +${before.encounter.energy||0} Energy.`
    : "Defeat. Return home, lose carried treasure, and end the turn.";
  $("resolve-combat").textContent="Continue";$("resolve-combat").disabled=false;
  $("resolve-combat").onclick=()=>{
    const treasureSource=treasureFeedback.capture({type:"resolveCombat"},before);
    state=after;combatPlaying=false;
    $("resolve-combat").onclick=()=>act({type:"resolveCombat"});
    toasts.clear();if(!fight.won)resetTable();render();
    treasureFeedback.show(before,after,{type:"resolveCombat"},treasureSource);
  };
  $("resolve-combat").focus();
}
$("skip-combat").onclick=()=>{combatSkip=true;$("skip-combat").disabled=true;};
document.addEventListener('click',event=>{
  if(combatPlaying && !event.target.closest('#resolve-combat, #skip-combat')) {
    event.preventDefault();event.stopImmediatePropagation();
  }
},true);
$("toggle-actions").onclick = () => {
  if(needsHarvest()){harvestDialog.open();return;}
  if (!$("action-menu").hidden) { closeActions(); return; }
  worldHand.reset();
  closeMarket();
  $("action-menu").hidden = false;
  $("toggle-actions").setAttribute("aria-expanded", "true");
};
$("close-actions").onclick = () => { closeActions(); $("toggle-actions").focus(); };
$("end-turn").onclick = () => act({type:"end"});
document.addEventListener("click", event => {
  if ($("action-menu").hidden || $("action-dock").contains(event.target)) return;
  closeActions();
  if (!event.target.closest("[data-hand-action], #hand")) { event.preventDefault(); event.stopImmediatePropagation(); }
}, true);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !$("action-menu").hidden) {
    closeActions(); $("toggle-actions").focus(); event.preventDefault(); event.stopImmediatePropagation();
  }
}, true);
$("toggle-market").onclick = () => {
  if ($("market-tray").classList.contains("is-expanded")) { closeMarket(); return; }
  worldHand.reset(); closeActions();
  $("market-tray").classList.add("is-expanded");
  $("toggle-market").setAttribute("aria-expanded", "true");
  $("close-market").hidden = false;
  $("market-content").inert = false;
};
$("close-market").onclick = () => { closeMarket(); $("toggle-market").focus(); };
document.addEventListener("click", event => {
  if (!$("market-tray").classList.contains("is-expanded") || $("market-tray").contains(event.target) || event.target===$("phone-market")) return;
  closeMarket();
  if (!event.target.closest("[data-hand-action], #hand")) { event.preventDefault(); event.stopImmediatePropagation(); }
}, true);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && $("market-tray").classList.contains("is-expanded")) {
    closeMarket(); $("toggle-market").focus(); event.preventDefault(); event.stopImmediatePropagation();
  }
}, true);
for(const details of document.querySelectorAll(".board-options details,.table-help"))details.addEventListener("toggle",()=>{
  if(details.open && window.matchMedia("(max-width:1100px)").matches){
    closeMarket();closeActions();
    for(const other of document.querySelectorAll(".board-options details,.table-help"))if(other!==details)other.open=false;
  }
});
closeMarket();
$("combat").addEventListener("cancel", (event) => event.preventDefault());
$("flee-combat").onclick = () => act({type:"flee"});
$("resolve-combat").onclick = () => act({ type: "resolveCombat" });
$("new").onclick = () => {
  if(isOnline())return;
  state = createGame({
    setup:true,
    seed: Number($("seed").value),
    players: Number($("players").value),
    // Expansion board setup is parked. The engine still supports radius 3.
    // radius: 3,
  });
  planning.reset();
  resetGameView();resetTable();
  render();
};
for(const [id,field,list] of [['bot-mode','botModes',modes],['bot-priority','botPriority',priorities]]){
  const select=$(id);
  for(const [key,label] of Object.entries(list))select.append(new Option(label,key));
  select.onchange=()=>{
    if(isOnline())return;
    state=structuredClone(state);
    (state.config[field]??=[])[state.active]=select.value;
    render();
  };
}
$("bot-strategy").onchange = (event) => {
  if(isOnline())return;
  state = structuredClone(state);
  state.players[state.active].bot = event.target.value;
  render();
};
for (const [id, strategy] of Object.entries(botStrategies)) {
  const option = document.createElement("option");
  option.value = id;
  option.textContent = strategy.name;
  option.title = strategy.description;
  $("bot-strategy").append(option);
}
const basicOption = document.createElement("option");
basicOption.value = "basic";
basicOption.textContent = "Basic (previous bot)";
$("bot-strategy").append(basicOption);
$("step").onclick = () => {
  if(isOnline())return;
  if (state.winner === null) act(chooseBot(state));
};
$("turn").onclick = () => {
  if(isOnline())return;
  if(state.setup){
    const seat=state.active;
    for(let i=0;i<4&&state.setup&&state.active===seat;i++)act(chooseBot(state));
    return;
  }
  const active = state.active, acquisitions=[];
  let count = 0;
  while (state.active === active && state.winner === null && count++ < 100) {
    const before=state,action=chooseBot(state);
    state=applyAction(state,action);acquisitions.push(...acquiredCards(before,state,action));
  }
  resetTable();render();showAcquisitions($("acquired"),acquisitions);
};
$("save").onclick = () => {
  if(isOnline())return;
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ version: 22, state })], {
      type: "application/json",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "expedition-save.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$("load").onchange = async (event) => {
  if(isOnline())return;
  try {
    const data = JSON.parse(await event.target.files[0].text());
    state = loadGame(data);
    planning.reset();
    resetGameView();resetTable();
    render();
  } catch (error) {
    alert(`Could not load save. ${error.message}`);
  }
  event.target.value = "";
};
// Local saves and bot play remain independent of an online room.
online=setupOnline({
  async onGame(data,action) {
    const before=state;
    const first=localState===null;
    if(first){localState=state;planning.reset();resetGameView();resetTable();}
    const treasureSource=action?treasureFeedback.capture(action,before):null;
    function finish() {
      state=data.state;
      if(!canAct()&&$("site-claim").open)$("site-claim").close();
      if(before.setup&&!state.setup)boardView.reset();
      if(first || state.active!==before.active || state.round!==before.round || action?.type==="end")resetTable();
      closeActions();
      if(action?.type==="buy")closeMarket();
      render();
      if(action && !before.setup) {
        toasts.show(effectMessages(before,state,action));
        treasureFeedback.show(before,state,action,treasureSource);
        showAcquisitions($("acquired"),acquiredCards(before,state,action));
        if(action.type==="enter"||before.effectChoice?.card==="ancientMap"&&!state.effectChoice)showSiteClaim(action.tile);
      }
    }
    // The server has already resolved combat. Replay its exact strikes, without
    // rolling locally or resubmitting the action. Other devices see the result.
    if(action?.type==="resolveCombat" && data.combat && $("combat").open) {
      const fight=data.combat;
      combatPlaying=true;combatSkip=false;
      $("flee-combat").hidden=true;$("combat-hand").hidden=true;$("resolve-combat").disabled=true;
      $("skip-combat").hidden=false;$("skip-combat").disabled=false;
      $("combat-arena").querySelector(".troop .combat-value.power strong").textContent=fight.troop.power;
      const max={troop:fight.troop.health+(before.turn.damage||0),guardian:before.encounter.health};
      const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      try {
        for(const strike of fight.strikes) {
          if(!combatSkip){
            const animation=await animateStrike($("combat-arena"),strike,{reducedMotion});
            updateCombatHealth($("combat-arena"),strike.health,max);
            $("combat-status").textContent=`${strike.attacker==="troop"?"Your troop":"The guardian"} deals ${strike.damage} damage.`;
            await animation.finished;
          } else updateCombatHealth($("combat-arena"),strike.health,max);
        }
      } catch(error){console.warn("Online combat playback unavailable",error);}
      finally {combatPlaying=false;$("skip-combat").hidden=true;}
    }
    finish();
  },
  onLeave() {
    if(localState){state=localState;localState=null;}
    if($("turn-journal").open)$("turn-journal").close();
    for(const id of ["combat","harvest","discard-choice","site-claim","acquired"])if($(id).open)$(id).close();
    planning.reset();resetGameView();resetTable();render();
  }
});
render();
