import { box } from './people.js';
import { fill } from './room.js';
import { scoutSleeping, scoutAwake, scoutFront, scoutBack, scoutWalking, scoutPlayBow, scoutBall } from './dog.js';

// The house on the same native grid as the arcade: 384 by 256, shown at 2x in the game.
// The layout follows the painted house piece for piece: the A frame with the big window and
// the L on the mountain, the green bookshelf, the stone fireplace, the desk with its monitors,
// the green armchair, the grey sofa on the rug, and Scout's bed.
export const house = { width: 384, height: 256, floor: 152, front: 226, bounds: [16, 152, 370, 228], door: { x: 192, y: 220 } };

const t = {
  sky: ['#6f6aa6', '#9a76a8', '#c9839f', '#e99b92', '#f4b886', '#f7cf8e'],
  pine: ['#3d6b4f', '#2c5540', '#1f4031'], hill: ['#5d8a63', '#4c7655'], far: ['#8a8fb0', '#a99bb6'],
  trim: ['#3b7a62', '#2b5e4b', '#1d4435'],
  plank: ['#d79652', '#c07f43', '#9f6534'],
  beam: ['#b8763f', '#94592d', '#6f4120'],
  plaster: ['#f6e7c8', '#ecd8b2', '#d6bc90'],
  floor: ['#d8955b', '#c4824b', '#a86a3c'],
  shelf: ['#3b7a62', '#2b5e4b', '#1d4435'],
  stone: ['#a8a39a', '#8d887f', '#6c6861'],
  sofa: ['#c2bfb8', '#a6a39d', '#85827c'],
  chair: ['#3b6e5a', '#2b5646', '#1d3e33'],
  cream: ['#fbf1d8', '#efdcb6', '#d3bb8c'],
  wood: ['#b97b45', '#99602f', '#6f421f'],
  gold: ['#f4d08a', '#e3ac4f', '#b07a2e'],
  leaf: ['#7cb35c', '#4f8c46', '#356b37'],
  metal: ['#4a4f63', '#2a2d3a', '#181a22'],
  screen: ['#5fd8b8', '#2b8f7a', '#103a33'],
  fire: ['#ffe08a', '#f7a43c', '#d8562e'],
  rug: ['#f3e6c8', '#e2cfa6', '#bfa477'],
  grass: ['#6aa457', '#4f8c46', '#3a6f39'],
};

const line = (ctx, [x0, y0], [x1, y1], color, w = 1) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) box(ctx, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w, color);
};
const rect = (ctx, x, y, w, h, [light, base, dark]) => { box(ctx, x, y, w, h, base); box(ctx, x, y, w, 1, light); box(ctx, x, y + h - 1, w, 1, dark); };

// The roof edges: the outer green trim runs from the floor corners up past the top of the picture.
const roofLeft = y => 82 - y * 82 / 118, roofRight = y => 302 + y * 82 / 118;

// ---------- objects that own their interactions ----------
export const houseObjects = [
  {
    id: 'desk', kind: 'desk', x: 294, y: 196, w: 74, collision: [294, 180, 74, 16],
    stations: [{
      id: 'desk-chair', pose: 'seatBack', enter: 'seat', facing: 'up',
      approach: { x: 318, y: 214 }, anchor: { x: 318, y: 202 }, wait: { x: 296, y: 214, facing: 'right' },
      hands: [{ x: 306, y: 167 }, { x: 330, y: 167 }], collision: [312, 198, 12, 8],
    }],
  },
  {
    id: 'bookshelf', kind: 'bookshelf', x: 144, y: 84, w: 86, collision: [144, 148, 86, 4],
    stations: [{
      id: 'bookshelf', pose: 'reachUp', enter: 'stand', facing: 'up',
      approach: { x: 186, y: 164 }, anchor: { x: 186, y: 164 }, wait: { x: 212, y: 170, facing: 'left' },
      hands: [{ x: 200, y: 123 }],
    }],
  },
  {
    id: 'dog-bed', kind: 'dogbed', x: 140, y: 156, collision: [128, 148, 24, 10],
    stations: [{
      id: 'dog-bed', pose: 'kneel', enter: 'seat', facing: 'left',
      approach: { x: 168, y: 162 }, anchor: { x: 168, y: 162 }, wait: { x: 182, y: 174, facing: 'left' },
      hands: [{ x: 156, y: 148 }],
    }],
  },
];
const furniture = [
  [76, 146, 52, 16],   // armchair
  [56, 150, 22, 14],   // side table with the mug
  [14, 182, 28, 14],   // big plant
  [10, 206, 138, 16],  // sofa and its lamp table
  [88, 176, 52, 10],   // coffee table
  [236, 148, 60, 8],   // hearth
  [352, 184, 18, 16],  // computer tower
  [334, 196, 20, 10],  // basket
];
export const houseStations = houseObjects.flatMap(o => o.stations.map(s => ({ ...s, object: o.id })));
export const houseObstacles = () => [...houseObjects.flatMap(o => [o.collision, ...o.stations.map(s => s.collision)].filter(Boolean)), ...furniture];

