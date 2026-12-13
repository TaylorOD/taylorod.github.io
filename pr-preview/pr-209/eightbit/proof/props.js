import { box } from './people.js';
import { pixelText } from './font.js';

// The detailed props of the arcade: pinball machines and upright cabinets.
// Same rules as the room: whole pixels, flat tones, three tones per material.

// Pinball machines sit at an angle like the painted ones. A point on a machine is
// (u along its length from the backbox, v across its width, h height), turned 59 degrees on the floor.
const AX = .516, AY = .43, CX = -.857, CY = .258;
export const pinballSize = { length: 50, width: 24, rail: 18, body: 10, backbox: 32, backboxBase: 18 };
const { length: L, width: W, rail: R, body: B, backbox: BB, backboxBase: BH } = pinballSize;
export function pinballPoint(o, u, v, h = 0) { return [o.x + u * AX + v * CX, o.y + u * AY + v * CY - h]; }
export const railHeight = u => R + 3 * (1 - u / L);

// Texture mapping on whole pixels. Walk the screen pixels of a face, map each one back to the
// face's own coordinates and ask the art for a color. Runs of one color fill as one box.
function face(ctx, corners, inverse, art, onPixel) {
  const xs = corners.map(p => p[0]), ys = corners.map(p => p[1]);
  const x0 = Math.floor(Math.min(...xs)) - 1, x1 = Math.ceil(Math.max(...xs)) + 1;
  for (let y = Math.floor(Math.min(...ys)) - 1; y <= Math.ceil(Math.max(...ys)) + 1; y++) {
    let start = x0, color = null;
    for (let x = x0; x <= x1 + 1; x++) {
      const p = x <= x1 ? inverse(x + .5, y + .5) : null;
      const c = p ? art(p[0], p[1], x, y) : null;
      if (c && onPixel) onPixel(x, y, p);
      if (c !== color) { if (color) box(ctx, start, y, x - start, 1, color); start = x; color = c; }
    }
  }
}

const dark = '#181a22', chrome = '#c9cdd8', chromeDark = '#8a8f9e';
const themes = [
  { name: 'racer', field: '#24346e', fieldDark: '#1a2756', hot: '#e4573f', hotDark: '#a8322a', light: '#f5d36b', side: '#2a2d3a', glare: '#3a4c96', insert: ['#f5d36b', '#e4573f', '#f2f0e6'] },
  { name: 'cosmic', field: '#2c2154', fieldDark: '#20183c', hot: '#b36be0', hotDark: '#6a3fa0', light: '#f0a2d0', side: '#241c3a', glare: '#43357a', insert: ['#f0a2d0', '#7fd6ff', '#f5d36b'] },
  { name: 'trout', field: '#18506a', fieldDark: '#123a4a', hot: '#3cc0a0', hotDark: '#2a7a6c', light: '#f2f0e6', side: '#1d2e38', glare: '#2b6a86', insert: ['#f2c14e', '#3cc0a0', '#f2f0e6'] },
];

// 3 by 4 digits for the orange score display under each backglass.
const digits = { 0: '111101101111', 2: '111011100111', 4: '101111001001', 5: '111110001111' };
function scoreDisplay(a, b, score) {
  const col = a - 4, row = b - 25;
  if (col < 0 || col >= score.length * 4 || row < 0 || row > 3) return '#3a1c0c';
  const x = col % 4, d = digits[score[Math.floor(col / 4)]];
  return x < 3 && d[row * 3 + x] === '1' ? '#ff9a3c' : '#3a1c0c';
}

