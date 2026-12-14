import { box } from './people.js';
import { fill, tripodCamera } from './room.js';
import { pixelText } from './font.js';

// The rooftop on the same native grid as the arcade and the house: 384 by 256, 2x in the game.
// It follows the painted rooftop: the Wilma on the left, Mount Sentinel with the M, the
// university clock tower at the end of the lit street, the forest, then the roof deck with its
// brick parapet, green rail, planters, bench, the pizza table and the spiral stair hatch.
// The sky is left clear so the town clock can paint it.
export const roof = { width: 384, height: 256, bounds: [32, 136, 364, 194], door: { x: 316, y: 184 }, skyline: 52 };

const t = {
  far: ['#7d8db4', '#66779f', '#55668d'], snow: '#e8dccb',
  hill: ['#5e9a63', '#4d8655', '#3c6e47'],
  pine: ['#3f7d50', '#2f6a44', '#245638', '#1a4430'],
  brick: ['#c9684d', '#b4523b', '#953f2e'], mortar: '#d17f60',
  coping: ['#f1d9b0', '#dcc094', '#b99a6c'],
  deck: ['#8a958e', '#7b867f', '#6b756f'],
  rail: ['#3b7a62', '#2b5e4b', '#1d4435'],
  wilma: ['#f3e6c8', '#e2cfa6', '#c8b080'],
  wood: ['#d79652', '#b8763f', '#8f582c'],
  leaf: ['#7cb35c', '#4f8c46', '#356b37'],
  gold: ['#f4d08a', '#e3ac4f', '#b07a2e'],
  lit: ['#fbe3a0', '#f4be79', '#c98a4a'],
  red: ['#c8453d', '#a8352f', '#7d2622'],
};
const rect = (ctx, x, y, w, h, [light, base, dark]) => { box(ctx, x, y, w, h, base); box(ctx, x, y, w, 1, light); box(ctx, x, y + h - 1, w, 1, dark); };
// A pine in stepped tiers, lit from the left: each tier widens, then the next starts narrower,
// with the tier's dark underside and a shaded right half.
function pine(ctx, x, y, h, [light, base, dark]) {
  const tiers = Math.max(3, Math.round(h / 8)), th = h / tiers;
  for (let i = 0; i < h; i++) {
    const k = Math.floor(i / th), within = i - k * th;
    const w = Math.round(1 + k * th * .26 + within * .6);
    box(ctx, x - w, y + i, w * 2 + 1, 1, base);
    box(ctx, x + 1, y + i, w, 1, dark);
    if (within < 1 && k) box(ctx, x - w, y + i, Math.max(1, w - 1), 1, light);
  }
}

// ---------- objects that own their interactions ----------
export const roofObjects = [
  {
    id: 'parapet', kind: 'parapet', collision: [32, 128, 332, 8],
    stations: [{
      id: 'view', pose: 'counterBack', enter: 'stand', facing: 'up',
      approach: { x: 192, y: 146 }, anchor: { x: 192, y: 146 }, wait: { x: 214, y: 156, facing: 'up' },
      hands: [{ x: 180, y: 114 }, { x: 205, y: 114 }],
    }],
  },
  {
    // The spiral stair hatch. Taylor steps into it and down, and comes up out of it.
    id: 'hatch', kind: 'hatch', x: 324, y: 172, w: 44, collision: [326, 170, 40, 26],
    stations: [{
      id: 'stairs-down', pose: 'stepDown', enter: 'seat', facing: 'right',
      approach: { x: 316, y: 184 }, anchor: { x: 340, y: 186 }, wait: { x: 296, y: 184, facing: 'right' },
      hands: [],
    }],
  },
];
const furniture = [
  [66, 136, 50, 12],   // bench
  [244, 136, 68, 22],  // table and chairs
  [10, 168, 36, 26],   // yellow planter at the front left
  [229, 185, 14, 4],   // the camera at the photo spot
];
export const roofStations = roofObjects.flatMap(o => o.stations.map(s => ({ ...s, object: o.id })));
export const roofObstacles = () => [...roofObjects.map(o => o.collision), ...furniture];

