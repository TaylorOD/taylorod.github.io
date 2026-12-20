import { box } from './people.js';
import { fill, tripodCamera } from './room.js';
import { pixelText } from './font.js';
import { paintTownLayer, sentinelTrail, stadiumShape, avenueHouseGeometry, avenueLooks, t as town } from './town.js';
import { griz } from './game-day-art.js';

// The rooftop on the same native grid as the arcade and the house: 384 by 256, 2x in the game.
// Behind the parapet is the town itself, drawn from the street's own drawings as it looks from
// up here: the Wilma on the left, Mount Sentinel with the M, Main Hall and the stadium, the top
// of University Avenue and the forest. In front of it is the roof deck with its brick parapet,
// green rail, planters, bench, the pizza table and the spiral stair hatch.
// The sky is left clear so the town clock can paint it.
export const roof = { width: 384, height: 256, bounds: [32, 136, 364, 194], door: { x: 316, y: 184 }, skyline: 52 };

const t = {
  brick: ['#c9684d', '#b4523b', '#953f2e'], mortar: '#d17f60',
  coping: ['#f1d9b0', '#dcc094', '#b99a6c'],
  deck: ['#8a958e', '#7b867f', '#6b756f'],
  rail: ['#3b7a62', '#2b5e4b', '#1d4435'],
  wood: ['#d79652', '#b8763f', '#8f582c'],
  leaf: ['#7cb35c', '#4f8c46', '#356b37'],
  gold: ['#f4d08a', '#e3ac4f', '#b07a2e'],
  // the woods below the roof, in the town's own forest green
  woods: town.pineFar[4],
};
const rect = (ctx, x, y, w, h, [light, base, dark]) => { box(ctx, x, y, w, h, base); box(ctx, x, y, w, 1, light); box(ctx, x, y + h - 1, w, 1, dark); };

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
// The view over the parapet is the town itself, the same drawings the street uses, as it looks
// from up here over the shop roofs: the far range, Mount Sentinel with the M and its trail and
// the forest, then Main Hall, the stadium beside it, the Wilma and the top of University Avenue
// with its first houses. A pixel up here is two of the street's, so the town is painted once
// onto a stand-in canvas that keeps every other pixel each way, in two layers. The campus stands
// a little higher against the mountain than it does from the street, since the roof looks down
// on it. The view runs on down behind the deck, so the woods by the Wilma and the building next
// door show past the roof's side walls. `x` is the town's x at the left edge, `far` and `near`
// each layer's row along the top.
export const roofView = { x: 0, far: 52, near: 104, w: roof.width, h: 186 };

// A stand-in canvas that keeps one pixel in every `step` each way of whatever is filled on it,
// starting from left, top, in the grid of pixels it's given. Colors are kept by number in `ink`.
function standIn(ink, px, w, h, left = 0, top = 0, step = 1) {
  const moves = [];
  let color = 0, dx = -left, dy = -top;
  return {
    get fillStyle() { return ink.names[color]; },
    set fillStyle(name) { color = ink.ids.get(name) ?? (ink.ids.set(name, ink.names.push(name) - 1), ink.names.length - 1); },
    fillRect(x, y, fw, fh) {
      const x0 = Math.max(0, Math.ceil((x + dx) / step)), x1 = Math.min(w, Math.ceil((x + dx + fw) / step));
      const y0 = Math.max(0, Math.ceil((y + dy) / step)), y1 = Math.min(h, Math.ceil((y + dy + fh) / step));
      if (x1 > x0) for (let row = y0; row < y1; row++) px.fill(color, row * w + x0, row * w + x1);
    },
    save() { moves.push(dx, dy); }, restore() { dy = moves.pop(); dx = moves.pop(); }, translate(x, y) { dx += x; dy += y; },
  };
}

