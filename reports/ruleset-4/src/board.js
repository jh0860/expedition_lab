const directions = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];
// Read rings counterclockwise from east, before rotating the entire flower.
// Position 2 is the upper-left hex. Each layout is a physical, fixed piece.
const campRing = ["forest", "grassland", "forage", "forest", "grassland", "grassland"];
const passRing = ["grassland", "mountain", "dark", "mountain", "dark", "mountain"];
const layouts = {
  market:   ["market", ...Array(6).fill("town")],
  forage:   ["dark", "forest", "forage", "grassland", "forest", "forage", "grassland"],
  training: ["training", ...campRing],
  recruit:  ["recruit", ...campRing],
  guild:    ["guild", ...passRing],
  mine:     ["mine", ...passRing],
  ruins:    ["ruins", ...Array(6).fill("black")],
};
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
    ? [...Array(7).fill("forage"),"ruins","training","training","recruit","recruit","guild","guild","guild","mine","mine","mine"]
    : flexible.map((_,i)=>["forage","training","recruit","guild","forage","mine"][i%6]);
  const flowers=shuffle(types);
  flexible.forEach((slot,i)=>locations.set(`${slot.q},${slot.r}`,flowers[i]));
  // Preserve the parked expansion's outer Mine ring.
  slots.filter(slot=>radius===3&&slot.ring===3).forEach(slot=>locations.set(`${slot.q},${slot.r}`,"mine"));
  for (let q = -radius; q <= radius; q++)
    for (let r = -radius; r <= radius; r++) {
      const ring = distance(q, r);
      if (ring > radius) continue;
      const centerQ = -3 * q - 2 * r,
        centerR = q + 3 * r;
      const layout=layouts[ring===0 ? "market" : locations.get(`${q},${r}`)];
      const rotation = Math.floor(random() * 6);
      [[0, 0], ...directions].forEach(([dq, dr], i) => {
        const tq = centerQ + dq,
          tr = centerR + dr,
          id = `${tq},${tr}`;
        const terrain = i === 0 ? layout[0] : layout[1 + (i-1-rotation+6)%6];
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
