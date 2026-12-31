import {sourceLabels} from "./card-definitions.js";
import {catalog,findCards,sourceName} from "./catalog-model.js";
import {cardArtwork} from "./card-art.js";

const $=selector=>document.querySelector(selector);
const form=$("#filters");
const tabs=[...document.querySelectorAll("[data-status]")];
const views=[...document.querySelectorAll("[data-view]")];
const params=new URLSearchParams(location.search);
let status=["","playable","proposed"].includes(params.get("status")) ? params.get("status") : "playable";
let view=params.get("view")==="list" ? "list" : "cards";
for(const [id,label] of Object.entries(sourceLabels))form.elements.source.add(new Option(label,id));
for(const field of form.querySelectorAll("select,input")){
  if(params.has(field.name))field.value=params.get(field.name);
  if(field.selectedIndex===-1)field.selectedIndex=0;
}

function node(tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!=null)el.textContent=text;
  return el;
}
for(const tab of tabs){
  tab.append(node("span","badge",findCards({status:tab.dataset.status}).length));
  tab.onclick=()=>{status=tab.dataset.status;render();};
}
for(const btn of views)btn.onclick=()=>{view=btn.dataset.view;render();};
const title=s=>s[0].toUpperCase()+s.slice(1);
function renderCard(c){
  const draft=c.status==="proposed";
  const card=node("article",c.status);
  card.dataset.source=c.source;
  const origin=node("div","origin",sourceName(c));
  if(draft)origin.append(node("strong","stamp","Proposed"));
  const name=node("h2","",c.name);
  const rules=node("div","rules");
  for(const line of c.rules)rules.append(node("span",line.endsWith(".")?"sentence":"",line));
  if(c.note)rules.append(node("em","",c.note));
  const details=node("div","details");
  details.append(node("span",c.rarity||"unknown",c.rarity?title(c.rarity):"Rarity ?"),node("span","",c.kind));
  const stats=node("div","stats");
  const metric=(label,value)=>{
    const item=node("span","",label+" ");
    item.append(node("b","",value==null?"?":value+(draft?"*":"")));
    stats.append(item);
  };
  metric(c.source==="starter"?"Per player":"Copies",c.copies);
  if(c.source==="market")metric("Price",c.cost);
  metric("Value",c.slot?"—":c.value);
  card.append(origin,name);
  if(view==="cards"){
    const art=node("div","art");
    art.innerHTML=cardArtwork(c.id,c.art);
    card.append(art);
  }
  card.append(rules,details,stats);
  return card;
}

function render(){
  const options={...Object.fromEntries(new FormData(form)),status};
  const matches=findCards(options);
  for(const tab of tabs)tab.setAttribute("aria-pressed",tab.dataset.status===status);
  for(const btn of views)btn.setAttribute("aria-pressed",btn.dataset.view===view);
  const total=status?findCards({status}).length:catalog.length;
  $("#count").textContent=matches.length+" of "+total+" designs";
  $("#draft-note").hidden=status==="playable";
  $("#empty").hidden=matches.length!==0;
  const results=$("#results");
  results.className=view;
  results.replaceChildren(...matches.map(renderCard));
  const url=new URL(location.href);
  for(const [key,value] of Object.entries({...options,view})){
    if(value || key==="status")url.searchParams.set(key,value);
    else url.searchParams.delete(key);
  }
  history.replaceState(null,"",url);
}
form.onsubmit=event=>event.preventDefault();
form.oninput=render;
form.onreset=()=>setTimeout(render,0);
$("#empty button").onclick=()=>form.reset();
render();