// What's too fine to read at half size is drawn again by hand at the roof's own size, each in
// the place the town has it and in the town's own colors. X and Y turn a place in town into a
// place in the view, Y for the layer whose top row is given.
const X = x => Math.round((x - roofView.x) / 2), Y = (y, top = roofView.near) => Math.round((y - top) / 2);
const blade = {
  W: ['1000001', '1000001', '1000001', '1001001', '1001001', '1001001', '1010101', '1100011', '1000001'],
  I: ['0111110', '0001000', '0001000', '0001000', '0001000', '0001000', '0001000', '0001000', '0111110'],
  L: ['1000000', '1000000', '1000000', '1000000', '1000000', '1000000', '1000000', '1000000', '1111111'],
  M: ['1000001', '1100011', '1010101', '1001001', '1001001', '1000001', '1000001', '1000001', '1000001'],
  A: ['0011100', '0100010', '1000001', '1000001', '1111111', '1000001', '1000001', '1000001', '1000001'],
};
const byHand = {
  // the switchback trail up to the M, one pixel wide
  sentinel(ctx) {
    const far = roofView.far;
    for (let i = 0; i + 1 < sentinelTrail.length; i++) {
      const [x0, y0] = sentinelTrail[i], [x1, y1] = sentinelTrail[i + 1], n = Math.max(Math.abs(X(x1) - X(x0)), Math.abs(Y(y1, far) - Y(y0, far)));
      for (let k = 0; k <= n; k++) box(ctx, Math.round(X(x0) + (X(x1) - X(x0)) * k / n), Math.round(Y(y0, far) + (Y(y1, far) - Y(y0, far)) * k / n), 1, 1, town.trail[0]);
    }
  },
  // the clock on Main Hall's tower: a cream rim, a dark face and the two hands
  'main-hall'(ctx) {
    const cx = X(434), cy = Y(214);
    box(ctx, cx - 2, cy - 3, 4, 6, town.stone[0]); box(ctx, cx - 3, cy - 2, 6, 4, town.stone[0]); box(ctx, cx - 2, cy - 2, 4, 4, town.trim[1]);
    box(ctx, cx, cy - 2, 1, 3, town.stone[0]); box(ctx, cx, cy, 2, 1, town.stone[0]);
  },
  // the Wilma's blade sign: bulbs down both edges and its letters, the W showing over the wall
  wilma(ctx) {
    const x = X(230), y = Y(272), tall = Y(166, 0);
    box(ctx, x, y, 17, tall, '#5a2a20'); box(ctx, x + 2, y + 2, 13, tall - 4, town.red[1]); box(ctx, x + 2, y + 2, 1, tall - 4, town.red[0]);
    for (let by = y + 2; by < y + tall - 1; by += 3) { box(ctx, x, by, 1, 1, '#ffd36a'); box(ctx, x + 16, by, 1, 1, '#ffd36a'); }
    [...'WILMA'].forEach((letter, i) => { for (const [shift, color] of [[1, '#8a3a2a'], [0, '#fbe6b8']]) blade[letter].forEach((row, r) => [...row].forEach((bit, c) => { if (bit === '1') box(ctx, x + 5 + c + shift, y + 6 + Y(31 * i, 0) + r + shift, 1, 1, color); })); });
  },
  // the stadium's two signs: there's room up here for GRIZ on the wall, and for a line of dots
  // where the box on top says MONTANA GRIZZLIES
  stadium(ctx) {
    const x = X(633), y = Y(stadiumShape.rim + 16);
    box(ctx, x - 1, y - 1, 21, 7, griz.maroon); box(ctx, x - 1, y - 1, 21, 1, griz.light); box(ctx, x - 1, y + 5, 21, 1, griz.dark);
    pixelText(ctx, 'GRIZ', x + 10, y, griz.cream);
    const px = X(stadiumShape.press.x), py = Y(stadiumShape.press.y);
    box(ctx, px, py, 34, 3, '#ecebe6');
    for (const [from, to] of [[5, 15], [18, 31]]) for (let dot = px + from; dot < px + to; dot += 2) box(ctx, dot, py + 1, 1, 1, griz.maroon);
  },
};
// A house on the avenue at half size: the wall with its shaded side, the gable, two windows
// upstairs, a window and the door downstairs, lit where the town has them lit.
function smallHouse(ctx, side, k, look) {
  const g = avenueHouseGeometry(side, k, look), x0 = X(g.x0), x1 = X(g.x1), base = Y(g.y), w = x1 - x0, h = Math.round(g.h / 2), rise = Math.max(2, Math.round(g.r / 2)), top = base - h;
  const glass = i => (look.lit >> i) & 1 ? town.glass[1] : town.trim[2];
  if (look.chimney) box(ctx, side < 0 ? x0 + 1 : x1 - 3, top - rise - 1, 2, rise, town.brickDark[1]);
  box(ctx, x0, top, w, h, look.wall[1]); box(ctx, side < 0 ? x0 : x1 - 1, top, 1, h, look.wall[2]); box(ctx, x0, base - 1, w, 1, town.stone[2]);
  for (let row = 0; row < rise; row++) {
    const half = Math.round((w / 2 + 1) * (row + 1) / rise), from = Math.round((x0 + x1) / 2 - half), wide = Math.round((x0 + x1) / 2 + half) - from;
    box(ctx, from, top - rise + row, wide, 1, look.roof[1]); box(ctx, from, top - rise + row, 1, 1, look.roof[0]); if (wide > 2) box(ctx, from + wide - 1, top - rise + row, 1, 1, look.roof[2]);
  }
  box(ctx, x0 + 1, top + 1, 2, 2, glass(0)); box(ctx, x1 - 3, top + 1, 2, 2, glass(1));
  if (h > 6) { box(ctx, side < 0 ? x0 + 1 : x1 - 3, base - 4, 2, 2, glass(2)); box(ctx, side < 0 ? x1 - 3 : x0 + 1, base - 4, 2, 3, look.door || town.trim[1]); }
}