// ---------- the view ----------
function mountains(ctx) {
  // far ranges with snow on the peaks
  for (const [cx, cy, w] of [[18, 22, 44], [90, 19, 40], [210, 30, 40], [295, 19, 52], [358, 34, 34], [250, 42, 36]]) {
    fill(ctx, [[cx - w, 64], [cx, cy], [cx + w, 64]], t.far[(cx / 10 | 0) % 3]);
    // snow to the edges of the peak, with a ragged lower edge
    const slope = w / (64 - cy);
    for (let i = 0; i < 10; i++) {
      const half = Math.floor((i + .5) * slope);
      for (let dx = -half; dx <= half; dx++) if (i < 6 + [0, 1, 3, 1][(dx + 16) % 4]) box(ctx, cx + dx, cy + i, 1, 1, t.snow);
    }
  }
  fill(ctx, [[220, 64], [300, 40], [384, 50], [384, 70], [220, 70]], t.hill[2]);
  // Mount Sentinel with the M and the trail zigzagging down
  fill(ctx, [[50, 80], [148, 21], [232, 80]], t.hill[1]);
  fill(ctx, [[148, 21], [190, 46], [232, 80], [175, 80]], t.hill[2]);
  box(ctx, 129, 30, 2, 5, t.snow); box(ctx, 131, 31, 1, 1, t.snow); box(ctx, 132, 32, 1, 1, t.snow); box(ctx, 133, 31, 1, 1, t.snow); box(ctx, 134, 30, 2, 5, t.snow);
  for (const [x0, y0, x1, y1] of [[134, 38, 128, 44], [128, 44, 138, 49], [138, 49, 129, 55]]) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) box(ctx, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, '#c9a886');
  }
}

function forest(ctx) {
  box(ctx, 0, 70, 384, 140, t.pine[3]);
  // two rows of pines, the far row lighter than the near one, drawn from the back to the front
  const trees = [];
  for (let i = 0; i < 46; i++) trees.push({ x: (i * 37) % 392 - 4, y: 56 + (i * 13) % 26, h: 26 + (i % 4) * 4, tones: [t.pine[0], t.pine[1], t.pine[2]] });
  for (let i = 0; i < 30; i++) trees.push({ x: (i * 53 + 11) % 392 - 4, y: 82 + (i * 7) % 20, h: 24, tones: [t.pine[1], t.pine[2], t.pine[3]] });
  trees.sort((a, b) => a.y + a.h - b.y - b.h || a.x - b.x);
  for (const tree of trees) pine(ctx, tree.x, tree.y, tree.h, tree.tones);
}

function campus(ctx) {
  // Main Hall: red brick with the clock tower at the head of the street
  box(ctx, 86, 64, 60, 18, t.brick[1]); box(ctx, 86, 62, 60, 2, '#7a5a8a');
  for (let i = 0; i < 9; i++) { box(ctx, 89 + i * 6, 67, 3, 4, t.lit[1]); box(ctx, 89 + i * 6, 74, 3, 4, t.lit[2]); }
  box(ctx, 112, 44, 10, 38, t.brick[0]); box(ctx, 112, 44, 1, 38, '#d98068'); box(ctx, 121, 44, 1, 38, t.brick[2]);
  fill(ctx, [[110, 45], [117, 34], [124, 45]], '#3f8a7a'); box(ctx, 116, 32, 2, 3, t.gold[1]);
  box(ctx, 114, 51, 6, 6, '#f1e6c8'); box(ctx, 116, 52, 1, 3, '#2a2d3a'); box(ctx, 116, 54, 2, 1, '#2a2d3a');
  box(ctx, 114, 74, 6, 8, '#5a3a2a');
  // side buildings along the street
  rect(ctx, 64, 80, 34, 26, t.brick); for (let i = 0; i < 4; i++) box(ctx, 67 + i * 8, 85, 4, 5, t.lit[1]);
  rect(ctx, 134, 86, 28, 22, ['#e08a62', '#c96f4a', '#984c30']); for (let i = 0; i < 3; i++) box(ctx, 137 + i * 8, 91, 4, 5, t.lit[1]);
  // the street running toward the hall, with its lamps
  fill(ctx, [[110, 82], [124, 82], [134, 112], [100, 112]], '#9a9088');
  for (let i = 0; i < 5; i++) { const y = 86 + i * 6, dx = 6 + i * 3; for (const x of [117 - dx, 117 + dx]) { box(ctx, x, y - 5, 1, 5, t.rail[2]); box(ctx, x - 1, y - 7, 3, 2, t.lit[0]); } }
}

