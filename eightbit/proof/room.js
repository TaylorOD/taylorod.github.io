import { box } from './people.js';
import { pixelText, textWidth } from './font.js';
import { pinballPoint, pinballSize, drawPinball, drawCabinet } from './props.js';
export { pinballPoint, pinballSize };

// One grid for the whole room: 384 by 256 native pixels, shown at a whole number scale.
// Floor y is screen y. Heights lift straight up. Real depth is drawn at half size.
export const room = { width: 384, height: 256, floor: 122, bounds: [8, 136, 376, 252], door: { x: 208, y: 244 } };

// Three tones per material, no gradients, no transparency.
export const tones = {
  brick: ['#c9684d', '#b4523b', '#953f2e'], mortar: '#d17f60',
  trim: ['#43785b', '#2f5a46', '#1f3f33'],
  gold: ['#f4d08a', '#e3ac4f', '#b07a2e'],
  floor: ['#e48a6b', '#d9795b', '#c86a4e'],
  wood: ['#ad6f3f', '#8b5331', '#64391f'],
  felt: ['#529a5c', '#3f7a4a', '#2d5c37'],
  metal: ['#4a4f63', '#2a2d3a', '#181a22'],
  leaf: ['#6aa457', '#3f7d43', '#2c5e33'],
  cream: ['#fbf0d0', '#f3dfb0', '#d9c08a'],
  rug: ['#9a4048', '#7a2f35', '#5c2328'],
  chrome: '#c9cdd8',
};

// Marquees use the full names, split where the name splits naturally, like FIGHT TERMINAL in the painting.
export const projects = [
  { id: 'lilgotchi', lines: ['LILGOTCHI'], name: 'lilgotchi', body: ['#e27a9c', '#c85a80', '#9e4363'], screen: 'pet' },
  { id: 'snowcrust', lines: ['SNOW', 'CRUST'], name: 'snowcrust', body: ['#5fb3a6', '#3e8f86', '#2c6c66'], screen: 'peak' },
  { id: 'relay', lines: ['RELAY'], name: 'relay', body: ['#f2b452', '#e39a2e', '#b67520'], screen: 'net' },
  { id: 'fight', lines: ['FIGHT', 'TERMINAL'], name: 'fight terminal', body: ['#de6a5c', '#c8453d', '#98322c'], screen: 'fight' },
  { id: 'sweat', lines: ['GAME &', 'SWEAT'], name: 'mr game and sweat', body: ['#a9ad55', '#8a8f3c', '#676b2b'], screen: 'heart' },
  { id: 'moonbean', lines: ['MOON', 'BEAN'], name: 'moonbean coffee', body: ['#5b6cb0', '#3a4a8a', '#2a376a'], screen: 'moon' },
  { id: 'reachoutt', lines: ['REACH', 'OUTT'], name: 'reachoutt', body: ['#4fae7a', '#2f8a5a', '#226845'], screen: 'wave' },
];
export const marqueeInner = 32;

// A tread end at angle a sits at (cos a, sin a / 2) times the radius, since depth is drawn at half size.
export const stair = { cx: 352, steps: 20, top: 12, bottom: 232, radius: 26, sort: 245 };
export function tread(i) {
  const a = i * .62 + .4, y = Math.round(stair.bottom - i * (stair.bottom - stair.top) / stair.steps);
  const at = (r, da = 0) => [stair.cx + Math.cos(a + da) * r, y + Math.sin(a + da) * r / 2];
  const [fx, fy] = at(stair.radius * .55);
  return { i, a, y, at, near: Math.sin(a) > 0, foot: { x: Math.round(fx), y: Math.round(fy) } };
}

