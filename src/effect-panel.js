import {cards} from './content.js';
import {cardFace} from './card-hand.js';
import {flowerIndex,siteNames} from './discovery.js';
import {edge} from './traversal.js';
import {mapMarkup} from './replay-map.js';

const el=(tag,text,cls)=>{
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
};
const prompts={
  philosophersStone:"Choose one card to convert for free, then draw one.",
  preservation:"Choose one card to add to your next hand.",
  royalShipment:"How much carried treasure will you convert?",
  camouflage:"Choose an empty vertex around the Forest. You gain no loot.",
  ancientMap:"Choose any charted tile. Guardians and site effects still apply.",
  ropeBridge:"Choose a highlighted Mountain edge to open for everyone.",
  arcanePassage:"Echo · Choose an explored Guild.",
  seizeControl:"Echo · Choose a site to take over.",
};
const $=id=>document.getElementById(id);
export function showEffect(s,actions,act){
  const c=s.effectChoice,p=s.players[s.active],card=cards[c.card],root=$('discard-choice-cards');
  $('discard-choice-title').textContent=card.name;
  $('discard-choice-note').textContent=c.peek?(c.order?'Which card goes back on top?':'Take one card into your hand.') :
    card.slot?'Keep one '+card.slot.toLowerCase()+'. The other leaves the game.':
    c.card==='tectonicShift'?(c.first?'Select a second flower to swap with the marked flower.':'Choose the first flower. Troops on vertices stay put.'):prompts[c.card];
  $('finish-discard').hidden=true;
  root.replaceChildren();
  if(actions[0].tile)return targetMap(s,actions,root,act);
  for(const a of actions){
    const button=el('button');button.onclick=()=>act(a);
    if(a.amount!==undefined){
      button.textContent=a.amount?'Convert '+a.amount:'Keep all';
    }else{
      const id=card.slot?(a.equip?c.card:p[card.slot]):(c.peek||p.hand)[a.index];
      const {fragment,type}=cardFace(id);
      button.className='game-card market-card';button.dataset.type=type;button.append(fragment);
      const caption=card.slot?(a.equip?'Equip new':'Keep equipped'):c.peek?(c.order?'Place on top':'Take card'):
        c.card==='preservation'?'Save for next turn':'Convert for '+cards[id].value;
      button.setAttribute('aria-label',caption+' · '+cards[id].name);
      button.append(el('span',caption,'harvest-select'));
    }
    root.append(button);
  }
}
function targetMap(s,actions,root,act){
  const c=s.effectChoice,flower=c.card==='tectonicShift';
  const panel=el('div',null,'effect-map'),controls=el('div',null,'effect-controls');
  const select=el('select'),submit=el('button','Confirm'),zoom=el('input');
  select.setAttribute('aria-label','Map target');
  select.append(new Option('Select on map…',''));
  submit.disabled=true;
  zoom.type='range';zoom.min=100;zoom.max=250;zoom.value=100;
  zoom.setAttribute('aria-label','Target map zoom');
  controls.append(select,submit,zoom);
  root.append(controls,panel);
  mapMarkup(s,s,s.active,false,undefined,panel);
  const svg=panel.querySelector('svg');
  zoom.oninput=()=>{svg.style.width=zoom.value+'%';svg.style.height=zoom.value+'%';};
  const point=id=>s.board.vertices[id];
  const points=ids=>ids.map(id=>point(id).x+','+point(id).y).join(' ');
  function shape(tag,attrs){
    const node=document.createElementNS(svg.namespaceURI,tag);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
    svg.append(node);return node;
  }
  const flowerPoints=id=>points(flowerIndex(s.board).flowers.find(f=>f.id===id).vertices);
  if(c.first)shape('polygon',{points:flowerPoints(c.first),fill:'#edb14f55',stroke:'#ffd378','stroke-width':.14});
  const targets=actions.map((a,i)=>{
    const t=s.board.tiles[a.tile];
    let name=(siteNames[t.type]||t.type)+' '+a.tile;
    let target;
    if(a.side!==undefined){
      name+=' · '+['east','southeast','southwest','west','northwest','northeast'][a.side];
      target=shape('polyline',{points:points(edge(s,a)),class:'bridge-target'});
    }else if(a.to){
      const v=point(a.to);
      name+=' · corner '+(t.vertices.indexOf(a.to)+1);
      target=shape('circle',{cx:v.x,cy:v.y,r:.32});
    }else target=shape('polygon',{points:flower?flowerPoints(a.tile):points(t.vertices)});
    target.classList.add('effect-target');
    target.onclick=()=>{select.value=String(i);select.onchange();};
    select.append(new Option(name,String(i)));
    return target;
  });
  select.onchange=()=>{
    submit.disabled=select.value==='';
    targets.forEach((t,i)=>t.classList.toggle('chosen',String(i)===select.value));
  };
  submit.onclick=()=>act(actions[Number(select.value)]);
}