function wilma(ctx) {
  const x = 7, w = 48;
  rect(ctx, x, 40, w, 80, t.wilma);
  box(ctx, x - 1, 38, w + 2, 3, t.wilma[0]); box(ctx, x + 4, 34, w - 8, 4, t.wilma[1]);
  for (const ox of [x + 4, x + w / 2 - 2, x + w - 7]) { box(ctx, ox, 30, 3, 4, t.wilma[1]); box(ctx, ox + 1, 28, 1, 2, t.wilma[2]); }
  for (let row = 0; row < 6; row++) for (let col = 0; col < 5; col++) {
    const wx = x + 4 + col * 8, wy = 46 + row * 12;
    box(ctx, wx, wy, 5, 7, row % 2 === col % 3 ? t.lit[0] : '#3e5a5a'); box(ctx, wx, wy + 7, 5, 1, t.wilma[2]);
  }
  // the vertical WILMA sign
  rect(ctx, 52, 64, 9, 38, t.red); box(ctx, 52, 64, 9, 1, t.gold[1]); box(ctx, 52, 101, 9, 1, t.gold[2]);
  'WILMA'.split('').forEach((ch, i) => pixelText(ctx, ch, 56, 67 + i * 7, t.gold[0]));
}

// ---------- the roof ----------
function deck(ctx) {
  // back parapet: green rail, cream coping, brick inner face
  box(ctx, 26, 106, 332, 2, t.rail[1]);
  for (let x = 30; x < 360; x += 46) { box(ctx, x, 104, 3, 10, t.rail[1]); box(ctx, x, 104, 3, 1, t.rail[0]); }
  rect(ctx, 26, 112, 332, 5, t.coping);
  box(ctx, 28, 117, 328, 19, t.brick[1]);
  for (let y = 119; y < 136; y += 4) { box(ctx, 28, y, 328, 1, t.mortar); for (let x = 28 + ((y / 4) % 2) * 5; x < 356; x += 10) box(ctx, x, y + 1, 1, 3, t.mortar); }
  // the deck in square tiles
  fill(ctx, [[28, 136], [356, 136], [380, 196], [4, 196]], t.deck[1]);
  for (let y = 136; y < 196; y += 9) { const l = 28 - (y - 136) * .4, r = 356 + (y - 136) * .4; box(ctx, Math.round(l), y, Math.round(r - l), 1, t.deck[2]); }
  for (let i = -9; i <= 9; i++) {
    const x0 = 192 + i * 19, x1 = 192 + i * 22.6;
    for (let y = 136; y < 196; y++) box(ctx, Math.round(x0 + (x1 - x0) * (y - 136) / 60), y, 1, 1, t.deck[2]);
  }
  // side parapets running toward the front, with the rail on top
  fill(ctx, [[18, 112], [28, 112], [28, 136], [6, 196], [-4, 196]], t.brick[2]);
  fill(ctx, [[356, 112], [366, 112], [388, 196], [378, 196], [356, 136]], t.brick[2]);
  fill(ctx, [[20, 110], [28, 110], [5, 192], [-2, 192]], t.coping[1]);
  fill(ctx, [[356, 110], [364, 110], [386, 192], [379, 192]], t.coping[1]);
  for (let i = 0; i < 4; i++) { const k = i / 3; box(ctx, Math.round(22 - 22 * k), Math.round(102 + 82 * k), 2, 9, t.rail[1]); box(ctx, Math.round(360 + 22 * k), Math.round(102 + 82 * k), 2, 9, t.rail[1]); }
  for (let y = 104; y < 186; y++) { const k = (y - 104) / 82; box(ctx, Math.round(22 - 22 * k), y, 1, 1, t.rail[1]); box(ctx, Math.round(361 + 22 * k), y, 1, 1, t.rail[1]); }
}