// Every interactive prop lives here. Drawing, collision, approach, seats, hands and
// layers all read from these records, so there is one source of truth per object.
const cabinetX = i => 78 + i * 36;
const { length: PL, width: PW } = pinballSize;
export const objects = [
  ...projects.map((project, i) => ({
    id: `cabinet-${project.id}`, kind: 'cabinet', project, x: cabinetX(i), y: room.floor,
    collision: [cabinetX(i) - 17, room.floor - 10, 34, 10],
    stations: [{
      id: `stool-${project.id}`, pose: 'seatBack', enter: 'seat', facing: 'up',
      approach: { x: cabinetX(i), y: 146 }, anchor: { x: cabinetX(i), y: room.floor + 10 },
      wait: i < projects.length - 1 ? { x: cabinetX(i) + 26, y: 150, facing: 'left' } : { x: cabinetX(i) - 26, y: 150, facing: 'right' },
      hands: [{ x: cabinetX(i) - 12, y: room.floor - 24 }, { x: cabinetX(i) + 12, y: room.floor - 24 }],
      collision: [cabinetX(i) - 6, room.floor + 6, 12, 6],
    }],
  })),
  ...[[34, 128], [24, 160], [14, 192]].map(([x, y], i) => {
    const o = { id: `pinball-${i}`, kind: 'pinball', x, y, art: i };
    const [hx, hy] = pinballPoint(o, PL - 1, PW - 1, pinballSize.rail);
    return {
      ...o, collision: [x - 16, y + 1, 32, 19],
      stations: [{
        id: `pinball-${i}`, pose: 'pinballBack', enter: 'stand', facing: 'up',
        approach: { x: Math.round(hx + 17), y: Math.round(hy + 20.5) }, anchor: { x: Math.round(hx + 17), y: Math.round(hy + 20.5) },
        wait: { x: x + 44, y: y + 30, facing: 'left' },
        hands: [{ x: Math.round(hx), y: Math.round(hy) }],
      }],
    };
  }),
  {
    id: 'poker', kind: 'poker', x: 268, y: 178, w: 80, d: 26, height: 20,
    collision: [228, 165, 80, 26],
    stations: [{
      id: 'poker-seat', pose: 'seatSide', enter: 'seat', seat: 7, surface: 20, facing: 'right',
      approach: { x: 222, y: 200 }, anchor: { x: 222, y: 178 },
      wait: { x: 200, y: 212, facing: 'up' },
      hands: [{ x: 234, y: 178 - 21 }],
      collision: [213, 172, 14, 8],
    }],
  },
  {
    // The L shaped bar. Sam works inside the lower part, below the long counter and left of
    // the short side. Customers stand on the far side, so the counter hides their legs.
    id: 'bar', kind: 'bar', counter: { x: 72, w: 114, back: 204, front: 216, height: 22 }, side: { x: 172, w: 14, front: 248 },
    collision: [72, 204, 114, 12], extra: [[172, 216, 14, 32]],
    stations: [
      { id: 'bar-front', pose: 'counterFront', enter: 'stand', facing: 'down', approach: { x: 113, y: 196 }, anchor: { x: 113, y: 196 },
        wait: { x: 140, y: 190, facing: 'left' }, hands: [{ x: 103, y: 184 }, { x: 125, y: 184 }], handsSort: 216.5 },
      { id: 'bar-taps', pose: 'counterBack', enter: 'stand', facing: 'up', staff: true, approach: { x: 128, y: 224 }, anchor: { x: 128, y: 224 },
        wait: { x: 128, y: 230, facing: 'up' }, hands: [{ x: 116, y: 193 }, { x: 141, y: 193 }] },
      { id: 'bar-register', pose: 'counterBack', enter: 'stand', facing: 'up', staff: true, approach: { x: 94, y: 224 }, anchor: { x: 94, y: 224 },
        wait: { x: 94, y: 230, facing: 'up' }, hands: [{ x: 82, y: 193 }, { x: 107, y: 193 }] },
    ],
  },
  {
    id: 'stairs', kind: 'stairs', collision: [324, 136, 56, 114],
    stations: [{ id: 'stairs-up', pose: 'climb', enter: 'climb', facing: 'right', approach: { x: 314, y: 244 }, anchor: tread(0).foot,
      wait: { x: 296, y: 236, facing: 'right' }, hands: [] }],
  },
];
export const photoCamera = { x: 257, y: 234 };
export const fixtures = [
  { id: 'plants', collision: [[40, 112, 12, 10], [320, 112, 12, 10]] },
  { id: 'poker-chair-right', collision: [[308, 172, 14, 8]] },
  { id: 'photo-camera', collision: [[250, 231, 14, 4]] },
];

export const stations = objects.flatMap(o => o.stations.map(s => ({ ...s, object: o.id })));

export function obstacles() {
  return [
    ...objects.flatMap(o => [o.collision, ...(o.extra || []), ...o.stations.map(s => s.collision)].filter(Boolean)),
    ...fixtures.flatMap(f => f.collision),
  ];
}

function rect(ctx, x, y, w, h, [light, base, dark], edge = true) {
  box(ctx, x, y, w, h, base);
  if (edge) { box(ctx, x, y, w, 1, light); box(ctx, x, y + h - 1, w, 1, dark); }
}

