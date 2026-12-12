// Palette and drawing paths adapted from the original flower board generator.
export const tileColors = {
  market: "#7a3030",
  town: "#6a6050",
  forest: "#2a4a22",
  grassland: "#77754b",
  campfire: "#684430",
  mountain: "#3a3a3a",
  dark: "#1e1a14",
  black: "#0d0d10",
  forage: "#7a5520",
  training: "#4a2e18",
  recruit: "#1e3a28",
  guild: "#1e2e50",
  mine: "#000000",
};
const iconTypes = {
  market: "MARKET",
  town: "TOWN",
  forest: "FOREST",
  grassland: "GRASSLAND",
  campfire: "CAMPFIRE",
  mountain: "MOUNTAIN",
  dark: "DARK_FOREST",
  black: "BLACK_FOREST",
  forage: "FORAGE",
  training: "CAMP",
  recruit: "RECRUIT",
  guild: "GUILD",
  mine: "MINE",
};
const iconCache = new Map();
export function tileIconUrl(type) {
  if (!iconCache.has(type)) {
    const canvas = document.createElement("canvas");
    // Render once at high resolution for sharp icons at any normal board size.
    canvas.width = canvas.height = 256;
    const context = canvas.getContext("2d");
    context.scale(4, 4);
    drawIcon(context, iconTypes[type], 32, 32, 32);
    iconCache.set(type, canvas.toDataURL("image/png"));
  }
  return iconCache.get(type);
}