// A lamp on the avenue at half size: the post, the lit lantern and its cap.
function smallLamp(ctx, { box: [x, , , h], base }) {
  const lx = X(x + 8), foot = Y(base), top = foot - Math.round((h - 4) / 2);
  box(ctx, lx, top + 3, 1, foot - top - 3, town.post[1]); box(ctx, lx - 1, top + 1, 3, 2, '#ffe8b0'); box(ctx, lx - 1, top, 3, 1, town.post[2]);
}

// The view as runs of one color, [x, y, width, color], worked out the first time it's painted
// and kept. The sky is left clear.
let viewRuns = null;
function townView() {
  if (viewRuns) return viewRuns;
  const { x, far, near, w, h } = roofView, ink = { names: [null], ids: new Map() }, back = new Uint16Array(w * h), front = new Uint16Array(w * h);
  for (const [layer, px, top] of [['far', back, far], ['near', front, near]]) {
    const own = standIn(ink, px, w, h);
    paintTownLayer(standIn(ink, px, w, h, x, top, 2), layer, [x, top, w * 2, h * 2], (item, draw) => {
      // nothing that's wholly behind the deck and its back wall needs drawing
      if (item.box && Y(item.box[1], top) >= 112 && X(item.box[0]) >= 28 && X(item.box[0] + item.box[2]) <= 356) return;
      const house = /^house-([lr])(\d)$/.exec(item.id);
      if (house) return smallHouse(own, house[1] === 'l' ? -1 : 1, +house[2], avenueLooks[house[1] === 'l' ? 'left' : 'right'][house[2] - 1]);
      if (item.id.startsWith('street-lamp-')) return smallLamp(own, item);
      draw(); byHand[item.id]?.(own);
    });
  }
  viewRuns = [];
  for (let y = 0; y < h; y++) for (let from = 0; from < w;) {
    const color = front[y * w + from] || back[y * w + from];
    let to = from + 1;
    while (to < w && (front[y * w + to] || back[y * w + to]) === color) to++;
    if (color) viewRuns.push([from, y, to - from, ink.names[color]]);
    from = to;
  }
  return viewRuns;
}
// The view alone, with nothing of the roof in front of it.
export function paintRoofView(ctx) { for (const [x, y, w, color] of townView()) box(ctx, x, y, w, 1, color); }
function skyline(ctx) {
  // the woods below the roof, wherever the deck and its walls don't cover them
  box(ctx, 0, 70, 384, 140, t.woods);
  paintRoofView(ctx);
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
  skyline(ctx);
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