// Fills a polygon on whole pixels, sampling pixel centers, so angled shapes stay crisp.
export function fill(ctx, points, color) {
  const ys = points.map(p => p[1]), top = Math.floor(Math.min(...ys)), bottom = Math.ceil(Math.max(...ys));
  for (let y = top; y < bottom; y++) {
    const yc = y + .5, xs = [];
    points.forEach(([x0, y0], i) => {
      const [x1, y1] = points[(i + 1) % points.length];
      if ((y0 <= yc && y1 > yc) || (y1 <= yc && y0 > yc)) xs.push(x0 + (yc - y0) * (x1 - x0) / (y1 - y0));
    });
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const start = Math.ceil(xs[k] - .5), end = Math.floor(xs[k + 1] - .5);
      if (end >= start) box(ctx, start, y, end - start + 1, 1, color);
    }
  }
}
function line(ctx, [x0, y0], [x1, y1], color, thick = 1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) box(ctx, Math.round(x0 + (x1 - x0) * s / steps), Math.round(y0 + (y1 - y0) * s / steps), thick, thick, color);
}

function stoolTop(ctx, s) {
  const { x, y } = s.anchor;
  box(ctx, x - 6, y - 10, 12, 3, tones.wood[0]); box(ctx, x - 5, y - 11, 10, 1, tones.wood[0]);
}
function stoolFront(ctx, s) {
  const { x, y } = s.anchor;
  box(ctx, x - 6, y - 7, 12, 2, tones.wood[2]);
  box(ctx, x - 5, y - 5, 2, 5, tones.metal[1]); box(ctx, x + 3, y - 5, 2, 5, tones.metal[1]);
  box(ctx, x - 1, y - 5, 2, 4, tones.metal[2]);
  box(ctx, x - 5, y - 3, 10, 1, tones.gold[2]);
}

function chairSide(ctx, x, y, facing = 1) {
  const r = (dx, dy, w, h, c) => box(ctx, facing > 0 ? x + dx : x - dx - w, y + dy, w, h, c);
  r(-9, -30, 3, 30, tones.trim[1]); r(-9, -30, 1, 30, tones.trim[0]);          // back post
  r(-9, -26, 3, 10, tones.trim[2]);
  r(-8, -8, 14, 2, tones.wood[0]); r(-8, -6, 14, 1, tones.wood[2]);              // seat
  r(-7, -5, 2, 5, tones.trim[2]); r(3, -5, 2, 5, tones.trim[2]);                 // legs
}

// A chair on the far side of the table, facing the room. Only the back shows above the rim.
function chairBack(ctx, x, y) {
  box(ctx, x - 7, y - 29, 14, 3, tones.trim[1]); box(ctx, x - 7, y - 29, 14, 1, tones.trim[0]); box(ctx, x - 8, y - 28, 1, 2, tones.gold[1]); box(ctx, x + 7, y - 28, 1, 2, tones.gold[1]);
  box(ctx, x - 7, y - 26, 2, 20, tones.trim[2]); box(ctx, x + 5, y - 26, 2, 20, tones.trim[2]);
  box(ctx, x - 5, y - 24, 10, 8, tones.trim[1]); box(ctx, x - 3, y - 22, 6, 4, tones.gold[2]); box(ctx, x - 2, y - 21, 4, 2, tones.gold[1]);
}