// ---------- the backdrop nobody walks behind ----------
function pine(ctx, x, y, h, color) {
  for (let i = 0; i < h; i += 2) { const w = Math.round(1 + i * .45); box(ctx, x - w, y + i, w * 2 + 1, 2, color); }
  box(ctx, x, y + h, 1, 3, t.pine[2]);
}

function outside(ctx) {
  const bands = [0, 30, 52, 70, 86, 100, 256];
  t.sky.forEach((color, i) => box(ctx, 0, bands[i], 384, bands[i + 1] - bands[i], color));
  // forest round the house
  for (let i = 0; i < 9; i++) { pine(ctx, 6 + i * 9, 40 + (i * 7) % 14, 70, i % 2 ? t.pine[0] : t.pine[1]); pine(ctx, 306 + i * 9, 44 + (i * 5) % 14, 70, i % 2 ? t.pine[1] : t.pine[0]); }
  box(ctx, 0, 226, 384, 30, t.grass[1]);
}

// What's out of the big window: the sky, the sun, Mount Sentinel and the pines.
function windowScene(ctx) {
  const x0 = 104, x1 = 280, y1 = 75;
  const bands = [0, 18, 32, 44, 54, 75];
  t.sky.slice(0, 5).forEach((color, i) => box(ctx, x0, bands[i], x1 - x0, bands[i + 1] - bands[i], color));
  // the sun, a round disc
  for (let dy = -5; dy <= 5; dy++) { const half = Math.round(Math.sqrt(30 - dy * dy)); box(ctx, 216 - half, 31 + dy, half * 2 + 1, 1, '#fbe6a6'); }
  for (const [cx, cy, w] of [[122, 44, 30], [262, 46, 26]]) fill(ctx, [[cx - w, y1], [cx, cy], [cx + w, y1]], t.far[1]);
  fill(ctx, [[146, y1], [194, 33], [244, y1]], t.hill[0]);   // Mount Sentinel with the L
  fill(ctx, [[194, 33], [204, 41], [190, 45]], '#6f9a72');
  box(ctx, 192, 40, 2, 6, '#f3ecd8'); box(ctx, 192, 45, 4, 2, '#f3ecd8');
  for (let i = 0; i < 4; i++) box(ctx, 193 + (i % 2) * 2, 49 + i * 3, 3, 1, '#e8dcc0');
  for (let i = 0; i < 24; i++) pine(ctx, x0 + 3 + i * 7.4, 58 + (i * 5) % 7, 15, i % 3 ? t.pine[1] : t.pine[2]);
}
// The big window's frame and mullions, over the view.
function windowFrame(ctx) {
  const x0 = 104, x1 = 280, y1 = 75;
  box(ctx, x0, 0, 3, y1, t.trim[1]); box(ctx, x1 - 3, 0, 3, y1, t.trim[1]);
  for (const mx of [155, 230]) { box(ctx, mx, 0, 3, y1, t.trim[1]); box(ctx, mx, 0, 1, y1, t.trim[0]); }
  box(ctx, x0, y1 - 3, x1 - x0, 3, t.trim[2]);
}
// What's out of the little window on the right wall.
function littleWindowScene(ctx) {
  box(ctx, 333, 102, 20, 26, t.sky[3]); box(ctx, 333, 114, 20, 14, t.pine[0]);
  pine(ctx, 339, 106, 18, t.pine[1]); pine(ctx, 348, 110, 14, t.pine[2]);
}
// Everything outdoors that the cabin shows: the woods round the A-frame and the view out of both
// windows. With the house painted open, this goes on first and the weather goes over it.
export function houseOutside(ctx) { outside(ctx); windowScene(ctx); littleWindowScene(ctx); }

function frameOn(ctx, x, y, w, h, art) {
  box(ctx, x, y, w, h, t.wood[2]); box(ctx, x + 1, y + 1, w - 2, h - 2, t.wood[0]); box(ctx, x + 2, y + 2, w - 4, h - 4, t.cream[0]);
  art(x + 3, y + 3, w - 6, h - 6);
}
const mountainArt = ctx => (x, y, w, h) => {
  box(ctx, x, y, w, h, '#f0b08f'); box(ctx, x, y + h / 2, w, h / 2, t.hill[1]);
  fill(ctx, [[x, y + h * .7], [x + w * .45, y + h * .2], [x + w, y + h * .75]], '#7f8fae'); box(ctx, x, y + h - 2, w, 2, t.pine[1]);
};
const flowerArt = ctx => (x, y, w, h) => { box(ctx, x, y, w, h, '#efe2c2'); box(ctx, x + w / 2, y + 3, 1, h - 3, t.leaf[2]); box(ctx, x + w / 2 - 1, y + 1, 3, 3, '#d97a7a'); };

