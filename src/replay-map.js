import {edge} from "./traversal.js";
import {tileColors,tileIconUrl} from './tile-art.js';
import {flowerIndex,isRevealed} from './discovery.js';
import {colors} from './lab-model.js';
import {blockingTerrain} from './board.js';

const xy=p=>p.x+','+p.y;
const pos=(s,p)=>p?.startsWith('t:')?s.board.tiles[p.slice(2)]:s.board.vertices[p];
const dot=(p,r,color,stroke='#090a08')=>`<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${color}" stroke="${stroke}" stroke-width=".075"/>`;
const text=(p,size,label,color)=>`<text x="${p.x}" y="${p.y+size*.34}" fill="${color}" text-anchor="middle" font-size="${size}" font-weight="bold">${label}</text>`;
let lastBoard,lastKey,baseMap;
const rendered=new WeakMap();
export function mapMarkup(state,before,actor,all,icon=tileIconUrl,target){
  const {board}=state,tiles=Object.values(board.tiles);
  const key=JSON.stringify([all,state.revealedFlowers,state.cleared,state.owners,state.players.map(p=>[p.base,p.visited])]);
  if(lastBoard!==board||key!==lastKey){
    const points=t=>t.vertices.map(id=>xy(board.vertices[id])).join(' ');
    const visible=t=>all||isRevealed(state,t.id);
    const under=[],edges=[],markers=[],icons=new Map();
    for(const t of tiles){
      const shown=visible(t),cleared=state.cleared.includes(t.id);
      under.push(`<polygon points="${points(t)}" fill="${shown?tileColors[t.type]:'#302e27'}" stroke="#51402c" stroke-width=".05"/>`);
      if(!shown)continue;
      const owner=state.owners[t.id],home=state.players.findIndex(p=>p.base===t.id);
      if(!icons.has(t.type))icons.set(t.type,`<image id="tile-${t.type}" href="${icon(t.type)}" width="1.74" height="1.74"/>`);
      under.push(`<g opacity="${cleared?.3:1}"><title>${t.type} ${t.id}${cleared?' · cleared':''}</title><use href="#tile-${t.type}" x="${t.x-.87}" y="${t.y-.87}"/></g>`);
      if(cleared)markers.push(text(t,.5,'✓','#e6e4c4'));
      if(home>=0||owner!==undefined){
        const i=home>=0?home:owner;
        markers.push(`<polygon points="${points(t)}" fill="none" stroke="${colors[i]}" stroke-width=".125"/>`);
      }
      state.players.forEach((p,i)=>{
        if(p.visited.includes(t.id))markers.push(dot({x:t.x-.36+i*.24,y:t.y+.47},.11,colors[i]));
      });
      if(!blockingTerrain.has(t.type))continue;
      t.vertices.forEach((id,i)=>{
        const a=board.vertices[id],b=board.vertices[t.vertices[(i+1)%6]];
        if(a.tiles.some(k=>k!==t.id&&k<t.id&&b.tiles.includes(k)&&visible(board.tiles[k])&&blockingTerrain.has(board.tiles[k].type)))
          edges.push(`<polyline points="${xy(a)} ${xy(b)}" stroke="#b7b6af" stroke-width=".045"/>`);
      });
    }
    for(const f of flowerIndex(board).flowers){
      under.push(`<polygon points="${points(f)}" fill="none" stroke="#080705" stroke-width=".105"/>`);
      if(!visible(board.tiles[f.id]))under.push(text(board.tiles[f.id],1.1,'?','#948461'));
    }
    const xs=tiles.map(t=>t.x),ys=tiles.map(t=>t.y);
    const x=Math.min(...xs)-1.2,y=Math.min(...ys)-1.2;
    baseMap=`<svg viewBox="${x} ${y} ${Math.max(...xs)-x+1.2} ${Math.max(...ys)-y+1.2}" role="img" aria-label="Expedition board"><defs>${[...icons.values()].join('')}</defs>${under.join('')}${markers.join('')}${edges.join('')}`;
    lastBoard=board;lastKey=key;
  }
  const overlay=[];
  for(const marker of state.bridges||[]){
    const [a,b]=edge(state,marker);
    overlay.push(`<polyline points="${xy(board.vertices[a])} ${xy(board.vertices[b])}" stroke="#f6c762" stroke-width=".16"/>`);
  }
  const a=pos(before,before.players[actor].position),b=pos(state,state.players[actor].position);
  if(a&&b&&a!==b)overlay.push(`<polyline points="${xy(a)} ${xy(b)}" stroke="${colors[actor]}" stroke-width=".13" stroke-dasharray=".2 .1"/>`);
  for(const [i,p] of state.players.entries()){
    const v=pos(state,p.position);
    if(!v)continue;
    const sharing=state.players.filter(q=>q.position===p.position);
    const point={...v,x:v.x+.56*(sharing.indexOf(p)-(sharing.length-1)/2)};
    if(i===actor)overlay.push(dot(point,.46,'none','#fff8d9'));
    overlay.push(dot(point,.34,colors[i]),text(point,.43,i+1,'#16130a'));
  }
  const pieces=overlay.join('');
  if(!target)return baseMap+'<g class="pieces">'+pieces+'</g></svg>';
  if(rendered.get(target)!==baseMap){
    target.innerHTML=baseMap+'<g class="pieces"></g></svg>';
    rendered.set(target,baseMap);
  }
  target.querySelector('.pieces').innerHTML=pieces;
}