// The poker table is a true oval: a gold rim, felt with a betting line, chips at every seat,
// community cards in the middle, and a curved apron on gold tipped legs.
const ovalHalf = (rx, ry, dy) => rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2));
function oval(ctx, cx, cy, rx, ry, color) {
  for (let y = Math.floor(cy - ry); y < cy + ry; y++) {
    const h = ovalHalf(rx, ry, y + .5 - cy), l = Math.round(cx - h), r = Math.round(cx + h);
    if (r > l) box(ctx, l, y, r - l, 1, typeof color === 'function' ? color(y) : color);
  }
}
function ovalLine(ctx, cx, cy, rx, ry, color) {
  const top = Math.floor(cy - ry), bottom = Math.ceil(cy + ry) - 1;
  for (let y = top; y <= bottom; y++) {
    const h = ovalHalf(rx, ry, y + .5 - cy), l = Math.round(cx - h), r = Math.round(cx + h) - 1;
    if (y === top || y === bottom) box(ctx, l, y, r - l + 1, 1, color);
    else { box(ctx, l, y, 1, 1, color); box(ctx, r, y, 1, 1, color); }
  }
}
const chip = { red: '#c8453d', white: '#f2f0e6', gold: '#e3ac4f', blue: '#3a6fb0' };
const chipSide = { '#c8453d': '#98322c', '#f2f0e6': '#c9c4b0', '#e3ac4f': '#b07a2e', '#3a6fb0': '#2a4f80' };
// One pixel per chip, shaded on the right like a short cylinder, with a shadow on the felt.
function chips(ctx, x, y, colors) {
  box(ctx, x, y + 1, 4, 1, tones.felt[2]);
  colors.forEach((c, i) => { box(ctx, x, y - i, 4, 1, c); box(ctx, x + 3, y - i, 1, 1, chipSide[c]); });
}
function card(ctx, x, y, face) {
  if (face) { box(ctx, x, y, 4, 6, tones.cream[0]); box(ctx, x, y + 5, 4, 1, tones.cream[2]); box(ctx, x + 1, y + 2, 2, 2, face); }
  else { box(ctx, x, y, 4, 6, '#2f5a9a'); box(ctx, x + 1, y + 1, 2, 4, '#5b86c4'); box(ctx, x, y + 5, 4, 1, '#1f3d6a'); }
}
export function pokerTop(o) { return { cx: o.x, cy: o.y - o.height, rx: o.w / 2, ry: o.d / 2 }; }
function pokerSurface(ctx, o, frame) {
  const { cx, cy, rx, ry } = pokerTop(o);
  oval(ctx, cx, cy, rx, ry, y => y < cy - ry + 2 ? tones.gold[0] : tones.gold[1]);
  oval(ctx, cx, cy, rx - 3, ry - 2, y => y < cy - 4 ? tones.felt[0] : tones.felt[1]);
  ovalLine(ctx, cx, cy, rx - 11, ry - 5, '#8cc48f');
  // five community cards, two still face down
  ['#c8453d', '#1f2632', '#c8453d', null, null].forEach((face, i) => card(ctx, cx - 12 + i * 5, cy - 3, face));
  // chips at each seat and the pot
  chips(ctx, cx - 20, cy - 5, [chip.red, chip.red, chip.white]); chips(ctx, cx - 15, cy - 5, [chip.white, chip.white]);
  chips(ctx, cx + 16, cy - 5, [chip.gold, chip.gold, chip.red]); chips(ctx, cx + 11, cy - 5, [chip.blue]);
  chips(ctx, cx - 26, cy + 4, [chip.red, chip.white, chip.red]);
  chips(ctx, cx + 27, cy + 2, [chip.gold, chip.gold]); chips(ctx, cx + 27, cy + 6, [chip.white]);
  chips(ctx, cx - 2, cy + 7, [chip.red, chip.red, chip.white, chip.white]); chips(ctx, cx + 3, cy + 7, [chip.gold, chip.blue, chip.gold]);
  // dealer button and Taylor's own two cards under the hand
  box(ctx, cx + 22, cy - 9, 4, 2, chip.white); box(ctx, cx + 23, cy - 9, 2, 1, frame % 8 < 4 ? tones.metal[2] : '#ffffff');
  card(ctx, cx - 34, cy - 3, null); card(ctx, cx - 31, cy - 2, null);
}
function pokerSkirt(ctx, o) {
  const { cx, cy, rx, ry } = pokerTop(o);
  const near = x => Math.round(cy + ovalHalf(ry, rx, x + .5 - cx));
  // legs first, then the curved apron over their tops
  for (const lx of [cx - 30, cx + 28]) {
    box(ctx, lx, near(lx) + 2, 3, o.y + 8 - near(lx) - 2, tones.wood[2]); box(ctx, lx, near(lx) + 2, 1, o.y + 8 - near(lx) - 2, tones.wood[1]);
    box(ctx, lx - 1, o.y + 7, 5, 2, tones.gold[1]);
  }
  for (let x = Math.round(cx - rx) + 1; x < cx + rx - 1; x++) {
    const y = near(x);
    box(ctx, x, y, 1, 1, tones.gold[2]); box(ctx, x, y + 1, 1, 3, tones.wood[1]); box(ctx, x, y + 4, 1, 1, tones.wood[2]);
  }
  box(ctx, cx - 26, cy + ry, 52, 7, tones.gold[2]); box(ctx, cx - 25, cy + ry, 50, 6, tones.gold[1]); pixelText(ctx, 'POKER SEATER', cx, cy + ry + 1, tones.metal[2]);
}