// open leaves the glass of both windows clear, for the outdoors to be drawn behind the house
function walls(ctx, open = false) {
  // ceiling planks inside the A, running with the slope
  for (let y = 0; y < 82; y++) {
    const l = Math.max(0, Math.ceil(roofLeft(y))), r = Math.min(384, Math.floor(roofRight(y)));
    for (let x = l; x < r; x++) {
      const k = Math.floor((x < 192 ? x + y * .7 : x - y * .7) / 7);
      box(ctx, x, y, 1, 1, k % 4 === 0 ? t.plank[2] : k % 2 ? t.plank[0] : t.plank[1]);
    }
  }
  // the back wall and the side walls under the roof
  // only inside the roof, so the top corners stay outdoors
  for (let y = 80; y < 152; y++) {
    const l = Math.max(6, Math.round(roofLeft(y)) + 7), r = Math.min(378, Math.round(roofRight(y)) - 7);
    box(ctx, l, y, r - l, 1, y >= 148 ? t.plaster[2] : (y - 84) % 9 === 0 ? t.plaster[0] : t.plaster[1]);
  }
  if (open) ctx.clearRect(104, 0, 176, 75); else windowScene(ctx);
  windowFrame(ctx);
  // the roof trim and the posts that carry it to the floor
  for (let y = -2; y < 122; y++) {
    const l = Math.round(roofLeft(y)), r = Math.round(roofRight(y));
    box(ctx, l - 1, y, 9, 1, t.trim[1]); box(ctx, l + 7, y, 1, 1, t.trim[2]); box(ctx, l - 1, y, 1, 1, t.trim[0]);
    box(ctx, r - 8, y, 9, 1, t.trim[1]); box(ctx, r - 9, y, 1, 1, t.trim[2]); box(ctx, r, y, 1, 1, t.trim[0]);
  }
  box(ctx, 0, 118, 7, 108, t.trim[1]); box(ctx, 6, 118, 1, 108, t.trim[2]);
  box(ctx, 377, 118, 7, 108, t.trim[1]); box(ctx, 377, 118, 1, 108, t.trim[2]);
  // the tie beam across the top and the timber along the top of the walls, with corbels
  rect(ctx, 76, 13, 232, 7, t.beam); for (const bx of [86, 100, 284, 298]) box(ctx, bx, 15, 2, 2, t.gold[1]);
  rect(ctx, 26, 76, 332, 6, t.beam);
  for (const cx of [34, 120, 262, 350]) { box(ctx, cx - 3, 82, 7, 4, t.beam[1]); box(ctx, cx - 2, 86, 5, 2, t.beam[2]); }
  // pictures on the walls
  frameOn(ctx, 52, 94, 18, 14, (x, y, w, h) => { box(ctx, x, y, w, h, '#efe2c2'); for (let i = 0; i < 3; i++) box(ctx, x + 1 + i * 4, y + 3, 3, 3, '#9a8a7a'); });
  frameOn(ctx, 33, 104, 15, 19, mountainArt(ctx));
  frameOn(ctx, 18, 116, 11, 15, flowerArt(ctx));
  frameOn(ctx, 130, 108, 11, 14, flowerArt(ctx));
  frameOn(ctx, 312, 98, 15, 18, mountainArt(ctx));
  frameOn(ctx, 358, 118, 10, 15, mountainArt(ctx));
  // the little window on the right wall
  box(ctx, 331, 100, 24, 30, t.trim[1]);
  if (open) ctx.clearRect(333, 102, 20, 26); else littleWindowScene(ctx);
  box(ctx, 342, 102, 2, 26, t.trim[1]); box(ctx, 333, 114, 20, 1, t.trim[1]);
  // pendant lamps hang from the tie beam in front of the big window
  for (const lx of [130, 254]) {
    box(ctx, lx, 20, 1, 24, t.metal[2]); box(ctx, lx - 4, 44, 9, 2, t.metal[1]);
    box(ctx, lx - 5, 46, 11, 7, t.metal[2]); box(ctx, lx - 4, 47, 9, 5, '#fbe3a0'); box(ctx, lx - 4, 47, 9, 1, '#fff2c8');
  }
}

