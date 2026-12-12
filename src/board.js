const directions = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];
export const blockingTerrain = new Set(["mountain", "forest", "dark", "black"]);
export function buildBoard(radius, random) {
  const tiles = {},
    vertices = {},
    edges = {};
  const distance = (q, r) =>
    Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
  // Shuffle the physical flower inventory face-down. No position guarantees
  // or terrain-aware placement on the standard board.
  const slots=[];
  for(let q=-radius;q<=radius;q++)for(let r=-radius;r<=radius;r++){
    const ring=distance(q,r);
    if(ring>0 && ring<=radius)slots.push({q,r,ring});
  }
  const shuffle = array => {
    for(let i=array.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [array[i],array[j]]=[array[j],array[i]];
    }
    return array;
  };
  const locations=new Map();
  const flexible=slots.filter(slot=>!(radius===3 && slot.ring===3));
  const types=radius===2
    ? [...Array(8).fill("forage"),"training","training","recruit","recruit","guild","guild","guild","mine","mine","mine"]
    : flexible.map((_,i)=>["forage","training","recruit","guild","forage","mine"][i%6]);
  // Mirror variants are physical flowers too: assign the variants before
  // shuffling, instead of choosing them based on the placed map position.
  let forageCount=0;
  const flowers=shuffle(types.map(type=>({type,mirror:type==="forage"&&forageCount++%2===1})));
  flexible.forEach((slot,i)=>locations.set(`${slot.q},${slot.r}`,flowers[i]));
  // Preserve the parked expansion's outer Mine ring.
  slots.filter(slot=>radius===3&&slot.ring===3).forEach(slot=>locations.set(`${slot.q},${slot.r}`,{type:"mine",mirror:false}));
  for (let q = -radius; q <= radius; q++)
    for (let r = -radius; r <= radius; r++) {
      const ring = distance(q, r);
      if (ring > radius) continue;
      const centerQ = -3 * q - 2 * r,
        centerR = q + 3 * r;
      const {type,mirror}=ring===0?{type:"market",mirror:false}:locations.get(`${q},${r}`);
      const rotation = Math.floor(random() * 6);
      // Symmetric forest pair; mirrored Campfire positions preserve variety.
      const campfire = (rotation + (mirror ? 1 : 5)) % 6;
      [[0, 0], ...directions].forEach(([dq, dr], i) => {
        const tq = centerQ + dq,
          tr = centerR + dr,
          id = `${tq},${tr}`;
        let terrain = type;
        if(i>0) {
          const offset=(i-1-rotation+6)%6;
          if(ring===0) terrain="town";
          else if(type==="mine") terrain=offset===0||offset===3?"black":"mountain";
          else if(type==="guild") terrain=offset%2===0?"dark":"mountain";
          else if(offset===0||offset===3) terrain="forest";
          else if(type==="forage"&&i-1===campfire) terrain="campfire";
          else terrain="grassland";
        }
        const x = Math.sqrt(3) * (tq + tr / 2),
          y = 1.5 * tr;
        const corners = Array.from({ length: 6 }, (_, j) => {
          const angle = ((60 * j - 30) * Math.PI) / 180;
          const vx = Math.round((x + Math.cos(angle)) * 10000) / 10000,
            vy = Math.round((y + Math.sin(angle)) * 10000) / 10000;
          const key = `${vx.toFixed(4)},${vy.toFixed(4)}`;
          vertices[key] ??= { id: key, x: vx, y: vy, tiles: [], neighbors: [] };
          vertices[key].tiles.push(id);
          return key;
        });
        tiles[id] = {
          id,
          q: tq,
          r: tr,
          x,
          y,
          type: terrain,
          vertices: corners,
          town: ring === 0,
        };
        corners.forEach((a, j) => {
          const b = corners[(j + 1) % 6],
            key = [a, b].sort().join("|");
          edges[key] ??= { a, b, tiles: [] };
          edges[key].tiles.push(id);
        });
      });
    }
  for (const e of Object.values(edges)) {
    const blocked =
      e.tiles.length === 2 &&
      e.tiles.every(
        (id) => blockingTerrain.has(tiles[id].type),
      );
    if (!blocked) {
      vertices[e.a].neighbors.push(e.b);
      vertices[e.b].neighbors.push(e.a);
    }
  }
  return { tiles, vertices };
}