// Static background: wall, floor and decoration that nobody walks behind.
// The two windows on the back wall, and the pines outside them.
export const roomWindows = [34, 314].map(wx => ({ x: wx + 2, y: 30, w: 20, h: 32 }));
function windowScene(ctx, wx, tight = false) {
  box(ctx, wx + 2, 30, 20, 32, '#2d5d4a');
  for (let t = 0; t < 3; t++) for (let i = 0; i < 5; i++) {
    // behind the room the lowest bough stops at the glass, where the frame would cover it
    const x = wx + 5 + t * 6 - i, cut = tight ? Math.max(0, wx + 2 - x) : 0;
    box(ctx, x + cut, 40 + i * 3, i * 2 + 1 - cut, 3, t % 2 ? '#3e7a5a' : '#24503c');
  }
}
// What's out of the arcade's windows, for the game to paint behind the room with the weather on it.
export function roomOutside(ctx) { for (const w of roomWindows) windowScene(ctx, w.x - 2, true); }

// With outside off the glass of both windows is left clear.
export function paintRoom(ctx, { outside = true } = {}) {
  const { width: W, height: H, floor } = room;
  box(ctx, 0, 0, W, floor, tones.brick[1]);
  for (let y = 8; y < floor - 4; y += 6) {
    box(ctx, 0, y, W, 1, tones.mortar);
    for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 12) { box(ctx, x, y + 1, 1, 5, tones.mortar); box(ctx, x + 1, y + 1, 10, 1, tones.brick[0]); }
  }
  for (let i = 0; i < 70; i++) box(ctx, (i * 97) % W, 9 + ((i * 41) % 18) * 6 + 2, 4, 2, tones.brick[2]);
  rect(ctx, 0, 0, W, 8, tones.trim); box(ctx, 0, 8, W, 1, tones.gold[2]);
  for (const x of [0, 378]) { rect(ctx, x, 0, 6, floor, tones.trim, false); box(ctx, x, 0, 1, floor, tones.trim[0]); }
  rect(ctx, 0, floor - 6, W, 6, tones.trim);
  // the hole the stairs climb through
  // floor
  box(ctx, 0, floor, W, H - floor, tones.floor[1]);
  box(ctx, 0, floor, W, 2, tones.floor[2]);
  for (let i = 0; i < 260; i++) { const x = (i * 131 + 17) % W, y = floor + 3 + (i * 53) % (H - floor - 3); box(ctx, x, y, i % 5 ? 2 : 3, 1, i % 3 ? tones.floor[2] : tones.floor[0]); }
  // sign
  rect(ctx, 100, 20, 172, 26, tones.gold); box(ctx, 103, 23, 166, 20, tones.trim[2]); box(ctx, 104, 24, 164, 18, tones.trim[1]);
  pixelText(ctx, 'LAST BEST ARCADE', 186, 28, tones.cream[1], 2);
  for (const px of [113, 259]) { for (let i = 0; i < 6; i++) box(ctx, px - i, 28 + i * 2, i * 2 + 1, 2, tones.cream[2]); box(ctx, px, 40, 1, 2, tones.cream[2]); }
  // hanging lamps
  for (const lx of [142, 186, 230]) { box(ctx, lx, 9, 1, 3, tones.metal[2]); box(ctx, lx - 4, 12, 9, 3, tones.trim[1]); box(ctx, lx - 5, 15, 11, 1, tones.trim[2]); box(ctx, lx - 1, 16, 3, 1, tones.gold[0]); }
  // windows with pines outside, plants stand below them
  for (const wx of [34, 314]) {
    rect(ctx, wx, 26, 24, 38, tones.trim); box(ctx, wx + 4, 27, 16, 3, tones.trim[1]);
    // the lowest bough of the first pine has always lapped a pixel onto the frame, and still does
    if (outside) windowScene(ctx, wx); else { ctx.clearRect(wx + 2, 30, 20, 32); box(ctx, wx + 1, 52, 1, 3, '#24503c'); }
    box(ctx, wx + 11, 30, 2, 32, tones.trim[1]); box(ctx, wx + 2, 46, 20, 2, tones.trim[1]);
    rect(ctx, wx - 3, 64, 30, 3, tones.wood);
  }
  // sconces and a framed picture
  for (const sx of [63, 306]) { box(ctx, sx, 44, 4, 8, tones.trim[2]); box(ctx, sx + 1, 45, 2, 5, tones.gold[0]); }
  rect(ctx, 9, 34, 18, 22, tones.gold); box(ctx, 11, 36, 14, 18, '#3e6f6a'); box(ctx, 13, 46, 10, 6, '#c9b27a');
  // rug centered under the poker table, wide enough for the chair at its end
  { const poker = objects.find(o => o.kind === 'poker'), w = 120, left = poker.x - w / 2;
    rect(ctx, left, 156, w, 54, tones.rug); box(ctx, left + 3, 159, w - 6, 48, tones.rug[1]); box(ctx, left + 3, 159, w - 6, 1, tones.gold[2]); box(ctx, left + 3, 206, w - 6, 1, tones.gold[2]); }
  // rubber mat on the working side of the bar, inside the lower part of the L
  rect(ctx, 76, 219, 92, 14, tones.metal); for (let x = 79; x < 166; x += 4) box(ctx, x, 222, 2, 8, tones.metal[2]);
  // door mat
  rect(ctx, 188, 248, 40, 8, tones.trim);
}

