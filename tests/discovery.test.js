import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyAction,legalActions,loadGame,chooseBot} from '../src/game.js';
import {flowerIndex,isRevealed,isFrontier,initializeDiscovery,revealAtVertex} from '../src/discovery.js';
import {effectMessages} from '../src/turn-feedback.js';
import {travelDescription} from '../src/action-menu.js';
function reachBoundary(s){
 const start=s.players[s.active].base,tile=s.board.tiles[start];
 const queue=tile.vertices.map(to=>({to,path:[{type:'exit',to}]})),seen=new Set();
 while(queue.length){const n=queue.shift();if(seen.has(n.to))continue;seen.add(n.to);
  if(isFrontier(s,n.to))return n.path;
  for(const to of s.board.vertices[n.to].neighbors)queue.push({to,path:[...n.path,{type:'move',to}]});
 }
 throw Error('No discovery boundary');
}
for(const radius of [1,2,3])test(`only the encampment flower starts revealed on radius ${radius}`,()=>{
 const s=createGame({radius});assert.equal(s.config.fog,true);assert.equal(s.revealedFlowers.length,1);
 const visible=Object.values(s.board.tiles).filter(t=>isRevealed(s,t.id));assert.equal(visible.length,7);assert.ok(visible.every(t=>t.town));
 assert.equal(flowerIndex(s.board).flowers.length,[7,19,37][radius-1]);
 for(const p of s.players)assert.ok(isRevealed(s,p.base));
});
test('arrival reveals all touching flowers for everyone with no extra Energy or resource rewards',()=>{
 let s=createGame();s.turn.movement=20;const path=reachBoundary(s);
 for(const a of path.slice(0,-1))s=applyAction(s,a);
 const before=s,last=path.at(-1),expected=[...flowerIndex(s.board).byVertex.get(last.to)];
 s=applyAction(s,last);assert.equal(s.turn.movement,before.turn.movement-1);
 for(const id of expected)assert.ok(s.revealedFlowers.includes(id));
 assert.ok(expected.length>1);assert.ok(s.revealedFlowers.length>1);
 assert.deepEqual(s.players.map(p=>p.visited),before.players.map(p=>p.visited));assert.deepEqual(s.resourceTaken,before.resourceTaken);
 assert.ok(effectMessages(before,s,last).lines.some(x=>x.includes('discovered')));
 const revealed=[...s.revealedFlowers];s=applyAction(s,{type:'end'});assert.deepEqual(s.revealedFlowers,revealed);
 assert.deepEqual(loadGame({version:16,state:s}),s);
});
test('entering a hidden tile and seizing a hidden site are illegal; reveal is distinct from harvest',()=>{
 const s=createGame(),hidden=Object.values(s.board.tiles).find(t=>t.type==='guild');
 assert.equal(isRevealed(s,hidden.id),false);s.players[0].hand=['arcanePassage','seizeControl'];
 assert.ok(!legalActions(s).some(a=>a.type==='play')); // No outside sites revealed yet.
 assert.throws(()=>applyAction(s,{type:'enter',tile:hidden.id}));
 revealAtVertex(s,hidden.vertices[0]);assert.ok(isRevealed(s,hidden.id));
 assert.ok(!legalActions(s).some(a=>a.type==='play'&&a.index===0));
 assert.ok(s.players.every(p=>!p.visited.includes(hidden.id)));
});
test('map movement descriptions never name a hidden center',()=>{
 const s=createGame(),hidden=Object.values(s.board.tiles).find(t=>!isRevealed(s,t.id));
 assert.equal(travelDescription(s,{type:'enter',tile:hidden.id}),'Enter Uncharted land');
});
test('legacy saves preserve their fully charted board; malformed new discovery is rejected',()=>{
 const old=createGame({fog:false});delete old.config.fog;delete old.revealedFlowers;
 const migrated=loadGame({version:15,state:old});assert.equal(migrated.config.fog,false);assert.equal(migrated.revealedFlowers.length,19);
 assert.deepEqual(loadGame({version:16,state:migrated}),migrated);
 const fresh=createGame(),bad=structuredClone(fresh);bad.revealedFlowers.push('invalid');assert.throws(()=>loadGame({version:16,state:bad}),/revealed flowers/);
 const missing=structuredClone(fresh);delete missing.revealedFlowers;assert.throws(()=>loadGame({version:16,state:missing}),/discovery state/);
});
test('hidden terrain and types do not affect specialist routing before discovery',()=>{
 for(const bot of ['forager','guildFarmer','mineFarmer','opportunist','basic']){
  const s=createGame({bots:[bot,'builder']});s.players[0].hand=[];s.players[0].deck=Array(6).fill('wander');s.turn.movement=3;
  const changed=structuredClone(s);
  for(const t of Object.values(changed.board.tiles))if(!isRevealed(changed,t.id))t.type=['forage','guild','mine','training','recruit'].includes(t.type)?'guild':'mountain';
  for(const v of Object.values(changed.board.vertices))if(v.tiles.every(id=>!isRevealed(changed,id)))v.neighbors=[];
  // Keep flower inventory geometry index fixed: hidden site kinds remain valid centers.
  assert.deepEqual(chooseBot(changed),chooseBot(s),bot);
  assert.ok(['exit','move'].includes(chooseBot(s).type),bot);
 }
});
test('each specialist can autonomously reach a discovery boundary through legal actions',()=>{
 for(const bot of ['forager','guildFarmer','mineFarmer','opportunist','basic']){
  let s=createGame({bots:[bot,'builder']});let n=0;
  while(s.revealedFlowers.length===1 && n++<100){const a=chooseBot(s);s=applyAction(s,a);}
  assert.ok(s.revealedFlowers.length>1,`${bot} should discover wilderness`);
 }
});
test('shared vertices reveal several flowers exactly once',()=>{
 const s=createGame(),[v,flowers]=[...flowerIndex(s.board).byVertex].find(([,ids])=>ids.size>=3);
 const before=s.revealedFlowers.length,add=revealAtVertex(s,v);assert.ok(add.length>=2);assert.equal(s.revealedFlowers.length,before+add.length);
 assert.deepEqual(revealAtVertex(s,v),[]);
});
test('shuffling preserves site counts and the full map outer Mine ring',()=>{
 for(const radius of [2,3])for(const seed of [1,2,42]){
  const s=createGame({radius,seed}),centers=flowerIndex(s.board).flowers.map(f=>s.board.tiles[f.id]);
  const counts=centers.reduce((n,t)=>(n[t.type]=(n[t.type]||0)+1,n),{});
  assert.deepEqual(counts,radius===2?{market:1,dark:7,ruins:1,guild:3,training:2,recruit:2,mine:3}:{market:1,dark:6,guild:3,training:3,recruit:3,mine:21});
  if(radius===3)for(const t of centers){
   const q=(-3*t.q-2*t.r)/7,r=(t.q+3*t.r)/7;
   if(Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))===3)assert.equal(t.type,'mine');
  }
 }
 const positions=seed=>{const s=createGame({seed});return flowerIndex(s.board).flowers.map(f=>s.board.tiles[f.id].type);};
 assert.notDeepEqual(positions(1),positions(2));
});
test('first-clear Energy refund remains once-only; followers pay two Energy without fighting',()=>{
 let s=createGame({fog:false});const tile=Object.values(s.board.tiles).find(t=>t.type==='forest');
 s.players[0].position=tile.vertices[0];s.players[0].hand=[];s.turn.movement=2;s.turn.power=10;s.turn.health=10;s.turn.speed=10;
 s=applyAction(s,{type:'enter',tile:tile.id});s=applyAction(s,{type:'resolveCombat'});s=applyAction(s,{type:'exit',to:tile.vertices[3]});
 assert.equal(s.turn.movement,1);assert.equal(s.players[0].treasure,2);
 s=applyAction(s,{type:'end'});s.players[0].position=`t:${s.players[0].base}`;s.players[1].position=tile.vertices[0];s.players[1].hand=[];s.turn.movement=2;
 s=applyAction(s,{type:'enter',tile:tile.id});assert.equal(s.encounter,null);
 s=applyAction(s,{type:'exit',to:tile.vertices[3]});assert.equal(s.turn.movement,0);assert.equal(s.players[1].treasure,0);
});
