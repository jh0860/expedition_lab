function el(tag,cls,text) {
  const node=document.createElement(tag);node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
}
export function renderCombatTable(root,{troop,monster,tier,player,bonuses,weapon}) {
  root.replaceChildren();
  for(const [side,name,stats,art] of [
    ['troop',`Player ${player+1} · Troop`,troop,'troop'],
    ['guardian',monster.name,monster,`guardian-${tier}`],
  ]) {
    const card=el('article',`game-card combatant ${side}`);card.dataset.side=side;card.dataset.type=side==='troop'?'power':'health';
    card.append(el('h3','card-title',name));
    const frame=el('div','card-art');const image=el('img','combat-art');
    image.src=new URL(`../assets/${art}.png`,import.meta.url).href;image.alt=side==='troop'?'An expedition adventurer with sword and shield':`${name}: an ancient tree-like creature`;
    image.draggable=false;frame.append(image);card.append(frame);
    const values=el('div','combat-values');
    for(const [key,label] of [['power','Power'],['health','Health'],['speed','Speed']]) {
      const stat=el('div',`combat-value ${key}`);stat.append(el('strong','',stats[key]),el('span','',label));values.append(stat);
    }
    card.append(values);
    const max=stats.health+(side==="troop"?bonuses.damage||0:0);
    const current=el('div','current-health');current.append(el('span','health-label','Current health'));
    const number=el('strong','health-number',`${stats.health} / ${max}`);current.append(number);
    const meter=el('div','health-track');meter.setAttribute('role','meter');meter.setAttribute('aria-label',`${name} current health`);
    meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax',max);meter.setAttribute('aria-valuenow',stats.health);
    const fill=el('span','health-fill');fill.style.width=100*stats.health/max+'%';meter.append(fill);current.append(meter);card.append(current);
    card.append(el('div','combat-card-note',side==='troop'
      ? [weapon?.firstPower?"Longbow · +2 Power if first":"",bonuses.damage?bonuses.damage+" Health lost this turn":"",!weapon?.firstPower&&!bonuses.damage?`Turn buffs: +${bonuses.power} Power · +${bonuses.health} Health · +${bonuses.speed} Speed`:""].filter(Boolean).join(" · ")
      : `Victory: ${monster.loot} treasure · +${monster.energy||0} Energy`));
    root.append(card);
  }
}
export function updateCombatHealth(root,health,max) {
  for(const side of ['troop','guardian']) {
    const card=root.querySelector(`[data-side="${side}"]`),value=health[side];
    card.querySelector('.health-number').textContent=`${value} / ${max[side]}`;
    card.querySelector('.health-track').setAttribute('aria-valuenow',value);
    card.querySelector('.health-fill').style.width=`${100*value/max[side]}%`;
    card.classList.toggle('is-defeated',value===0);
  }
}
// Paired animations align the damage update with the attack's point of contact.
export async function animateStrike(root,strike,{reducedMotion=false}={}) {
  const attacker=root.querySelector(`[data-side="${strike.attacker}"]`);
  const target=root.querySelector(`[data-side="${strike.target}"]`);
  const direction=strike.attacker==='troop'?1:-1;
  const duration=reducedMotion?100:440;
  const peck=attacker.animate(reducedMotion?[{opacity:1},{opacity:.8},{opacity:1}]:[
    {transform:'translateX(0) rotate(0)'},
    {transform:`translateX(${-5*direction}px) rotate(${-2*direction}deg)`,offset:.2},
    {transform:`translateX(${30*direction}px) rotate(${5*direction}deg)`,offset:.48},
    {transform:'translateX(0) rotate(0)'},
  ],{duration,easing:'ease-in-out'});
  await new Promise(resolve=>setTimeout(resolve,duration*.48));
  const damage=el('span','damage-number',`−${strike.damage}`);target.append(damage);
  const blink=target.animate(reducedMotion?[{opacity:1},{opacity:.8},{opacity:1}]:[
    {filter:'brightness(1)',opacity:1},{filter:'sepia(1) saturate(4) brightness(1.8)',opacity:.35},
    {filter:'brightness(1)',opacity:1},{filter:'sepia(1) saturate(4) brightness(1.8)',opacity:.4},{filter:'brightness(1)',opacity:1}
  ],{duration:reducedMotion?100:330});
  return {finished:Promise.all([peck.finished,blink.finished]).finally(()=>damage.remove())};
}