// Backglass art on a 24 by 32 grid, a left to right and b top to bottom.
function backglass(t, a, b) {
  if (a < 1 || a > 22 || b < 1 || b > 30) return dark;
  if (b >= 24 && b <= 29) return a < 2 || a > 21 ? dark : scoreDisplay(a, b, ['4250', '2500', '5240'][themes.indexOf(t)]);
  if (b === 22 || b === 23) return (a + b) % 3 === 0 ? t.hotDark : t.light;
  if (t.name === 'racer') {
    if (b < 7) return (Math.floor(a / 2) + Math.floor(b / 2)) % 2 ? '#f2f0e6' : '#1b1d27';
    if (b >= 18) return b === 19 && a % 4 < 2 ? '#f2f0e6' : '#3a3d4a';
    if ((a === 9 || a === 10 || a === 16 || a === 17) && (b === 16 || b === 17)) return '#1b1d27';
    if (a >= 11 && a <= 15 && b >= 11 && b <= 12) return b === 12 && a >= 12 && a <= 14 ? '#7fd6ff' : t.light;
    if (a >= 7 && a <= 19 && b >= 13 && b <= 15) return a >= 12 && a <= 13 && b === 14 ? '#ffffff' : t.light;
    if ([9, 12, 15].includes(b) && a < 7) return t.light;
    return t.hot;
  }
  if (t.name === 'cosmic') {
    const pd = (a - 15) ** 2 + (b - 9) ** 2;
    if (Math.abs(b - 9.5 - (a - 15) * .25) < .7 && a >= 8 && a <= 22 && !(pd < 18 && b < 9)) return '#f5d36b';
    if (pd <= 18) return a - 15 < -1 || b - 9 < -2 ? t.light : t.hot;
    if (a >= 4 && a <= 6 && b >= 12 && b <= 18) return a === 5 && b === 14 ? '#7fd6ff' : '#f2f0e6';
    if (a === 5 && b === 11) return t.hot;
    if (a >= 4 && a <= 6 && b >= 19 && b <= 20) return b === 19 ? '#f5d36b' : '#e4573f';
    if ((a * 7 + b * 13) % 19 === 0) return '#ffffff';
    if ((a * 5 + b * 3) % 23 === 0) return t.light;
    return '#20183c';
  }
  // trout: sky, sun, two peaks, the river and a jumping rainbow trout
  if ((a - 18) ** 2 + (b - 5) ** 2 <= 5) return '#f5d36b';
  const peak = Math.min(Math.abs(a - 7), Math.abs(a - 16) + 2);
  if (b < 15 && b >= 4 + peak) return b < 6 + peak ? '#f2f0e6' : '#6b7a8a';
  if (b < 15) return b < 8 ? '#9fd8e8' : '#bfe6ee';
  const fish = ((a - 11) / 4.2) ** 2 + ((b - 15) / 1.7) ** 2;
  if (a === 8 && b === 15) return '#1b1d27';
  if (fish <= 1) return Math.abs(b - 15) < .6 ? '#e8869a' : (a + b) % 3 === 0 ? '#5c3a2a' : '#d9b48a';
  if (a >= 15 && a <= 16 && b >= 13 && b <= 17 && Math.abs(b - 15) <= a - 14) return '#d9b48a';
  return (a + b * 2) % 7 === 0 ? '#9fd8e8' : '#2b6a86';
}

function segmentDistance(u, v, [u0, v0], [u1, v1]) {
  const du = u1 - u0, dv = v1 - v0, t = Math.max(0, Math.min(1, ((u - u0) * du + (v - v0) * dv) / (du * du + dv * dv)));
  return Math.hypot(u - u0 - du * t, v - v0 - dv * t);
}
const bumpers = [[16, 8], [22, 15.5], [28, 8]];
export const insertSpots = [0, 1, 2, 3].map(k => [33 + k * 3.4, 12]);