export function drawIcon(ctx, type, x, y, size) {
  const s = size * 0.28;
  ctx.save();
  ctx.translate(x, y);
  if (type === "CAMPFIRE") {
    ctx.fillStyle = "#ed9d56";
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 1.4, s * .65, 0, s * .65);
    ctx.quadraticCurveTo(-s, s * .55, -s * .38, -s * .35);
    ctx.quadraticCurveTo(-s * .1, 0, 0, -s);
    ctx.fill();
    ctx.strokeStyle = "#dfbf91";
    ctx.lineWidth = s * .14;
    ctx.beginPath();
    ctx.moveTo(-s * .65, s);
    ctx.lineTo(s * .65, s * .65);
    ctx.moveTo(s * .65, s);
    ctx.lineTo(-s * .65, s * .65);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.globalAlpha = 0.72;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const ICON_COLORS = {
    FOREST: "#a0d080",
    GRASSLAND: "#c4c18a",
    DARK_FOREST: "#5a8050",
    BLACK_FOREST: "#7060a0",
    FORAGE: "#d4a843",
    GUILD: "#a0b8f0",
    CAMP: "#d0a080",
    RECRUIT: "#70c090",
    MOUNTAIN: "#c0c0c0",
    MINE: "#c8a060",
    MARKET: "#f0c0b0",
    TOWN: "#f0e0c0",
    CAVE: "#c04040",
  };
  const col = ICON_COLORS[type] || "#ffffff";
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = 1.5;

  if (type === "GRASSLAND") {
    // A low, quiet grass tuft: distinct from the tall tree silhouettes.
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 1.2;
    for (const dx of [-0.46, 0, 0.46]) {
      ctx.beginPath();
      ctx.moveTo(dx*s, s*.38);
      ctx.quadraticCurveTo((dx-.17)*s, -s*.02, (dx-.28)*s, -s*.24);
      ctx.moveTo(dx*s, s*.38);
      ctx.quadraticCurveTo((dx+.1)*s, -s*.13, (dx+.23)*s, -s*.35);
      ctx.stroke();
    }
  } else if (type === "FOREST") {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.65, s * 0.3);
    ctx.lineTo(-s * 0.65, s * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(s * 0.45, s * 0.7);
    ctx.lineTo(-s * 0.45, s * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-s * 0.12, s * 0.7, s * 0.24, s * 0.38);
  } else if (type === "DARK_FOREST") {
    // Three pine trees: left, center (tallest), right — packed close together
    const drawTree = (ox, oy, scale) => {
      ctx.beginPath();
      ctx.moveTo(ox, oy - s * 0.72 * scale);
      ctx.lineTo(ox + s * 0.38 * scale, oy - s * 0.1 * scale);
      ctx.lineTo(ox - s * 0.38 * scale, oy - s * 0.1 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ox, oy - s * 0.38 * scale);
      ctx.lineTo(ox + s * 0.28 * scale, oy + s * 0.22 * scale);
      ctx.lineTo(ox - s * 0.28 * scale, oy + s * 0.22 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(
        ox - s * 0.07 * scale,
        oy + s * 0.22 * scale,
        s * 0.14 * scale,
        s * 0.25 * scale,
      );
    };
    drawTree(-s * 0.52, s * 0.18, 0.78); // left tree, slightly lower
    drawTree(s * 0.52, s * 0.18, 0.78); // right tree, slightly lower
    drawTree(0, -s * 0.08, 1.0); // center tree, tallest, in front
  } else if (type === "BLACK_FOREST") {
    // Four tightly-packed pine trees, more angular/jagged than dark forest
    const drawBTree = (ox, oy, scale) => {
      ctx.beginPath();
      ctx.moveTo(ox, oy - s * 0.8 * scale);
      ctx.lineTo(ox + s * 0.32 * scale, oy - s * 0.05 * scale);
      ctx.lineTo(ox - s * 0.32 * scale, oy - s * 0.05 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ox, oy - s * 0.42 * scale);
      ctx.lineTo(ox + s * 0.24 * scale, oy + s * 0.28 * scale);
      ctx.lineTo(ox - s * 0.24 * scale, oy + s * 0.28 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(
        ox - s * 0.06 * scale,
        oy + s * 0.28 * scale,
        s * 0.12 * scale,
        s * 0.22 * scale,
      );
    };
    drawBTree(-s * 0.55, s * 0.22, 0.7);
    drawBTree(s * 0.55, s * 0.22, 0.7);
    drawBTree(-s * 0.18, -s * 0.06, 0.88);
    drawBTree(s * 0.18, -s * 0.06, 0.88);
  } else if (type === "FORAGE") {
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.55, s * 0.45, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-s * 0.18, 0, s * 0.36, s * 0.55);
    ctx.fillStyle = "#7a5520";
    ctx.beginPath();
    ctx.arc(-s * 0.18, -s * 0.15, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.18, -s * 0.22, s * 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === "GUILD") {
    [0, 90, 180, 270].forEach((deg) => {
      const a = (deg * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.25) * s * 0.35, Math.sin(a - 0.25) * s * 0.35);
      ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
      ctx.lineTo(Math.cos(a + 0.25) * s * 0.35, Math.sin(a + 0.25) * s * 0.35);
      ctx.closePath();
      ctx.fill();
    });
  } else if (type === "CAMP") {
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, -s * 0.7);
    ctx.lineTo(s * 0.7, s * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.7, -s * 0.7);
    ctx.lineTo(-s * 0.7, s * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.18, 0, Math.PI * 2);
    ctx.stroke();
  } else if (type === "RECRUIT") {
    // Shield outline with a star inside — distinct from CAMP's crossed swords
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.78);
    ctx.lineTo(s * 0.58, -s * 0.38);
    ctx.lineTo(s * 0.58, s * 0.18);
    ctx.quadraticCurveTo(s * 0.58, s * 0.72, 0, s * 0.9);
    ctx.quadraticCurveTo(-s * 0.58, s * 0.72, -s * 0.58, s * 0.18);
    ctx.lineTo(-s * 0.58, -s * 0.38);
    ctx.closePath();
    ctx.stroke();
    // Star inside
    const sr = s * 0.28,
      ir = s * 0.12;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const ao = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      const ai = ao + Math.PI / 5;
      if (i === 0) ctx.moveTo(Math.cos(ao) * sr, Math.sin(ao) * sr + s * 0.04);
      else ctx.lineTo(Math.cos(ao) * sr, Math.sin(ao) * sr + s * 0.04);
      ctx.lineTo(Math.cos(ai) * ir, Math.sin(ai) * ir + s * 0.04);
    }
    ctx.closePath();
    ctx.fill();
  } else if (type === "MOUNTAIN") {
    // Two overlapping triangular peaks
    ctx.beginPath();
    ctx.moveTo(-s * 0.25, s * 0.55);
    ctx.lineTo(s * 0.62, s * 0.55);
    ctx.lineTo(s * 0.18, -s * 0.35);
    ctx.closePath();
    ctx.fill();
    // Slightly darker second peak behind
    ctx.fillStyle = ICON_COLORS.MOUNTAIN;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(-s * 0.65, s * 0.55);
    ctx.lineTo(s * 0.2, s * 0.55);
    ctx.lineTo(-s * 0.22, -s * 0.6);
    ctx.closePath();
    ctx.fill();
    // Snow cap on front peak
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(s * 0.18, -s * 0.35);
    ctx.lineTo(s * 0.38, s * 0.0);
    ctx.lineTo(-s * 0.02, s * 0.0);
    ctx.closePath();
    ctx.fill();
  } else if (type === "MINE") {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-s * 0.75, s * 0.75);
    ctx.lineTo(s * 0.18, -s * 0.18);
    ctx.lineWidth = s * 0.22;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 0.18, -s * 0.18, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.18, -s * 0.62);
    ctx.bezierCurveTo(
      s * 0.25,
      -s * 0.95,
      s * 0.85,
      -s * 0.55,
      s * 0.78,
      s * 0.08,
    );
    ctx.lineWidth = s * 0.14;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.62, -s * 0.08);
    ctx.lineTo(s * 0.78, s * 0.08);
    ctx.lineWidth = s * 0.06;
    ctx.stroke();
  } else if (type === "MARKET") {
    // Compass rose — golden to match tile border
    const gold = "#f0c060";
    ctx.strokeStyle = gold;
    ctx.fillStyle = gold;

    // Outer circle
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.82, 0, Math.PI * 2);
    ctx.stroke();

    // Cardinal points — N/S taller, E/W shorter diamond points
    const drawPoint = (angle, long, wide) => {
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, -long);
      ctx.lineTo(wide, 0);
      ctx.lineTo(0, long * 0.28);
      ctx.lineTo(-wide, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawPoint(0, s * 0.72, s * 0.18); // N
    drawPoint(Math.PI, s * 0.72, s * 0.18); // S
    drawPoint(Math.PI / 2, s * 0.52, s * 0.14); // E
    drawPoint(-Math.PI / 2, s * 0.52, s * 0.14); // W

    // Centre dot
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.1, 0, Math.PI * 2);
    ctx.fill();

    // N / S / E / W labels — large, pushed well outside the rose
    const labelSize = size * 0.28; // slightly smaller
    const labelR = size * 0.52; // pulled inward from the border
    ctx.font = `bold ${labelSize}px serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = gold;
    ctx.fillText("N", 0, -labelR);
    ctx.fillText("S", 0, labelR);
    ctx.fillText("E", labelR, 0);
    ctx.fillText("W", -labelR, 0);
  } else if (type === "TOWN") {
    // A low, thatched expedition hut; TOWN remains the saved terrain key.
    ctx.fillStyle = "#bba57e";
    ctx.fillRect(-s * 0.48, 0, s * 0.96, s * 0.53);
    ctx.beginPath();
    ctx.ellipse(0, s * 0.53, s * 0.48, s * 0.16, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = "#d7c28d";
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, -s * 0.6);
    ctx.lineTo(s * 0.2, -s * 0.6);
    ctx.lineTo(s * 0.76, s * 0.12);
    ctx.quadraticCurveTo(0, s * 0.37, -s * 0.76, s * 0.12);
    ctx.closePath();ctx.fill();
    ctx.strokeStyle="#8b774e";ctx.lineWidth=.7;
    for(const offset of [-.4,0,.4]) {
      ctx.beginPath();ctx.moveTo(offset*s*.35,-s*.43);
      ctx.lineTo(offset*s*1.45,s*.13);ctx.stroke();
    }
    ctx.fillStyle = "#40392c";
    ctx.fillRect(-s * 0.13, s * 0.28, s * 0.26, s * 0.36);
  }

  ctx.restore();
}
