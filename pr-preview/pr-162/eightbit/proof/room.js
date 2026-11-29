import { box } from './people.js';
import { pixelText, textWidth } from './font.js';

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

// Pinball machines sit at an angle like the painted ones. A point on a machine is
// (u along its length from the backbox, v across its width, h height), turned 59 degrees on the floor.
const AX = .516, AY = .43, CX = -.857, CY = .258;
export const pinballSize = { length: 50, width: 24, rail: 18, body: 10, backbox: 32 };
export function pinballPoint(o, u, v, h = 0) { return [o.x + u * AX + v * CX, o.y + u * AY + v * CY - h]; }
const railHeight = u => pinballSize.rail + 3 * (1 - u / pinballSize.length);

// The spiral stair. Tread i turns a little further round the pole each step.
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
export const fixtures = [
  { id: 'plants', collision: [[40, 112, 12, 10], [320, 112, 12, 10]] },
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

function screenArt(ctx, kind, x, y, w, h, color, frame) {
  box(ctx, x, y, w, h, '#14202a');
  const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2);
  const blink = frame % 2;
  if (kind === 'pet') { box(ctx, cx - 4, cy - 3, 8, 7, '#f3c6d6'); box(ctx, cx - 2, cy - 1, 1, 1, '#14202a'); box(ctx, cx + 1, cy - 1, 1, 1, '#14202a'); box(ctx, cx - 3, cy - 5, 2, 2, '#f3c6d6'); box(ctx, cx + 1, cy - 5, 2, 2, '#f3c6d6'); box(ctx, x, y + h - 3, w, 3, '#3f7d43'); }
  else if (kind === 'peak') { for (let i = 0; i < 7; i++) box(ctx, cx - i, cy - 4 + i, i * 2 + 1, 1, i < 2 ? '#ffffff' : '#bcd9dc'); box(ctx, x, y + h - 3, w, 3, '#3e8f86'); box(ctx, x + 3 + (frame % 4) * 5, y + 2, 1, 1, '#ffffff'); }
  else if (kind === 'net') { for (let i = 0; i < 3; i++) { box(ctx, x + 3 + i * 7, cy - 1, 4, 3, color); if (i < 2) box(ctx, x + 7 + i * 7, cy, 3, 1, '#8bc4c9'); } box(ctx, x + 3 + (frame % 3) * 7, cy - 1, 1, 1, '#fff'); }
  else if (kind === 'fight') { box(ctx, cx - 7, cy - 4, 3, 8, '#f0a2b4'); box(ctx, cx + 4, cy - 4, 3, 8, '#9fcacf'); box(ctx, cx - 4 + blink, cy - 1, 5, 1, '#f3d6ba'); box(ctx, x + 2, y + 2, 7, 1, '#f0a2b4'); box(ctx, x + w - 9, y + 2, 7, 1, '#9fcacf'); }
  else if (kind === 'heart') { box(ctx, cx - 4, cy - 3, 3, 2, '#f2f0e6'); box(ctx, cx + 1, cy - 3, 3, 2, '#f2f0e6'); box(ctx, cx - 4, cy - 1, 8, 2, '#f2f0e6'); box(ctx, cx - 3, cy + 1, 6, 1, '#f2f0e6'); box(ctx, cx - 1, cy + 2, 2, 1, '#f2f0e6'); }
  else if (kind === 'moon') { box(ctx, cx - 4, cy - 4, 6, 8, '#f4e3a1'); box(ctx, cx - 1, cy - 4, 4, 6, '#14202a'); box(ctx, cx + 4, cy - 5 + blink, 1, 1, '#f4e3a1'); box(ctx, cx + 6, cy + 1, 1, 1, '#f4e3a1'); }
  else if (kind === 'wave') { box(ctx, cx - 1, cy - 4, 2, 8, '#e8f2d0'); box(ctx, cx - 4, cy - 2 - blink, 1, 4, '#e8f2d0'); box(ctx, cx + 3, cy - 2 - blink, 1, 4, '#e8f2d0'); box(ctx, cx - 7, cy - 3, 1, 6, '#9fd8b4'); box(ctx, cx + 6, cy - 3, 1, 6, '#9fd8b4'); }
  box(ctx, x, y, w, 1, '#2a3946');
}