// Playfield art in machine coordinates, so round bumpers stay round on the floor.
function playfield(t, u, v) {
  if (v < 1 || v > W - 1) return chrome;
  if (u > L - 2.5) return v > 10.5 && v < 13.5 ? '#0e0f14' : dark;
  if (segmentDistance(u, v, [L - 8, 6.5], [L - 4.5, 10.3]) < .8 || segmentDistance(u, v, [L - 8, 17.5], [L - 4.5, 13.7]) < .8) return '#f2f0e6';
  for (const [su, sv, dir] of [[L - 13, 2.5, 1], [L - 13, W - 2.5, -1]]) {
    const du = u - su, dv = (v - sv) * dir;
    if (du >= 0 && du <= 4 && dv >= 0 && dv <= du * .8) return du > 3.3 ? '#f2f0e6' : t.hot;
  }
  for (const [bu, bv] of bumpers) {
    const d = Math.hypot(u - bu, (v - bv) * 1.1);
    if (d < 1.3) return t.light; if (d < 2.7) return t.hot; if (d < 3.2) return t.hotDark;
  }
  for (const [k, [iu, iv]] of insertSpots.entries()) if (Math.abs(u - iu) + Math.abs(v - iv) < 1.5) return t.insert[k % 3];
  if (u < 11 && [6, 12, 18].some(lv => Math.abs(v - lv) < .45)) return chrome;
  if (u < 7) return t.fieldDark;
  if (t.name === 'racer' && u > 29.5 && u < 31.5) return (Math.floor(v) + Math.floor(u)) % 2 ? '#f2f0e6' : '#1b1d27';
  if (t.name === 'cosmic' && (Math.floor(u * 7) + Math.floor(v * 11)) % 37 === 0) return '#ffffff';
  if (t.name === 'trout' && Math.abs(v - (12 + 6 * Math.sin(u * .32))) < .45) return '#9fd8e8';
  if (Math.abs(u * .8 - v - 7) < .55) return t.glare;
  return u > 36 ? t.fieldDark : t.field;
}

function sideArt(t, u, h) {
  if (h > railHeight(u) - 1) return chrome;
  if (u > L - 2.5 && h > railHeight(u) - 4.5 && h < railHeight(u) - 2) return '#f0c24a';
  if (h < B + 1) return dark;
  if (h > 13 && h < 15.2) return t.hot;
  if (t.name === 'racer' && h > 11 && h < 13) return Math.floor(u / 1.5) % 2 ? '#f2f0e6' : '#1b1d27';
  if (t.name === 'cosmic' && (Math.floor(u * 3) + Math.floor(h * 5)) % 13 === 0) return t.light;
  if (t.name === 'trout' && Math.abs(h - (12 + Math.sin(u * .45))) < .55) return '#9fd8e8';
  return t.side;
}
function endArt(t, v, h) {
  if (h > railHeight(L) - 1) return chrome;
  if (v > 8 && v < 16 && h > 11 && h < 16.5) {
    if (v < 9 || v > 15 || h < 12 || h > 15.5) return '#b07a2e';
    return (v > 10 && v < 11.5 || v > 12.5 && v < 14) && h > 13.5 && h < 15 ? '#e4573f' : '#2a2d3a';
  }
  if (v > 2.5 && v < 5 && h > railHeight(L) - 4 && h < railHeight(L) - 2) return t.light;
  return dark;
}

function leg(ctx, o, u, v, near) {
  const [x, y] = pinballPoint(o, u, v), lx = Math.round(x), ly = Math.round(y);
  box(ctx, lx - 1, ly - B, 1, B, near ? chrome : chromeDark); box(ctx, lx, ly - B, 1, B, near ? chromeDark : '#5a5f6e');
  box(ctx, lx - 2, ly - 1, 4, 1, dark);
}
function line(ctx, [x0, y0], [x1, y1], color) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) box(ctx, Math.round(x0 + (x1 - x0) * s / steps), Math.round(y0 + (y1 - y0) * s / steps), 1, 1, color);
}