function plant(ctx, x, y) {
  for (const [dx, dy, w, h, t] of [
    [-12, -22, 7, 4, 2], [6, -23, 7, 4, 2], [-9, -29, 5, 12, 2], [5, -30, 5, 13, 2],
    [-6, -34, 4, 18, 1], [2, -35, 4, 19, 1], [-2, -39, 4, 24, 0],
    [-14, -18, 6, 3, 1], [9, -19, 6, 3, 1], [-11, -26, 3, 3, 0], [9, -27, 3, 3, 0],
  ]) box(ctx, x + dx, y + dy, w, h, tones.leaf[t]);
  box(ctx, x - 7, y - 13, 14, 2, tones.cream[0]);
  box(ctx, x - 6, y - 11, 12, 11, tones.cream[1]); box(ctx, x + 3, y - 11, 3, 11, tones.cream[2]);
}

function barCounter(ctx, o, frame) {
  const { x, w, back, front, height } = o.counter, top = back - height, face = front - height;
  box(ctx, x, top, w, face - top, tones.wood[0]); box(ctx, x, top, w, 1, tones.gold[0]); box(ctx, x, face - 1, w - o.side.w, 1, tones.gold[2]);
  rect(ctx, x, face, w - o.side.w, height, tones.trim);
  for (let px = x + 4; px < x + w - o.side.w - 4; px += 23) { box(ctx, px, face + 4, 19, 14, tones.trim[2]); box(ctx, px + 1, face + 5, 17, 12, tones.trim[1]); }
  box(ctx, x, face, w - o.side.w, 1, tones.gold[1]);
  // register, taps, glasses and coin trays sit on the top
  box(ctx, 80, top - 8, 14, 10, tones.trim[2]); box(ctx, 82, top - 6, 10, 3, '#b6cf9e'); for (let i = 0; i < 6; i++) box(ctx, 82 + (i % 3) * 3, top - 2 + Math.floor(i / 3) * 2, 2, 1, tones.cream[1]);
  for (const tx of [138, 146]) { box(ctx, tx, top - 10, 2, 10, tones.gold[1]); box(ctx, tx - 2, top - 12, 6, 3, tones.gold[0]); }
  for (const gx of [156, 162]) { box(ctx, gx, top - 4, 4, 6, tones.gold[0]); box(ctx, gx, top - 4, 4, 2, tones.cream[0]); }
  for (let i = 0; i < 3; i++) { box(ctx, 104 + i * 8, top + 1, 6, 4, tones.metal[2]); box(ctx, 105 + i * 8, top + 2, 4, 2, ['#c8453d', '#e3ac4f', '#5fb3a6'][i]); }
  if (frame % 6 === 0) box(ctx, 88, top - 5, 2, 1, '#ffffff');
}
function barSide(ctx, o) {
  const { x, w, front } = o.side, height = o.counter.height, top = o.counter.front - height;
  box(ctx, x, top, w, front - height - top, tones.wood[0]); box(ctx, x + w - 1, top, 1, front - height - top, tones.wood[2]);
  rect(ctx, x, front - height, w, height, tones.trim); box(ctx, x + 2, front - height + 4, w - 4, 14, tones.trim[2]); box(ctx, x, front - height, w, 1, tones.gold[1]);
}