function bookshelf(ctx) {
  const x = 144, w = 86;
  rect(ctx, x - 2, 84, w + 4, 4, t.shelf);
  box(ctx, x, 88, w, 63, t.shelf[1]); box(ctx, x + 3, 89, w - 6, 40, t.shelf[2]);
  box(ctx, x + 42, 88, 3, 42, t.shelf[1]);                       // middle divider
  const books = ['#b8613f', '#d9b36a', '#5b7fa5', '#8a4b3c', '#e3d3b0', '#6d8f5a', '#c48a4a', '#3f5f70'];
  for (const sy of [101, 115, 129]) {
    box(ctx, x + 3, sy, w - 6, 2, t.shelf[0]);
    for (let bx = x + 4, i = sy; bx < x + w - 5; i++) {
      if (bx >= x + 41 && bx <= x + 45) { bx = x + 46; continue; }
      if (sy === 129 && bx >= 199 && bx <= 212) { bx = 213; continue; }   // a gap where someone small likes to read
      if (sy === 115 && bx >= 162 && bx <= 174) { box(ctx, 162, sy - 7, 12, 7, t.wood[1]); box(ctx, 162, sy - 7, 12, 1, t.wood[0]); box(ctx, 167, sy - 5, 2, 2, t.gold[1]); bx = 176; continue; }
      if (sy === 115 && bx >= 206 && bx <= 214) { box(ctx, 210, sy - 9, 6, 6, '#c9a86a'); box(ctx, 211, sy - 8, 2, 2, '#7fa06a'); box(ctx, 212, sy - 3, 2, 3, t.gold[2]); bx = 218; continue; }
      const bw = 2 + (i % 3 === 0 ? 1 : 0), bh = 8 + (i * 7) % 4, color = books[(i * 5) % books.length];
      if (i % 9 === 4) { box(ctx, bx, sy - 3, 9, 3, color); box(ctx, bx, sy - 5, 8, 2, books[(i + 3) % books.length]); bx += 10; continue; }
      box(ctx, bx, sy - bh, bw, bh, color);
      bx += bw + (i % 4 === 0 ? 1 : 0);
    }
  }
  // cupboards below
  for (let i = 0; i < 4; i++) { const dx = x + 3 + i * 20; box(ctx, dx, 133, 19, 16, t.shelf[2]); box(ctx, dx + 1, 134, 17, 14, t.shelf[1]); box(ctx, dx + (i % 2 ? 2 : 15), 140, 2, 2, t.gold[1]); }
  box(ctx, x, 149, w, 2, t.shelf[2]);
  // pothos trailing over the top corner
  for (const [lx, ly] of [[140, 82], [146, 80], [152, 83], [143, 88], [149, 90], [141, 96], [147, 100], [143, 106], [139, 112], [156, 86], [162, 82]]) {
    box(ctx, lx, ly, 4, 3, t.leaf[0]); box(ctx, lx + 1, ly + 2, 3, 2, t.leaf[1]);
  }
}

function fireplace(ctx) {
  const x = 244, w = 50;
  box(ctx, x, 82, w, 70, t.stone[1]);
  for (let y = 84, row = 0; y < 150; y += 5, row++) for (let bx = x + (row % 2 ? 0 : 5); bx < x + w; bx += 10) {
    box(ctx, bx, y, Math.min(9, x + w - bx), 4, (bx + y) % 3 ? t.stone[0] : t.stone[1]); box(ctx, bx, y + 4, Math.min(9, x + w - bx), 1, t.stone[2]);
  }
  frameOn(ctx, 256, 88, 18, 15, mountainArt(ctx));
  rect(ctx, x - 3, 107, w + 6, 4, t.beam);                                       // mantel
  box(ctx, 279, 99, 5, 8, t.metal[2]); box(ctx, 280, 100, 3, 6, '#fbe3a0');        // lantern
  box(ctx, 286, 101, 5, 6, t.cream[1]); for (const [fx, fy] of [[286, 96], [289, 94], [291, 97]]) box(ctx, fx, fy, 2, 2, '#f4f0e6');
  // firebox with an arched top
  box(ctx, 254, 123, 26, 24, t.stone[2]); box(ctx, 256, 121, 22, 2, t.stone[2]); box(ctx, 258, 119, 18, 2, t.stone[2]);
  box(ctx, 257, 125, 20, 22, '#2a1f1c'); box(ctx, 259, 123, 16, 2, '#2a1f1c');
  box(ctx, 259, 143, 16, 3, t.wood[2]);                                            // logs
  // the hearth step
  rect(ctx, 236, 148, 60, 6, t.stone);
  // pothos hanging beside the chimney
  for (const [lx, ly] of [[236, 90], [232, 96], [238, 100], [233, 106], [237, 112], [234, 118], [239, 124]]) { box(ctx, lx, ly, 4, 3, t.leaf[0]); box(ctx, lx + 1, ly + 2, 3, 2, t.leaf[1]); }
}

function floorAndFront(ctx) {
  const { floor, front } = house;
  box(ctx, 6, floor, 372, front - floor, t.floor[1]);
  for (let y = floor + 4, row = 0; y < front; y += 6, row++) {
    box(ctx, 6, y, 372, 1, t.floor[2]);
    for (let x = 6 + (row * 37) % 60; x < 378; x += 60) box(ctx, x, y - 5, 1, 5, t.floor[2]);
    for (let x = 20 + (row * 53) % 90; x < 370; x += 90) box(ctx, x, y - 3, 8, 1, t.floor[0]);
  }
  // rug in front of the sofa
  box(ctx, 52, 168, 116, 44, t.rug[2]); box(ctx, 54, 170, 112, 40, t.rug[0]);
  box(ctx, 58, 173, 104, 34, t.rug[1]); box(ctx, 60, 175, 100, 30, t.rug[0]);
  for (let x = 54; x < 166; x += 3) { box(ctx, x, 166, 1, 2, t.rug[1]); box(ctx, x, 212, 1, 2, t.rug[1]); }
  // the door mat and the front edge of the floor
  rect(ctx, 172, 217, 40, 7, t.wood); box(ctx, 174, 219, 36, 3, '#b88a5a');
  box(ctx, 0, front, 384, 4, t.trim[1]); box(ctx, 0, front, 384, 1, t.trim[0]);
  // stone steps down to the yard, planters either side
  rect(ctx, 164, 230, 56, 8, t.stone); rect(ctx, 160, 238, 64, 9, t.stone); box(ctx, 156, 247, 72, 9, t.stone[2]);
  for (const px of [130, 234]) {
    rect(ctx, px, 236, 20, 12, t.wood);
    for (let i = 0; i < 6; i++) { box(ctx, px + 1 + i * 3, 231 + (i % 2) * 2, 4, 4, t.leaf[1]); box(ctx, px + 2 + i * 3, 230 + (i % 2) * 2, 2, 2, '#f0a0a8'); }
  }
  // grass with little yellow flowers and stones
  for (let i = 0; i < 40; i++) { const gx = (i * 47) % 384, gy = 238 + (i * 13) % 16; if (gx > 150 && gx < 232) continue; box(ctx, gx, gy, 1, 2, t.grass[2]); if (i % 4 === 0) box(ctx, gx + 1, gy - 1, 2, 2, '#f2d35a'); }
  for (const [sx, sy] of [[60, 244], [330, 242]]) { box(ctx, sx, sy, 9, 5, t.stone[1]); box(ctx, sx + 1, sy, 7, 1, t.stone[0]); }
}