// The static machine is drawn once into its own canvas. Lights and the ball are drawn every frame.
const cache = new Map();
function newCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function staticPinball(o, size) {
  if (cache.has(o.id)) return cache.get(o.id);
  const canvas = newCanvas(size.width, size.height), ctx = canvas.getContext('2d'), t = themes[o.art];
  const P = (u, v, h = 0) => pinballPoint(o, u, v, h), inserts = [];
  leg(ctx, o, 6, 3, false); leg(ctx, o, L - 4, 3, false);
  // backbox: near side, glass facing the player, cap
  face(ctx, [P(0, W, BH), P(5, W, BH), P(5, W, BH + BB), P(0, W, BH + BB)], (x, y) => {
    const u = (x - o.x - W * CX) / AX, h = o.y + u * AY + W * CY - y;
    return u >= 0 && u <= 5 && h >= BH && h <= BH + BB ? [u, h] : null;
  }, (u, h) => h > BH + BB - 5 && h < BH + BB - 2 ? t.hot : u < .8 ? '#2a2d3a' : dark);
  face(ctx, [P(5, 0, BH), P(5, W, BH), P(5, W, BH + BB), P(5, 0, BH + BB)], (x, y) => {
    const v = (x - o.x - 5 * AX) / CX, h = o.y + 5 * AY + v * CY - y;
    return v >= 0 && v <= W && h >= BH && h <= BH + BB ? [v, h] : null;
  }, (v, h) => backglass(t, Math.min(23, Math.floor((1 - v / W) * 24)), Math.min(31, Math.floor((1 - (h - BH) / BB) * 32))));
  const det2 = AX * CY - CX * AY;
  face(ctx, [P(0, 0, BH + BB), P(5, 0, BH + BB), P(5, W, BH + BB), P(0, W, BH + BB)], (x, y) => {
    const X = x - o.x, Y = y - o.y + BH + BB, u = (X * CY - CX * Y) / det2, v = (AX * Y - AY * X) / det2;
    return u >= 0 && u <= 5 && v >= 0 && v <= W ? [u, v] : null;
  }, () => '#4a4f63');
  // body: near side, player end, glass top
  face(ctx, [P(5, W, B), P(L, W, B), P(L, W, railHeight(L)), P(5, W, railHeight(5))], (x, y) => {
    const u = (x - o.x - W * CX) / AX, h = o.y + u * AY + W * CY - y;
    return u >= 5 && u <= L && h >= B && h <= railHeight(u) ? [u, h] : null;
  }, (u, h) => sideArt(t, u, h));
  face(ctx, [P(L, 0, B), P(L, W, B), P(L, W, railHeight(L)), P(L, 0, railHeight(L))], (x, y) => {
    const v = (x - o.x - L * AX) / CX, h = o.y + L * AY + v * CY - y;
    return v >= 0 && v <= W && h >= B && h <= railHeight(L) ? [v, h] : null;
  }, (v, h) => endArt(t, v, h));
  const A2 = AY + 3 / L, det = AX * CY - CX * A2;
  face(ctx, [P(5, 0, railHeight(5)), P(L, 0, railHeight(L)), P(L, W, railHeight(L)), P(5, W, railHeight(5))], (x, y) => {
    const X = x - o.x, Y = y - o.y + R + 3, u = (X * CY - CX * Y) / det, v = (AX * Y - A2 * X) / det;
    return u >= 5 && u <= L && v >= 0 && v <= W ? [u, v] : null;
  }, (u, v) => playfield(t, u, v), (x, y, [u, v]) => {
    const k = insertSpots.findIndex(([iu, iv]) => Math.abs(u - iu) + Math.abs(v - iv) < 1.5);
    if (k >= 0) inserts.push([x, y, k]);
  });
  // crisp edges
  line(ctx, P(5, W, railHeight(5)), P(L, W, railHeight(L)), '#e8ebf2');
  line(ctx, P(L, 0, railHeight(L)), P(L, W, railHeight(L)), '#e8ebf2');
  line(ctx, P(5, 0, BH + BB), P(5, W, BH + BB), chrome);
  line(ctx, P(5, W, BH), P(5, W, BH + BB), chromeDark);
  leg(ctx, o, 6, W - 2, true); leg(ctx, o, L - 4, W - 2, true); leg(ctx, o, L - 4, 3, true);
  const result = { canvas, inserts, theme: t };
  cache.set(o.id, result);
  return result;
}

export function drawPinball(ctx, o, frame, size) {
  const { canvas, inserts } = staticPinball(o, size);
  ctx.drawImage(canvas, 0, 0);
  // chasing insert lights
  const lit = (frame + o.art) % 4;
  for (const [x, y, k] of inserts) if (k === lit) box(ctx, x, y, 1, 1, '#ffffff');
  // the ball rolls a loop between the bumpers and the flippers
  const s = (frame * 3 + o.art * 17) % 64, bu = 14 + Math.abs(32 - s) * .95, bv = 12 + Math.sin(frame * .7 + o.art) * 7;
  const [bx, by] = pinballPoint(o, bu, bv, railHeight(bu));
  box(ctx, Math.round(bx), Math.round(by) - 1, 2, 2, '#f2f0e6'); box(ctx, Math.round(bx), Math.round(by) - 1, 1, 1, '#ffffff'); box(ctx, Math.round(bx) + 1, Math.round(by), 1, 1, chromeDark);
}

