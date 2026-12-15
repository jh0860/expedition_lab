import test from "node:test";
import assert from "node:assert/strict";
import {createHarvestDialog} from "../src/harvest-dialog.js";
import {createGame,applyAction,legalActions} from "./game-fixture.js";
function harness(){
  const events=new Map(),reopen={hidden:true,focus(){this.focused=true;}},hideButton={};
  const dialog={open:false,showModal(){this.open=true;},close(){this.open=false;events.get("close")?.();},addEventListener(type,fn){events.set(type,fn);}};
  const controller=createHarvestDialog({dialog,reopen,hideButton});
  return {dialog,reopen,hideButton,controller,escape(){let prevented=false;events.get("cancel")({preventDefault(){prevented=true;}});assert.ok(prevented);}};
}
test("pioneer choice opens, Escape hides it, re-render preserves dismissal, and button reopens it without changing the game",()=>{
  let s=createGame();
  const tile=Object.values(s.board.tiles).find(t=>t.type==="forage");
  s.players[0].position=tile.vertices[0];s.turn.movement=3;
  s=applyAction(s,{type:"enter",tile:tile.id});
  const old=structuredClone(s),h=harness();let populated=0;
  const key=JSON.stringify([s.active,s.harvestChoice.tile,s.harvestChoice.cards]);
  h.controller.update(key,()=>populated++);
  assert.equal(h.dialog.open,true);assert.equal(h.reopen.hidden,false);
  h.escape();assert.equal(h.dialog.open,false);assert.equal(h.reopen.hidden,false);assert.ok(h.reopen.focused);
  h.controller.update(key,()=>populated++);
  assert.equal(h.dialog.open,false);assert.equal(populated,1);
  assert.deepEqual(s,old);
  assert.deepEqual(legalActions(s),[{type:"chooseHarvest",index:0},{type:"chooseHarvest",index:1},{type:"chooseHarvest",index:2}]);
  assert.throws(()=>applyAction(s,{type:"end"}),/Illegal action/);
  assert.throws(()=>applyAction(s,{type:"exit",to:tile.vertices[0]}),/Illegal action/);
  h.reopen.onclick();assert.equal(h.dialog.open,true);
  h.hideButton.onclick();assert.equal(h.dialog.open,false);h.reopen.onclick();
  const chosen=s.harvestChoice.cards[0],left=s.harvestChoice.cards[1];
  s=applyAction(s,{type:"chooseHarvest",index:0});
  h.controller.update(null);
  assert.equal(h.dialog.open,false);assert.equal(h.reopen.hidden,true);
  assert.equal(s.players[0].discard.at(-1),chosen);assert.equal(s.resourceDecks.forage.at(-1),left);
  assert.ok(legalActions(s).some(a=>a.type==="end"));
});
test("native dialog dismissal leaves reopen available, and a new choice or game opens automatically",()=>{
  const h=harness();let count=0;
  h.controller.update("first",()=>count++);
  h.dialog.close();assert.equal(h.reopen.hidden,false);
  h.controller.update("first",()=>count++);assert.equal(h.dialog.open,false);
  h.controller.update("second",()=>count++);assert.equal(h.dialog.open,true);
  assert.equal(count,2);
  h.controller.reset();assert.equal(h.reopen.hidden,true);assert.equal(h.dialog.open,false);
  h.controller.update("second",()=>count++);assert.equal(h.dialog.open,true);assert.equal(count,3);
});