// With outside off, the outdoors is left clear all round the A-frame and in both windows, so the
// game can paint it behind the house with the weather on it.
export function paintHouse(ctx, { outside: outdoors = true } = {}) {
  if (outdoors) outside(ctx);
  walls(ctx, !outdoors);
  bookshelf(ctx);
  fireplace(ctx);
  floorAndFront(ctx);
}

// ---------- sortable furniture ----------
function floorLamp(ctx) {
  box(ctx, 104, 132, 7, 2, t.trim[2]); box(ctx, 106, 96, 2, 36, t.trim[1]);
  line(ctx, [107, 96], [112, 90], t.trim[1], 2); box(ctx, 112, 89, 8, 2, t.trim[1]); box(ctx, 119, 90, 2, 4, t.trim[1]);
  box(ctx, 116, 94, 8, 6, t.metal[2]); box(ctx, 117, 95, 6, 4, '#fbe3a0');
}

function armchair(ctx) {
  const x = 76, y = 162;
  box(ctx, x + 4, y - 40, 44, 26, t.chair[1]);                                   // back
  for (let i = x + 6; i < x + 46; i += 4) box(ctx, i, y - 39, 1, 24, t.chair[2]);
  box(ctx, x + 4, y - 40, 44, 1, t.chair[0]); box(ctx, x + 6, y - 42, 40, 2, t.chair[1]);
  box(ctx, x + 12, y - 44, 26, 10, t.cream[1]); for (let i = 0; i < 4; i++) box(ctx, x + 14 + i * 6, y - 44, 2, 10, '#b8b0a0');   // throw over the back
  box(ctx, x + 14, y - 34, 22, 3, t.cream[2]);
  box(ctx, x + 6, y - 18, 40, 10, t.chair[0]); box(ctx, x + 6, y - 18, 40, 1, '#5a8f78');                       // seat cushion
  for (const ax of [x, x + 42]) { box(ctx, ax, y - 26, 10, 22, t.chair[1]); box(ctx, ax, y - 26, 10, 2, t.chair[0]); for (let i = 1; i < 9; i += 3) box(ctx, ax + i, y - 23, 1, 18, t.chair[2]); }
  box(ctx, x + 2, y - 6, 48, 6, t.chair[2]); box(ctx, x + 4, y - 1, 3, 1, t.wood[2]); box(ctx, x + 45, y - 1, 3, 1, t.wood[2]);
}

function sideTable(ctx) {
  const x = 58, y = 163;
  rect(ctx, x, y - 18, 20, 4, t.wood); box(ctx, x + 2, y - 14, 3, 14, t.wood[2]); box(ctx, x + 15, y - 14, 3, 14, t.wood[2]); box(ctx, x + 2, y - 6, 16, 2, t.wood[1]);
  box(ctx, x + 12, y - 23, 5, 5, t.cream[0]); box(ctx, x + 17, y - 22, 2, 3, t.cream[0]);                       // mug
  box(ctx, x + 2, y - 24, 8, 6, '#c96f4a'); box(ctx, x + 3, y - 24, 6, 1, '#e08a62');                           // little pot
  for (const [lx, ly] of [[x + 1, y - 31], [x + 5, y - 33], [x + 8, y - 29], [x + 2, y - 27]]) box(ctx, lx, ly, 4, 4, t.leaf[(lx + ly) % 2]);
}

// One broad pointed leaf on whole pixels: a long oval rotated to angle a (0 points right, up is
// negative), starting at its stem. The half facing up is lit, the midrib is dark.
function leaf(ctx, sx, sy, a, len = 13, wide = 3.2) {
  const ux = Math.cos(a), uy = Math.sin(a), cx = sx + ux * len / 2, cy = sy + uy * len / 2, r = len / 2 + 1;
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    const dx = x + .5 - cx, dy = y + .5 - cy, along = dx * ux + dy * uy, across = -dx * uy + dy * ux;
    // pointed at the tip, rounder at the base
    const half = wide * Math.sqrt(Math.max(0, 1 - (along / (len / 2)) ** 2)) * (along > 0 ? 1 - along / len : 1);
    if (Math.abs(across) > half) continue;
    const up = across * (ux >= 0 ? -1 : 1) > 0;
    box(ctx, x, y, 1, 1, Math.abs(across) < .6 && along > -len / 2 + 1 ? t.leaf[2] : up ? t.leaf[0] : t.leaf[1]);
  }
}