// Upright cabinets. Each game gets its own top, side art, controls and an animated screen.
export const cabinetStyles = {
  lilgotchi: { top: 'arch', decal: 'hearts', panel: 'one', accent: '#f3c6d6' },
  snowcrust: { top: 'peak', decal: 'mountains', panel: 'three', accent: '#dff1f2', cap: '#ffffff' },
  relay: { top: 'flat', decal: 'circuit', panel: 'ball', accent: '#2a3946' },
  fight: { top: 'badge', decal: 'bolt', panel: 'two', accent: '#f5d36b' },
  sweat: { top: 'arch', decal: 'stripes', panel: 'one', accent: '#f2f0e6' },
  moonbean: { top: 'dome', decal: 'stars', panel: 'one', accent: '#f4e3a1' },
  reachoutt: { top: 'peak', decal: 'rings', panel: 'three', accent: '#e8f2d0' },
};

// Tops are five rows tall above the marquee, outlined, so each cabinet has its own silhouette.
function cabinetTop(ctx, x, y, s, [l, b], frame) {
  const rows = (insets, color) => insets.forEach((inset, i) => {
    const yy = y - 60 - i, w = 34 - inset * 2;
    box(ctx, x - 17 + inset, yy, w, 1, color(i, insets.length)); box(ctx, x - 17 + inset, yy, 1, 1, dark); box(ctx, x + 16 - inset, yy, 1, 1, dark);
  });
  if (s.top === 'arch' || s.top === 'dome') {
    rows([1, 2, 4, 7, 11], (i, n) => i === n - 1 ? dark : i === n - 2 ? l : b);
    box(ctx, x - 6, y - 63, 12, 1, l);
    if (s.top === 'dome') { box(ctx, x - 1, y - 67, 2, 2, s.accent); box(ctx, x, y - 66, 1, 1, '#ffffff'); for (const dx of [-9, 7]) box(ctx, x + dx, y - 62, 1, 1, s.accent); }
  } else if (s.top === 'peak') {
    rows([1, 3, 5, 7, 9, 11, 13], (i, n) => i >= n - 3 ? (s.cap || l) : b);
    box(ctx, x - 2, y - 67, 4, 1, dark);
  } else if (s.top === 'badge') {
    rows([1], () => b);
    box(ctx, x - 7, y - 67, 14, 7, dark); box(ctx, x - 6, y - 66, 12, 5, s.accent); box(ctx, x - 6, y - 66, 12, 1, '#fbf0d0');
    for (const [dx, dy] of [[1, -65], [0, -64], [-1, -63], [0, -63], [-1, -62]]) box(ctx, x + dx, y + dy, 1, 1, '#c8453d');
  } else {
    rows([1, 1], (i) => i === 1 ? l : b);
    for (const dx of [-14, 11]) { box(ctx, x + dx, y - 64, 3, 2, dark); box(ctx, x + dx + 1, y - 64, 1, 1, frame % 4 < 2 ? '#f5d36b' : '#b07a2e'); }
  }
}
function decal(ctx, x, y, s, [l, b, d]) {
  const a = s.accent, put = (dx, dy, w, h, c = a) => box(ctx, x + dx, y + dy, w, h, c);
  if (s.decal === 'hearts') for (const [dx, dy] of [[-15, -18], [-11, -11], [7, -17], [9, -9]]) { put(dx, dy, 1, 1); put(dx + 2, dy, 1, 1); put(dx, dy + 1, 3, 1); put(dx + 1, dy + 2, 1, 1); }
  else if (s.decal === 'mountains') { for (let i = 0; i < 6; i++) { put(-16 + i, -7 - i, 1, i + 1, l); put(-6 - i, -7 - i, 1, i + 1, l); put(5 + i, -6 - i, 1, i + 1, l); } put(-11, -12, 2, 1); put(9, -11, 2, 1); }
  else if (s.decal === 'circuit') { put(-15, -16, 8, 1); put(-8, -16, 1, 7); put(-15, -9, 4, 1); put(5, -13, 7, 1); put(5, -13, 1, 6); for (const [dx, dy] of [[-15, -17], [-8, -10], [11, -14], [5, -7]]) put(dx, dy, 2, 2, '#54e3e7'); }
  else if (s.decal === 'bolt') { for (const [dx, dy] of [[-12, -19], [-13, -17], [-14, -15], [-12, -15], [-13, -13], [-14, -11]]) put(dx, dy, 3, 2); for (const [dx, dy] of [[8, -18], [7, -16], [6, -14], [8, -14], [7, -12], [6, -10]]) put(dx, dy, 3, 2); }
  else if (s.decal === 'stripes') { for (let i = 0; i < 3; i++) { put(-15 + i * 3, -19 + i, 2, 17 - i, i === 1 ? '#f5d36b' : a); put(5 + i * 3, -19 + i, 2, 17 - i, i === 1 ? '#f5d36b' : a); } }
  else if (s.decal === 'stars') { for (const [dx, dy] of [[-14, -18], [-10, -14], [-15, -10], [-9, -7], [6, -17], [10, -12], [7, -8]]) put(dx, dy, 1, 1); put(8, -19, 3, 1); put(7, -18, 1, 2); put(8, -16, 3, 1); }
  else if (s.decal === 'rings') { for (const [cx0, cy0] of [[-11, -11], [8, -11]]) { put(cx0 - 1, cy0 - 1, 2, 2); put(cx0 - 4, cy0 - 3, 1, 4); put(cx0 + 3, cy0 - 3, 1, 4); put(cx0 - 6, cy0 - 5, 1, 7, l); put(cx0 + 5, cy0 - 5, 1, 7, l); } }
  void b; void d;
}

