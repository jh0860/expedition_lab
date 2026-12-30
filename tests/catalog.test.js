import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {cards, startingDeck, resourceStock, marketDeck, cardEffect} from "../src/content.js";
import {sourceLabels, cardEnergy} from "../src/card-definitions.js";
import {describeCard} from "../src/card-hand.js";
import {modeLabel} from "../src/card-rules.js";
import {proposals, possibleMoves} from "../src/card-proposals.js";
import {catalog,findCards} from "../src/catalog-model.js";
import {reference} from "../scripts/reference.js";

test("each playable design has one source and its real physical count, proposals have none",()=>{
  const stock={starter:startingDeck,...resourceStock,market:marketDeck};
  const ids=Object.values(stock).flat();
  assert.deepEqual(new Set(ids),new Set(Object.keys(cards)));
  assert.equal(new Set(catalog.map(c=>c.id)).size,catalog.length);
  assert.equal(new Set(catalog.map(c=>c.name)).size,catalog.length);
  for(const c of catalog){
    assert.ok(sourceLabels[c.source] && c.name && c.rules.length && c.rules.every(Boolean),c.id);
    if(c.status==="proposed"){
      assert.ok(proposals[c.id] && !ids.includes(c.id) && !cards[c.id]);
      continue;
    }
    assert.deepEqual(c.rules,describeCard(cards[c.id]));
    assert.ok(Number.isInteger(c.copies)&&c.copies>0);
    assert.equal(stock[c.source].filter(id=>id===c.id).length,c.copies);
    assert.equal(ids.filter(id=>id===c.id).length,c.copies);
    if(c.source==="market")assert.equal(c.cost,c.value);
    else assert.equal(c.cost,undefined);
  }
  for(const [id,destination] of Object.entries(possibleMoves)){
    assert.ok(cards[id] && cards[id].source!==destination);
  }
});

test("card values flow into the game, bot inputs and rules text",()=>{
  const hike={...cards.hike,movement:3};
  assert.equal(cardEffect(hike,{}).movement,3);
  assert.equal(cardEnergy(hike),3);
  assert.deepEqual(describeCard(hike),["+3 Energy"]);
  const modal={...cards.clearTheWay,choice:{energy:{movement:4},power:{power:3,health:1}}};
  assert.equal(cardEnergy(modal),4);
  for(const mode of Object.keys(modal.choice)){
    assert.ok(describeCard(modal)[0].includes(modeLabel(cardEffect(modal,{mode}))));
  }
  assert.match(describeCard({...cards.unburden,energyPerDiscard:4})[0],/\+4 Energy/);
});

test("search by displayed names, effect, use, status, rarity and possible sources",()=>{
  const ids=options=>findCards(options).map(c=>c.id);
  assert.deepEqual(ids({status:"playable",q:"Alchemy"}),["transmutate"]);
  assert.deepEqual(ids({status:"playable",q:"transmute"}),["alchemy"]);
  assert.deepEqual(ids({q:"  HEALTH  dRaW",source:"forage",rarity:"uncommon",status:"playable"}),["bolster"]);
  assert.deepEqual(ids({q:"philosopher's",type:"Single use"}),["philosophersStone"]);
  assert.equal(ids({type:"equipment",source:"mine",status:"proposed"}).length,8);
  for(const source of ["guild","mine"])assert.deepEqual(ids({q:"royal shipment",source}),["royalShipment"]);
  assert.equal(ids({status:"playable",q:"tectonic"}).length,0);
  const [shift]=findCards({status:"proposed",source:"market",q:"tectonic"});
  assert.match(shift.text,/vertices stay in place/);
  assert.equal(shift.cost,shift.value);
  assert.equal(ids({status:"proposed",rarity:"unknown"}).length,34);
  assert.equal(ids({status:"playable",sort:"value"})[0],"relic");
  assert.equal(ids({status:"playable",sort:"cost"})[0],"unburden");
  assert.equal(ids({status:"playable",source:"starter",sort:"copies"})[0],"wander");
  assert.equal(ids({q:"no such card"}).length,0);
});

test("both static pages reference the same version of the shared definitions",async()=>{
  const read=file=>readFile(new URL("../"+file,import.meta.url),"utf8");
  const game=await read("index.html"),book=await read("catalog.html");
  const version=game.match(/catalog\.html\?v=([\da-f]+)/)[1];
  for(const html of [game,book]){
    const map=JSON.parse(html.match(/id="asset-versions">(.+?)<\/script>/)[1]);
    for(const module of ["card-definitions","card-rules","catalog","catalog-model","card-proposals"])
      assert.equal(map.imports["./src/"+module+".js"],"./src/"+module+".js?v="+version);
  }
  const design=await read("DESIGN.md");
  assert.equal(reference(design),design,"run npm run refresh-assets");
});

test("catalog page renders the selected view, search, reset, and shared filters without loading a match",async t=>{
  class Element {
    constructor(dataset={}){this.dataset=dataset;this.children=[];}
    append(...nodes){this.children.push(...nodes);}
    replaceChildren(...nodes){this.children=nodes;}
    setAttribute(k,v){this[k]=String(v);}
    add(option){this.append(option);}
  }
  const form=new Element(),elements={},tabs=["playable","proposed",""].map(status=>new Element({status})),
    views=["cards","list"].map(view=>new Element({view}));
  for(const name of ["q","type","source","sort","rarity"])elements[name]={name,value:"",add(){}};
  form.elements=elements;
  form.querySelectorAll=()=>Object.values(elements);
  form.reset=()=>{form.onreset();for(const field of Object.values(elements))field.value="";};
  const nodes={"#filters":form};
  const globals={
    document:{querySelector:k=>nodes[k]??=new Element(),querySelectorAll:k=>k==="[data-view]"?views:tabs,createElement:()=>new Element()},
    Option:class {},
    FormData:class extends Array {constructor(f){super(...Object.values(f.elements).map(e=>[e.name,e.value]));}},
    location:new URL("http://localhost/expedition_lab/catalog.html?status=proposed&q=tectonic&view=list"),
    history:{replaceState(_a,_b,url){globals.location.href=url.href;}},
  };
  for(const [key,value] of Object.entries(globals)){
    const original=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>original?Object.defineProperty(globalThis,key,original):delete globalThis[key]);
  }
  await import("../src/catalog.js");
  const results=nodes["#results"];
  assert.equal(results.className,"list");
  assert.equal(results.children.length,1);
  assert.equal(results.children[0].children[1].textContent,"Tectonic Shift");
  tabs[0].onclick();
  assert.equal(nodes["#empty"].hidden,false);
  nodes["#empty button"].onclick();
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(results.children.length,31);
  tabs[2].onclick();
  views[0].onclick();
  assert.equal(results.children.length,65);
  assert.ok(results.children.every(c=>c.children[2].innerHTML.includes("<svg")));
  elements.source.value="mine";
  elements.type.value="equipment";
  form.oninput();
  assert.equal(results.children.length,8);
  assert.equal(location.searchParams.get("source"),"mine");
  assert.equal(location.searchParams.get("status"),"");
  assert.equal(location.pathname,"/expedition_lab/catalog.html");
});