// The big leafy plant in the corner, like the painting: broad leaves fanning out of a terracotta pot.
function bigPlant(ctx) {
  const x = 28, y = 196, top = y - 17;
  const stems = [[-1.6, 30], [-2.05, 26], [-1.15, 26], [-2.5, 20], [-0.7, 20], [-2.85, 12], [-0.3, 12], [-1.8, 18], [-1.35, 18]];
  for (const [a, h] of stems) {
    const ex = x + Math.cos(a) * h * .5, ey = top + Math.sin(a) * h * .5;
    for (let i = 0; i <= 16; i++) box(ctx, Math.round(x + (ex - x) * i / 16), Math.round(top + (ey - top) * i / 16), 1, 1, t.leaf[2]);
    leaf(ctx, ex, ey, a, 12 + h * .15, 3.4);
  }
  box(ctx, x - 10, y - 17, 20, 3, '#d27a52'); box(ctx, x - 10, y - 17, 20, 1, '#e08a62');
  box(ctx, x - 9, y - 14, 18, 14, '#b8613f'); box(ctx, x + 4, y - 14, 5, 14, '#984c30'); box(ctx, x - 9, y - 1, 18, 1, '#7a3a24');
}
function sofa(ctx) {
  const x = 32, y = 222, w = 114;
  // seat and cushions seen behind the low back, then the back, then the arms
  box(ctx, x + 10, y - 30, w - 20, 10, t.sofa[0]); for (const cx of [x + 48, x + 86]) box(ctx, cx, y - 30, 1, 10, t.sofa[2]);
  box(ctx, x + 12, y - 38, 18, 10, t.cream[0]); box(ctx, x + 26, y - 36, 16, 9, t.chair[1]); box(ctx, x + 27, y - 35, 14, 1, t.chair[0]);   // pillows
  box(ctx, x + 4, y - 22, w - 8, 20, t.sofa[1]); box(ctx, x + 4, y - 22, w - 8, 2, t.sofa[0]); box(ctx, x + 4, y - 4, w - 8, 2, t.sofa[2]);
  for (const ax of [x, x + w - 12]) { box(ctx, ax, y - 30, 12, 28, t.sofa[1]); box(ctx, ax, y - 30, 12, 3, t.sofa[0]); box(ctx, ax + (ax === x ? 0 : 11), y - 27, 1, 25, t.sofa[2]); }
  // throw blanket over the back
  box(ctx, x + 40, y - 24, 30, 22, t.cream[1]); for (let i = 0; i < 4; i++) box(ctx, x + 43 + i * 7, y - 24, 2, 22, '#a8a090');
  for (let i = 0; i < 10; i++) box(ctx, x + 41 + i * 3, y - 2, 1, 2, t.cream[2]);
  box(ctx, x + 6, y - 2, 4, 2, t.wood[2]); box(ctx, x + w - 10, y - 2, 4, 2, t.wood[2]);
}

function lampTable(ctx) {
  const x = 12, y = 222;
  rect(ctx, x, y - 16, 20, 4, t.wood); box(ctx, x + 2, y - 12, 3, 12, t.wood[2]); box(ctx, x + 15, y - 12, 3, 12, t.wood[2]);
  box(ctx, x + 8, y - 26, 4, 10, t.trim[2]); box(ctx, x + 6, y - 18, 8, 2, t.trim[1]);
  fill(ctx, [[x + 4, y - 26], [x + 7, y - 38], [x + 13, y - 38], [x + 16, y - 26]], '#f8e2a8'); box(ctx, x + 4, y - 27, 12, 1, '#e3c47a');
}

function coffeeTable(ctx) {
  const x = 88, y = 186;
  rect(ctx, x, y - 14, 52, 5, t.wood); box(ctx, x, y - 9, 52, 2, t.wood[2]);
  box(ctx, x + 3, y - 7, 3, 7, t.wood[2]); box(ctx, x + 46, y - 7, 3, 7, t.wood[2]);
  box(ctx, x + 6, y - 18, 12, 4, t.chair[1]); box(ctx, x + 6, y - 18, 12, 1, t.chair[0]);                       // book
  box(ctx, x + 22, y - 24, 7, 10, t.metal[2]); box(ctx, x + 23, y - 22, 5, 6, '#fbe3a0'); box(ctx, x + 24, y - 26, 3, 2, t.gold[2]);   // lantern
  box(ctx, x + 34, y - 22, 8, 8, t.cream[0]); for (const [fx, fy] of [[x + 32, y - 27], [x + 36, y - 29], [x + 40, y - 27], [x + 35, y - 25]]) { box(ctx, fx, fy, 4, 4, '#f0a0a8'); box(ctx, fx + 1, fy + 1, 2, 2, '#d97a8a'); }
}

