import {guardians,resources} from './content.js';
import {flowerIndex,isFrontier} from './discovery.js';
import {edge,mountainEdges} from './traversal.js';

// Search from the current position and from any legal shortcut destinations.
// Each node remembers only the first action. The next decision starts fresh,
// so a new flower, a card draw or an unexpected wound changes the route.
export function bestRoute(ctx,shortcuts=[]){
  const {s,p,focus,combat,adaptive,mode,urgent,homeScore,resourceScore,canClimb}=ctx;
  const {tiles,vertices}=s.board;
  const occupied=new Set(s.players.filter(o=>o!==p).map(o=>o.position));
  const blocked=v=>occupied.has(v)&&!vertices[v].tiles.some(id=>tiles[id].town);
  const nearRival=new Set();
  for(const at of occupied){
    if(vertices[at])for(const id of vertices[at].tiles)nearRival.add(id);
    else if(tiles[at.slice(2)])nearRival.add(at.slice(2));
  }
  const progress=s.turn.commission;
  const bonus=id=>s.commissions.offers.includes(id)&&!progress.claimed.includes(id)?(mode==='commission'?35:9):0;
  const canContest=mode==='denial'||adaptive;
  const leader=Math.max(...s.players.map(o=>o.bank+o.treasure));
  const frontier=focus==='pathfinder'?20:focus==='ruinsHunter'?13:9;
  const index=flowerIndex(s.board);
  let best;
  function goal(n,value,label){
    if(!value||!n.first||(ctx.closing&&n.at!=='t:'+p.base))return;
    const reachable=n.d<=s.turn.movement;
    const score=value*(mode==='tactical'&&reachable?1.45:1)/(n.d+2+n.penalty);
    if(!best||score>best.score)best={...n,score,label};
  }
  const start={at:p.position,d:0,penalty:0,climbs:0};
  const queue=[start,...shortcuts.map(o=>({...start,...o}))],seen=new Map();
  const limit=urgent?42:18;
  for(let i=0;i<queue.length;i++){
    const n=queue[i],{at,d}=n,t=at.startsWith('t:')?tiles[at.slice(2)]:null,v=vertices[at];
    const key=at+'|'+n.climbs+'|'+Number(!!n.fought),weight=d+n.penalty;
    if((seen.get(key)??Infinity)<=weight)continue;
    seen.set(key,weight);
    if(!v&&!t)continue;
    if(ctx.closing&&t?.id===p.base)return n;
    if(n.first&&v&&isFrontier(s,at)){
      const count=[...index.byVertex.get(at)].filter(id=>!s.revealedFlowers.includes(id)).length;
      goal(n,frontier+5*(count-1)+(progress.flowers+count>=2?bonus('pathfinder'):0),'chart '+count+' new flower(s)');
      continue;
    }
    // A held Camouflage can cover a gap later in the walk. With a
    // promising next hand, the hunter can also stage outside a sealed Ruin.
    if(v&&!urgent&&(ctx.canSlip||ctx.readySoon&&ctx.preferred==='ruinsHunter')){
      for(const id of v.tiles){
        const gate=tiles[id];
        if(!guardians[gate.type])continue;
        for(const to of gate.vertices){
          if(blocked(to)||to===at)continue;
          for(const dest of vertices[to].tiles){
            const type=tiles[dest].type;
            if(!resources[type]||p.visited.includes(dest)||!s.publicDraft[type].length||v.tiles.includes(dest))continue;
            if(ctx.canSlip&&n.first&&d<=s.turn.movement)
              goal({...n,d:d+1,penalty:n.penalty+.75},resourceScore[type],'reach a Camouflage crossing to '+type);
            if(!ctx.canSlip&&ctx.readySoon&&ctx.preferred==='ruinsHunter'&&type==='ruins'&&
               !s.cleared.includes(id)&&!n.fought&&combat(gate.type).odds<1&&d<=4){
              const stage=n.first?n:{...n,first:{type:'end'}};
              goal(stage,33,'Stage at the Ruins for a stronger hand');
            }
          }
        }
      }
    }
    if(n.first&&t){
      if(t.type==='unknown'||t.type==='mountain')continue;
      if(t.id===p.base&&!s.turn.remoteBanking)goal(n,homeScore,'return to the hut for conversion');
      if(resources[t.type]&&!p.visited.includes(t.id)&&s.publicDraft[t.type].length){
        if(ctx.closing)continue;
        const pioneer=!s.harvested.includes(t.id);
        const contested=nearRival.has(t.id)&&canContest;
        const reward=(t.type==='mine'&&pioneer?bonus('royal'):0)+(t.type==='guild'?bonus('relations'):0)
          +(progress.types.length&&!progress.types.includes(t.type)?bonus('master'):0);
        const value=resourceScore[t.type]+(pioneer?4:0)+reward+(contested?(mode==='denial'?28:9):0);
        goal(n,value,(contested?'beat a rival to ':pioneer?'pioneer ':'explore ')+t.type+(reward?' for a commission':''));
      }
      if(guardians[t.type]&&!s.cleared.includes(t.id)){
        if(ctx.closing||n.fought)continue;
        const odds=combat(t.type).odds;
        if(odds<1)continue;
        const value=({forest:7,dark:11,black:36})[t.type]+(focus==='armorer'?6:0)
          +(focus==='ruinsHunter'&&t.type==='black'?20:0)+(progress.victories?bonus('frontier'):0);
        goal(n,value,'clear '+guardians[t.type].name+' with available buffs');
        // Only forecast one fight. Damage matters on the next search.
        n.fought=true;
      }
      if(['training','recruit'].includes(t.type)&&s.owners[t.id]!==s.active){
        const rival=s.owners[t.id]!==undefined,scout=t.type==='recruit',held=scout?p.recruitSite:p.camp;
        const owner=s.players[s.owners[t.id]];
        const blockLeader=owner&&owner.bank+owner.treasure>=Math.max(leader-2,s.config.goal-12);
        if((!held||rival&&(mode==='denial'||adaptive&&blockLeader))&&(!rival||p.treasure>=s.config.takeoverCost)){
          const value=(held?0:scout?28:19)+(rival&&canContest?(mode==='denial'?26:6):0)
            +(scout?0:bonus('military'))+(!held&&!scout&&['armorer','ruinsHunter'].includes(focus)?12:0);
          goal(n,value,(rival?'contest ':'gain ')+(scout?'Scout':'Fighter'));
        }
      }
    }
    if(d>=limit)continue;
    const add=(dest,action,climb=false)=>{
      if(dest===p.position)return;
      queue.push({at:dest,d:d+1,first:n.first||action,climbs:n.climbs+Number(climb),penalty:n.penalty,fought:n.fought});
    };
    for(const to of v?v.neighbors:t.vertices)if(!blocked(to))add(to,{type:v?'move':'exit',to});
    if(!v)continue;
    if(n.climbs<canClimb&&v.tiles.some(id=>tiles[id].type==='mountain')){
      for(const {to} of mountainEdges(s,at))if(!blocked(to))add(to,{type:'move',to,climb:true},true);
    }
    for(const id of v.tiles)if(!['mountain','unknown'].includes(tiles[id].type))add('t:'+id,{type:'enter',tile:id});
  }
  return best;
}

// Bridge costs a physical card and a walk. Prefer the natural route in a tie.
export function bridgeStarts(s,actions,play){
  const at=s.players[s.active].position,starts=[];
  for(const a of actions){
    const ends=edge(s,a);
    if(!ends.includes(at))continue;
    const to=ends.find(v=>v!==at);
    if(s.players.some(o=>o.position===to))continue;
    starts.push({at:to,d:1,first:play||a,penalty:.5});
  }
  return starts;
}
