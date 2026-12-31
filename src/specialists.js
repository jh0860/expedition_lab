// Policy preferences only. The planner can change its focus without changing
// the seat's strategy (which stays fixed in saves and statistics).
export const specialists={
  pathfinder:{name:'Pathfinder',description:'Find shortcuts, reveal flowers and reach resources without fighting.',
    forage:24,recruit:20,keep:{mountaineer:2,camouflage:1,ropeBridge:1,hike:2,momentum:2}},
  guildCombo:{name:'Guild combo',description:'Build draw chains and sequence Echo, Arcane Momentum and their enablers.',
    guild:30,keep:{echo:1,refresh:2,sereneFocus:2,arcaneMomentum:1,prophecy:1,recycle:1,prospector:1}},
  armorer:{name:'Armorer',description:'Fill equipment slots and exploit favorable fights and initiative.',
    mine:28,training:22,keep:{sword:1,longbow:1,plateArmor:1,leatherArmor:1,wildMight:1,magicalImbuement:2}},
  ruinsHunter:{name:'Ruins hunter',description:'Prepare for Black Forests, seek Ruins and bring their rewards home.',
    mine:21,training:22,keep:{ancientBlessing:1,camouflage:1,magicalImbuement:2,empower:2,wildMight:2}}
};
export const specialistRoster=Object.keys(specialists);