// Stairs split into layers so a climber can pass behind the pole and in front of it.
// Each tread is a wedge from the pole out to the rim, with a darker edge for its thickness.
function stairTread(ctx, i) {
  const t = tread(i), d = .3, [x0, y0] = t.at(stair.radius, -d), [x1, y1] = t.at(stair.radius, d);
  fill(ctx, [[stair.cx - 2, t.y + 2], [x0, y0 + 3], [x1, y1 + 3], [stair.cx + 2, t.y + 2]], tones.wood[2]);
  fill(ctx, [[stair.cx - 2, t.y], [x0, y0], [x1, y1], [stair.cx + 2, t.y]], t.near ? tones.gold[1] : tones.wood[0]);
  line(ctx, [x0, y0], [x1, y1], t.near ? tones.gold[1] : tones.wood[2]);
  const [bx, by] = t.at(stair.radius);
  box(ctx, Math.round(bx), Math.round(by) - 12, 1, 12, t.near ? tones.trim[1] : tones.trim[2]);
}
function stairRail(ctx, near) {
  for (let i = 0; i < stair.steps - 1; i++) {
    const a = tread(i), b = tread(i + 1);
    if (Math.sin((a.a + b.a) / 2) > 0 !== near) continue;
    for (let s = 0; s < 10; s++) {
      const k = s / 10, ang = a.a + (b.a - a.a) * k, y = a.y + (b.y - a.y) * k;
      const x = stair.cx + Math.cos(ang) * stair.radius, yy = y + Math.sin(ang) * stair.radius / 2 - 12;
      box(ctx, Math.round(x) - 1, Math.round(yy), 2, 2, near ? tones.trim[0] : tones.trim[2]);
      if (near) box(ctx, Math.round(x) - 1, Math.round(yy) + 2, 2, 1, tones.trim[2]);
    }
  }
}
function stairBase(ctx) {
  fill(ctx, [[stair.cx - 30, stair.bottom + 6], [stair.cx - 20, stair.bottom - 2], [stair.cx + 20, stair.bottom - 2], [stair.cx + 30, stair.bottom + 6], [stair.cx + 20, stair.bottom + 14], [stair.cx - 20, stair.bottom + 14]], tones.wood[2]);
  fill(ctx, [[stair.cx - 28, stair.bottom + 5], [stair.cx - 19, stair.bottom - 1], [stair.cx + 19, stair.bottom - 1], [stair.cx + 28, stair.bottom + 5], [stair.cx + 19, stair.bottom + 11], [stair.cx - 19, stair.bottom + 11]], tones.wood[1]);
}
function stairPole(ctx) {
  box(ctx, stair.cx - 3, 0, 6, stair.bottom + 4, tones.trim[1]); box(ctx, stair.cx - 3, 0, 1, stair.bottom + 4, tones.trim[0]); box(ctx, stair.cx + 2, 0, 1, stair.bottom + 4, tones.trim[2]);
  for (let y = 30; y < stair.bottom; y += 40) box(ctx, stair.cx - 3, y, 6, 2, tones.gold[2]);
  box(ctx, stair.cx - 4, stair.bottom, 8, 4, tones.gold[1]);
  const [nx, ny] = tread(0).at(stair.radius); box(ctx, Math.round(nx) - 2, Math.round(ny) - 15, 4, 4, tones.gold[0]); box(ctx, Math.round(nx) - 1, Math.round(ny) - 11, 2, 11, tones.trim[1]);
}export const stairLayers = { back: stair.sort, climberBack: stair.sort + .01, pole: stair.sort + .02, front: stair.sort + .04, climberFront: stair.sort + .05, rail: stair.sort + .06 };