// A round cream bed with a green cushion. The back of the rim draws behind Scout, the front over.
function dogBed(ctx, o) {
  const { x, y } = o;
  box(ctx, x - 13, y - 9, 26, 4, t.cream[1]); box(ctx, x - 12, y - 10, 24, 1, t.cream[0]); box(ctx, x - 14, y - 7, 28, 2, t.cream[1]);
  box(ctx, x - 11, y - 6, 22, 5, t.chair[0]); box(ctx, x - 10, y - 6, 20, 1, '#5a8f78');
}
function dogBedRim(ctx, o) {
  const { x, y } = o;
  box(ctx, x - 14, y - 4, 28, 4, t.cream[1]); box(ctx, x - 14, y - 4, 28, 1, t.cream[0]); box(ctx, x - 13, y, 26, 1, t.cream[2]);
  for (let i = -12; i < 12; i += 3) box(ctx, x + i, y - 2, 1, 1, t.cream[2]);
}
function desk(ctx, o, frame) {
  const { x, y, w } = o;
  // monitors on arms behind the desk top: two big, two small, one on the arm at the end
  box(ctx, x + 63, y - 50, 3, 28, t.metal[1]); box(ctx, x + 56, y - 50, 9, 2, t.metal[1]);
  for (const sx of [x + 21, x + 43]) { box(ctx, sx, y - 30, 3, 8, t.metal[1]); box(ctx, sx - 3, y - 23, 9, 1, t.metal[2]); }
  const screens = [[x + 12, y - 58, 20, 13], [x + 34, y - 60, 20, 14], [x + 10, y - 43, 22, 13], [x + 33, y - 44, 22, 14], [x + 56, y - 48, 12, 11]];
  screens.forEach(([sx, sy, sw, sh], i) => {
    box(ctx, sx, sy, sw, sh, t.metal[2]); box(ctx, sx + 1, sy + 1, sw - 2, sh - 2, t.screen[2]);
    for (let r = 0; r < sh - 4; r += 2) box(ctx, sx + 2, sy + 2 + r, (sw - 4) * (((r + i * 3 + frame) % 5) + 3) / 8, 1, r % 4 ? t.screen[1] : t.screen[0]);
  });
  box(ctx, x + 21, y - 45, 2, 2, t.metal[1]); box(ctx, x + 43, y - 46, 2, 2, t.metal[1]);
  // desk lamp and books at the left end
  box(ctx, x + 2, y - 40, 2, 20, t.metal[1]); box(ctx, x + 2, y - 42, 7, 2, t.metal[1]); box(ctx, x + 6, y - 42, 6, 5, t.metal[2]); box(ctx, x + 7, y - 38, 4, 1, '#fbe3a0');
  box(ctx, x + 2, y - 23, 12, 3, '#6d8f5a'); box(ctx, x + 3, y - 26, 10, 3, '#e3d3b0');
  // the top, a keyboard, mouse and a mug with a pine on it
  rect(ctx, x, y - 22, w, 6, t.wood); box(ctx, x, y - 16, w, 2, t.wood[2]);
  box(ctx, x + 16, y - 21, 22, 3, t.metal[1]); box(ctx, x + 17, y - 21, 20, 1, '#5fd8b8');
  box(ctx, x + 42, y - 20, 3, 2, t.metal[1]); box(ctx, x + 52, y - 25, 5, 5, t.cream[0]); box(ctx, x + 53, y - 23, 3, 2, t.leaf[2]);
  // drawers at both ends
  for (const dx of [x + 2, x + w - 18]) { box(ctx, dx, y - 14, 16, 14, t.wood[1]); box(ctx, dx, y - 14, 16, 1, t.wood[0]); box(ctx, dx + 1, y - 8, 14, 1, t.wood[2]); box(ctx, dx + 7, y - 12, 2, 1, t.gold[1]); box(ctx, dx + 7, y - 5, 2, 1, t.gold[1]); }
}

function deskChairSeat(ctx, s) {
  const { x, y } = s.anchor;
  box(ctx, x - 7, y - 11, 14, 3, t.wood[0]); box(ctx, x - 7, y - 8, 14, 2, t.wood[2]);
  box(ctx, x - 6, y - 6, 2, 6, t.wood[2]); box(ctx, x + 4, y - 6, 2, 6, t.wood[2]);
}
// The chair back stands between the camera and whoever sits in it, so it draws after them.
function deskChairBack(ctx, s) {
  const { x, y } = s.anchor;
  box(ctx, x - 7, y - 22, 2, 14, t.wood[1]); box(ctx, x + 5, y - 22, 2, 14, t.wood[1]);
  box(ctx, x - 7, y - 24, 14, 3, t.wood[0]); box(ctx, x - 5, y - 17, 10, 2, t.wood[1]);
}

function tower(ctx) {
  const x = 352, y = 200;
  box(ctx, x, y - 32, 16, 32, t.metal[2]); box(ctx, x + 1, y - 31, 14, 30, t.metal[1]);
  for (const fy of [y - 27, y - 18, y - 9]) { box(ctx, x + 4, fy, 8, 7, '#1d6f73'); box(ctx, x + 5, fy + 1, 6, 5, '#54e3e7'); box(ctx, x + 7, fy + 3, 2, 1, t.metal[2]); }
}