function cabinet(ctx, o, frame) {
  const { x, y, project } = o, [l, b, d] = project.body;
  box(ctx, x - 17, y - 1, 36, 2, tones.floor[2]);                     // contact line on the floor
  box(ctx, x + 13, y - 54, 4, 54, d);                                 // right side face
  box(ctx, x - 17, y - 58, 30, 58, b);                                // body
  box(ctx, x - 17, y - 58, 1, 58, l);
  // marquee, the same width as the cabinet so a strip of wall shows between neighbors
  box(ctx, x - 17, y - 59, 34, 14, tones.metal[2]); box(ctx, x - 16, y - 58, marqueeInner, 12, '#1b1d27');
  box(ctx, x - 17, y - 59, 34, 1, l); box(ctx, x - 17, y - 46, 34, 1, d);
  const lines = project.lines;
  lines.forEach((text, i) => pixelText(ctx, text, x, y - (lines.length === 1 ? 55 : 57 - i * 6), l));
  box(ctx, x - 15, y - 44, 26, 18, tones.metal[2]);                   // bezel
  screenArt(ctx, project.screen, x - 13, y - 42, 22, 14, l, frame);
  box(ctx, x - 17, y - 26, 34, 5, tones.metal[1]); box(ctx, x - 17, y - 26, 34, 1, tones.metal[0]);  // control panel
  box(ctx, x - 12, y - 29, 1, 3, tones.metal[2]); box(ctx, x - 13, y - 31, 3, 2, '#d8433a');        // joystick
  box(ctx, x + 9, y - 25, 2, 1, '#d8433a'); box(ctx, x + 12, y - 25, 2, 1, '#f0c24a');            // buttons
  box(ctx, x - 16, y - 21, 29, 1, d);
  box(ctx, x - 5, y - 15, 8, 7, tones.metal[2]); box(ctx, x - 4, y - 14, 2, 2, tones.gold[1]); box(ctx, x + 1, y - 14, 1, 2, tones.gold[1]);
  box(ctx, x - 17, y - 3, 30, 3, d);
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

const pinArt = [['#e4573f', '#f5d36b', '#1f2a5a', '#b23a2b'], ['#7a5cc4', '#f0a2d0', '#20183c', '#5a3f9a'], ['#3ca0c8', '#f2f0e6', '#1a2d48', '#2a7a9c']];
function pinball(ctx, o, frame) {
  const [hot, light, deep, hotDark] = pinArt[o.art];
  const P = (u, v, h = 0) => pinballPoint(o, u, v, h);
  const { body: B, backbox: BB } = pinballSize;
  const leg = (u, v, c) => { const [x, y] = P(u, v); box(ctx, Math.round(x) - 1, Math.round(y) - B, 2, B, c); box(ctx, Math.round(x) - 2, Math.round(y) - 1, 4, 1, tones.metal[2]); };
  // far legs first
  leg(6, 3, tones.metal[2]); leg(PL - 4, 3, tones.metal[2]);
  // backbox: near side, then its face toward the player, then the cap
  const bh = railHeight(0);
  fill(ctx, [P(0, PW, bh), P(5, PW, bh), P(5, PW, bh + BB), P(0, PW, bh + BB)], tones.metal[2]);
  fill(ctx, [P(5, 0, bh), P(5, PW, bh), P(5, PW, bh + BB), P(5, 0, bh + BB)], tones.metal[1]);
  fill(ctx, [P(5, 2, bh + 4), P(5, PW - 2, bh + 4), P(5, PW - 2, bh + BB - 3), P(5, 2, bh + BB - 3)], hot);
  fill(ctx, [P(5, 5, bh + 10), P(5, PW - 5, bh + 10), P(5, PW - 5, bh + BB - 6), P(5, 5, bh + BB - 6)], deep);
  fill(ctx, [P(5, 9, bh + 14), P(5, PW - 9, bh + 14), P(5, PW - 9, bh + 22), P(5, 9, bh + 22)], light);
  fill(ctx, [P(5, 11, bh + 16), P(5, PW - 11, bh + 16), P(5, PW - 11, bh + 20), P(5, 11, bh + 20)], hot);
  fill(ctx, [P(0, 0, bh + BB), P(5, 0, bh + BB), P(5, PW, bh + BB), P(0, PW, bh + BB)], tones.metal[0]);
  line(ctx, P(5, 0, bh + BB), P(5, PW, bh + BB), tones.chrome);
  // cabinet body: near side, player end, then the glass top
  fill(ctx, [P(5, PW, B), P(PL, PW, B), P(PL, PW, railHeight(PL)), P(5, PW, railHeight(5))], tones.metal[1]);
  fill(ctx, [P(5, PW, 13), P(PL, PW, 13), P(PL, PW, 15), P(5, PW, 15)], hot);
  fill(ctx, [P(PL, 0, B), P(PL, PW, B), P(PL, PW, railHeight(PL)), P(PL, 0, railHeight(PL))], tones.metal[2]);
  fill(ctx, [P(PL, 9, 12), P(PL, 15, 12), P(PL, 15, 16), P(PL, 9, 16)], tones.gold[2]);
  fill(ctx, [P(5, 0, railHeight(5)), P(PL, 0, railHeight(PL)), P(PL, PW, railHeight(PL)), P(5, PW, railHeight(5))], deep);
  // playfield art
  fill(ctx, [P(8, 3, railHeight(8)), P(PL - 3, 3, railHeight(PL - 3)), P(PL - 3, PW - 3, railHeight(PL - 3)), P(8, PW - 3, railHeight(8))], hotDark);
  fill(ctx, [P(10, 5, railHeight(10)), P(PL - 8, 5, railHeight(PL - 8)), P(PL - 8, PW - 5, railHeight(PL - 8)), P(10, PW - 5, railHeight(10))], deep);
  for (const [u, v] of [[16, 7], [22, 16], [28, 9]]) { const [x, y] = P(u, v, railHeight(u)); box(ctx, Math.round(x) - 2, Math.round(y) - 1, 4, 3, hot); box(ctx, Math.round(x) - 1, Math.round(y) - 1, 2, 1, light); }
  for (const v of [6, 12, 18]) { const [x, y] = P(36, v, railHeight(36)); box(ctx, Math.round(x), Math.round(y), 2, 1, light); }
  line(ctx, P(PL - 6, 6, railHeight(PL - 6)), P(PL - 4, 10, railHeight(PL - 4)), light);
  line(ctx, P(PL - 6, 18, railHeight(PL - 6)), P(PL - 4, 14, railHeight(PL - 4)), light);
  const t = (frame * 7) % 60, bu = 12 + Math.abs(30 - t), bv = 6 + (frame * 5) % 12;
  { const [x, y] = P(bu, bv, railHeight(bu)); box(ctx, Math.round(x), Math.round(y) - 1, 2, 2, '#ffffff'); }
  // chrome rails on the top edges
  line(ctx, P(5, PW, railHeight(5)), P(PL, PW, railHeight(PL)), tones.chrome);
  line(ctx, P(PL, 0, railHeight(PL)), P(PL, PW, railHeight(PL)), tones.chrome);
  line(ctx, P(5, 0, railHeight(5)), P(PL, 0, railHeight(PL)), tones.metal[0]);
  // flipper button on the near corner, where the player's hand goes
  { const [x, y] = P(PL - 1, PW, railHeight(PL) - 3); box(ctx, Math.round(x) - 1, Math.round(y), 2, 2, '#f0c24a'); }
  // near legs last
  leg(6, PW - 2, tones.metal[1]); leg(PL - 4, PW - 2, tones.metal[1]);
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
  box(ctx, x - 7, y - 34, 14, 3, tones.trim[1]); box(ctx, x - 7, y - 34, 14, 1, tones.trim[0]);
  box(ctx, x - 7, y - 31, 2, 24, tones.trim[2]); box(ctx, x + 5, y - 31, 2, 24, tones.trim[2]);
  box(ctx, x - 5, y - 29, 10, 9, tones.trim[1]); box(ctx, x - 3, y - 27, 6, 5, tones.gold[2]);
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
export function paintRoom(ctx) {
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
    rect(ctx, wx, 26, 24, 38, tones.trim); box(ctx, wx + 2, 30, 20, 32, '#2d5d4a'); box(ctx, wx + 4, 27, 16, 3, tones.trim[1]);
    for (let t = 0; t < 3; t++) for (let i = 0; i < 5; i++) box(ctx, wx + 5 + t * 6 - i, 40 + i * 3, i * 2 + 1, 3, t % 2 ? '#3e7a5a' : '#24503c');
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
      layers.push({ y: o.y - 0.5, draw: ctx => cabinet(ctx, o, frame) });
      layers.push({ y: s.anchor.y - 0.1, draw: ctx => stoolTop(ctx, s) });
      layers.push({ y: s.anchor.y + 0.1, draw: ctx => stoolFront(ctx, s) });
    } else if (o.kind === 'pinball') {
      // Sorted by its nearest floor corner. The player stands just past it.
      layers.push({ y: o.y + 28, draw: ctx => pinball(ctx, o, frame) });
    } else if (o.kind === 'poker') {
      const s = o.stations[0];
      layers.push({ y: s.anchor.y - 0.2, draw: ctx => chairSide(ctx, s.anchor.x, s.anchor.y, 1) });
      for (const cx of [o.x - 18, o.x + 18]) layers.push({ y: o.y - o.d / 2 - 3, draw: ctx => chairBack(ctx, cx, o.y - o.d / 2 - 3) });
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
  // The ceiling edge covers anyone climbing out through the hole.
  layers.push({ y: 1e6, draw: ctx => { rect(ctx, stair.cx - 26, 0, 52, 8, tones.trim); box(ctx, stair.cx - 26, 8, 52, 1, tones.gold[2]); } });
  return layers;
}

export { textWidth };