// Sortable layers for the room. Actors are merged in by their feet.
export function roomLayers(frame) {
  const layers = [];
  for (const o of objects) {
    if (o.kind === 'cabinet') {
      const s = o.stations[0];
      layers.push({ y: o.y - 0.5, draw: ctx => drawCabinet(ctx, o, frame) });
      layers.push({ y: s.anchor.y - 0.1, draw: ctx => stoolTop(ctx, s) });
      layers.push({ y: s.anchor.y + 0.1, draw: ctx => stoolFront(ctx, s) });
    } else if (o.kind === 'pinball') {
      // Sorted by its nearest floor corner. The player stands just past it.
      layers.push({ y: o.y + 28, draw: ctx => drawPinball(ctx, o, frame, room) });
    } else if (o.kind === 'poker') {
      const s = o.stations[0];
      layers.push({ y: s.anchor.y - 0.2, draw: ctx => chairSide(ctx, s.anchor.x, s.anchor.y, 1) });
      for (const cx of [o.x - 20, o.x + 20]) layers.push({ y: o.y - o.d / 2 - 3, draw: ctx => chairBack(ctx, cx, o.y - o.d / 2 - 3) });
      // a chair at the right end, facing in, between the table and the stairs
      layers.push({ y: o.y - 0.2, draw: ctx => chairSide(ctx, o.x + o.w / 2 + 6, o.y, -1) });
      layers.push({ y: o.y - o.d / 2, draw: ctx => pokerSurface(ctx, o, frame) });
      layers.push({ y: o.y + o.d / 2, draw: ctx => pokerSkirt(ctx, o) });
    } else if (o.kind === 'bar') {
      layers.push({ y: o.counter.front, draw: ctx => barCounter(ctx, o, frame) });
      layers.push({ y: o.side.front, draw: ctx => barSide(ctx, o) });
    } else if (o.kind === 'stairs') {
      layers.push({ y: stairLayers.back, draw: ctx => { stairBase(ctx); stairRail(ctx, false); for (let i = 0; i < stair.steps; i++) if (!tread(i).near) stairTread(ctx, i); } });
      layers.push({ y: stairLayers.pole, draw: stairPole });
      layers.push({ y: stairLayers.front, draw: ctx => { for (let i = 0; i < stair.steps; i++) if (tread(i).near) stairTread(ctx, i); } });
      layers.push({ y: stairLayers.rail, draw: ctx => stairRail(ctx, true) });
    }
  }
  layers.push({ y: 121, draw: ctx => { plant(ctx, 46, 121); plant(ctx, 326, 121); } });
  // the camera at the photo spot, pointed at where Taylor stands for the picture
  layers.push({ y: photoCamera.y, draw: ctx => tripodCamera(ctx, photoCamera.x, photoCamera.y) });
  // The ceiling edge covers anyone climbing out through the hole.
  layers.push({ y: 1e6, draw: ctx => { rect(ctx, stair.cx - 26, 0, 52, 8, tones.trim); box(ctx, stair.cx - 26, 8, 52, 1, tones.gold[2]); } });
  return layers;
}

// The camera on its tripod that marks a photo spot, seen from the side with the lens to the left.
// (x, y) is the floor under the middle of the tripod.
export function tripodCamera(ctx, x, y) {
  const body = ['#6f757e', '#474c55', '#2a2d33'], leg = ['#9aa0a8', '#5f646c', '#33373e'];
  // the far leg, then the two near legs splayed out to their rubber feet
  box(ctx, x, y - 17, 2, 14, leg[2]);
  for (let i = 0; i < 17; i++) {
    const d = Math.round(i * 7 / 16);
    box(ctx, x - 2 - d, y - 17 + i, 2, 1, leg[1]); box(ctx, x + 2 + d, y - 17 + i, 2, 1, leg[1]);
  }
  box(ctx, x - 10, y, 3, 1, leg[2]); box(ctx, x + 9, y, 3, 1, leg[2]);
  // the hub, the column and the plate the camera sits on
  box(ctx, x - 2, y - 20, 6, 3, leg[2]); box(ctx, x, y - 24, 2, 4, leg[0]); box(ctx, x - 3, y - 25, 8, 1, leg[2]);
  // the camera: body, the hump of the viewfinder, the shutter button, the grip and the lens with its glass
  box(ctx, x - 7, y - 34, 15, 9, body[1]); box(ctx, x - 7, y - 34, 15, 1, body[0]); box(ctx, x - 7, y - 26, 15, 1, body[2]);
  box(ctx, x - 3, y - 37, 6, 3, body[1]); box(ctx, x - 3, y - 37, 6, 1, body[0]);
  box(ctx, x + 5, y - 35, 2, 1, '#c9503c');
  box(ctx, x + 4, y - 32, 3, 5, body[2]);
  box(ctx, x - 11, y - 33, 4, 7, body[2]); box(ctx, x - 11, y - 33, 4, 1, body[1]);
  box(ctx, x - 12, y - 32, 1, 5, '#8fc0d0'); box(ctx, x - 12, y - 32, 1, 1, '#c6e2ea');
}

export { textWidth };