function basket(ctx) {
  const x = 334, y = 206;
  box(ctx, x, y - 12, 20, 12, '#c9a06a'); for (let i = 0; i < 5; i++) box(ctx, x, y - 11 + i * 2, 20, 1, '#a8804e');
  box(ctx, x + 2, y - 16, 14, 5, t.cream[1]); box(ctx, x + 4, y - 16, 2, 8, '#b8b0a0');
}

function fire(ctx, frame) {
  const f = frame % 4, h = [0, 2, 1, 3][f];
  box(ctx, 260, 134 - h, 14, 9 + h, t.fire[2]); box(ctx, 262, 131 - h, 10, 10, t.fire[1]); box(ctx, 264, 129 - h + (f % 2), 6, 9, t.fire[0]);
  box(ctx, 266 + (f % 2 ? 2 : -2), 127 - h, 2, 3, t.fire[1]);
}

// ---------- Scout ----------
// Scout keeps the same day as the town: home on the bed, out the door to chase squirrels,
// back in and asleep again. The phases match scoutMoment in scout.js.
export const scoutBed = { x: 140, y: 155 };
const scoutDoor = { x: 192, y: 236 };
export function scoutAt(lifeTime, scoutSpeed = 1.55) {
  const phase = Math.max(0, lifeTime) * scoutSpeed / 1000 % 90;
  const lerp = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
  if (phase >= 8 && phase < 66) return { home: false };
  if (phase >= 6.6 && phase < 8) return { home: true, walking: true, ...lerp(scoutBed, scoutDoor, (phase - 6.6) / 1.4), f: 1 };
  if (phase >= 66 && phase < 67.6) return { home: true, walking: true, ...lerp(scoutDoor, scoutBed, (phase - 66) / 1.6), f: -1 };
  return { home: true, ...scoutBed };
}

// ---------- layers ----------
export function houseLayers(frame, time, life) {
  const bed = houseObjects.find(o => o.id === 'dog-bed'), deskO = houseObjects.find(o => o.id === 'desk'), chair = deskO.stations[0];
  const layers = [
    { y: 0, draw: ctx => fire(ctx, frame) },
    { y: 136, draw: floorLamp },
    { y: 162, draw: armchair },
    { y: 163, draw: sideTable },
    { y: 196, draw: bigPlant },
    { y: 222, draw: sofa },
    { y: 222.5, draw: lampTable },
    { y: 186, draw: coffeeTable },
    { y: bed.y - 0.2, draw: ctx => dogBed(ctx, bed) },
    { y: bed.y + 0.2, draw: ctx => dogBedRim(ctx, bed) },
    { y: deskO.y, draw: ctx => desk(ctx, deskO, frame) },
    { y: chair.anchor.y - 0.1, draw: ctx => deskChairSeat(ctx, chair) },
    { y: chair.anchor.y + 0.1, draw: ctx => deskChairBack(ctx, chair) },
    { y: 200, draw: tower },
    { y: 206, draw: basket },
  ];
  // Scout and her ball come from the house's own Scout, who keeps the town's day.
  const scout = life?.scout, ball = life?.ball, k = Math.floor(time / 160);
  if (ball && !ball.held) layers.push({ y: ball.y, actor: true, draw: ctx => scoutBall(ctx, Math.round(ball.x), Math.round(ball.y), ball.roll ? Math.floor(time / 70) : 0) });
  if (scout && !scout.hidden) {
    const x = Math.round(scout.x), y = Math.round(scout.y), onSeat = scout.where === 'seat' || scout.hop;
    // on the chair she sorts just in front of it; on the bed between the bed and its front rim
    const sortY = onSeat ? 162.2 : scout.where === 'bed' && scout.mode !== 'walk' ? bed.y : y;
    layers.push({ y: sortY, actor: true, draw: ctx => {
      const moving = ['walk', 'run', 'carry'].includes(scout.mode) && scout.route.length;
      if (moving) {
        const fk = Math.floor(time / (scout.mode === 'run' ? 80 : 120));
        if (scout.dir === 'down') scoutFront(ctx, x, y, fk);
        else if (scout.dir === 'up') scoutBack(ctx, x, y, fk);
        else scoutWalking(ctx, x, y, scout.f, fk);
        if (life.ball.held && scout.dir !== 'up') scoutBall(ctx, scout.dir === 'down' ? x : x + scout.f * 16, scout.dir === 'down' ? y - 11 : y - 12, 0);
      } else if (scout.mode === 'bow') scoutPlayBow(ctx, x, y, scout.f, k);
      else if (scout.mode === 'awake') scoutAwake(ctx, bed.x, bed.y - 2, 1, k);
      else if (scout.where === 'bed') scoutSleeping(ctx, bed.x, bed.y - 2, 1, Math.floor(time / 900) % 2);
      else if (scout.where === 'seat') scoutSleeping(ctx, x, y, 1, Math.floor(time / 900) % 2);
      else scoutWalking(ctx, x, y, scout.f, 0);
    } });
  }  return layers;
}
