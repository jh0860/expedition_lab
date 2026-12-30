import test from "node:test";
import assert from "node:assert/strict";
import {createGame,legalActions} from "./game-fixture.js";
import {marketAccess} from "../src/market-panel.js";

test("market display distinguishes distance, insufficient treasure, and a legal purchase",()=>{
  const state=createGame();
  assert.equal(marketAccess(state,legalActions(state)),"Visit a market to buy");
  const market=Object.values(state.board.tiles).find(t=>t.type === "market");
  state.players[0].position=market.vertices[0];
  state.players[0].treasure=0;
  assert.equal(marketAccess(state,legalActions(state)),"In reach · need more treasure");
  state.players[0].treasure=20;
  assert.equal(marketAccess(state,legalActions(state)),"Market in reach · buy available");
  state.market.offers=[null,null];
  assert.equal(marketAccess(state,legalActions(state)),"Restocks at turn end");
});

test("being on a marketplace tile or in combat never advertises a purchase",()=>{
  const state=createGame();
  const market=Object.values(state.board.tiles).find(t=>t.type === "market");
  state.players[0].position=`t:${market.id}`;
  state.players[0].treasure=20;
  assert.equal(marketAccess(state,legalActions(state)),"Visit a market to buy");
  state.encounter={};
  assert.equal(marketAccess(state,legalActions(state)),"Resolve combat first");
  state.winner=0;
  assert.equal(marketAccess(state,legalActions(state)),"Expedition complete");
});

test("two different prices show the correct shortfall and empty slots reflect stock",async t=>{
  const {renderMarket}=await import("../src/market-panel.js");
  class Element {
    dataset={};children=[];classList={add(){}};
    append(...children){this.children.push(...children);}
    replaceChildren(){this.children=[];}
    setAttribute(){}
  }
  globalThis.document={createElement:()=>new Element(),createDocumentFragment:()=>new Element()};
  t.after(()=>delete globalThis.document);
  const s=createGame(),root=new Element();
  s.players[0].position=Object.values(s.board.tiles).find(t=>t.type==="market").vertices[0];
  s.players[0].treasure=3;
  s.market.offers=["journey","timeLord"];
  renderMarket(root,s,legalActions(s),()=>{});
  const [cheap,expensive]=root.children.map(el=>el.children.at(-1));
  assert.equal(cheap.textContent,"Buy · 3 treasure");assert.equal(cheap.disabled,false);
  assert.equal(expensive.textContent,"Buy · 7 treasure");assert.equal(expensive.disabled,true);
  assert.equal(expensive.title,"Need 4 more carried treasure");
  s.market.offers=[null,null];s.market.deck=["banker"];
  renderMarket(root,s,legalActions(s),()=>{});
  assert.deepEqual(root.children.map(el=>el.textContent),["Restocking at turn end","Sold out"]);
  s.market.deck=[];
  assert.equal(marketAccess(s,legalActions(s)),"Sold out");
});
