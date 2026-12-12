export function renderSetupPanel(root,state,actions,onAction){
  root.replaceChildren();
  root.hidden=!state.setup;
  if(!state.setup)return;
  const {phase,rolls,ranking,placementOrder,placed,revealed}=state.setup;
  const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;root.append(el);return el;};
  add("h2","Expedition setup");
  add("p","Dice: "+ranking.map(i=>`P${i+1}: ${rolls[i].join(" → ")}`).join(" · "));
  if(placementOrder.length)add("p","Hut order: "+placementOrder.map(i=>`P${i+1}${placed.includes(i)?" ✓":""}`).join(" → "));
  if(!actions.length){add("p",`Waiting for Player ${state.active+1}.`);return;}
  if(phase==="priority"){
    add("p",`Player ${state.active+1} won the roll. Choose your placement priority.`);
    for(const a of actions){
      const b=add("button",a.order==="first"?"Place first · Reveal two flowers":"Place last · Take first turn");
      b.type="button";b.onclick=()=>onAction(a);
    }
  } else if(phase==="reveal"){
    add("p",`Player ${state.active+1}: select any two face-down flowers on the map (${revealed.length}/2 revealed).`);
  } else {
    add("p",`Player ${state.active+1}: select an unclaimed hut in the encampment. Last to place starts; turns then follow clockwise hut order.`);
  }
}
