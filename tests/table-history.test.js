import {test} from "node:test";
import assert from "node:assert/strict";
import {createGame,applyAction,loadGame,legalActions} from "../src/game.js";
import {applyTableAction,currentEvents,totals} from "../src/table-history.js";
import {projectGame} from "../backend/rooms.js";
import {renderActivity,renderJournal} from "../src/turn-strip.js";

const play={type:"play",index:0};
const end={type:"end"};
test("observer sees every public play, actual capped gains and conversions, including consumed cards",()=>{
  let game=createGame({seed:1}); // No Supply commission
  game.players[0].hand=["wander","strike","trinket","relic"];
  game.players[0].treasure=18;
  for(let i=0;i<3;i++)game=applyTableAction(game,play);
  const view=projectGame(game,1);
  assert.deepEqual(view.players[0].hand,[null]);
  assert.deepEqual(currentEvents(view).map(e=>e.card),["wander","strike","trinket"]);
  assert.deepEqual(currentEvents(view).map(e=>e.changes),[["+1 Energy"],["+1 Power","+1 Health"],["+2 Treasure"]]);
  assert.equal(totals(view).treasure,20);
  assert.ok(!JSON.stringify(view.tableHistory).includes("relic"));
  game=applyTableAction(game,{type:"deposit",zone:"discard",index:0});
  assert.deepEqual(currentEvents(game).at(-1).changes,["-1 Energy","+1 Standing"]);
  assert.equal(currentEvents(game)[0].card,"wander");
  game=applyTableAction(game,{type:"bank"});
  assert.deepEqual(currentEvents(game).at(-1).changes,["-20 Treasure","+20 Standing"]);
});

test("draw counts are public but the drawn cards, hand choices and random state stay private",()=>{
  let game=createGame();
  game.players[0].hand=["sereneFocus","toss"];
  game.players[0].deck=["trinket","relic"];
  game=applyTableAction(game,play);
  game=applyTableAction(game,play);
  const view=projectGame(game,1);
  assert.deepEqual(currentEvents(view)[0].changes,["Drew 2"]);
  assert.equal(view.handChoice,null);
  assert.doesNotMatch(JSON.stringify(view.tableHistory),/trinket|relic|rng|index/i);
  game=applyTableAction(game,{type:"choosePlayedCard",index:1});
  assert.deepEqual(currentEvents(game).filter(e=>e.card).map(e=>e.card),["sereneFocus","toss"]);
});

test("an extra turn has a separate record even for the same player in the same round",()=>{
  let s=createGame();
  s.players[0].hand=["timeLord"];
  s=applyTableAction(applyTableAction(s,play),end);
  assert.equal(s.active,0);
  assert.deepEqual(currentEvents(s),[]);
  s=applyTableAction(s,play);
  assert.equal(s.tableHistory.length,2);
  assert.equal(s.tableHistory[0].closed,true);
  assert.equal(s.tableHistory[1].round,s.tableHistory[0].round);
  assert.equal(currentEvents(s).length,1);
  for(let i=0;i<10;i++)s=applyTableAction(s,end);
  assert.equal(s.tableHistory.length,6);
});

test("older room snapshots and saves work, journal updates do not affect rules or RNG",()=>{
  const game=createGame();
  const action=legalActions(game).find(a=>a.type==="play");
  const old=applyAction(game,action);
  assert.equal(currentEvents(projectGame(old,1))[0].card,game.players[0].hand[action.index]);
  const recorded=applyTableAction(old,end);
  const {tableHistory,...rest}=recorded;
  assert.deepEqual(rest,applyAction(old,end));
  assert.equal(tableHistory[0].events.length,2);
  assert.deepEqual(loadGame({version:18,state:recorded}).tableHistory,tableHistory);
  assert.equal(loadGame({version:18,state:{...recorded,tableHistory:[null]}}).tableHistory,undefined);
});

test("an observer's turn strip shows public stats, recent card, recap and ordered history",t=>{
  const prev=global.document,nodes={};
  const element=()=>({style:{setProperty(){}},children:[],append(...els){this.children.push(...els);},replaceChildren(...els){this.children=els;}});
  global.document={getElementById:id=>nodes[id]??=element(),createElement:element};
  t.after(()=>global.document=prev);
  const colors=["gold","blue"];
  let s=createGame();
  s.players[0].hand=["wander","strike","barter"];
  for(let i=0;i<3;i++)s=applyTableAction(s,play);
  renderActivity(projectGame(s,1),colors);
  assert.match(nodes["turn-latest"].textContent,/Played Barter.*\+1 Treasure/);
  assert.equal(nodes["turn-values"].children[0].textContent,"P1");
  assert.equal(nodes["turn-values"].children.length,7);
  s=applyTableAction(s,end);
  renderActivity(projectGame(s,1),colors);
  assert.equal(nodes["turn-latest"].textContent,"P1 played Wander, Strike, Barter");
  renderJournal(projectGame(s,1),colors);
  assert.equal(nodes["history-list"].children.length,2);
  assert.equal(nodes["history-list"].children[1].children[1].children.length,4);
});
