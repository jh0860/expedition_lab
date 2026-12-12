import {metrics,totals,currentEvents} from "./table-history.js";
import {icon} from "./expedition-panel.js";
import {cards} from "./content.js";
import {describeCard} from "./card-hand.js";

const $=id=>document.getElementById(id);
function text(tag,value) {
  const node=document.createElement(tag);
  node.textContent=value;
  return node;
}

export function renderActivity(state,colors) {
  const button=$("turn-strip");
  button.hidden=Boolean(state.setup);
  if(state.setup)return;
  const active=state.active;
  button.style.setProperty("--seat",colors[active]);
  const row=$("turn-values");
  row.replaceChildren(text("strong","P"+(active+1)));
  const values=totals(state);
  for(const [key,label] of Object.entries(metrics)){
    const cell=text("span","");
    if(key!=="standing")cell.append(icon(key));
    cell.append(text("b",values[key]),text("small",label));
    cell.title=label;
    row.append(cell);
  }
  const events=currentEvents(state);
  const latest=events.at(-1);
  const plays=events.filter(event=>event.card);
  const lastPlay=plays.at(-1);
  const detail=latest?.changes.join(" · ");
  const status=state.winner!==null?"Won the game":latest?(latest===lastPlay?"Played ":"")+latest.label:"Turn started";
  const prefix=lastPlay&&lastPlay!==latest?cards[lastPlay.card].name+" · ":"";
  const previous=state.tableHistory?.at(-1);
  const recap=previous?.closed?previous.events.filter(e=>e.card).map(e=>cards[e.card].name):[];
  const line=recap.length?`P${previous.seat+1} played ${recap.join(", ")}`:prefix+status+(detail?"  "+detail:"");
  if($("turn-latest").textContent!==line)$("turn-latest").textContent=line;
  button.title=line+" — View turn history";
  if(!$("turn-journal").open)return;
  renderJournal(state,colors);
}

export function renderJournal(state,colors) {
  const active=state.active,events=currentEvents(state);
  const list=$("history-list");
  list.replaceChildren();
  const history=[...(state.tableHistory||[])];
  if(!history.length||history.at(-1).closed)history.push({seat:active,round:state.round,events});
  for(const turn of history.reverse()){
    const section=document.createElement("section");
    const title=text("h3",`Round ${turn.round} · Player ${turn.seat+1}${turn.closed?"":" · Current turn"}`);
    title.style.color=colors[turn.seat];
    section.append(title);
    if(!turn.events.length)section.append(text("p","No actions yet."));
    const actions=document.createElement("ol");
    for(const event of turn.events){
      const item=document.createElement("li");
      if(event.card){
        item.className="history-play";
        item.append(icon("cards"),text("strong",event.label));
        item.title=describeCard(cards[event.card]).join(" ");
      }else item.append(text("span",event.label));
      if(event.changes.length)item.append(text("em",event.changes.join(" · ")));
      actions.append(item);
    }
    section.append(actions);
    list.append(section);
  }
}