function facade(ctx) {
  // the front of the building below the roof edge, with warm lit windows
  box(ctx, 0, 206, 384, 50, t.brick[1]);
  for (let y = 208; y < 256; y += 4) { box(ctx, 0, y, 384, 1, t.mortar); for (let x = ((y / 4) % 2) * 5; x < 384; x += 10) box(ctx, x, y + 1, 1, 3, t.mortar); }
  for (const wx of [22, 117, 208, 298]) {
    rect(ctx, wx - 2, 228, 66, 4, t.coping);
    box(ctx, wx, 232, 62, 24, t.rail[2]);
    for (let p = 0; p < 4; p++) {
      const px = wx + 2 + p * 15;
      box(ctx, px, 234, 13, 22, '#c9783a'); box(ctx, px, 234, 13, 2, '#e89a4a');
      // a warm ceiling lamp inside each pane
      box(ctx, px + 6, 236, 1, 4, '#7a4a2a'); box(ctx, px + 3, 240, 7, 3, '#f6c26a'); box(ctx, px + 4, 243, 5, 1, '#ffe2a0');
      box(ctx, px + 1, 248, 11, 8, '#a8602e');
    }
  }
}

export function paintRoof(ctx) {
  mountains(ctx);
  forest(ctx);
  campus(ctx);
  wilma(ctx);
  deck(ctx);
  facade(ctx);
}

// ---------- sortable pieces ----------
function planter(ctx, x, y, w, flower) {
  for (let i = 0; i < w / 3; i++) { box(ctx, x + 1 + i * 3, y - 18 + (i % 2) * 2, 4, 5, t.leaf[1 + (i % 2)]); box(ctx, x + 2 + i * 3, y - 19 + (i % 2) * 2, 2, 2, flower); box(ctx, x + 2 + i * 3, y - 19 + (i % 2) * 2, 1, 1, '#fff6dc'); }
  rect(ctx, x, y - 12, w, 12, t.wood); box(ctx, x + 2, y - 8, w - 4, 1, t.wood[2]);
}

function bench(ctx) {
  const x = 68, y = 148;
  box(ctx, x, y - 26, 2, 26, t.rail[2]); box(ctx, x + 44, y - 26, 2, 26, t.rail[2]);
  for (const by of [y - 25, y - 20]) rect(ctx, x + 2, by, 42, 4, t.wood);
  rect(ctx, x, y - 12, 46, 4, t.wood); box(ctx, x, y - 8, 46, 2, t.wood[2]);
  box(ctx, x + 2, y - 8, 2, 8, t.rail[2]); box(ctx, x + 42, y - 8, 2, 8, t.rail[2]);
}

function tableSet(ctx) {
  const chair = (x, f) => {
    box(ctx, x + (f > 0 ? 0 : 12), 136, 2, 21, t.rail[2]);
    for (const by of [137, 142]) box(ctx, x + (f > 0 ? 0 : 6), by, 8, 3, t.wood[1]);
    rect(ctx, x, 147, 14, 3, t.wood); box(ctx, x + 1, 150, 2, 7, t.rail[2]); box(ctx, x + 11, 150, 2, 7, t.rail[2]);
  };
  chair(246, 1);
  box(ctx, 274, 146, 3, 12, t.rail[2]); box(ctx, 270, 156, 11, 2, t.rail[2]);
  rect(ctx, 260, 140, 30, 6, t.wood);
  // the open pizza box
  box(ctx, 266, 132, 16, 2, '#efe2c2'); box(ctx, 265, 134, 18, 6, '#e8d2a6'); box(ctx, 267, 135, 14, 4, '#e3a24a');
  for (const [px, py] of [[269, 136], [274, 135], [278, 137]]) box(ctx, px, py, 2, 1, '#c8453d');
  box(ctx, 266, 127, 16, 6, '#efe2c2'); box(ctx, 266, 127, 16, 1, '#d6c49c');
  chair(292, -1);
}

