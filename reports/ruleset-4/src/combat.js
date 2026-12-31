// One strike-by-strike account shared by the rules and their visual playback.
// Health is local to this encounter; no persistent damage is introduced.
export function combatSequence(troop, monster, first) {
  const health = {troop:troop.health, guardian:monster.health};
  const strikes=[];
  let attacker=first?'troop':'guardian';
  while(health.troop>0 && health.guardian>0) {
    const target=attacker==='troop'?'guardian':'troop';
    const damage=attacker==='troop'?troop.power:monster.power;
    health[target]=Math.max(0,health[target]-damage);
    strikes.push({attacker,target,damage,health:{...health}});
    attacker=target;
  }
  return {first, strikes, health, won:health.guardian===0};
}
