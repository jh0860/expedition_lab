import {flowerIndex,siteNames} from "./discovery.js";

// Roll once per seat, then re-roll tied groups for an unambiguous priority order.
export function startSetup(state,random) {
  const rolls=state.players.map(()=>[]);
  function rank(seats){
    if(seats.length<=1)return seats;
    const byValue=new Map();
    for(const seat of seats){
      const value=1+Math.floor(random(state)*6);
      rolls[seat].push(value);
      if(!byValue.has(value))byValue.set(value,[]);
      byValue.get(value).push(seat);
    }
    return [...byValue.keys()].sort((a,b)=>b-a).flatMap(value=>rank(byValue.get(value)));
  }
  const ranking=rank(state.players.map((_,i)=>i));
  state.setup={phase:"priority",rolls,ranking,placementOrder:[],placed:[],revealed:[]};
  state.active=ranking[0];
  state.log.push("Setup · Dice priority: "+ranking.map(i=>`P${i+1} (${rolls[i].join(" → ")})`).join(", "));
}
export function setupActions(state){
  const setup=state.setup;
  if(setup.phase==="priority")return [{type:"choosePlacement",order:"first"},{type:"choosePlacement",order:"last"}];
  if(setup.phase==="reveal")return flowerIndex(state.board).flowers.filter(f=>!state.revealedFlowers.includes(f.id)).map(f=>({type:"revealSetupFlower",tile:f.id}));
  const taken=new Set(state.players.map(p=>p.base));
  return Object.values(state.board.tiles).filter(t=>t.type==="town"&&!taken.has(t.id)).map(t=>({type:"chooseHut",tile:t.id}));
}
// The SVG/table geometry has positive Y down, so increasing polar angle
// follows the clockwise direction around the central marketplace.
export function clockwiseHutOrder(state,firstSeat){
  const center=Object.values(state.board.tiles).find(t=>t.type==="market");
  const angle=seat=>{
    const hut=state.board.tiles[state.players[seat].base];
    return Math.atan2(hut.y-center.y,hut.x-center.x);
  };
  const clockwise=state.players.map((_,i)=>i).sort((a,b)=>angle(a)-angle(b));
  const first=clockwise.indexOf(firstSeat);
  return [...clockwise.slice(first),...clockwise.slice(0,first)];
}
export function applySetup(state,action){
  const setup=state.setup,p=state.players[state.active];
  if(action.type==="choosePlacement"){
    const ranking=setup.ranking;
    setup.placementOrder=action.order==="first"?[...ranking]:[...ranking.slice(1),ranking[0]];
    state.log.push(`Setup · P${state.active+1} chose to place ${action.order}.`);
    state.active=setup.placementOrder[0];
    setup.phase=state.config.fog?"reveal":"hut";
  } else if(action.type==="revealSetupFlower"){
    state.revealedFlowers.push(action.tile);setup.revealed.push(action.tile);
    state.log.push(`Setup · P${state.active+1} revealed ${siteNames[state.board.tiles[action.tile].type]}.`);
    if(setup.revealed.length===2)setup.phase="hut";
  } else {
    p.base=action.tile;p.position=`t:${action.tile}`;
    setup.placed.push(state.active);
    state.log.push(`Setup · P${state.active+1} selected hut ${action.tile}.`);
    if(setup.placed.length===state.players.length){
      state.turnOrder=clockwiseHutOrder(state,state.active);
      state.active=state.turnOrder[0];
      state.log.push(`Round 1 · Turn order: ${state.turnOrder.map(i=>`P${i+1}`).join(" → ")}.`);
      delete state.setup;
      return true;
    }
    state.active=setup.placementOrder[setup.placed.length];
  }
  return false;
}
// Bots see the same public information. Prefer first turn; scout two near,
// opposite-ish flowers and pick a hut near visible, accessible resource sites.
export function chooseSetupBot(state,actions){
  if(state.setup.phase==="priority")return actions.find(a=>a.order==="last");
  if(state.setup.phase==="reveal"){
    const first=state.board.tiles[state.setup.revealed[0]];
    return [...actions].sort((a,b)=>{
      const score=action=>{const t=state.board.tiles[action.tile];return Math.hypot(t.x,t.y)+(first?Math.abs(t.x+first.x)+Math.abs(t.y+first.y):0);};
      return score(a)-score(b);
    })[0];
  }
  const visible=flowerIndex(state.board).flowers.filter(f=>state.revealedFlowers.includes(f.id))
    .flatMap(f=>f.tiles.map(id=>state.board.tiles[id]))
    .filter(t=>["forage","recruit","training"].includes(t.type));
  return [...actions].sort((a,b)=>{
    const score=action=>{const t=state.board.tiles[action.tile];return visible.length?Math.min(...visible.map(f=>Math.hypot(f.x-t.x,f.y-t.y))):0;};
    return score(a)-score(b);
  })[0];
}