// The spiral stair opening: wedge treads winding down round a post, a green rail of balusters
// on the curve and a brass handrail with a ball on the newel, like the painting.
function hatchBack(ctx) {
  const cx = 344, cy = 186;
  box(ctx, 326, 170, 40, 26, '#2a221e');
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI * (1.05 + i * .2), a1 = a0 + .22, r = 19, drop = i * 3;
    const shade = [t.wood[0], t.wood[1], t.wood[1], t.wood[2], t.wood[2], '#5a3a22'][i];
    fill(ctx, [[cx, cy - 6 + drop], [cx + Math.cos(a0) * r, cy - 6 + drop + Math.sin(a0) * r / 2], [cx + Math.cos(a1) * r, cy - 6 + drop + Math.sin(a1) * r / 2]], shade);
  }
  box(ctx, cx - 1, 168, 3, 26, t.rail[1]); box(ctx, cx - 1, 168, 1, 26, t.rail[0]);
  // balusters round the far curve, then the handrail over them
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * (1.0 + i * .14), x = Math.round(cx + Math.cos(a) * 20), y = Math.round(cy - 4 + Math.sin(a) * 10);
    box(ctx, x, y - 12, 1, 12, t.rail[1]);
  }
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI * (1.0 + i * .028), x = Math.round(cx + Math.cos(a) * 20), y = Math.round(cy - 16 + Math.sin(a) * 10);
    box(ctx, x, y, 2, 1, t.gold[1]); box(ctx, x, y + 1, 2, 1, t.gold[2]);
  }
  box(ctx, cx - 22, 168, 3, 20, t.rail[1]); box(ctx, cx - 23, 165, 5, 4, t.gold[1]); box(ctx, cx - 22, 165, 2, 1, t.gold[0]);
}
function hatchFront(ctx) {
  // the low wall round the opening hides whoever is going down
  rect(ctx, 322, 182, 48, 14, t.coping); box(ctx, 322, 184, 48, 1, t.coping[2]); box(ctx, 322, 194, 48, 2, t.coping[2]);
  box(ctx, 322, 170, 4, 20, t.coping[1]); box(ctx, 322, 170, 4, 1, t.coping[0]);
  box(ctx, 366, 170, 4, 20, t.coping[2]);
}
function frontEdge(ctx) {
  // front rail and coping, closest to the camera
  box(ctx, 0, 192, 384, 2, t.rail[1]);
  for (let x = 6; x < 384; x += 48) { box(ctx, x, 189, 3, 10, t.rail[1]); box(ctx, x, 189, 3, 1, t.rail[0]); }
  rect(ctx, 0, 198, 384, 8, t.coping); box(ctx, 0, 204, 384, 2, t.coping[2]);
}

// The postcard is the photo the camera takes, so it's drawn without the camera.
export function roofLayers(camera = true) {
  return [
    ...(camera ? [{ y: 188, draw: ctx => tripodCamera(ctx, 236, 188) }] : []),
    { y: 130, draw: ctx => planter(ctx, 44, 148, 20, '#f4f0e6') },
    { y: 130, draw: ctx => planter(ctx, 120, 147, 20, '#f0a0a8') },
    { y: 130, draw: ctx => planter(ctx, 314, 145, 26, '#f4f0e6') },
    { y: 148, draw: bench },
    { y: 158, draw: tableSet },
    { y: 172, draw: hatchBack },
    { y: 196, draw: ctx => planter(ctx, 14, 194, 28, '#f2d35a') },
    { y: 196.5, draw: hatchFront },
    { y: 1e6, draw: frontEdge },
  ];
}

// The sky behind everything, painted by the town clock. Only the band above the skyline.
export function roofSky(ctx, light, paintSky) {
  if (!light) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 384, roof.skyline + 30); ctx.clip();
  ctx.scale(.25, .25); paintSky(ctx, 1536, 330, light); ctx.restore();
}
