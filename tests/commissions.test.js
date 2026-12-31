import test from "node:test";
import assert from "node:assert/strict";
import {createGame,createSimulationGame,loadGame,applyAction,legalActions} from "../src/game.js";
import {applyTableAction} from "../src/table-history.js";
import {treasureTransactions} from "../src/treasure-feedback.js";
import {acquiredCards} from "../src/acquisition-feedback.js";
import {commissions,newProgress} from "../src/commissions.js";
import {flowerIndex} from "../src/discovery.js";
import {resourceRow} from "../src/resource-display.js";
import {actionsFor,projectGame} from "../backend/rooms.js";
import {renderPublicTable} from "../src/public-table.js";

function game(a,b,fog=false) {
  const s=createGame({fog}),offers=[a,b];
  s.commissions={offers,deck:Object.keys(commissions).filter(id=>!offers.includes(id)),discard:[]};
  return s;
}
const tiles=(s,type)=>Object.values(s.board.tiles).filter(t=>t.type===type);
function arrive(s,type,i=0) {
  const tile=tiles(s,type)[i];
  s.players[s.active].position=tile.vertices[0];
  s.turn.movement=1;
  return applyAction(s,{type:"enter",tile:tile.id});
}
const choose={type:"chooseHarvest",index:0},end={type:"end"};
test("a resource choice can fulfill two commissions and win, only after the reward is chosen",()=>{
  let s=game("master","relations");
  s.players[0].bank=46;
  s=applyAction(arrive(s,"forage"),choose);
  s=arrive(s,"guild");
  assert.equal(s.winner,null);
  assert.equal(s.players[0].bank,46);
  const next=applyTableAction(s,choose);
  assert.deepEqual(next.turn.commission.claimed,["master","relations"]);
  assert.equal(next.players[0].bank,51);
  assert.equal(next.winner,0);
  assert.equal(acquiredCards(s,next,choose)[0].awards.length,2);
  assert.match(next.tableHistory.at(-1).events.at(-1).label,/Establish Relations/);
  assert.equal(legalActions(next).length,0);
});
test("Mine choices grant Royal Expedition to the pioneer only",()=>{
  let s=game("royal","frontier");
  const original=resourceRow(s,"mine");
  s=arrive(s,"mine");
  assert.deepEqual(s.harvestChoice.cards.slice(0,2),original);
  assert.equal(s.players[0].bank,0);
  s=applyAction(s,{type:"chooseHarvest",index:0});
  assert.equal(s.resourceDecks.mine.length,20);
  assert.equal(s.players[0].bank,3);
  assert.deepEqual(s.commissions.offers,["royal","frontier"]);
  s=arrive(s,"mine",1);
  s=applyAction(s,{type:"chooseHarvest",index:0});
  assert.equal(s.players[0].bank,3);
  s=loadGame({version:19,state:s});
  assert.deepEqual(s.turn.commission.claimed,["royal"]);
  s=applyAction(s,end);
  assert.ok(!s.commissions.offers.includes("royal"));
  assert.ok(s.commissions.offers.includes("frontier"));
  assert.deepEqual(s.turn.commission,newProgress());
  s=game("royal","frontier");
  const id=tiles(s,"mine")[0].id;
  s.players[1].visited.push(id);s.harvested.push(id);
  s=arrive(s,"mine");
  s=applyAction(s,{type:"chooseHarvest",index:0});
  assert.equal(s.players[0].bank,0);
});
test("Supply counts a single hut treasure conversion only, including the exact threshold",()=>{
  for(const [amount,home,bonus] of [[9,true,0],[10,true,2],[14,false,0]]) {
    const s=game("supply","master");
    s.players[0].treasure=amount;
    if(!home){s.turn.remoteBanking=true;s.players[0].position=s.players[1].position;}
    const action={type:"bank"},next=applyAction(s,action);
    assert.equal(next.players[0].bank,amount+bonus);
    const receipt=treasureTransactions(s,next,action)[0];
    assert.equal(receipt.amount,amount+bonus);
    if(bonus)assert.equal(receipt.converted,amount);
  }
});
test("Military Presence counts a takeover or Seize Control, never a Scout",()=>{
  const s=game("military","master");
  const id=tiles(s,"training")[0].id;
  s.players[0].position="t:"+id;
  s.players[0].hand=["seizeControl"];
  s.players[1].camp=id;s.owners[id]=1;s.players[0].treasure=3;
  const paid=applyAction(s,{type:"claim"});
  assert.equal(paid.players[0].bank,1);
  assert.equal(paid.players[0].treasure,0);
  assert.deepEqual(treasureTransactions(s,paid,{type:"claim"}).map(e=>e.kind),["commission","spend"]);
  for(const a of legalActions(s).filter(a=>a.type==="play"))
    assert.equal(applyAction(s,a).players[0].bank,a.troop?0:1);
});
test("any two guardian victories count in one turn, with loot and Standing reported separately",()=>{
  let s=game("frontier","relations");
  s.turn.power=s.turn.health=20;
  s=applyAction(arrive(s,"forest"),{type:"resolveCombat"});
  assert.equal(s.players[0].bank,0);
  s=arrive(s,"dark");
  const win={type:"resolveCombat"},after=applyAction(s,win);
  assert.equal(after.players[0].bank,2);
  assert.deepEqual(treasureTransactions(s,after,win).map(e=>e.kind),["commission","gain"]);
  const defeat=structuredClone(s);defeat.turn.health=defeat.turn.power=0;
  const next=applyAction(defeat,win);
  assert.equal(next.active,1);assert.deepEqual(next.turn.commission,newProgress());
});
test("Pathfinder ignores setup, counts new flowers and resets on extra turns",()=>{
  const setup=createSimulationGame();
  assert.equal(setup.revealedFlowers.length,3);
  assert.deepEqual(setup.turn.commission,newProgress());
  let s=game("pathfinder","supply",true);
  const [to]=[...flowerIndex(s.board).byVertex].find(([,ids])=>ids.size===3 && ids.has(s.revealedFlowers[0]));
  const tile=s.board.vertices[to].tiles.find(id=>s.board.tiles[id].town);
  s.players[0].position="t:"+tile;s.turn.movement=1;s.players[0].extraTurns=1;
  s=applyAction(s,{type:"exit",to});
  assert.equal(s.turn.commission.flowers,2);
  assert.equal(s.players[0].bank,2);
  s=applyAction(s,end);
  assert.equal(s.active,0);
  assert.deepEqual(s.turn.commission,newProgress());
});
test("expired objectives leave the display and reshuffling never duplicates an offer",()=>{
  let s=game("pathfinder","royal");
  s.harvested=tiles(s,"mine").map(t=>t.id);
  for(let i=0;i<25;i++) {
    s.turn.commission.claimed=[...s.commissions.offers];
    s=applyAction(s,end);
    assert.equal(new Set(s.commissions.offers).size,2);
    assert.ok(s.commissions.offers.every(id=>id!=="royal"&&id!=="pathfinder"));
    assert.deepEqual(loadGame({version:19,state:s}).commissions,s.commissions);
  }
  s.commissions.offers.fill("relations");
  assert.throws(()=>loadGame({version:19,state:s}),/Commissions/);
});
test("older saves preserve an outstanding two-card pioneer choice and start fresh Commissions",()=>{
  let s=arrive(game("royal","master"),"guild");
  delete s.commissions;delete s.turn.commission;delete s.harvestChoice.pioneer;
  s.resourceDecks.guild.push(s.harvestChoice.cards.pop());
  const loaded=loadGame({version:18,state:s});
  assert.deepEqual(loaded.harvestChoice.cards,s.harvestChoice.cards);
  assert.equal(loaded.commissions.offers.length,2);
  assert.equal(applyAction(loaded,choose).players[0].discard.length,1);
});
test("both seats see the live row, including the third public card, while reserve draws stay hidden",()=>{
  let s=game("royal","relations");
  for(const length of [2,3,2]) {
    for(const seat of [0,1]) {
      const view=projectGame(s,seat);
      assert.deepEqual(view.commissions.offers,s.commissions.offers);
      assert.ok(!("deck" in view.commissions));
      assert.ok(view.resourceDecks.guild.every(x=>x===null));
      assert.deepEqual(resourceRow(view,"guild"),resourceRow(s,"guild"));
      assert.equal(resourceRow(view,"guild").length,length);
      assert.equal(actionsFor(s,seat).filter(a=>a.type==="chooseHarvest").length,seat===0&&length===3?3:0);
    }
    if(length===3)s=applyAction(s,choose);
    else if(!s.harvested.length)s=arrive(s,"guild");
  }
});
test("the public board renders all eight cards, live progress and the correct reserve totals for either seat",t=>{
  class Element {
    dataset={}; children=[];
    append(...nodes){this.children.push(...nodes);}
    replaceChildren(...nodes){this.children=nodes;}
    setAttribute(){}
  }
  const elements={};
  globalThis.document={createElement:()=>new Element(),createDocumentFragment:()=>new Element(),getElementById:id=>elements[id]??=new Element()};
  t.after(()=>delete globalThis.document);
  const s=game("master","relations");
  renderPublicTable(s);
  assert.equal(elements.orders.children.length,2);
  assert.deepEqual(elements["resource-piles"].children.map(g=>g.children[1].children.length),[2,2,2,2]);
  const next=arrive(s,"guild");
  for(const seat of [0,1]){
    renderPublicTable(projectGame(next,seat));
    const guild=elements["resource-piles"].children[1];
    assert.equal(guild.children[0].children[0].textContent,"30 left");
    assert.equal(guild.children[1].children.length,3);
  }
  renderPublicTable(applyAction(next,choose));
  assert.match(elements.orders.children[0].children[2].textContent,/1\/2/);
  assert.match(elements.orders.children[1].className,/fulfilled/);
});
