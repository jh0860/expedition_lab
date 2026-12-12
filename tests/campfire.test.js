import test from "node:test";
import assert from "node:assert/strict";
import {applyAction, createGame, legalActions, loadGame} from "../src/game.js";

test("a Campfire destroys one card for one Energy, once per site for each player", () => {
  let state = createGame({fog: false});
  const sites = Object.values(state.board.tiles).filter(tile => tile.type === "campfire");
  assert.equal(sites.length, 8);
  const site = sites[0];
  const player = state.players[0];
  player.position = `t:${site.id}`;
  player.hand = ["barter"];
  player.discard = ["wander"];
  state.turn.playedCards = ["wander"];
  const burn = {type: "campfireDestroy", zone: "discard", index: 0};
  assert.throws(() => applyAction(state, burn), /Illegal action/);
  state.turn.movement = 2;
  assert.ok(legalActions(state).some(action => action.type === burn.type && action.zone === "hand"));
  assert.throws(() => applyAction(state, {...burn, zone: "deck"}), /Illegal action/);
  state = applyAction(state, burn);
  assert.deepEqual(state.destroyed, ["wander"]);
  assert.equal(state.turn.movement, 1);
  assert.equal(state.players[0].bank, 0);
  assert.deepEqual(state.turn.playedCards, []);
  state = loadGame({version: 17, state});
  assert.throws(() => applyAction(state, burn), /Illegal action/);
  state.players[0].position = `t:${sites[1].id}`;
  assert.ok(legalActions(state).some(action => action.type === burn.type));
  state.active = 1;
  state.players[1].position = `t:${site.id}`;
  assert.ok(legalActions(state).some(action => action.type === burn.type));
});

test("legacy expansion saves load without Campfire history", () => {
  const state = createGame({radius: 3});
  for (const player of state.players) delete player.campfiresUsed;
  const restored = loadGame({version: 16, state});
  assert.equal(Object.keys(restored.board.tiles).length, 259);
  assert.deepEqual(restored.players[0].campfiresUsed, []);
});

test("four Foraging flowers use each Campfire mirror layout after rotation", () => {
  const directions = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  for (const seed of [1, 2, 42]) {
    const {board} = createGame({seed});
    const mirrored = [0, 0];
    for (const center of Object.values(board.tiles).filter(tile => tile.type === "forage")) {
      const ring = directions.map(([q,r]) => board.tiles[`${center.q+q},${center.r+r}`].type);
      assert.deepEqual([...ring].sort(), ["campfire", "forest", "forest", "grassland", "grassland", "grassland"]);
      const forests=ring.map((type,i)=>type==="forest"?i:-1).filter(i=>i!==-1);
      assert.equal((forests[0]+3)%6,forests[1]);
      const fire=ring.indexOf("campfire");
      assert.ok([ring[(fire+1)%6],ring[(fire+5)%6]].includes("forest"));
      // The two forests are opposite, so mirroring is measured modulo 3.
      const rotation=forests[0];
      const mirror=(fire-rotation+6)%3===1;
      mirrored[Number(mirror)]++;
    }
    assert.deepEqual(mirrored, [4, 4]);
  }
});