function panel(ctx, x, y, s) {
  const stick = sx => { box(ctx, sx, y - 29, 1, 3, dark); box(ctx, sx - 1, y - 31, 3, 2, '#d8433a'); box(ctx, sx - 1, y - 31, 1, 1, '#f08070'); };
  const button = (bx, c) => { box(ctx, bx, y - 26, 2, 1, c); box(ctx, bx, y - 25, 2, 1, '#14161c'); };
  if (s.panel === 'ball') { box(ctx, x - 14, y - 27, 4, 2, '#f2f0e6'); box(ctx, x - 13, y - 27, 1, 1, '#ffffff'); box(ctx, x - 14, y - 26, 4, 1, '#c9c4b0'); }
  else stick(x - 12);
  if (s.panel === 'two') { stick(x + 3); button(x - 8, '#f0c24a'); button(x - 5, '#7fd6ff'); }
  if (s.panel === 'three') button(x + 5, '#7fd6ff');
  button(x + 9, '#d8433a'); button(x + 12, '#f0c24a');
}

function screen(ctx, kind, x, y, w, h, frame, [l]) {
  box(ctx, x, y, w, h, '#101a22');
  const f = frame % 8, cx = x + 11, cy = y + 6, put = (dx, dy, pw, ph, c) => box(ctx, cx + dx, cy + dy, pw, ph, c);
  if (kind === 'pet') {
    box(ctx, x, y + h - 3, w, 3, '#3f7d43'); for (let i = 1; i < w; i += 4) box(ctx, x + i, y + h - 4, 1, 1, '#6aa457');
    put(6, -5, 3, 3, '#f5d36b');
    const hop = f % 4 < 2 ? 0 : -2;
    put(-4, -1 + hop, 8, 6, '#f3c6d6'); put(-3, -3 + hop, 2, 2, '#f3c6d6'); put(1, -3 + hop, 2, 2, '#f3c6d6');
    put(-2, 1 + hop, 1, 1, '#101a22'); put(1, 1 + hop, 1, 1, '#101a22'); put(-1, 3 + hop, 2, 1, '#c85a80');
    put(-8, -4 - (f % 4), 1, 1, '#e27a9c'); put(-9, -5 - (f % 4), 3, 1, '#e27a9c');
  } else if (kind === 'peak') {
    for (let i = 0; i < w; i++) box(ctx, x + i, y + 3 + Math.floor(i / 2), 1, h - 3 - Math.floor(i / 2), '#dff1f2');
    for (let i = 0; i < w; i += 3) box(ctx, x + i, y + 3 + Math.floor(i / 2), 1, 1, '#ffffff');
    const sx = (f * 3) % 20, sy = 3 + Math.floor(sx / 2);
    box(ctx, x + sx, y + sy - 3, 2, 3, '#e4573f'); box(ctx, x + sx - 1, y + sy, 4, 1, '#1b1d27');
    for (let i = 0; i < 4; i++) box(ctx, x + (i * 6 + f) % w, y + (i * 3 + f) % 6, 1, 1, '#ffffff');
  } else if (kind === 'net') {
    const nodes = [[-8, 2], [-1, -3], [6, 2]];
    box(ctx, cx - 7, cy + 2, 14, 1, '#3e6f7a'); for (let i = 0; i < 7; i++) box(ctx, cx - 7 + i, cy + 2 - Math.floor(i * 5 / 7), 1, 1, '#3e6f7a'); for (let i = 0; i < 7; i++) box(ctx, cx + i, cy - 3 + Math.floor(i * 5 / 7), 1, 1, '#3e6f7a');
    nodes.forEach(([dx, dy], i) => { put(dx - 1, dy - 1, 4, 3, l); put(dx, dy, 2, 1, i === Math.floor(f / 3) % 3 ? '#ffffff' : '#101a22'); });
    const p = f / 8; put(-7 + Math.round(p * 14), p < .5 ? 2 - Math.round(p * 10) : -3 + Math.round((p - .5) * 10), 1, 1, '#ffffff');
  } else if (kind === 'fight') {
    box(ctx, x + 1, y + 1, 8, 1, '#3a1c0c'); box(ctx, x + 1, y + 1, 8 - (f % 4), 1, '#f5d36b');
    box(ctx, x + w - 9, y + 1, 8, 1, '#3a1c0c'); box(ctx, x + w - 9, y + 1, 6, 1, '#f5d36b');
    box(ctx, x, y + h - 2, w, 2, '#3a3d4a');
    const punch = f % 4 === 1, back = f % 4 === 3;
    put(-7, -1, 3, 6, '#f0a2b4'); put(-7, -3, 3, 2, '#f3d6ba'); put(-4, 0, punch ? 6 : 2, 1, '#f3d6ba');
    put(4, -1, 3, 6, '#9fcacf'); put(4, -3, 3, 2, '#f3d6ba'); put(back ? -2 : 2, 1, back ? 6 : 2, 1, '#f3d6ba');
    if (punch) put(2, -1, 1, 1, '#ffffff');
  } else if (kind === 'heart') {
    const beat = f % 4 === 0;
    put(-3, -4, 2, 2, '#e4573f'); put(1, -4, 2, 2, '#e4573f'); put(-3, -2, 6, 2, '#e4573f'); put(-2, 0, 4, 1, '#e4573f'); put(-1, 1, 2, 1, '#e4573f');
    if (beat) { put(-4, -3, 1, 2, '#e4573f'); put(3, -3, 1, 2, '#e4573f'); }
    for (let i = 0; i < w; i++) { const k = (i + f * 2) % 11; box(ctx, x + i, y + h - 3 - (k === 5 ? 2 : k === 6 ? -1 : 0), 1, 1, '#9be879'); }
  } else if (kind === 'moon') {
    put(4, -5, 4, 5, '#f4e3a1'); put(6, -5, 3, 4, '#101a22');
    for (const [dx, dy] of [[-9, -5], [-5, -3], [8, 1], [-10, 1]]) put(dx, dy, 1, 1, (dx + f) % 3 ? '#f4e3a1' : '#5b6cb0');
    put(-4, 1, 7, 5, '#f2f0e6'); put(-3, 2, 5, 1, '#6b3f2a'); put(3, 2, 2, 2, '#f2f0e6'); put(3, 3, 1, 1, '#101a22');
    for (let i = 0; i < 3; i++) put(-3 + i * 2 + ((f + i) % 2), -2 - ((f + i) % 3), 1, 2, '#9fb4bc');
  } else if (kind === 'wave') {
    put(-2, -4, 5, 9, '#e8f2d0'); put(-1, -3, 3, 5, '#2f8a5a'); put(0, 3, 1, 1, '#101a22');
    const r = f % 4;
    for (const side of [-1, 1]) for (let k = 0; k <= r; k++) put(side < 0 ? -4 - k * 2 : 4 + k * 2, -2 - k, 1, 3 + k * 2, k === r ? '#e8f2d0' : '#9fd8b4');
  }
  // a glare along the top keeps the glass reading as a screen
  box(ctx, x, y, w, 1, '#2a3946'); box(ctx, x + 1, y + 1, 4, 1, '#3a4a5a');
}

