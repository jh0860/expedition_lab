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