export function drawCabinet(ctx, o, frame) {
  const { x, y, project } = o, s = cabinetStyles[project.id], [l, b, d] = project.body;
  box(ctx, x - 17, y - 1, 36, 2, '#c86a4e');                          // contact line on the floor
  // side face with its own art band
  box(ctx, x + 13, y - 54, 4, 54, d); box(ctx, x + 13, y - 54, 4, 1, b);
  for (let i = 0; i < 46; i += 6) box(ctx, x + 14, y - 50 + i, 2, 3, i % 12 ? l : s.accent);
  box(ctx, x + 16, y - 54, 1, 54, '#14161c');
  // body with a lit left edge and colored t molding
  box(ctx, x - 17, y - 58, 30, 58, b);
  box(ctx, x - 17, y - 58, 1, 58, l); box(ctx, x + 12, y - 58, 1, 58, d);
  cabinetTop(ctx, x, y, s, project.body, frame);
  // backlit marquee
  box(ctx, x - 17, y - 59, 34, 14, dark); box(ctx, x - 16, y - 58, 32, 12, '#1b1d27'); box(ctx, x - 16, y - 58, 32, 1, '#2a2d3a');
  box(ctx, x - 17, y - 59, 34, 1, l); box(ctx, x - 17, y - 46, 34, 1, d);
  const lines = project.lines;
  lines.forEach((text, i) => pixelText(ctx, text, x, y - (lines.length === 1 ? 55 : 57 - i * 6), l));
  // speaker grille
  for (let i = 0; i < 12; i++) box(ctx, x - 12 + i * 2, y - 44, 1, 1, d);
  // bezel with an inner trim and the screen
  box(ctx, x - 15, y - 43, 26, 17, dark); box(ctx, x - 14, y - 42, 24, 15, l); box(ctx, x - 13, y - 41, 22, 13, dark);
  screen(ctx, project.screen, x - 13, y - 41, 22, 13, frame, project.body);
  // control panel: lit top, front with a stripe, then the controls
  box(ctx, x - 17, y - 26, 34, 2, '#4a4f63'); box(ctx, x - 17, y - 24, 34, 3, '#2a2d3a'); box(ctx, x - 17, y - 22, 34, 1, s.accent === '#2a3946' ? '#54e3e7' : s.accent);
  panel(ctx, x, y, s);
  // lower body: art around a coin door with lit slots, then the kick plate
  decal(ctx, x, y, s, project.body);
  // coin door: two stacked lit slots and a coin return cup
  box(ctx, x - 5, y - 17, 9, 11, dark); box(ctx, x - 4, y - 16, 7, 9, '#3a3d4a'); box(ctx, x - 4, y - 16, 7, 1, '#4a4f63');
  box(ctx, x - 3, y - 15, 5, 1, frame % 6 < 3 ? '#ff9a3c' : '#b85a20'); box(ctx, x - 3, y - 13, 5, 1, '#ff9a3c');
  box(ctx, x - 2, y - 10, 3, 2, '#14161c'); box(ctx, x - 2, y - 10, 3, 1, '#b07a2e');
  box(ctx, x - 17, y - 4, 30, 4, d); box(ctx, x - 17, y - 4, 30, 1, dark);
  box(ctx, x - 16, y - 1, 3, 1, dark); box(ctx, x + 9, y - 1, 3, 1, dark);
}
