import { box } from './people.js';
import { griz, stadiumLights, stadiumSeats, pressBox, stadiumClub, videoBoard, bowlReach, bowlRim } from './game-day-art.js';
import { fill } from './room.js';
import { signText, signWidth, pixelText } from './font.js';
import { riverTop, riverBottom, riverCenter, lowPathTop, lowPathBottom } from './river-shape.js';
import { onParkPath, parkPathBounds } from './park-shape.js';
import { ospreyPole, ospreyNest } from './birds-art.js';
import { wilmaBands } from '../wilma-bands.js';

// Main street on the grid. One native pixel is one world pixel, the same pixel the people,
// Scout and the wildlife already use outside, so everything in town has the same detail.
// The layout traces the approved 1536 by 1024 painting piece for piece: the mountains and
// the M, the Wilma, the street up to Main Hall, the four shops, the arcade, the cabin on
// the hill, the river walk, the footbridge and the carousel park.
export const town = { width: 1536, height: 1024 };

// Three tones per material, light, base and dark, picked from the painting.
export const t = {
  far: ['#6d8d9b', '#5f7f8e', '#52717f'],
  ridge: ['#4d7d86', '#407080', '#336470'],
  snow: ['#d8cbb8', '#c4b6a3', '#a99c8c'],
  sentinel: ['#79a072', '#689068', '#4a7b62'],
  hillL: ['#82936f', '#728665', '#486c5c'],
  letter: ['#f0dfb7', '#e4d1a6', '#c9b68e'],
  trail: ['#b89a72', '#a28660', '#8a7150'],
  // pines: highlight, lit side, lit underside, shaded side, shaded underside
  pineFar: ['#3b7d70', '#2c7068', '#256462', '#1d5c56', '#154e4a'],
  pineMid: ['#3f7f5e', '#2f7058', '#276450', '#195a4e', '#114c44'],
  pine: ['#5b9a4e', '#3a8241', '#2b6c39', '#115a4a', '#0a4a3e'],
  leaf: ['#a6c45e', '#7fa448', '#5c8c3e', '#3f6e36', '#2c5531'],
  trunk: ['#8a6440', '#6b4a32', '#4b3424'],
  meadow: ['#5a9050', '#4a8048', '#3d7040'],
  grass: ['#6f9a4e', '#628f49', '#527f45'],
  park: ['#5a8a52', '#508050', '#447248'],
  sidewalk: ['#d8bea8', '#ccb3a0', '#b8a08e'],
  path: ['#e4c4a4', '#d8b89c', '#c4a488'],
  street: ['#a8a29a', '#958f88', '#7f7a74'],
  river: ['#2a7476', '#106266', '#0b5157'],
  ripple: ['#4d8f8c', '#3a807e', '#2a6f70'],
  rock: ['#b9b6ad', '#97958d', '#75746e'],
  brick: ['#d68062', '#c46c52', '#a65744'],
  brickDark: ['#b5644e', '#9c5442', '#7f4436'],
  cream: ['#f2d6b0', '#e6c49a', '#c9a67e'],
  stone: ['#efdcbc', '#e0c8a2', '#c2a882'],
  trim: ['#2d6b5c', '#1d5248', '#123c35'],
  glass: ['#f6c46e', '#e3a24f', '#b07a3a'],
  dimGlass: ['#7d8f84', '#5d6f68', '#3f504c'],
  gold: ['#f3d07e', '#e6b45a', '#b98a3c'],
  wood: ['#d89a5a', '#b8783f', '#8a5630'],
  plank: ['#e6c09a', '#d6aa80', '#b48964'],
  post: ['#2b5f52', '#1f4c42', '#163a33'],
  roof: ['#59707a', '#46606c', '#364d57'],
  teal: ['#3f8f88', '#2f7670', '#215a56'],
  flower: ['#f2a08c', '#e9887a', '#f6d75f'],
  white: ['#f4f0e2', '#dcd6c4', '#b9b3a2'],
  red: ['#d5684c', '#b9503c', '#8f3c2e'],
  // the river in the shade of the bridge
  shade: ['#0d585d', '#0a4b52', '#083f47'],
};

// ---------- what was drawn where ----------
// Every window, door, sign, awning, planter and piece of furniture is recorded with the building
// that owns it as it is drawn. The tests read these to prove windows stay inside their walls and
// nothing on a facade overlaps anything else.
export const parts = [];
let owner = null;
function part(kind, x, y, w, h) { if (owner) parts.push({ owner, kind, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }); }

// ---------- drawing helpers, all on whole pixels ----------
const rand = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const r3 = (ctx, x, y, w, h, [light, base, dark]) => { box(ctx, x, y, w, h, base); box(ctx, x, y, w, 1, light); box(ctx, x, y + h - 1, w, 1, dark); };
export function disc(ctx, cx, cy, rx, ry, color) {
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + .5)) ** 2)));
    if (half > 0) box(ctx, cx - half, cy + y, half * 2, 1, color);
  }
}
function line(ctx, x0, y0, x1, y1, color, w = 1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) box(ctx, Math.round(x0 + (x1 - x0) * s / steps), Math.round(y0 + (y1 - y0) * s / steps), w, w, color);
}

// A pine like the painted ones: wide tiers that flare out and droop at the tips, a lit left
// half and a shaded right half, with the underside of each tier in shadow.
export function pine(ctx, x, root, h, w, tones = t.pine, seed = 1) {
  const [hi, lit, litUnder, shade, deep] = tones;
  const trunkH = Math.max(2, Math.round(h * .09)), top = root - h, bottom = root - trunkH;
  const tiers = Math.max(3, Math.round(h / 19)), rng = rand(seed * 977 + 13);
  const tw = Math.max(2, Math.round(w * .16));
  box(ctx, x - Math.floor(tw / 2), bottom - 3, tw, trunkH + 3, t.trunk[1]);
  box(ctx, x + Math.ceil(tw / 2) - 1, bottom - 3, 1, trunkH + 3, t.trunk[2]);
  const jitter = Array.from({ length: tiers * 2 }, () => Math.round(rng() * 2));
  for (let y = top; y < bottom; y++) {
    const p = (y - top) / (bottom - top), k = Math.min(tiers - .001, p * tiers), tier = Math.floor(k), pos = k - tier;
    // each tier is a rounded lobe: it widens fast, then tucks in at its lower tip
    const reach = (w / 2) * (.38 + .62 * (tier + 1) / tiers);
    let half = tier === 0 ? reach * pos : reach * (.38 + .62 * Math.pow(pos, .8));
    if (pos > .9) half *= 1 - (pos - .9) * 1.5;
    half = Math.max(.6, half + (y % 3 === 0 && pos > .3 ? 1 : 0));
    const left = Math.round(x - half - jitter[tier * 2] * pos), right = Math.round(x + half + jitter[tier * 2 + 1] * pos);
    box(ctx, left, y, x - left, 1, lit);
    box(ctx, x, y, right - x, 1, shade);
    if (pos > .7 && p > .1) {
      box(ctx, left, y, Math.round((x - left) * .5 * (pos - .6) * 2.5), 1, litUnder);
      const d = Math.round((right - x) * .7 * (pos - .55) * 2.2); box(ctx, right - d, y, d, 1, deep);
    }
    if (pos > .15 && pos < .65 && x - left > 4) {
      const len = Math.round((x - left) * (.25 + .2 * Math.sin(pos * 9 + tier)));
      box(ctx, left + 1 + Math.round((x - left) * .15 * (1 - pos)), y, Math.max(1, len), 1, hi);
    }
    if (right - x > 5 && pos > .2 && pos < .6 && rng() < .3) box(ctx, x + 2 + Math.round((right - x) * rng() * .4), y, 2, 1, deep);
  }
}

// A round leafy tree: a full crown of clumps lit from the upper left, the trunk showing below.
export function leafTree(ctx, x, root, h, w, seed = 1, tones = t.leaf) {
  const [hi, light, mid, dark, deep] = tones;
  const rng = rand(seed * 7919 + 3), crownH = Math.round(h * .74), top = root - h, cy = top + crownH / 2, rx = w / 2, ry = crownH / 2;
  trunk(ctx, x, root, top, crownH, w, rand(seed * 131 + 17));
  const clumps = [];
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * .62;
    clumps.push([x + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, rx * (.32 + rng() * .14), ry * (.3 + rng() * .14)]);
  }
  clumps.sort((p, q) => p[1] - q[1]);
  const put = (dx, dy, k, color) => { for (const [cx, cyy, crx, cry] of clumps) disc(ctx, Math.round(cx + dx), Math.round(cyy + dy), Math.max(1, Math.round(crx * k)), Math.max(1, Math.round(cry * k)), color); };
  put(1, 2, 1, deep); put(0, 0, 1, dark);
  for (const [cx, cyy, crx, cry] of clumps) {
    const lit = (cx - x) / rx + (cyy - cy) / ry;
    if (lit < .6) disc(ctx, Math.round(cx - crx * .2), Math.round(cyy - cry * .25), Math.round(crx * .72), Math.round(cry * .66), mid);
    if (lit < 0) disc(ctx, Math.round(cx - crx * .32), Math.round(cyy - cry * .4), Math.round(crx * .45), Math.round(cry * .4), light);
    if (lit < -.6) disc(ctx, Math.round(cx - crx * .4), Math.round(cyy - cry * .5), Math.max(1, Math.round(crx * .2)), Math.max(1, Math.round(cry * .18)), hi);
  }
}

// Bark for the leafy trees: cottonwood and maple browns, a greyer brown, and pale aspen with dark eyes.
const barkTones = [t.trunk, ['#8a7058', '#6e5844', '#4e3f32'], ['#e4dccb', '#cfc6b2', '#8f877a']];
// The trunk of a leafy tree: as thick as the tree is big, flared at the roots, leaning a little,
// forking into two or three limbs that reach up into the crown. No two come out the same.
function trunk(ctx, x, root, top, crownH, w, rng) {
  const roll = rng(), bark = roll < .62 ? barkTones[0] : roll < .86 ? barkTones[1] : barkTones[2];
  const tw = Math.max(3, Math.min(10, Math.round(w * .1 + rng() * 2))), lean = Math.round((rng() - .5) * Math.max(2, w * .08));
  const trunkTop = Math.round(top + crownH * (.58 + rng() * .14));
  for (let y = trunkTop; y < root; y++) {
    const k = (root - y) / (root - trunkTop), cx = Math.round(x + lean * k), flare = y >= root - 2 ? 2 : y >= root - 4 ? 1 : 0;
    const half = Math.floor(tw / 2) + flare;
    box(ctx, cx - half, y, half * 2 + 1, 1, bark[1]); box(ctx, cx - half, y, 1, 1, bark[0]); box(ctx, cx + half, y, 1, 1, bark[2]);
    if (bark === barkTones[2] && (y * 7 + x) % 9 === 0) box(ctx, cx - 1, y, 2, 1, '#3e3a34');
  }
  box(ctx, x - Math.floor(tw / 2) - 3, root - 1, tw + 6, 1, bark[2]);
  // the limbs fork from the top of the trunk up into the crown
  const limbs = 2 + Math.round(rng()), topX = Math.round(x + lean);
  for (let i = 0; i < limbs; i++) {
    const side = i === 0 ? -1 : i === 1 ? 1 : rng() < .5 ? -1 : 1, reach = w * (.14 + rng() * .14), rise = crownH * (.22 + rng() * .18);
    const thick = Math.max(1, Math.round(tw / 3)), from = trunkTop + Math.round(rng() * 4);
    for (let s = 0; s <= 1; s += 1 / Math.max(4, rise)) box(ctx, Math.round(topX + side * reach * s), Math.round(from - rise * s), thick + (s < .4 ? 1 : 0), 1, s < .5 ? bark[1] : bark[2]);
  }
}

// A clump of grass with yellow flowers, like the ones along the banks.
// A clump of grass with yellow flowers, like the ones along the banks.
export function tuft(ctx, x, y, color = t.flower[2], seed = 1) {
  const rng = rand(seed * 31 + 7);
  disc(ctx, x, y - 3, 11, 3, '#4a7e3a');
  for (let i = 0; i < 18; i++) {
    const dx = Math.round((rng() - .5) * 22), hgt = 5 + Math.round(rng() * 9), lean = dx < 0 ? -1 : 1;
    box(ctx, x + dx, y - hgt, 1, hgt, i % 3 ? '#8cb043' : '#5f8f3a');
    box(ctx, x + dx + lean, y - hgt - 2, 1, 3, i % 3 ? '#b4cc52' : '#8cb043');
    if (rng() < .55) box(ctx, x + dx + lean, y - hgt - 3, 2, 2, color);
  }
}
// A clump of pink wildflowers.
export function flowers(ctx, x, y, color = t.flower[0], seed = 1) {
  const rng = rand(seed * 53 + 11);
  disc(ctx, x, y - 5, 12, 5, '#4f8a45'); disc(ctx, x - 3, y - 7, 7, 3, '#6a9c4a');
  for (let i = 0; i < 12; i++) {
    const dx = Math.round((rng() - .5) * 22), hgt = 7 + Math.round(rng() * 12);
    box(ctx, x + dx, y - hgt, 1, hgt - 4, '#4f8a45');
    box(ctx, x + dx - 1, y - hgt - 1, 3, 2, color); box(ctx, x + dx, y - hgt - 2, 1, 4, color); box(ctx, x + dx, y - hgt, 1, 1, '#fbe0c8');
  }
}
export function rock(ctx, x, y, w, h) {
  disc(ctx, x, y - h / 2, w / 2, h / 2, t.rock[1]);
  disc(ctx, x - Math.round(w * .1), y - h / 2 - Math.round(h * .15), Math.round(w * .34), Math.round(h * .32), t.rock[0]);
  box(ctx, x - Math.round(w * .4), y - 1, Math.round(w * .8), 1, t.rock[2]);
  box(ctx, x + Math.round(w * .2), y - Math.round(h * .6), 1, Math.round(h * .5), t.rock[2]);
}

// The black post lamps on the river walk and in the park, lantern lit.
export function lamp(ctx, x, base, h = 86) {
  box(ctx, x - 5, base - 6, 11, 6, t.post[1]); box(ctx, x - 4, base - 6, 9, 1, t.post[0]);
  box(ctx, x - 2, base - h + 14, 5, h - 20, t.post[1]); box(ctx, x - 2, base - h + 14, 1, h - 20, t.post[0]); box(ctx, x + 2, base - h + 14, 1, h - 20, t.post[2]);
  box(ctx, x - 4, base - h + 12, 9, 3, t.post[1]);
  box(ctx, x - 6, base - h, 13, 13, t.post[2]); box(ctx, x - 4, base - h + 2, 9, 9, '#ffe8b0'); box(ctx, x - 4, base - h + 2, 9, 2, '#fff6d6');
  box(ctx, x - 7, base - h - 2, 15, 3, t.post[1]); box(ctx, x - 1, base - h - 4, 3, 2, t.post[1]);
}
// A park bench seen from the front: two slats across the back, the seat with its front edge, and
// iron ends with an armrest and feet. The gaps between the slats and under the seat are left open,
// so whatever is behind the bench shows through them.
export function bench(ctx, x, y, w = 66) {
  part('furniture', x - 2, y - 27, w + 4, 27);
  // back legs, a step in from the ends and a little short of the front ones
  for (const lx of [x + 4, x + w - 7]) box(ctx, lx, y - 8, 3, 6, t.post[2]);
  // the back
  for (const sy of [y - 26, y - 21]) { box(ctx, x + 1, sy, w - 2, 4, t.wood[1]); box(ctx, x + 1, sy, w - 2, 1, t.wood[0]); box(ctx, x + 1, sy + 3, w - 2, 1, t.wood[2]); }
  // the seat from above, then its front edge
  box(ctx, x + 1, y - 14, w - 2, 3, t.wood[0]); box(ctx, x + 1, y - 12, w - 2, 1, t.wood[1]);
  box(ctx, x, y - 11, w, 3, t.wood[1]); box(ctx, x, y - 9, w, 1, t.wood[2]);
  // iron ends: the upright behind the back, the armrest, the front leg and its foot
  for (const [lx, edge] of [[x - 2, 0], [x + w - 1, 2]]) {
    box(ctx, lx, y - 27, 3, 17, t.post[1]); box(ctx, lx + edge, y - 27, 1, 17, edge ? t.post[2] : t.post[0]);
    box(ctx, lx - (edge ? 1 : 0), y - 18, 4, 2, t.post[0]);
    box(ctx, lx, y - 10, 3, 10, t.post[1]); box(ctx, lx + edge, y - 10, 1, 10, edge ? t.post[2] : t.post[0]);
    box(ctx, lx - (edge ? 0 : 0), y - 1, 3, 1, t.post[2]);
  }
}

// The same bench from behind, for one that faces away up the park: the back's boards nearest,
// the seat showing under them, and the far legs a step in and short of the near ones.
export function benchBack(ctx, x, y, w = 66) {
  part('furniture', x - 2, y - 27, w + 4, 27);
  // the far legs, under the front of the seat
  for (const lx of [x + 4, x + w - 7]) box(ctx, lx, y - 11, 3, 6, t.post[2]);
  // the seat from above, past the back, then its near edge in the back's shade
  box(ctx, x + 1, y - 17, w - 2, 3, t.wood[0]); box(ctx, x + 1, y - 15, w - 2, 1, t.wood[1]);
  box(ctx, x + 1, y - 14, w - 2, 2, t.wood[2]);
  // the back, seen from behind
  for (const sy of [y - 26, y - 21]) { box(ctx, x + 1, sy, w - 2, 4, t.wood[1]); box(ctx, x + 1, sy, w - 2, 1, t.wood[0]); box(ctx, x + 1, sy + 3, w - 2, 1, t.wood[2]); }
  // iron ends: one upright from the top of the back down to its foot
  for (const [lx, edge] of [[x - 2, 0], [x + w - 1, 2]]) {
    box(ctx, lx, y - 27, 3, 27, t.post[1]); box(ctx, lx + edge, y - 27, 1, 27, edge ? t.post[2] : t.post[0]);
    box(ctx, lx, y - 1, 3, 1, t.post[2]);
  }
}
export function trashCan(ctx, x, y) {
  // a slatted can lit from the left, with a lid that overhangs it
  box(ctx, x, y - 28, 24, 28, t.post[1]); box(ctx, x, y - 28, 3, 28, t.post[0]); box(ctx, x + 21, y - 28, 3, 28, t.post[2]);
  for (let i = 5; i < 20; i += 4) box(ctx, x + i, y - 25, 1, 23, t.post[2]);
  box(ctx, x, y - 1, 24, 1, t.post[2]);
  box(ctx, x - 1, y - 32, 26, 4, t.post[0]); box(ctx, x + 1, y - 33, 22, 1, t.trim[0]); box(ctx, x - 1, y - 29, 26, 1, t.post[2]);
}

// The mailbox by the path up to the cabin, where visitors say hello: a black box with a rounded
// top on a black post, seen from the side, door toward the path, a brass latch and number plate
// and the red flag up.
const mailboxBlack = ['#4b5059', '#2a2d33', '#16181c'];
export function mailbox(ctx, x, y) {
  const [light, base, dark] = mailboxBlack;
  // the post, its foot in the grass, and the arm the box sits on
  box(ctx, x + 10, y - 21, 4, 21, base); box(ctx, x + 10, y - 21, 1, 21, light); box(ctx, x + 13, y - 21, 1, 21, dark);
  box(ctx, x + 8, y - 2, 8, 2, dark);
  box(ctx, x + 5, y - 22, 14, 2, dark);
  // the box: rounded over the top, lit along it, in shadow underneath
  box(ctx, x + 3, y - 34, 18, 1, light); box(ctx, x + 2, y - 33, 20, 1, light);
  box(ctx, x + 1, y - 32, 22, 8, base); box(ctx, x + 1, y - 32, 22, 1, light);
  box(ctx, x + 1, y - 24, 22, 2, dark);
  // the door at the near end, with its brass latch
  box(ctx, x + 1, y - 32, 4, 10, dark); box(ctx, x + 2, y - 33, 3, 1, base); box(ctx, x + 2, y - 29, 1, 2, t.gold[0]);
  // a brass number plate on the side
  box(ctx, x + 8, y - 29, 6, 3, t.gold[1]); box(ctx, x + 8, y - 29, 6, 1, t.gold[0]);
  // the flag
  box(ctx, x + 17, y - 38, 1, 10, dark); box(ctx, x + 18, y - 38, 4, 3, t.red[0]); box(ctx, x + 18, y - 36, 4, 1, t.red[1]);
}

// ---------- far away: mountains, the M on Mount Sentinel, the L, the forest band ----------
function mountains(ctx) {
  // far range, blue grey, peaks left to right
  fill(ctx, [[0, 104], [22, 90], [60, 104], [120, 118], [214, 150], [300, 100], [356, 68], [425, 108], [470, 140], [520, 150], [674, 160], [766, 116], [820, 94], [857, 120], [910, 136], [962, 150], [1078, 102], [1132, 72], [1168, 58], [1200, 80], [1277, 124], [1330, 146], [1536, 94], [1536, 300], [0, 300]], t.far[1]);
  // shaded right flanks
  for (const [a, b] of [[[22, 90], [60, 104]], [[356, 68], [425, 108]], [[820, 94], [857, 120]], [[1168, 58], [1200, 80]]]) {
    fill(ctx, [a, b, [b[0] + 40, b[1] + 60], [a[0] + 6, a[1] + 60]], t.far[2]);
  }
  fill(ctx, [[1168, 58], [1200, 80], [1277, 124], [1330, 146], [1330, 200], [1170, 200]], t.far[2]);
  fill(ctx, [[820, 94], [857, 120], [910, 136], [930, 200], [826, 200]], t.far[2]);
  // snowcaps with ragged lower edges
  fill(ctx, [[22, 90], [44, 100], [36, 106], [28, 100], [20, 108], [8, 98]], t.snow[1]);
  fill(ctx, [[356, 68], [388, 88], [400, 96], [380, 94], [366, 104], [354, 96], [338, 102], [322, 96], [310, 98]], t.snow[1]);
  fill(ctx, [[356, 68], [388, 88], [400, 96], [380, 94], [366, 104], [358, 72]], t.snow[2]);
  fill(ctx, [[820, 94], [840, 106], [852, 116], [834, 112], [822, 120], [808, 110], [792, 112]], t.snow[1]);
  fill(ctx, [[1168, 58], [1192, 74], [1214, 92], [1192, 88], [1176, 102], [1162, 90], [1140, 96], [1118, 92], [1140, 74]], t.snow[1]);
  fill(ctx, [[1168, 58], [1192, 74], [1214, 92], [1192, 88], [1176, 102], [1170, 62]], t.snow[2]);
  // the nearer ridge and its small snowy peak
  fill(ctx, [[680, 200], [760, 178], [850, 172], [930, 160], [978, 148], [1030, 176], [1090, 168], [1160, 150], [1230, 146], [1290, 156], [1536, 150], [1536, 300], [680, 300]], t.ridge[1]);
  fill(ctx, [[978, 148], [1030, 176], [1090, 168], [1100, 230], [990, 230]], t.ridge[2]);
  fill(ctx, [[978, 148], [1000, 160], [1026, 174], [1004, 172], [990, 194], [978, 180], [962, 186], [950, 172], [918, 176], [950, 160]], t.snow[1]);
  fill(ctx, [[978, 148], [1000, 160], [1026, 174], [1004, 172], [990, 194], [980, 152]], t.snow[2]);
  fill(ctx, [[0, 160], [80, 150], [160, 162], [250, 160], [300, 176], [300, 300], [0, 300]], t.ridge[1]);
}

// The M on Mount Sentinel and the switchback trail up to it. The roof draws them again at its own size.
export const sentinelM = [[484, 133], [490, 118], [497, 118], [500, 125], [507, 118], [515, 118], [512, 133], [506, 133], [508, 125], [502, 131], [497, 131], [495, 125], [491, 133]];
export const sentinelTrail = [[499, 135], [472, 150], [506, 164], [468, 180], [500, 194], [458, 214]];
function sentinel(ctx) {
  // Mount Sentinel, the big green hill behind campus, lit from the left
  fill(ctx, [[175, 192], [260, 168], [380, 132], [460, 104], [535, 84], [560, 104], [620, 150], [700, 196], [760, 214], [760, 320], [175, 320]], t.sentinel[1]);
  fill(ctx, [[535, 84], [560, 104], [620, 150], [700, 196], [760, 214], [760, 320], [600, 320], [560, 200], [540, 120]], t.sentinel[2]);
  fill(ctx, [[175, 192], [260, 168], [380, 132], [460, 104], [535, 84], [470, 116], [390, 144], [280, 178], [200, 196]], t.sentinel[0]);
  // the M, leaning with the slope
  fill(ctx, sentinelM, t.letter[0]);
  // the switchback trail up to it
  for (let i = 0; i + 1 < sentinelTrail.length; i++) line(ctx, ...sentinelTrail[i], ...sentinelTrail[i + 1], t.trail[0], 2);
}

function lHill(ctx) {
  // Mount Jumbo's L across the valley, behind the cabin
  fill(ctx, [[1228, 168], [1280, 106], [1334, 56], [1382, 34], [1421, 41], [1472, 82], [1536, 139], [1536, 200], [1228, 200]], t.hillL[1]);
  fill(ctx, [[1382, 34], [1421, 41], [1472, 82], [1536, 139], [1536, 200], [1440, 132], [1402, 84]], t.hillL[2]);
  fill(ctx, [[1280, 106], [1334, 56], [1382, 34], [1364, 67], [1325, 102], [1296, 148], [1228, 168]], t.hillL[0]);
  fill(ctx, [[1364, 74], [1373, 74], [1364, 94], [1381, 94], [1378, 101], [1353, 101]], t.letter[0]);
  for (const [x, y] of [[1318, 115], [1340, 111], [1390, 121], [1328, 137], [1410, 147], [1450, 125]]) box(ctx, x, y, 4, 2, '#91a07b');
}

// The far forest: a flat band of deep green behind the rows of pines, so no gaps show between
// their trunks. The pines themselves are records in townTrees.
function forestBand(ctx) {
  fill(ctx, [[0, 214], [300, 222], [760, 214], [1150, 210], [1360, 214], [1536, 210], [1536, 340], [0, 340]], t.pineFar[4]);
  fill(ctx, [[0, 186], [70, 186], [70, 400], [0, 400]], t.pineMid[4]);
  fill(ctx, [[236, 246], [330, 246], [330, 400], [236, 400]], t.pineMid[4]);
}

// The open hillside the cabin sits on, east of the shops, with the gravel path down to the street.
function hill(ctx) {
  fill(ctx, [[1150, 290], [1260, 270], [1350, 246], [1420, 246], [1536, 226], [1536, 560], [1150, 560]], t.meadow[1]);
  const rng = rand(77);
  for (let i = 0; i < 420; i++) {
    const x = 1150 + Math.round(rng() * 386), y = 240 + Math.round(rng() * 316);
    box(ctx, x, y, 1 + Math.round(rng()), 1, rng() < .5 ? t.meadow[0] : t.meadow[2]);
  }
  for (let i = 0; i < 16; i++) tuft(ctx, 1160 + Math.round(rng() * 370), 260 + Math.round(rng() * 290), t.flower[2], i + 40);
}
export const cabinPath = [[1418, 248], [1410, 276], [1390, 304], [1368, 330], [1364, 356], [1380, 384], [1410, 410], [1440, 436], [1458, 470], [1468, 510], [1474, 560]];
function gravelPath(ctx) {
  const pts = cabinPath;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], steps = Math.max(1, Math.abs(y1 - y0));
    for (let s = 0; s <= steps; s++) {
      const y = Math.round(y0 + (y1 - y0) * s / steps), x = Math.round(x0 + (x1 - x0) * s / steps), half = 7 + Math.round((y - 248) / 26);
      box(ctx, x - half - 1, y, half * 2 + 2, 1, t.street[2]);
      box(ctx, x - half, y, half * 2, 1, t.street[1]);
      box(ctx, x - half, y, 2, 1, t.street[0]);
    }
  }
}

// The A frame on the hill, its triangle window lit.
function cabin(ctx) {
  const apex = [1413, 95], base = 243, left = 1358, right = 1477;
  // the chimney stands behind the roof and runs down under it, so it never ends in mid air
  box(ctx, 1442, 120, 13, 72, t.trim[1]); box(ctx, 1440, 118, 17, 4, t.trim[0]); box(ctx, 1452, 122, 3, 70, t.trim[2]);
  fill(ctx, [apex, [right + 4, base + 2], [left - 4, base + 2]], t.trim[1]);
  fill(ctx, [[apex[0], apex[1] + 2], [apex[0] - 2, apex[1] + 6], [left - 2, base + 1], [left - 4, base + 2]], t.teal[0]);
  fill(ctx, [[apex[0], apex[1] + 10], [right - 6, base], [left + 6, base]], t.wood[1]);
  for (let y = apex[1] + 16; y < base; y += 5) {
    const half = (y - apex[1] - 10) * (right - left - 12) / 2 / (base - apex[1] - 10);
    box(ctx, apex[0] - half, y, half * 2, 1, t.wood[2]);
    if (y % 10 === 1) box(ctx, apex[0] - half, y + 1, half * 2, 1, t.wood[0]);
  }
  fill(ctx, [[1414, 140], [1433, 179], [1395, 179]], t.glass[0]); fill(ctx, [[1414, 146], [1427, 174], [1401, 174]], '#ffe3a0');
  box(ctx, 1393, 179, 42, 3, t.wood[2]);
  part('window', 1393, 140, 42, 42); part('door', 1398, 195, 32, 46); part('window', 1379, 209, 16, 14); part('window', 1433, 209, 16, 14);
  box(ctx, 1398, 195, 32, 46, t.cream[1]); box(ctx, 1401, 198, 26, 43, t.trim[1]); box(ctx, 1404, 201, 20, 16, t.glass[0]); box(ctx, 1404, 201, 20, 3, '#ffe3a0'); box(ctx, 1420, 222, 2, 3, t.gold[0]);
  // side windows kept small enough to sit inside the slope of the walls
  for (const wx of [1379, 1433]) { box(ctx, wx, 209, 16, 14, t.trim[2]); box(ctx, wx + 2, 211, 5, 10, t.glass[0]); box(ctx, wx + 9, 211, 5, 10, t.glass[0]); box(ctx, wx + 2, 211, 12, 2, '#ffe3a0'); }
  box(ctx, 1388, 240, 52, 6, t.cream[1]); box(ctx, 1388, 240, 52, 1, t.cream[0]); box(ctx, 1388, 245, 52, 1, t.cream[2]);
}
// ---------- buildings ----------
// An arched window: a brick or stone arch over it, a dark frame, warm glass with a sash bar.
function archWindow(ctx, cx, top, w, h, arch, lit = true) {
  const x = cx - Math.floor(w / 2), glass = lit ? t.glass : t.dimGlass;
  part('window', x - 4, top - 5, w + 8, h + 8);
  // a thick arch of lighter brick or stone with a keystone, then the dark frame
  fill(ctx, archShape(cx, top - 4, w + 8, 13), arch[0]);
  fill(ctx, archShape(cx, top - 1, w + 2, 10), arch[2]);
  box(ctx, cx - 2, top - 5, 5, 4, arch[0]); box(ctx, cx - 2, top - 2, 5, 1, arch[2]);
  fill(ctx, archShape(cx, top, w, 9), t.trim[1]);
  box(ctx, x, top + 6, w, h - 6, t.trim[1]);
  // six panes: warm light in the top four, the cool evening reflection in the bottom two
  const inner = h - 9, split = top + 7 + Math.round(inner * .6);
  fill(ctx, archShape(cx, top + 2, w - 4, 7), glass[0]);
  box(ctx, x + 2, top + 7, w - 4, split - top - 7, glass[0]);
  box(ctx, x + 2, top + 7, w - 4, 2, '#ffe3a0');
  box(ctx, x + 2, split, w - 4, top + h - 2 - split, lit ? '#7d8f84' : glass[2]); box(ctx, x + 2, split, w - 4, 1, '#9aaaa0');
  box(ctx, cx, top + 3, 1, h - 5, t.trim[1]);
  box(ctx, x + 2, top + 7 + Math.round(inner * .3), w - 4, 1, t.trim[1]); box(ctx, x + 2, split - 1, w - 4, 1, t.trim[1]);
  box(ctx, x - 3, top + h, w + 6, 3, arch[0]); box(ctx, x - 3, top + h + 2, w + 6, 1, arch[2]);
}
function archShape(cx, top, w, rise) {
  const pts = [], half = w / 2;
  for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; pts.push([cx - Math.cos(a) * half, top + rise - Math.sin(a) * rise]); }
  pts.push([cx + half, top + rise + 2], [cx - half, top + rise + 2]);
  return pts;
}
// A cornice: a cap, a row of dentils and a shadow line, across the top of a facade.
function cornice(ctx, x0, x1, y, h, wall, dentils = true) {
  box(ctx, x0 - 2, y, x1 - x0 + 4, 4, wall[0]); box(ctx, x0 - 2, y + 3, x1 - x0 + 4, 1, wall[2]);
  box(ctx, x0, y + 4, x1 - x0, h - 4, wall[1]);
  if (dentils) for (let x = x0 + 3; x < x1 - 3; x += 7) { box(ctx, x, y + 7, 4, 5, wall[0]); box(ctx, x, y + 11, 4, 1, wall[2]); }
  box(ctx, x0 - 1, y + h - 3, x1 - x0 + 2, 2, wall[0]); box(ctx, x0, y + h - 1, x1 - x0, 1, wall[2]);
}
// Brick courses: staggered mortar marks over the base color.
function bricks(ctx, x0, y0, x1, y1, tones, seed) {
  box(ctx, x0, y0, x1 - x0, y1 - y0, tones[1]);
  const rng = rand(seed), mortar = mixHex(tones[1], tones[2], .55), face = mixHex(tones[1], tones[0], .5);
  for (let y = y0 + 3; y < y1; y += 4) {
    box(ctx, x0, y, x1 - x0, 1, mortar);
    for (let x = x0 + ((y >> 2) % 2 ? 0 : 5); x < x1 - 1; x += 10) { box(ctx, x, y - 3, 1, 3, mortar); if (rng() < .18) box(ctx, x + 2, y - 3, Math.min(6, x1 - x - 3), 1, face); }
  }
}
function mixHex(a, b, k) {
  const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const [p, q] = [h(a), h(b)];
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
function signBoard(ctx, x0, x1, y, h, label, letter = t.gold[0], opts = {}) {
  part('sign', x0, y, x1 - x0, h);
  box(ctx, x0, y, x1 - x0, h, t.trim[2]); box(ctx, x0 + 2, y + 2, x1 - x0 - 4, h - 4, t.trim[1]);
  box(ctx, x0 + 2, y + 2, x1 - x0 - 4, 1, t.trim[0]);
  signText(ctx, label, (x0 + x1) / 2 + (opts.shift || 0), y + Math.round((h - 7 * (opts.size || 1)) / 2), letter, { gap: 2, ...opts });
}
function stripedAwning(ctx, x0, x1, y, h) {
  part('awning', x0, y, x1 - x0, h + 4);
  for (let x = x0, i = 0; x < x1; x += 7, i++) box(ctx, x, y, Math.min(7, x1 - x), h, i % 2 ? t.white[1] : t.trim[1]);
  box(ctx, x0, y, x1 - x0, 2, t.trim[2]);
  for (let x = x0, i = 0; x < x1; x += 7, i++) { box(ctx, x, y + h, Math.min(7, x1 - x), 3, i % 2 ? t.white[2] : t.trim[2]); box(ctx, x + 1, y + h + 3, Math.min(5, x1 - x - 1), 1, i % 2 ? t.white[2] : t.trim[2]); }
}
// A shop window seen from the street at dusk: warm light, a pendant lamp, a shelf line.
function shopWindow(ctx, x, y, w, h, lamps = 1, stuff = 'shelves') {
  // a row of small transom panes above the glass
  part('window', x - 2, y - 10, w + 4, h + 12);
  const panes = Math.max(2, Math.round(w / 12)), pw = Math.floor(w / panes);
  box(ctx, x - 2, y - 10, w + 4, 8, t.trim[1]);
  for (let i = 0; i < panes; i++) box(ctx, x + i * pw + 1, y - 8, pw - 2, 4, '#f2c27a');
  box(ctx, x - 2, y - 2, w + 4, h + 4, t.trim[1]); box(ctx, x - 2, y - 2, w + 4, 1, t.trim[0]);
  box(ctx, x, y, w, h, '#c98a4c'); box(ctx, x, y, w, Math.round(h * .4), '#e3a75c'); box(ctx, x, y, w, 3, '#f2c27a');
  box(ctx, x, y + h - Math.round(h * .3), w, Math.round(h * .3), '#a8703e');
  for (let i = 0; i < lamps; i++) { const lx = x + Math.round(w * (i + .5) / lamps); box(ctx, lx, y, 1, 5, '#5a3d28'); box(ctx, lx - 3, y + 5, 7, 3, '#ffe9b5'); box(ctx, lx - 2, y + 8, 5, 1, '#f6cf88'); }
  if (stuff === 'shelves') for (let sy = y + Math.round(h * .42); sy < y + h - 4; sy += 8) { box(ctx, x + 2, sy, w - 4, 1, '#7a4f2e'); for (let bx = x + 3; bx < x + w - 4; bx += 3) box(ctx, bx, sy - 4 + ((bx * 7) % 2), 2, 4 - ((bx * 7) % 2), ['#6a4a6a', '#3f6a5a', '#9a4a3a', '#b88a3a'][(bx + sy) % 4]); }
  if (stuff === 'cafe') { for (const tx of [x + Math.round(w * .3), x + Math.round(w * .72)]) { box(ctx, tx - 6, y + h - 12, 13, 2, '#6a4026'); box(ctx, tx, y + h - 10, 1, 8, '#6a4026'); } box(ctx, x + 2, y + Math.round(h * .45), w - 4, 1, '#8a5a32'); }
  if (stuff === 'gear') for (let gx = x + 4; gx < x + w - 6; gx += 12) { box(ctx, gx, y + h - 20, 7, 16, '#4f6f7a'); box(ctx, gx + 1, y + h - 24, 5, 4, '#c99f7a'); box(ctx, gx + 1, y + h - 19, 5, 1, '#6f8f9a'); }
  for (let k = 1; k < Math.round(w / 22) + 1; k++) box(ctx, x + Math.round(w * k / (Math.round(w / 22) + 1)), y, 2, h, t.trim[1]);
  box(ctx, x, y + h - 1, w, 1, t.trim[2]);
}
function shopDoor(ctx, x, y, w, h) {
  part('door', x - 2, y - 2, w + 4, h + 2);
  box(ctx, x - 2, y - 2, w + 4, h + 2, t.trim[2]); box(ctx, x, y, w, h, t.trim[1]); box(ctx, x + 1, y, 1, h, t.trim[0]);
  box(ctx, x + 3, y + 4, w - 6, Math.round(h * .45), '#f0b866'); box(ctx, x + 3, y + 4, w - 6, 2, '#ffe0a0');
  box(ctx, x + w - 5, y + Math.round(h * .58), 2, 3, t.gold[0]);
}
export function planter(ctx, x, y, w, color = t.flower[0], seed = 1) {
  part('planter', x, y - 22, w, 22);
  const rng = rand(seed * 101 + 5);
  for (let i = 0; i < w; i += 2) { const hgt = 4 + Math.round(rng() * 6); box(ctx, x + i, y - 10 - hgt + 4, 1, hgt, '#4f8a45'); }
  for (let i = 1; i < w - 1; i += 3) { const fy = y - 12 - Math.round(rng() * 6); box(ctx, x + i, fy, 2, 2, color); box(ctx, x + i + 1, fy + 1, 1, 1, t.flower[2]); }
  disc(ctx, x + w / 2, y - 12, w / 2, 3, '#5f9a4c');
  box(ctx, x, y - 9, w, 9, t.wood[1]); box(ctx, x, y - 9, w, 2, t.wood[0]); box(ctx, x + 1, y - 2, w - 2, 2, t.wood[2]);
}

// A wooden pot spilling over with blossoms, for the roof deck and the shop fronts.
export function flowerPot(ctx, cx, base, w, color, seed = 1) {
  const rng = rand(seed * 211 + 9), x = cx - w / 2;
  part('planter', x - 1, base - 20, w + 2, 20);
  disc(ctx, cx, base - 12, w / 2 + 1, 6, '#3f7a3e'); disc(ctx, cx - 2, base - 14, w / 2 - 3, 4, '#5f9a4c');
  for (let i = 0; i < w * .6; i++) {
    const fx = Math.round(x + 1 + rng() * (w - 3)), fy = Math.round(base - 19 + rng() * 8);
    box(ctx, fx, fy, 2, 2, color); box(ctx, fx, fy, 1, 1, '#fffaf0');
  }
  box(ctx, x, base - 9, w, 9, t.wood[1]); box(ctx, x, base - 9, w, 2, t.wood[0]); box(ctx, x + 1, base - 2, w - 2, 2, t.wood[2]);
}

function runnersEdge(ctx) {
  const x0 = 526, x1 = 680;
  bricks(ctx, x0, 297, x1, 556, t.brick, 1);
  cornice(ctx, x0, x1, 297, 24, t.brickDark);
  for (const dx of [552, 580, 632, 660]) fill(ctx, [[dx, 328], [dx + 4, 332], [dx, 336], [dx - 4, 332]], t.stone[0]);
  box(ctx, x0, 345, x1 - x0, 2, t.brickDark[0]);
  for (const cx of [566, 607, 649]) archWindow(ctx, cx, 358, 22, 54, t.stone);
  box(ctx, x0, 424, x1 - x0, 3, t.brickDark[0]);
  signBoard(ctx, 541, 671, 436, 22, "RUNNER'S EDGE");
  box(ctx, 538, 461, 137, 12, t.trim[1]); box(ctx, 538, 461, 137, 2, t.trim[0]); box(ctx, 538, 472, 137, 2, t.trim[2]);
  box(ctx, 540, 474, 133, 80, t.trim[2]);
  shopWindow(ctx, 548, 486, 44, 50, 2, 'gear'); shopWindow(ctx, 624, 486, 42, 50, 2, 'gear');
  shopDoor(ctx, 597, 488, 22, 64);
  box(ctx, x0, 552, x1 - x0, 4, t.stone[2]);
  planter(ctx, 532, 556, 28, t.flower[0], 1);
  // a long flower box on legs beside the door
  part('furniture', 630, 516, 44, 40);
  const was = owner; owner = null;
  box(ctx, 630, 538, 44, 4, t.wood[1]); box(ctx, 632, 542, 2, 14, t.post[1]); box(ctx, 670, 542, 2, 14, t.post[1]);
  planter(ctx, 634, 538, 36, t.flower[0], 2);
  owner = was;
}
function basal(ctx) {
  const x0 = 681, x1 = 818;
  box(ctx, x0, 292, x1 - x0, 264, t.cream[1]);
  for (let y = 300; y < 556; y += 12) box(ctx, x0, y, x1 - x0, 1, mixHex(t.cream[1], t.cream[0], .5));
  cornice(ctx, x0, x1, 292, 34, t.stone);
  for (const cx of [710, 748, 787]) {
    archWindow(ctx, cx, 357, 22, 50, t.stone);
    disc(ctx, cx, 406, 15, 5, '#4f8a45'); disc(ctx, cx - 4, 404, 7, 3, '#6a9c4a');
    for (let i = 0; i < 7; i++) { box(ctx, cx - 13 + i * 4, 400 + ((i * 5) % 4), 3, 3, t.flower[i % 2]); box(ctx, cx - 12 + i * 4, 401 + ((i * 5) % 4), 1, 1, '#fbe0c8'); }
    box(ctx, cx - 14, 410, 28, 7, t.trim[1]); box(ctx, cx - 14, 410, 28, 1, t.trim[0]); box(ctx, cx - 14, 416, 28, 1, t.trim[2]);
  }
  box(ctx, x0, 424, x1 - x0, 3, t.stone[2]);
  signBoard(ctx, 702, 798, 435, 21, 'BASAL');
  stripedAwning(ctx, 683, 816, 458, 16);
  box(ctx, 686, 480, 128, 74, t.trim[2]);
  shopWindow(ctx, 690, 492, 46, 44, 2, 'cafe'); shopWindow(ctx, 742, 492, 34, 44, 1, 'cafe');
  shopDoor(ctx, 783, 490, 22, 62);
  box(ctx, x0, 552, x1 - x0, 4, t.stone[2]);
  // a cafe table out front with a chair each side, and a potted plant by the wall
  part('furniture', 726, 518, 48, 38); part('planter', 686, 520, 22, 36);
  box(ctx, 736, 536, 30, 3, t.white[0]); box(ctx, 750, 539, 2, 15, t.post[1]); box(ctx, 742, 554, 18, 2, t.post[1]);
  for (const cx of [727, 766]) { box(ctx, cx, 530, 8, 3, t.wood[1]); box(ctx, cx, 533, 8, 2, t.wood[0]); box(ctx, cx, 535, 1, 21, t.post[1]); box(ctx, cx + 7, 535, 1, 21, t.post[1]); box(ctx, cx, 518, 1, 12, t.post[1]); }
  box(ctx, 690, 540, 14, 16, t.wood[1]); disc(ctx, 697, 532, 9, 9, '#5f9a4c'); disc(ctx, 695, 529, 5, 5, '#86b05a');
}
function shakespeare(ctx) {
  const x0 = 819, x1 = 994;
  bricks(ctx, x0, 280, x1, 556, t.brick, 3);
  cornice(ctx, x0, x1, 280, 34, t.brickDark);
  for (const cx of [856, 906, 957]) archWindow(ctx, cx, 340, 24, 66, t.brick);
  box(ctx, x0, 420, x1 - x0, 3, t.brickDark[0]);
  signBoard(ctx, 828, 985, 434, 26, 'SHAKESPEARE BOOKS', t.gold[0], { gap: 1, shift: 9 });
  box(ctx, 836, 440, 13, 10, t.white[0]); box(ctx, 842, 440, 1, 10, t.trim[2]); box(ctx, 836, 449, 13, 1, t.white[2]);
  box(ctx, 828, 462, 157, 92, t.trim[2]); box(ctx, 830, 464, 153, 3, t.trim[0]);
  shopWindow(ctx, 836, 476, 46, 60, 2, 'shelves'); shopWindow(ctx, 932, 476, 46, 60, 2, 'shelves');
  shopDoor(ctx, 895, 486, 26, 66);
  box(ctx, x0, 552, x1 - x0, 4, t.stone[2]);
  planter(ctx, 822, 556, 26, t.flower[2], 3); planter(ctx, 852, 556, 22, t.flower[0], 4);
}
function sbg(ctx) {
  const x0 = 996, x1 = 1152;
  box(ctx, x0, 299, x1 - x0, 257, t.cream[1]);
  for (let y = 306; y < 556; y += 12) box(ctx, x0, y, x1 - x0, 1, mixHex(t.cream[1], t.cream[0], .5));
  cornice(ctx, x0, x1, 299, 38, t.stone);
  for (const cx of [1030, 1073, 1118]) archWindow(ctx, cx, 364, 22, 50, t.stone);
  box(ctx, x0, 426, x1 - x0, 3, t.stone[2]);
  signBoard(ctx, 1007, 1143, 430, 18, 'SBG MISSOULA');
  stripedAwning(ctx, 1000, 1144, 450, 26);
  box(ctx, 1002, 480, 140, 74, t.trim[2]);
  shopWindow(ctx, 1007, 492, 48, 46, 1, 'gear'); shopWindow(ctx, 1092, 492, 46, 46, 1, 'gear');
  shopDoor(ctx, 1061, 488, 26, 64);
  box(ctx, x0, 552, x1 - x0, 4, t.stone[2]);
  planter(ctx, 1000, 556, 24, t.flower[0], 5); planter(ctx, 1124, 556, 24, t.flower[2], 6);
}

// The arcade: brick front, the big green sign, cabinets glowing through the windows,
// and the roof deck with its railing, benches, flowers and a cafe table.
function arcade(ctx) {
  const x0 = 1154, x1 = 1436;
  // the roof deck, seen from above the street
  box(ctx, x0 + 6, 384, x1 - x0 - 12, 12, t.brick[1]); box(ctx, x0 + 6, 384, x1 - x0 - 12, 2, t.brick[0]);
  box(ctx, x0 + 4, 396, x1 - x0 - 8, 42, '#8a8a7a');
  for (let x = x0 + 10; x < x1 - 8; x += 18) box(ctx, x, 396, 1, 42, '#7c7c6e');
  for (let y = 404; y < 438; y += 10) box(ctx, x0 + 4, y, x1 - x0 - 8, 1, '#7c7c6e');
  box(ctx, x0, 438, x1 - x0, 7, t.stone[1]); box(ctx, x0, 438, x1 - x0, 2, t.stone[0]); box(ctx, x0, 444, x1 - x0, 1, t.stone[2]);
  flowerPot(ctx, 1188, 414, 22, t.white[0], 7); bench(ctx, 1208, 414, 40); flowerPot(ctx, 1264, 414, 20, t.flower[0], 8);
  // cafe table with a pizza box, two chairs
  box(ctx, 1316, 404, 26, 3, t.wood[0]); box(ctx, 1328, 407, 2, 12, t.post[1]); box(ctx, 1322, 418, 14, 2, t.post[1]);
  box(ctx, 1322, 398, 13, 6, t.white[0]); box(ctx, 1322, 398, 13, 1, t.white[2]); box(ctx, 1326, 400, 5, 2, t.red[0]);
  for (const [cx, f] of [[1302, 1], [1348, -1]]) {
    const back = f > 0 ? cx : cx + 8;
    box(ctx, back, 397, 2, 12, t.post[1]); box(ctx, back, 397, 2, 1, t.post[0]);
    box(ctx, cx, 408, 10, 3, t.wood[1]); box(ctx, cx, 408, 10, 1, t.wood[0]);
    box(ctx, cx, 411, 2, 9, t.post[1]); box(ctx, cx + 8, 411, 2, 9, t.post[1]);
  }
  flowerPot(ctx, 1376, 414, 24, t.white[0], 9); flowerPot(ctx, 1176, 434, 22, t.flower[2], 10);
  part('furniture', 1300, 396, 59, 24);
  // railings round the deck
  for (const y of [380, 424]) { box(ctx, x0 + 2, y, x1 - x0 - 4, 2, t.post[0]); box(ctx, x0 + 2, y + 2, x1 - x0 - 4, 1, t.post[2]); }
  for (let x = x0 + 4; x <= x1 - 6; x += 34) { box(ctx, x, 378, 3, 8, t.post[1]); box(ctx, x, 422, 3, 16, t.post[1]); }
  line(ctx, x0 + 3, 381, x0 + 1, 436, t.post[1], 2); line(ctx, x1 - 4, 381, x1 - 2, 436, t.post[1], 2);
  // the front wall
  bricks(ctx, x0, 445, x1, 556, t.brick, 9);
  signBoard(ctx, 1177, 1415, 457, 31, 'LAST BEST ARCADE', t.gold[0], { size: 2, bold: false, gap: 1 });
  for (const lx of [1225, 1374]) { part('lamp', lx - 6, 447, 12, 9); box(ctx, lx - 1, 447, 2, 4, t.post[1]); box(ctx, lx - 6, 450, 12, 4, t.post[1]); box(ctx, lx - 4, 454, 8, 2, '#ffe9b5'); }
  box(ctx, 1174, 490, 246, 4, t.stone[1]); box(ctx, 1174, 490, 246, 1, t.stone[0]);
  // two windows the same size, three panes each with a cabinet glowing in every pane
  for (const wx of [1189, 1325]) {
    const ww = 94, pane = ww / 3;
    part('window', wx - 3, 495, ww + 6, 58);
    box(ctx, wx - 3, 495, ww + 6, 58, t.stone[1]); box(ctx, wx, 498, ww, 52, '#1e2a3a'); box(ctx, wx, 498, ww, 4, '#2b3a4e');
    for (let i = 0; i < 3; i++) {
      const cx = Math.round(wx + pane * i + (pane - 16) / 2), screen = ['#e27ac0', '#58d0e0', '#f2c060'][(i + (wx > 1300 ? 1 : 0)) % 3];
      box(ctx, cx, 508, 16, 40, '#3a3550'); box(ctx, cx + 2, 512, 12, 9, screen); box(ctx, cx + 2, 506, 12, 3, screen); box(ctx, cx + 3, 525, 10, 3, '#6a6080');
    }
    for (const k of [1, 2]) box(ctx, Math.round(wx + pane * k) - 1, 498, 2, 52, t.stone[2]);
  }
  part('door', 1288, 492, 32, 64);
  box(ctx, 1288, 492, 32, 64, t.stone[1]); box(ctx, 1291, 495, 26, 9, '#f0c070'); box(ctx, 1291, 505, 26, 51, t.trim[1]); box(ctx, 1292, 505, 1, 51, t.trim[0]);
  box(ctx, 1296, 509, 16, 22, '#2f6f68'); box(ctx, 1312, 530, 2, 4, t.gold[0]);
  box(ctx, x0, 552, x1 - x0, 4, t.stone[2]);
  planter(ctx, 1156, 556, 20, t.flower[2], 11); planter(ctx, 1414, 556, 20, t.flower[2], 12);
}

// The Wilma: seven stories of cream terra cotta, the marquee and the tall red WILMA blade.
function wilma(ctx) {
  const x0 = 55, x1 = 242;
  box(ctx, x0, 222, x1 - x0, 334, t.stone[1]);
  for (const px of [x0, 99, 130, 162, 193, x1 - 8]) { box(ctx, px, 232, 8, 244, mixHex(t.stone[1], t.stone[0], .6)); box(ctx, px, 232, 1, 244, t.stone[0]); box(ctx, px + 7, 232, 1, 244, mixHex(t.stone[1], t.stone[2], .6)); box(ctx, px - 1, 236, 10, 3, t.stone[0]); }
  // the frieze of brackets under the cornice
  for (let x = x0 + 4; x < x1 - 4; x += 10) { box(ctx, x, 232, 5, 6, t.stone[0]); box(ctx, x, 237, 5, 1, t.stone[2]); }
  // the crown: parapet, pediment, urns and the finial
  box(ctx, 92, 198, 114, 22, t.stone[1]); box(ctx, 92, 198, 114, 2, t.stone[0]); box(ctx, 100, 204, 98, 1, t.stone[2]);
  fill(ctx, [[118, 198], [149, 186], [180, 198]], t.stone[1]); box(ctx, 144, 210, 10, 4, t.trim[1]);
  disc(ctx, 149, 182, 4, 5, t.stone[0]); box(ctx, 148, 172, 2, 6, t.stone[0]); box(ctx, 146, 188, 7, 3, t.stone[2]);
  for (const ux of [67, 233]) { disc(ctx, ux, 206, 5, 6, t.stone[0]); box(ctx, ux - 1, 197, 2, 4, t.stone[0]); box(ctx, ux - 5, 212, 10, 4, t.stone[2]); }
  cornice(ctx, x0 - 3, x1 + 3, 216, 16, t.stone);
  // six rows of windows
  for (const top of [247, 285, 323, 361, 399, 439]) {
    box(ctx, x0, top - 7, x1 - x0, 3, t.stone[0]); box(ctx, x0, top - 5, x1 - x0, 1, t.stone[2]);
    for (const cx of [86, 117, 149, 180, 211]) {
      part('window', cx - 8, top - 1, 16, 29);
      box(ctx, cx - 8, top - 1, 16, 28, t.stone[2]); box(ctx, cx - 7, top, 14, 26, t.trim[2]);
      box(ctx, cx - 5, top + 2, 10, 10, '#c9b48a'); box(ctx, cx - 5, top + 13, 10, 11, '#7c8f80'); box(ctx, cx - 5, top + 2, 10, 2, '#e7d3a6');
      box(ctx, cx - 8, top + 26, 16, 2, t.stone[0]);
    }
  }
  // marquee with bulbs and the band playing
  part('sign', 62, 480, 174, 31);
  wilmaMarquee(ctx);
  // ground floor: doors in the middle, a lit window each side
  box(ctx, x0, 514, x1 - x0, 42, t.stone[1]);
  for (const px of [x0, 112, 186, x1 - 6]) box(ctx, px, 514, 6, 42, t.stone[0]);
  part('door', 128, 518, 46, 38);
  box(ctx, 128, 518, 46, 38, '#4a3022'); for (const dx of [130, 142, 154, 166]) { box(ctx, dx, 522, 8, 34, '#e8a050'); box(ctx, dx, 522, 8, 12, '#f6c878'); box(ctx, dx + 7, 522, 1, 34, '#4a3022'); }
  for (const wx of [74, 198]) { part('window', wx, 522, 22, 22); box(ctx, wx, 522, 22, 22, '#4a3022'); box(ctx, wx + 2, 524, 18, 18, '#f0b060'); box(ctx, wx + 2, 524, 18, 6, '#f8d08a'); }
  box(ctx, x0, 552, x1 - x0, 4, t.stone[2]);
  // the blade sign, hung off the corner of the building
  part('blade', 230, 272, 34, 166);
  box(ctx, 230, 272, 34, 166, '#5a2a20'); box(ctx, 233, 275, 28, 160, t.red[1]); box(ctx, 233, 275, 2, 160, t.red[0]);
  for (let y = 276; y < 434; y += 5) { box(ctx, 231, y, 2, 2, '#ffd36a'); box(ctx, 261, y, 2, 2, '#ffd36a'); }
  [...'WILMA'].forEach((ch, i) => { signText(ctx, ch, 248, 284 + i * 31, '#8a3a2a', { size: 3 }); signText(ctx, ch, 247, 283 + i * 31, '#fbe6b8', { size: 3 }); });
}

// The letter board on the Wilma's marquee, inside its bulbs. A band name goes on one line when it
// fits, otherwise on two, split between words where the longer line comes out shortest. Letters
// sit two apart, or one apart when a name is too long for that.
export const marquee = { x: 66, y: 484, w: 166, h: 23, room: 160 };
export function marqueeLines(name) {
  const words = name.toUpperCase().split(' ');
  for (const gap of [2, 1]) {
    const width = line => signWidth(line, { gap });
    if (width(words.join(' ')) <= marquee.room) return { lines: [words.join(' ')], gap };
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')], widest = Math.max(...lines.map(width));
      if (!best || widest < best.widest) best = { lines, widest };
    }
    if (best && best.widest <= marquee.room) return { lines: best.lines, gap };
  }
  return null;
}
// The whole marquee: frame, bulbs, the lit board and the band. The town repaints just this when
// the day changes, since nothing in the backdrop stands in front of it.
export function wilmaMarquee(ctx, band = wilmaBands[0]) {
  const { x, y, w, h } = marquee;
  box(ctx, 62, 480, 174, 31, '#3a2a22'); box(ctx, x, y, w, h, t.white[0]); box(ctx, x, y, w, 2, '#fff8e6');
  for (let bx = 64; bx < 236; bx += 5) { box(ctx, bx, 481, 2, 2, '#ffd36a'); box(ctx, bx, 508, 2, 2, '#ffd36a'); }
  const { lines, gap } = marqueeLines(band) || { lines: ['THE WILMA'], gap: 3 };
  const top = y + Math.round((h - (lines.length * 10 - 3)) / 2);
  lines.forEach((line, i) => signText(ctx, line, x + w / 2, top + i * 10, '#2a1e18', { gap }));
  box(ctx, 60, 511, 178, 3, t.stone[2]);
}

// ---------- the street up to campus ----------
// A street lamp at any distance. h is its height, so far lamps up the street come out small.
export function streetLamp(ctx, x, base, h) {
  if (h >= 60) return lamp(ctx, x, base, h);
  const pw = h > 34 ? 3 : h > 20 ? 2 : 1, hw = Math.max(3, Math.round(h * .16));
  box(ctx, x - Math.floor(pw / 2) - 1, base - Math.max(2, Math.round(h * .06)), pw + 2, Math.max(2, Math.round(h * .06)), t.post[1]);
  box(ctx, x - Math.floor(pw / 2), base - h + hw, pw, h - hw, t.post[1]);
  box(ctx, x - Math.floor(hw / 2) - 1, base - h, hw + 2, hw + 1, t.post[2]);
  box(ctx, x - Math.floor(hw / 2), base - h + 1, hw, hw - 1, '#ffe8b0');
}

// Main Hall at the top of the street: red brick, slate roof, two gables and the clock tower.
function mainHall(ctx) {
  bricks(ctx, 340, 236, 515, 286, t.brick, 21);
  fill(ctx, [[336, 238], [348, 226], [508, 226], [520, 238]], t.roof[1]); box(ctx, 336, 236, 184, 3, t.roof[2]); box(ctx, 348, 226, 160, 1, t.roof[0]);
  for (const gx of [377, 485]) { fill(ctx, [[gx - 14, 238], [gx, 218], [gx + 14, 238]], t.brick[1]); fill(ctx, [[gx - 16, 238], [gx, 216], [gx, 219], [gx - 13, 238]], t.brick[0]); box(ctx, gx - 3, 226, 6, 6, t.trim[1]); }
  for (const wy of [244, 262]) for (let wx = 346; wx < 512; wx += 12) if (wx + 6 < 418 || wx > 450) { part('window', wx, wy, 6, 10); box(ctx, wx, wy, 6, 10, t.trim[1]); box(ctx, wx + 1, wy + 1, 4, 4, '#4f7f80'); }
  // the tower and its spire
  bricks(ctx, 420, 196, 448, 286, t.brick, 22); box(ctx, 420, 196, 2, 90, t.brick[0]);
  box(ctx, 418, 194, 32, 4, t.stone[1]);
  fill(ctx, [[418, 194], [434, 166], [450, 194]], t.teal[1]); fill(ctx, [[418, 194], [434, 166], [434, 194]], t.teal[0]);
  box(ctx, 433, 158, 2, 10, t.stone[0]);
  disc(ctx, 434, 214, 6, 6, t.stone[0]); disc(ctx, 434, 214, 4, 4, t.trim[1]); box(ctx, 434, 211, 1, 4, t.stone[0]); box(ctx, 434, 214, 3, 1, t.stone[0]);
  for (const wy of [228, 246]) { part('window', 425, wy, 6, 10); part('window', 437, wy, 6, 10); box(ctx, 425, wy, 6, 10, t.trim[1]); box(ctx, 437, wy, 6, 10, t.trim[1]); }
  part('door', 426, 266, 16, 20);
  box(ctx, 426, 266, 16, 20, t.stone[1]); fill(ctx, archShape(434, 268, 12, 5), t.trim[2]); box(ctx, 428, 273, 12, 13, t.trim[2]);
  box(ctx, 340, 284, 175, 2, t.stone[2]);
}

// Washington-Grizzly Stadium, next door to Main Hall at the foot of Mount Sentinel, seen from the
// campus side as the town sees the hill. It is one bowl: its rim is an oval seen from a little
// above, so the far stands rise to the top half of the oval, the near wall's rim is the bottom
// half, and both ends come round in the same curve from the top row down to the wall.
// In front is the back of the west stand: a concrete wall of bays with a maroon band under the
// rim, the main gate at the campus end and the long low press box with its white roof on the
// rim. Over it is the east side: the row of glass along the stadium club, the upper deck with
// silver bleachers that come round both ends and maroon seats in the middle, and the glass box
// that says MONTANA GRIZZLIES with a white pylon each side. The big screen stands over the south
// end on the right, and a light pole stands at each corner.
// Everything that changes on game night is in game-day-art.js and drawn here unlit.
export const stadiumShape = {
  x: 548, w: 158, base: 288, rim: 244,
  // the oval of the rim: the far stands reach its top half and the near rim is its bottom half
  bowl: { mid: 627, half: 79, ends: 236, crown: 30, sag: 8 },
  // the east side's upper deck: its top and bottom rows, and half the width of the maroon block
  seats: { top: 211, bottom: 229, block: 38 },
  // the row of glass under the upper deck, and the glass box on top of it
  club: { y: 229 },
  press: { x: 594, y: 196, w: 67 },
  // the big screen over the south end, and the row its legs stand in
  board: { x: 680, y: 202, foot: 219 },
  // each light pole: x, foot and height. The two far ones stand behind the upper deck.
  towers: [[555, 252, 46], [578, 211, 20], [675, 211, 20], [698, 252, 46]],
  gate: { x: 562, w: 11, h: 15 },
};
function stadium(ctx) {
  const { x, w, base, rim, bowl, seats, club, press, board, towers, gate } = stadiumShape, x1 = x + w, c = t.rock;
  const rimAt = col => bowlRim(bowl, col);
  // the far poles and the big screen, then the east side: its upper deck, the glass under it and
  // the box on top
  for (const [tx, ty, pole] of towers.slice(1, 3)) stadiumLights(ctx, tx, ty, false, pole);
  videoBoard(ctx, board.x, board.y, board.foot);
  stadiumSeats(ctx, bowl, seats.block, seats.top, seats.bottom);
  const reach = bowlReach(bowl, club.y);
  part('window', bowl.mid - reach, club.y + 4, reach * 2, 6); stadiumClub(ctx, bowl, club.y);
  part('window', press.x, press.y + 7, press.w, 8); part('sign', press.x, press.y, press.w, 7); pressBox(ctx, press.x, press.y, press.w);
  // a white pylon with the bear's head each side of the box
  for (const px of [press.x - 7, press.x + press.w + 2]) { box(ctx, px, seats.top - 12, 5, 12, '#ecebe6'); box(ctx, px + 4, seats.top - 12, 1, 12, griz.silver); box(ctx, px + 1, seats.top - 10, 3, 3, griz.maroon); }
  // the top rows of the east side's lower stand, between the glass and the near rim
  for (let col = x; col < x1; col++) for (let y = club.y + 10; y < rimAt(col); y++) box(ctx, col, y, 1, 1, (y - club.y) % 2 ? '#a9adab' : '#c9cbc8');
  // the west stand's back wall under the near rim, which dips in the middle and comes up round
  // each end to meet the far side; the south end is in shade
  for (let col = x; col < x1; col++) {
    const top = rimAt(col);
    box(ctx, col, top, 1, base - top, col >= x1 - 4 ? c[2] : c[1]);
    box(ctx, col, top, 1, 1, c[0]);
    // the rail under the rim and the maroon band under that
    box(ctx, col, top + 2, 1, 1, c[2]);
    box(ctx, col, top + 5, 1, 6, griz.maroon); box(ctx, col, top + 5, 1, 1, griz.light); box(ctx, col, top + 9, 1, 1, griz.silver); box(ctx, col, top + 10, 1, 1, griz.dark);
  }
  // the press box along the top of the west stand, from behind: a white roof over a plain wall
  box(ctx, 590, rim - 4, 74, 4, c[1]); box(ctx, 590, rim - 4, 74, 1, '#ecebe6'); box(ctx, 590, rim - 1, 74, 1, c[2]);
  for (let vx = 596; vx < 660; vx += 12) box(ctx, vx, rim - 2, 3, 1, c[2]);
  // the bays: a rib between each, and a dark way in at the foot of every other one
  const bays = [];
  for (let bx = x + 30; bx < x1 - 16; bx += 16) { bays.push(bx); const top = rimAt(bx) + 11; box(ctx, bx, top, 1, base - top, c[2]); box(ctx, bx + 1, top, 1, base - top, c[0]); }
  bays.forEach((bx, i) => { if (i % 2 === 0 && bx + 13 < x1 - 6) { part('door', bx + 5, base - 11, 7, 11); fill(ctx, archShape(bx + 8.5, base - 11, 7, 3), '#3d3a3c'); box(ctx, bx + 5, base - 8, 7, 8, '#3d3a3c'); } });
  // the name on the wall
  part('sign', 633, rim + 16, 39, 9);
  box(ctx, 633, rim + 16, 39, 9, griz.maroon); box(ctx, 633, rim + 16, 39, 1, griz.light); box(ctx, 633, rim + 24, 39, 1, griz.dark);
  pixelText(ctx, 'GRIZZLIES', 652.5, rim + 18, griz.cream);
  // the main gate at the campus end, under a maroon awning with a paw on it
  part('door', gate.x, base - gate.h, gate.w, gate.h);
  fill(ctx, archShape(gate.x + gate.w / 2, base - gate.h, gate.w, 4), '#2f2a2e'); box(ctx, gate.x, base - gate.h + 4, gate.w, gate.h - 4, '#2f2a2e');
  part('awning', gate.x - 2, base - gate.h - 6, gate.w + 4, 5);
  box(ctx, gate.x - 2, base - gate.h - 6, gate.w + 4, 5, griz.maroon); box(ctx, gate.x - 2, base - gate.h - 6, gate.w + 4, 1, griz.light); box(ctx, gate.x - 2, base - gate.h - 2, gate.w + 4, 1, griz.dark);
  box(ctx, gate.x + 4, base - gate.h - 4, 3, 2, griz.silver); box(ctx, gate.x + 3, base - gate.h - 5, 1, 1, griz.silver); box(ctx, gate.x + 5, base - gate.h - 5, 1, 1, griz.silver); box(ctx, gate.x + 7, base - gate.h - 5, 1, 1, griz.silver);
  // the two near poles, at the ends of the west stand
  for (const [tx, ty, pole] of [towers[0], towers[3]]) stadiumLights(ctx, tx, ty, false, pole);
  box(ctx, x, base - 1, w, 1, c[2]);
}

// ---------- University Avenue ----------
// The street up to campus runs straight to Main Hall's door in one point perspective. Everything
// on it is placed by where it really stands: X across the street from its middle, y where its
// foot meets the ground, Z how high above the ground. Things shrink toward the vanishing point
// above Main Hall's door, so the two sides match pair for pair, the lamps at the curbs and the
// trees in the sidewalk, and the houses line both sides in lots of equal real length.
export const avenue = { vx: 434, vy: 222, near: 560, top: 288, road: 50, walk: 90, yard: 330 };
export const avenueScale = y => (y - avenue.vy) / (avenue.near - avenue.vy);
const ap = (X, y, Z = 0) => { const k = avenueScale(y); return [Math.round(avenue.vx + X * k), Math.round(y - Z * k)]; };
// house lots counted from the corner: equal steps of k are equal lengths of street
export const lotY = k => avenue.vy + (avenue.near - avenue.vy) / (1 + k / 2);
const bounds = pts => { const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1]; };
const quadPart = (kind, pts) => { const [x, y, w, h] = bounds(pts); part(kind, x, y, w, h); };

// The lawn in front of Main Hall, and the avenue: the road down the middle, a sidewalk each side
// with a curb, and paving joints that close up with distance.
function campusGround(ctx) {
  box(ctx, 330, 284, 200, 22, t.grass[1]);
  // the walk along the front of Main Hall, and the concourse it runs out to in front of the stadium
  box(ctx, 340, 287, 190, 6, t.sidewalk[1]); box(ctx, 340, 292, 190, 1, t.sidewalk[2]);
  box(ctx, 530, 286, stadiumShape.x + stadiumShape.w - 530, 12, t.sidewalk[1]); box(ctx, 530, 286, stadiumShape.x + stadiumShape.w - 530, 1, t.sidewalk[0]);
  const band = (X0, X1, c) => fill(ctx, [ap(X0, avenue.near), ap(X1, avenue.near), ap(X1, avenue.top), ap(X0, avenue.top)], c);
  // lawns on both sides, the houses' yards, out to the woods behind them
  band(-avenue.yard, -avenue.walk, t.grass[1]); band(avenue.walk, avenue.yard, t.grass[1]);
  band(-avenue.walk, -avenue.road, t.sidewalk[1]); band(avenue.road, avenue.walk, t.sidewalk[1]); band(-avenue.road, avenue.road, t.street[1]);
  // along the corner buildings and their wings the sidewalk runs right up to the wall
  for (const side of [-1, 1]) fill(ctx, [ap(side * (avenue.walk - 3), avenue.near), ap(side * (avenue.walk - 3), lotY(avenueWing.to)), ap(side * (avenueWing.X + 1), lotY(avenueWing.to)), ap(side * (avenueWing.X + 1), avenue.near)], t.sidewalk[1]);
  // a low hedge along the back of each sidewalk, open at every front walk
  for (const side of [-1, 1]) for (let k = 0; lotY(k + .05) > avenue.top + 6; k += .05) {
    const gate = avenueLooks[side < 0 ? 'left' : 'right'].some((_, i) => Math.abs(k - (i + 1 + houseLot.front)) < .1);
    if (k < .95 || gate) continue;
    const [x, y] = ap(side * (avenue.walk + 2), lotY(k)), h = Math.max(1, Math.round(5 * avenueScale(y)));
    box(ctx, x - (side < 0 ? h : 0), y - h, h + 1, h, t.leaf[3]); box(ctx, x - (side < 0 ? h : 0), y - h, h + 1, 1, t.leaf[2]);
  }
  for (let k = .25; lotY(k) > avenue.top + 2; k += .25) {
    const y = Math.round(lotY(k));
    const [l] = ap(-avenue.walk, y), [cl] = ap(-avenue.road, y), [cr] = ap(avenue.road, y), [r] = ap(avenue.walk, y);
    box(ctx, l + 1, y, cl - l - 1, 1, t.sidewalk[2]); box(ctx, cr + 1, y, r - cr - 1, 1, t.sidewalk[2]);
    if (Math.round(k * 4) % 2 === 0) box(ctx, cl + 1, y, cr - cl - 1, 1, t.street[2]);
  }
  // the curbs, lit on the right of the street, in shade on the left. No center line: it's the
  // walk up to campus, not a road
  for (const [X, c] of [[-avenue.road, t.street[2]], [avenue.road, t.sidewalk[0]]]) line(ctx, ...ap(X, avenue.near - 1), ...ap(X, avenue.top), c);
}

// One house on the avenue, seen from the front like every building in town, with its gable up
// top, set back a little in its own yard. side is -1 on the left and 1 on the right, k its lot.
// The house stands at the back of its lot, so there's yard in front of it and each house shows
// over the one before. A front walk runs from the sidewalk to its door.
export const houseLot = { front: .3, setback: 96 };
export function avenueHouseGeometry(side, k, look) {
  const { H = 62, R = 18, D = 60 } = look, y = Math.round(lotY(k + houseLot.front)), sc = avenueScale(y);
  const inner = avenue.vx + side * houseLot.setback * sc, outer = avenue.vx + side * (houseLot.setback + D) * sc;
  const x0 = Math.round(Math.min(inner, outer)), x1 = Math.round(Math.max(inner, outer));
  return { y, sc, x0, x1, w: x1 - x0, h: Math.round(H * sc), r: Math.round(R * sc) };
}
export function avenueHouse(ctx, side, k, look) {
  const { wall, roof, lit = 0, chimney = false, porch = true } = look, g = avenueHouseGeometry(side, k, look);
  const { y, sc, x0, x1, w, h, r } = g, top = y - h, mid = Math.round((x0 + x1) / 2), px = v => Math.max(1, Math.round(v * sc));
  const glass = i => (lit >> i) & 1 ? t.glass : t.dimGlass;
  // the front walk out to the sidewalk, from in front of the door
  const doorX = side < 0 ? x1 - px(20) : x0 + px(10), [walkX] = ap(side * (avenue.walk - 2), y + 2);
  box(ctx, Math.min(doorX, walkX), y, Math.abs(walkX - doorX) + px(10), px(4), t.sidewalk[2]);
  // chimney behind the gable
  if (chimney) { const cx = side < 0 ? x0 + px(12) : x1 - px(18); box(ctx, cx, top - r - px(6), px(6), r + px(6), t.brickDark[1]); box(ctx, cx, top - r - px(6), px(6), 1, t.brickDark[0]); }
  // the wall, lit from the left, and the gable over it with its eaves
  box(ctx, x0, top, w, h, wall[1]); box(ctx, x0, top, w, 1, wall[0]); box(ctx, side < 0 ? x0 : x1 - px(3), top, px(3), h, wall[2]);
  fill(ctx, [[x0 - px(2), top + 1], [mid, top - r], [x1 + px(2), top + 1]], roof[1]);
  fill(ctx, [[x0 + px(3), top], [mid, top - r + px(4)], [x1 - px(3), top]], wall[1]);
  line(ctx, x0 - px(2), top + 1, mid, top - r, roof[0]); line(ctx, mid, top - r, x1 + px(2), top + 1, roof[2]);
  box(ctx, x0, y - px(4), w, px(4), t.stone[2]);
  // the attic window in the gable
  const aw = px(6), ah = px(6);
  if (r > 5) { part('window', mid - Math.floor(aw / 2), top - Math.round(r * .55), aw, ah); box(ctx, mid - Math.floor(aw / 2), top - Math.round(r * .55), aw, ah, t.trim[2]); if (aw > 2) box(ctx, mid - Math.floor(aw / 2) + 1, top - Math.round(r * .55) + 1, aw - 2, ah - 2, glass(3)[1]); }
  // upstairs two windows, downstairs a window and the door under a little porch roof
  const win = (wx, wy, i) => { const ww = px(12), wh = px(15); part('window', wx, wy, ww, wh); box(ctx, wx, wy, ww, wh, t.trim[2]); if (ww > 2 && wh > 2) { box(ctx, wx + 1, wy + 1, ww - 2, wh - 2, glass(i)[1]); box(ctx, wx + 1, wy + 1, ww - 2, 1, glass(i)[0]); } };
  win(x0 + px(10), top + px(8), 0); win(x1 - px(22), top + px(8), 1);
  const doorW = px(10), doorH = px(24), dx = side < 0 ? x1 - px(22) : x0 + px(12);
  win(side < 0 ? x0 + px(10) : x1 - px(22), y - px(4) - px(22), 2);
  part('door', dx, y - px(4) - doorH, doorW, doorH); box(ctx, dx, y - px(4) - doorH, doorW, doorH, look.door || t.trim[1]);
  if (porch && sc > .35) { box(ctx, dx - px(3), y - px(4) - doorH - px(4), doorW + px(6), px(3), roof[1]); box(ctx, dx - px(3), y - px(4) - doorH - px(4), doorW + px(6), 1, roof[0]); }
}
export function avenueHouseBox(side, k, look) {
  const g = avenueHouseGeometry(side, k, look), px = v => Math.max(1, Math.round(v * g.sc));
  const top = g.y - g.h - g.r - px(6) - 1;
  return [g.x0 - px(2), top, g.w + px(4) + 1, g.y - top + px(4)];
}
// Each corner building runs back along the sidewalk to the first house as a lower wing, two floors
// with a flat roof, so there's no lawn left between the corner and the houses. Seen from the
// street the wing's side faces the avenue and its roof shows from above, like the rest of the
// avenue. side is -1 on the left and 1 on the right, tones the brick of its side.
export const avenueWing = { X: 93, from: .25, to: .96, Z: 60, D: 60 };
function avenueWing_(ctx, side, tones) {
  const { X, from, to, Z, D } = avenueWing, sx = side * X, yF = lotY(from), yB = lotY(to);
  const at = (k, z, x = sx) => ap(x, lotY(k), z);
  // the flat roof first, with a parapet along its edges
  // the roof is slate, a different stone from the road beside it, so it reads as a roof and not
  // as a ramp running down to the street
  fill(ctx, [at(from, Z), at(to, Z), at(to, Z, sx + side * D), at(from, Z, sx + side * D)], t.roof[1]);
  line(ctx, ...at(from, Z, sx + side * D * .5), ...at(to, Z, sx + side * D * .5), t.roof[2]);
  line(ctx, ...at(to, Z), ...at(to, Z, sx + side * D), t.stone[2]);
  // the side facing the avenue, its floor line and its windows in perspective
  fill(ctx, [ap(sx, yF), ap(sx, yB), at(to, Z), at(from, Z)], tones[1]);
  // the stone cap along the top of the wall, where the roof meets it
  line(ctx, ...at(from, Z), ...at(to, Z), t.stone[1]);
  line(ctx, ...at(from, Z - 2), ...at(to, Z - 2), tones[2]);
  line(ctx, ...at(from, 31), ...at(to, 31), tones[2]);
  for (const k of [.36, .58, .8]) for (const [z0, z1] of [[8, 24], [38, 52]]) {
    fill(ctx, [at(k, z0), at(k + .1, z0), at(k + .1, z1), at(k, z1)], t.trim[2]);
    fill(ctx, [at(k + .025, z0 + 2), at(k + .075, z0 + 2), at(k + .075, z1 - 2), at(k + .025, z1 - 2)], t.dimGlass[1]);
  }
}
// The corner building on the left, by the Wilma, the mirror of Runner's Edge across the avenue:
// brick up to the same cornice, running in under the Wilma's blade sign so the sign hangs in
// front of it, with the thickness of its corner along the sidewalk in shade, two arched windows
// up top, two floors of plain windows and a shop on the corner with an orange awning.
function avenueCorner(ctx) {
  const x0 = 242, x1 = 342, top = 297;
  avenueWing_(ctx, -1, t.brickDark.slice().reverse());
  // its side along the avenue, back to the same depth as Runner's Edge's
  const [nx, ny] = ap(-93, 556), [fx, fy] = ap(-93, lotY(avenueWing.from));
  fill(ctx, [[nx, ny], [fx, fy], [fx, top], [nx, top]], t.brickDark[2]);
  box(ctx, nx, top, fx - nx, 4, t.brickDark[1]); box(ctx, nx, top + 22, fx - nx, 2, t.brickDark[1]);
  for (let y = top + 30; y < fy - 6; y += 12) box(ctx, nx + 1, y, fx - nx - 2, 1, t.brickDark[1]);
  bricks(ctx, x0, top, x1, 556, t.brick, 31);
  cornice(ctx, x0, x1, top, 24, t.brickDark);
  box(ctx, x0, 345, x1 - x0, 2, t.brickDark[0]);
  for (const cx of [285, 321]) archWindow(ctx, cx, 358, 20, 52, t.stone);
  box(ctx, x0, 424, x1 - x0, 3, t.brickDark[0]);
  for (const wy of [442, 488]) for (const wx of [253, 275, 297, 319]) { part('window', wx, wy, 12, 20); box(ctx, wx, wy, 12, 20, t.trim[2]); box(ctx, wx + 2, wy + 2, 8, 16, t.dimGlass[1]); }
  box(ctx, x0, 472, x1 - x0, 6, t.stone[1]); box(ctx, x0, 472, x1 - x0, 1, t.stone[0]);
  // the shop front on the corner, facing the main street
  part('awning', 246, 514, 94, 12); fill(ctx, [[246, 514], [340, 514], [344, 526], [242, 526]], '#d88848'); for (let x = 248; x < 340; x += 8) box(ctx, x, 520, 4, 6, '#b86a34');
  part('window', 252, 528, 56, 24); box(ctx, 252, 528, 56, 24, t.trim[2]); box(ctx, 254, 530, 52, 20, '#e8a85a'); box(ctx, 254, 530, 52, 7, '#f3c47a'); box(ctx, 279, 530, 2, 20, t.trim[2]);
  part('door', 318, 526, 14, 26); box(ctx, 318, 526, 14, 26, t.trim[1]); box(ctx, 320, 528, 10, 10, t.glass[1]);
  box(ctx, x0, 552, x1 - x0, 4, t.stone[2]);
}
// The arcade side of the corner: Runner's Edge's west wall, the thickness of its corner along
// the avenue, and its wing back to the first house.
function runnersSide(ctx) {
  avenueWing_(ctx, 1, t.brickDark);
  // the thickness of its corner along the avenue, level on top with the roof in front
  const [nx, ny] = ap(93, 556), [fx, fy] = ap(93, lotY(avenueWing.from)), top = 297;
  fill(ctx, [[nx, ny], [fx, fy], [fx, top], [nx, top]], t.brickDark[1]);
  box(ctx, fx, top, nx - fx, 4, t.brickDark[0]); box(ctx, fx, top + 22, nx - fx, 2, t.brickDark[2]);
  for (let y = top + 30; y < fy - 6; y += 12) box(ctx, fx + 1, y, nx - fx - 2, 1, t.brickDark[2]);
}
export const avenueLooks = {
  left: [
    { H: 60, R: 18, wall: t.cream, roof: t.roof, lit: 0b0101, chimney: true },
    { H: 64, R: 16, wall: ['#9fb4c4', '#8aa0b2', '#71879a'], roof: ['#8a6a54', '#74563f', '#5a4030'], lit: 0b0010, door: t.red[2] },
    { H: 58, R: 18, wall: ['#b8c69a', '#a4b486', '#88986c'], roof: t.roof, lit: 0b1001, chimney: true },
    { H: 62, R: 16, wall: t.white, roof: ['#a65744', '#8f4a3a', '#6f3a2e'], lit: 0b0110 },
    { H: 58, R: 18, wall: ['#ecc87c', '#dcb464', '#b8924a'], roof: t.roof, lit: 0b0001 },
  ],
  right: [
    { H: 62, R: 16, wall: t.brick, roof: t.roof, lit: 0b0100, chimney: true },
    { H: 58, R: 18, wall: t.white, roof: ['#2f6b5c', '#24584b', '#1b443a'], lit: 0b1010 },
    { H: 64, R: 16, wall: ['#9fb4c4', '#8aa0b2', '#71879a'], roof: ['#8a6a54', '#74563f', '#5a4030'], lit: 0b0001, chimney: true },
    { H: 58, R: 18, wall: t.cream, roof: ['#a65744', '#8f4a3a', '#6f3a2e'], lit: 0b0110 },
    { H: 60, R: 16, wall: ['#b8c69a', '#a4b486', '#88986c'], roof: t.roof, lit: 0b0011 },
  ],
};
// where the lamps and the street trees stand: the same distances on both sides
export const avenueLamps = [.15, .75, 1.75, 2.75, 3.75, 4.75].map(k => ({ k, y: Math.round(lotY(k)) }));
export const avenueTrees = [1.25, 2.25, 3.25, 4.25].map(k => ({ k, y: Math.round(lotY(k)) }));

// ---------- the river walk ----------
// the straight bands north of the water. The river, its far bank and the lower path curve, see river-shape.js
export const riverWalk = { sidewalk: [556, 600], strip: [600, 641], path: [641, 672], bank: [672, 704] };
// The bridge runs from the front edge of the river path to the back edge of the lower path, so
// both paths pass its ends, and both ends are built the same: a sill between two posts.
// The deck is the part between the rails. `plank` is how wide a plank is, `post` how tall a
// corner post stands, `hand` how high the handrail is and `shade` how far the deck's shade
// reaches over the water.
export const bridge = { x0: 818, x1: 978, top: 672, bottom: 784, rail: 12, sill: 4, plank: 8, post: 30, hand: 22, shade: 8 };

function speckle(ctx, x0, y0, x1, y1, tones, n, seed) {
  const rng = rand(seed);
  for (let i = 0; i < n; i++) box(ctx, x0 + Math.round(rng() * (x1 - x0)), y0 + Math.round(rng() * (y1 - y0)), 1 + Math.round(rng()), 1, rng() < .5 ? tones[0] : tones[2]);
}
function ground(ctx) {
  const w = town.width, rw = riverWalk;
  // sidewalk slabs and curb
  box(ctx, 0, rw.sidewalk[0], w, rw.sidewalk[1] - rw.sidewalk[0], t.sidewalk[1]);
  box(ctx, 0, rw.sidewalk[0], w, 2, t.sidewalk[2]);
  for (const y of [570, 585]) box(ctx, 0, y, w, 1, t.sidewalk[2]);
  for (let x = 0; x < w; x += 44) { box(ctx, x, 558, 1, 12, t.sidewalk[2]); box(ctx, x + 22, 571, 1, 14, t.sidewalk[2]); box(ctx, x + 11, 586, 1, 12, t.sidewalk[2]); }
  for (let x = 0; x < w; x += 44) box(ctx, x + 1, 559, 20, 1, t.sidewalk[0]);
  box(ctx, 0, 597, w, 3, t.sidewalk[2]);
  // grass strip, the path, the bank down to the water
  box(ctx, 0, rw.strip[0], w, rw.strip[1] - rw.strip[0], t.grass[1]); speckle(ctx, 0, 601, w, 640, t.grass, 900, 3);
  box(ctx, 0, rw.path[0], w, rw.path[1] - rw.path[0], t.path[1]); box(ctx, 0, rw.path[0], w, 1, t.path[2]); box(ctx, 0, rw.path[1] - 1, w, 1, t.path[2]); speckle(ctx, 0, 643, w, 670, t.path, 500, 4);
  // the bank down to the water, the river itself, the far bank and the lower path all follow the
  // river's curve, one column at a time
  for (let x = 0; x < w; x++) {
    const top = riverTop(x), bottom = riverBottom(x), low = lowPathTop(x);
    box(ctx, x, rw.bank[0], 1, top - rw.bank[0], t.grass[1]);
    box(ctx, x, top, 1, bottom - top, t.river[1]); box(ctx, x, top, 1, 3, t.river[2]);
    box(ctx, x, bottom, 1, low - bottom, t.grass[1]); box(ctx, x, bottom, 1, 1, t.grass[2]);
    box(ctx, x, low, 1, 30, t.path[1]); box(ctx, x, low, 1, 1, t.path[2]); box(ctx, x, low + 29, 1, 1, t.path[2]);
  }
  speckle(ctx, 0, 673, w, 684, t.grass, 400, 5);
  const rng = rand(9);
  for (let i = 0; i < 150; i++) { const x = Math.round(rng() * w), y = riverTop(x) + 5 + Math.round(rng() * 58); box(ctx, x, y, 6 + Math.round(rng() * 16), 1, rng() < .5 ? t.ripple[1] : t.ripple[2]); }
  // stones along the near edge of the water
  const rr = rand(12);
  for (let x = 14; x < w; x += 46 + Math.round(rr() * 90)) if (x < bridge.x0 - 18 || x > bridge.x1 + 18) { rock(ctx, x, riverTop(x) + 3, 20 + Math.round(rr() * 18), 10 + Math.round(rr() * 6)); if (rr() < .5) rock(ctx, x + 18, riverTop(x + 18) + 3, 14 + Math.round(rr() * 8), 8); }
  for (let x = 0; x < w; x += 3) { const low = lowPathTop(x); if (rr() < .5) box(ctx, x, low + 2 + Math.round(rr() * 26), 1 + Math.round(rr()), 1, rr() < .5 ? t.path[0] : t.path[2]); }
  // flowers and tufts on the strips
  for (const [x, y, kind] of [[110, 628, 'f'], [214, 622, 'y'], [330, 628, 'f'], [400, 632, 'y'], [470, 626, 'y'], [612, 628, 'y'], [700, 630, 'y'], [760, 628, 'y'], [1110, 630, 'y'], [1165, 626, 'f'], [1310, 630, 'y'], [1366, 626, 'f'], [1500, 630, 'y'], [920, 628, 'y'],
    [24, 690, 'f'], [80, 694, 'y'], [190, 690, 'y'], [268, 692, 'f'], [420, 694, 'y'], [520, 690, 'f'], [640, 692, 'y'], [760, 690, 'y'], [1040, 692, 'f'], [1130, 694, 'y'], [1250, 690, 'f'], [1420, 692, 'y'], [1520, 690, 'f']]) {
    // on the bank, above the stones at the water's edge wherever the river bends
    const yy = y > 680 ? Math.min(y, riverTop(x) - 2) : y;
    if (kind === 'f') flowers(ctx, x, yy, t.flower[0], x); else tuft(ctx, x, yy, t.flower[2], x);
  }
  for (let x = 8; x < w; x += 26 + (x % 23)) if (x < bridge.x0 - 8 || x > bridge.x1 + 8) tuft(ctx, x, lowPathTop(x), t.flower[2], x + 3);
  // the paved walk from the sidewalk down to the river path, as wide as the bridge's deck and in
  // line with it, in the same stone as the sidewalk so the way down to the river reads as one path
  const sx0 = bridge.x0 + bridge.rail, sw = bridge.x1 - bridge.x0 - bridge.rail * 2;
  box(ctx, sx0, 600, sw, 41, t.sidewalk[1]);
  for (let y = 610; y < 641; y += 10) box(ctx, sx0, y, sw, 1, t.sidewalk[2]);
  for (let y = 600, k = 0; y < 641; y += 10, k++) for (let x = sx0 + (k % 2 ? 10 : 22); x < sx0 + sw - 2; x += 24) box(ctx, x, y, 1, Math.min(10, 641 - y), t.sidewalk[2]);
  box(ctx, sx0, 600, 1, 41, t.sidewalk[2]); box(ctx, sx0 + sw - 1, 600, 1, 41, t.sidewalk[2]);
  for (let x = sx0 + 1; x < sx0 + sw - 12; x += 24) box(ctx, x + 1, 601, 11, 1, t.sidewalk[0]);
}

// The footbridge over the river to the park side. The deck is planks laid end to end from one
// bank to the other, on a sill where each end meets its path, with a stone footing under each
// corner of the span. A rail runs down each side, a hand high, on a post every few steps and a
// stouter post at each corner. The deck stands clear of the river, so the water just east of it
// is in its shade.
export function bridgeDeck(ctx) {
  const { x0, x1, top, bottom, rail, sill, plank, shade } = bridge, dx = x0 + rail, dw = x1 - x0 - rail * 2;
  for (let x = x1 - 2; x < x1 + shade; x++) { const from = riverTop(x) + 3; box(ctx, x, from, 1, riverBottom(x) - from, t.shade[x < x1 + shade - 2 ? 1 : 0]); }
  for (const [fx, edge] of [[x0 - 11, x0], [x1 - 2, x1]]) {
    const north = riverTop(edge), south = riverBottom(edge);
    // on the far bank the footing's face shows down to the water, on the near bank only its top
    box(ctx, fx, north - 4, 13, 11, t.rock[1]); box(ctx, fx, north - 4, 13, 4, t.rock[0]); box(ctx, fx, north + 6, 13, 1, t.rock[2]);
    box(ctx, fx, north + 3, 13, 1, t.rock[2]); box(ctx, fx + 4, north, 1, 3, t.rock[2]); box(ctx, fx + 9, north + 4, 1, 2, t.rock[2]);
    box(ctx, fx, south - 2, 13, 5, t.rock[0]); box(ctx, fx, south + 3, 13, 1, t.rock[1]); box(ctx, fx + 6, south - 2, 1, 5, t.rock[1]);
  }
  box(ctx, dx - 2, top, dw + 4, bottom - top, t.plank[2]);
  box(ctx, dx, top + sill, dw, bottom - top - sill * 2, t.plank[1]);
  const rng = rand(41), y0 = top + sill, len = bottom - top - sill * 2;
  for (let x = dx, i = 0; x < dx + dw; x += plank, i++) {
    if (i) box(ctx, x, y0, 1, len, t.plank[2]);
    // where two lengths butt together, a nail either side, and the grain
    for (let y = y0 + 8 + Math.round(rng() * 30); y < y0 + len - 6; y += 34 + Math.round(rng() * 30)) { box(ctx, x + 1, y, plank - 1, 1, t.plank[2]); box(ctx, x + 2, y - 2, 1, 1, t.plank[2]); box(ctx, x + plank - 2, y + 2, 1, 1, t.plank[2]); }
    for (let k = 0; k < 2; k++) box(ctx, x + 2 + Math.round(rng() * 3), y0 + 3 + Math.round(rng() * (len - 16)), 1, 5 + Math.round(rng() * 6), rng() < .6 ? t.plank[0] : t.plank[2]);
  }
  for (const y of [top, bottom - sill]) box(ctx, dx, y, dw, sill, t.trunk[1]);
  box(ctx, dx, top + sill - 1, dw, 1, t.trunk[2]); box(ctx, dx, bottom - sill, dw, 1, t.trunk[2]);
  // the rail down each side: the beam the posts stand on, and the handrail lifted a hand high
  for (const sx of [x0, x1 - rail]) {
    box(ctx, sx + 2, top, 8, bottom - top, t.trunk[1]); box(ctx, sx + 2, top, 2, bottom - top, t.trunk[0]); box(ctx, sx + 8, top, 2, bottom - top, t.trunk[2]);
    handrail(ctx, sx, top + 6 - bridge.hand, bottom - bridge.post);
  }
}
// The handrail from above: its top in the light, the east edge in shade.
function handrail(ctx, sx, from, to) { box(ctx, sx + 4, from, 4, to - from, t.plank[0]); box(ctx, sx + 7, from, 1, to - from, t.plank[2]); }
// The posts along the rails. `foot` is where one stands. The four at the corners are taller and
// stouter, and the rest stand in pairs between them, a head above the handrail.
export const bridgePosts = [[bridge.x0, bridge.top + 6], [bridge.x1 - bridge.rail, bridge.top + 6], [bridge.x0, bridge.bottom], [bridge.x1 - bridge.rail, bridge.bottom]]
  .map(([x, foot], i) => ({ id: `bridge-post-${'nw ne sw se'.split(' ')[i]}`, x, foot }));
export const bridgeRailPosts = [1, 2, 3].flatMap(k => [['w', bridge.x0], ['e', bridge.x1 - bridge.rail]]
  .map(([side, x]) => ({ id: `bridge-rail-${side}${k}`, x, foot: Math.round(bridge.top + 6 + k * (bridge.bottom - bridge.top - 6) / 4) })));
// A corner post, with the handrail running on from it toward the front where it's a far one.
function bridgePost(ctx, x, foot) {
  const { rail: w, post: h, hand } = bridge;
  box(ctx, x, foot - h, w, h, t.trunk[1]); box(ctx, x, foot - h, 3, h, t.trunk[0]); box(ctx, x + w - 2, foot - h, 2, h, t.trunk[2]);
  box(ctx, x - 1, foot - h - 2, w + 2, 4, t.plank[0]); box(ctx, x - 1, foot - h + 1, w + 2, 1, t.plank[2]);
  if (foot < bridge.bottom) handrail(ctx, x, foot - hand, foot);
}
// A post along the rail: its head and cap stand above the handrail, which runs on in front of it.
function bridgeRailPost(ctx, x, foot) {
  const { hand } = bridge, h = hand + 5;
  box(ctx, x + 2, foot - h, 8, h, t.trunk[1]); box(ctx, x + 2, foot - h, 2, h, t.trunk[0]); box(ctx, x + 8, foot - h, 2, h, t.trunk[2]);
  box(ctx, x, foot - h - 2, 12, 3, t.plank[0]); box(ctx, x, foot - h, 12, 1, t.plank[2]);
  handrail(ctx, x, foot - hand, foot);
}

// ---------- the park ----------
// The plaza round the carousel is a paved circle seen from above: rounded at the left and along
// the front, square along the back where the low wall stands, and open on the right where the
// park path comes in. The path itself is in park-shape.js.
export const plazaShape = { cx: 275, cy: 946, rx: 196, ry: 58, back: 888, right: 500 };
export function onPlaza(x, y) {
  const { cx, cy, rx, ry, back, right } = plazaShape;
  if (x >= right) return false;
  if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) return true;
  return x >= cx && y >= back && y <= cy;
}
// Paints a set of pixels as upright runs, so a shape worked out a pixel at a time is still
// drawn with a handful of blocks.
function runs(ctx, x0, y0, x1, y1, colorAt) {
  for (let x = x0; x < x1; x++) {
    let from = y0, last = null;
    for (let y = y0; y <= y1; y++) {
      const color = y < y1 ? colorAt(x, y) : null;
      if (color !== last) { if (last) box(ctx, x, from, 1, y - from, last); from = y; last = color; }
    }
  }
}
function plaza(ctx) {
  const { cx, cy, rx, ry } = plazaShape, [, base, joint] = t.path;
  // pavers in courses, each course half a paver along from the last, and a darker edge course
  // wherever the paving meets the lawn
  runs(ctx, cx - rx, cy - ry, plazaShape.right, cy + ry + 1, (x, y) => {
    if (!onPlaza(x, y)) return null;
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !onPlaza(x + dx, y + dy) && !onParkPath(x + dx, y + dy));
    if (edge) return joint;
    const course = Math.floor((y - 883) / 11);
    return (y - 883) % 11 === 0 || (x - 81 - (course % 2) * 11) % 22 === 0 ? joint : base;
  });
}
// The low stone wall that holds the lawn back round the plaza. It starts at a pier by the lamp,
// curves round the left, runs straight along the back behind the carousel and ends at a pier
// past the planter. The wall is worked out from its footprint on the ground: the cap is the
// footprint lifted by the wall's height, and the face is what shows between the two.
const plazaWall = { height: 10, outer: [203, 61], end: 964, pier: 13 };
function wallAt(x, y) {
  const { cx, cy, rx, ry, back, right } = plazaShape, [ox, oy] = plazaWall.outer;
  if (x >= cx) return x < right + 4 && y >= back - 3 && y < back;
  if (y > plazaWall.end) return false;
  return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1 && ((x - cx) / ox) ** 2 + ((y - cy) / oy) ** 2 <= 1;
}
// which stone of the wall a spot on its footprint belongs to: the stones are all one size on the
// ground, so they look shorter where the wall turns toward us
function wallStone(x, y) {
  const { cx, cy, rx, ry } = plazaShape;
  if (x >= cx) return Math.floor((x - cx) / 14);
  return -1 - Math.floor((Math.atan2((cy - y) / ry, (x - cx) / rx) - Math.PI / 2) * rx / 14);
}
function stoneWall(ctx) {
  const { cx, cy, rx, back, right } = plazaShape, { height, end, pier } = plazaWall, [cap, face, dark] = t.rock;
  const shown = (x, y) => { for (let h = 0; h <= height; h++) if (wallAt(x, y + h)) return true; return false; };
  runs(ctx, cx - rx - 10, cy - 80, right + 6, end + 2, (x, y) => {
    if (!shown(x, y)) return null;
    // the cap is the footprint lifted by the wall's height, with a joint between two stones
    if (wallAt(x, y + height)) return wallStone(x, y + height) !== wallStone(x + 1, y + height) ? face : cap;
    // the bottom course of the face is in shadow, and so is the joint between two stones
    let h = height - 1; while (h > 0 && !wallAt(x, y + h)) h--;
    return !shown(x, y + 1) || wallStone(x, y + h) !== wallStone(x + 1, y + h) ? dark : face;
  });
  // a pier at each end, a little taller and wider than the wall
  for (const [px, py, pw, pd] of [[right - 2, back - 4, 9, 5], [cx - rx - 5, end - 4, 12, 6]]) {
    box(ctx, px, py - pier, pw, pd + pier, face); box(ctx, px, py - pier, pw, pd, cap); box(ctx, px - 1, py - pier - 1, pw + 2, 2, cap);
    box(ctx, px, py + pd - 1, pw, 1, dark); box(ctx, px + pw - 1, py - pier + pd, 1, pier - 1, dark);
  }
}
// The gravel path down through the park, the same gravel as the river paths: a darker line
// along each edge where it meets the lawn, none where it runs into the lower path or the plaza,
// and a scatter of lighter and darker grit.
function parkPath(ctx) {
  const { x0, y0, x1, y1 } = parkPathBounds, [light, base, edge] = t.path;
  const onLower = (x, y) => y > lowPathTop(x) && y < lowPathTop(x) + 29;
  const paved = (x, y) => onParkPath(x, y) || onPlaza(x, y) || onLower(x, y);
  runs(ctx, x0, y0, x1, y1, (x, y) => {
    if (!onParkPath(x, y)) return null;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !paved(x + dx, y + dy)) ? edge : base;
  });
  const rng = rand(27);
  for (let i = 0; i < 900; i++) {
    const x = x0 + Math.round(rng() * (x1 - x0)), y = y0 + Math.round(rng() * (y1 - y0)), w = 1 + Math.round(rng()), tone = rng() < .5 ? light : edge;
    if ([-2, 0, w + 1].every(dx => onParkPath(x + dx, y - 2) && onParkPath(x + dx, y + 2)) && !onPlaza(x, y)) box(ctx, x, y, w, 1, tone);
  }
}
function park(ctx) {
  for (let x = 0; x < town.width; x++) { const top = lowPathBottom(x); box(ctx, x, top, 1, 1024 - top, t.park[1]); }
  speckle(ctx, 0, 826, town.width, 1022, t.park, 2600, 21);
  const rng = rand(23);
  for (let i = 0; i < 160; i++) box(ctx, Math.round(rng() * town.width), 820 + Math.round(rng() * 200), 1, 1, t.flower[2]);
  // the path that winds down to the plaza, the plaza itself and the wall round the back of it
  parkPath(ctx); plaza(ctx); stoneWall(ctx);
  // flowers, tufts and stones over the lawn, none of them on the paving or the paths
  for (const [x, y, kind] of [[150, 872, 'f'], [132, 1012, 'f'], [470, 856, 'f'], [520, 846, 'f'], [636, 984, 'f'], [640, 882, 'y'], [868, 958, 'f'], [900, 962, 'f'], [930, 966, 'y'], [1110, 960, 'y'], [1240, 968, 'f'], [1300, 966, 'y'], [1350, 982, 'y'], [1450, 970, 'y'], [64, 980, 'y'], [240, 1010, 'y'], [700, 1006, 'y'], [990, 1004, 'y'], [1180, 1004, 'y'], [1400, 1010, 'y']]) {
    if (kind === 'f') flowers(ctx, x, y, t.flower[0], x); else tuft(ctx, x, y, t.flower[2], x);
  }
  for (const [x, y, w, h] of [[1165, 978, 30, 18], [1125, 990, 16, 8], [1190, 1000, 18, 9], [1216, 1000, 22, 10], [1336, 986, 16, 7], [1530, 972, 18, 10], [570, 998, 18, 8]]) rock(ctx, x, y, w, h);
}

// The carousel pavilion: green cone roof, red eave with a ring of bulbs, gold poles, and the
// round platform. The horses ride between the back half (drawn first) and the front poles.
export const carouselBox = { cx: 283, floor: 948, roofBottom: 878, left: 176, right: 390 };
export function carouselBack(ctx) {
  const { cx, floor, left, right } = carouselBox;
  disc(ctx, cx, floor + 4, (right - left) / 2 + 4, 14, t.post[2]);
  disc(ctx, cx, floor, (right - left) / 2, 13, t.wood[1]); disc(ctx, cx, floor - 2, (right - left) / 2 - 4, 10, t.plank[0]);
  box(ctx, left + 10, 868, right - left - 20, floor - 868 - 6, '#2f5a52');
  for (let x = left + 14; x < right - 12; x += 22) box(ctx, x, 880, 2, floor - 888, '#b8963e');
  box(ctx, cx - 14, 880, 28, floor - 886, t.red[1]); box(ctx, cx - 14, 880, 3, floor - 886, t.red[0]); box(ctx, cx - 6, 892, 12, 3, t.gold[0]); box(ctx, cx - 2, 892, 4, 34, t.gold[0]); box(ctx, cx - 6, 924, 12, 3, t.gold[0]);
}
// The eave is a ring seen from a little above, so its front dips in the middle and lifts toward
// the two ends. This is how far it lifts at each column.
const eaveLift = (x, half) => Math.round(5 * (1 - Math.sqrt(Math.max(0, 1 - ((x - carouselBox.cx) / half) ** 2))));
export function carouselFront(ctx, time = 0) {
  const { cx, left, right, floor } = carouselBox, half = (right - left) / 2 + 6;
  for (let x = left + 8; x < right - 4; x += 26) { box(ctx, x, 868, 3, floor - 870, t.gold[1]); box(ctx, x, 868, 1, floor - 870, t.gold[0]); }
  // the roof is a cone of five panels, lit from the left
  const lit = mixHex(t.trim[0], t.teal[0], .55), edges = [-1, -.62, -.22, .22, .62, 1];
  const panels = [t.trim[0], lit, mixHex(t.trim[0], lit, .5), t.trim[1], t.trim[2]];
  const foot = k => [cx + k * (half - 2), 868 - eaveLift(cx + k * (half - 2), half)];
  panels.forEach((color, i) => fill(ctx, [[cx + edges[i] * 16, 828], [cx + edges[i + 1] * 16, 828], foot(edges[i + 1]), foot(edges[i])], color));
  for (const k of edges.slice(1, -1)) line(ctx, cx + k * 16, 829, ...foot(k), k < 0 ? t.trim[1] : t.trim[2]);
  box(ctx, cx - 14, 812, 28, 16, t.cream[1]); box(ctx, cx - 14, 812, 28, 2, t.cream[0]); box(ctx, cx - 10, 816, 20, 8, '#f6d38a');
  box(ctx, cx - 16, 826, 32, 3, t.trim[1]); box(ctx, cx - 16, 826, 32, 1, t.trim[0]);
  fill(ctx, [[cx - 16, 813], [cx, 804], [cx + 16, 813]], t.trim[1]);
  box(ctx, cx, 786, 2, 20, t.stone[0]); fill(ctx, [[cx + 2, 786], [cx + 18, 790], [cx + 2, 795]], t.red[0]);
  // the red eave follows the ring, with a gold stripe and a row of bulbs that take turns
  for (let x0 = cx - half; x0 < cx + half;) {
    const lift = eaveLift(x0, half); let x1 = x0 + 1; while (x1 < cx + half && eaveLift(x1, half) === lift) x1++;
    const y = 865 - lift, w = x1 - x0;
    box(ctx, x0, y, w, 12, t.red[1]); box(ctx, x0, y, w, 2, t.red[0]); box(ctx, x0, y + 3, w, 1, t.gold[1]); box(ctx, x0, y + 10, w, 2, t.red[2]);
    x0 = x1;
  }
  const on = Math.floor(time / 400) % 2;
  for (let x = cx - half + 3, i = 0; x < cx + half - 3; x += 6, i++) box(ctx, x, 871 - eaveLift(x, half), 2, 2, (i + on) % 2 ? '#fff0b8' : '#f2b860');
}

// ---------- how the town is dressed ----------
// The town is painted the way it looks in spring unless something dresses it: a season, and
// later the weather or the night. A dressing is a record of up to three things. paint takes the
// canvas the whole town is painted on and gives back the one to paint through, tree draws a tree
// its own way and says so, and stand draws anything else that stands up, a building, a lamp or
// a bench, and can finish it once it's drawn. Nothing here knows what a dressing does:
// seasons-art.js holds the seasons.
let dressing = {};
export function dressTown(next = {}) { dressing = next; sprites = null; }
// One thing that stands up, drawn dressed. Whatever draws such a thing itself, the way the town
// view draws the front of the carousel every frame, draws it through here.
export const dressed = (ctx, id, draw) => dressing.stand ? dressing.stand(ctx, id, draw) : draw(ctx);

// ---------- every tree in town ----------
// Each tree is a record: where its foot is, how tall and wide it is, and what it is drawn with.
// Its box is what it covers on screen. Trees anyone can walk behind are props: they sort with
// the people and animals and fade while someone is behind them. The rest are painted once.
function treeBox(tree) { return [tree.x - Math.ceil(tree.w / 2) - 3, tree.base - tree.h - 1, tree.w + 6, tree.h + 1]; }
function row(area, x0, x1, tipTop, tipBottom, tones, step, size, seed, ground = null) {
  const rng = rand(seed), out = [];
  for (let x = x0; x < x1; x += step + Math.round(rng() * step * .5)) {
    const h = Math.round(size * (.8 + rng() * .5)), tip = Math.round(tipTop + rng() * (tipBottom - tipTop));
    // far rows stand behind the crest of the cabin's hill, never down on the meadow
    let base = ground ? Math.round(ground(x)) + Math.round(rng() * 18) : tip + h;
    if (!ground && x > 1150) base = Math.min(base, Math.round(meadowTop(x)) - 2);
    out.push({ area, shape: 'pine', x, base, h, w: Math.round(h * .48), tones, seed: x * 7 + seed });
  }
  return out;
}
function meadowTop(x) { return x < 1260 ? 290 - (x - 1150) * 20 / 110 : x < 1350 ? 270 - (x - 1260) * 24 / 90 : 246; }
const pines = (area, list, tones = 'pine') => list.map(([x, base, h, w, seed]) => ({ area, shape: 'pine', x, base, h, w, tones, seed }));
const leaves = (area, list) => list.map(([x, base, h, w, seed]) => ({ area, shape: 'leaf', x, base, h, w, seed }));

// The big pines on the hill, traced from the painting. Scout, the squirrel and the elk walk among
// them. chase marks the ones a squirrel can run up. The two behind the elk's grazing spot stand a
// little further up the slope than painted, so the elk graze in a real clearing in front of them.
export const hillPines = [
  { x: 1125, y: 304, top: 187, width: 43 }, { x: 1176, y: 402, top: 268, width: 48 }, { x: 1210, y: 244, top: 160, width: 30 },
  { x: 1232, y: 310, top: 229, width: 35, chase: true }, { x: 1256, y: 257, top: 155, width: 39 }, { x: 1282, y: 358, top: 246, width: 47, chase: true },
  { x: 1251, y: 358, top: 283, width: 32 }, { x: 1312, y: 258, top: 150, width: 43 }, { x: 1318, y: 352, top: 253, width: 43 },
  { x: 1334, y: 296, top: 210, width: 35, chase: true }, { x: 1367, y: 219, top: 147, width: 30 }, { x: 1486, y: 238, top: 139, width: 35 },
  { x: 1507, y: 301, top: 210, width: 37, chase: true }, { x: 1482, y: 414, top: 340, width: 31, chase: true }, { x: 1522, y: 415, top: 279, width: 43, chase: true },
];

// x0, top, x1 and foot of the buildings a generated tree must not grow out of
const buildingFeet = [[336, 156, 520, 286], [stadiumShape.x, 182, stadiumShape.x + stadiumShape.w, stadiumShape.base], [1352, 93, 1483, 247]];
export const townTrees = [
  // the far blue rows across the valley, then nearer rows behind the buildings
  ...row('forest', -6, 1546, 186, 202, 'pineFar', 10, 34, 11),
  ...row('forest', -6, 1546, 196, 220, 'pineFar', 17, 50, 12),
  ...row('forest', 280, 1150, 200, 232, 'pineMid', 24, 64, 17),
  ...row('forest', -8, 70, 140, 175, 'pineMid', 12, 60, 13),
  ...row('forest', 236, 330, 196, 236, 'pineMid', 14, 50, 14),
  ...row('forest', 300, 560, 226, 252, 'pine', 26, 46, 15),
  ...row('forest', 520, 1150, 206, 246, 'pine', 32, 70, 16),
  // behind the arcade the pines stand on the meadow, roots on the grass, not sunk into it
  ...row('meadow', 1156, 1350, 0, 0, 'pine', 30, 66, 18, meadowTop),
  // the woods round the Wilma
  ...pines('woods', [[8, 300, 160, 60, 31], [40, 322, 150, 54, 32], [-6, 380, 150, 56, 36], [30, 420, 130, 50, 37], [268, 352, 150, 52, 35], [292, 372, 120, 44, 38]]),
  ...leaves('woods', [[10, 470, 120, 64, 41], [34, 520, 120, 70, 42], [8, 556, 110, 60, 43], [262, 430, 100, 60, 44], [254, 500, 110, 58, 45]]),
  // round Main Hall and up the street
  // right of the steps the lawn is clear for the walk to the stadium gate, the pine stands back
  // between the two buildings, and the stadium rises behind the trees along its concourse
  ...leaves('campus', [[352, 300, 46, 40, 1], [392, 298, 36, 30, 4], [601, 302, 48, 44, 2]]),
  ...pines('campus', [[330, 316, 74, 34, 5], [535, 286, 84, 38, 6], [690, 303, 66, 30, 7]]),
  // big trees in the back yards, a pair on each lot, out past the houses
  ...[1.75, 2.75, 3.75].flatMap((k, i) => [-1, 1].map(side => { const y = Math.round(lotY(k)), sc = avenueScale(y); return { area: 'yard', shape: 'leaf', x: Math.round(avenue.vx + side * 186 * sc), base: y, h: Math.round(110 * sc), w: Math.round(70 * sc), seed: 41 + i * 2 + (side > 0) }; })),
  // street trees in pairs, in the sidewalk between the lamps
  ...avenueTrees.flatMap(({ y }, i) => [-1, 1].map(side => { const k = avenueScale(y); return { area: 'street', shape: 'leaf', x: ap(side * 70, y)[0], base: y, h: Math.round(84 * k), w: Math.round(52 * k), seed: 11 + i * 2 + (side > 0) }; })),
  ...leaves('woods', [[268, 470, 90, 60, 16]]),
  // the river walk and the park
  ...leaves('river', [[336, 674, 112, 86, 61], [720, 674, 118, 82, 62], [1101, 674, 118, 82, 63]]),
  ...pines('river', [[1490, 674, 120, 52, 64]]),
  ...pines('park', [[28, 960, 156, 60, 51], [803, 962, 137, 64, 803], [982, 957, 152, 66, 982], [1359, 957, 132, 62, 1359], [1511, 887, 107, 50, 1511]]),
  ...leaves('park', [[132, 889, 104, 68, 52], [640, 880, 92, 66, 53], [1061, 972, 96, 56, 1061], [1227, 970, 122, 90, 1227], [1481, 985, 128, 84, 1481]]),
  // the hill pines
  ...hillPines.map(tree => ({ area: 'hill', shape: 'pine', x: tree.x, base: tree.y, h: tree.y - tree.top, w: Math.round(tree.width * 1.3), tones: 'pine', seed: tree.x, chase: !!tree.chase, hill: tree })),
].filter(tree => !['forest', 'meadow'].includes(tree.area) || !buildingFeet.some(([x0, y0, x1, base]) => {
  // a generated tree may not stand in front of these buildings and cover them, nor grow out of them
  const [bx, by, bw, bh] = treeBox(tree), dx = Math.min(x1, bx + bw) - Math.max(x0, bx), dy = Math.min(base, by + bh) - Math.max(y0, by);
  return tree.base >= base && dx > 3 && dy > 3 || (tree.x > x0 && tree.x < x1 && tree.base > y0 && tree.base >= base);
}))
  .map((tree, i) => ({ ...tree, id: `${tree.area}-${i}`, kind: 'tree', box: treeBox(tree) }));

export function drawTree(ctx, tree) {
  if (dressing.tree?.(ctx, tree)) return;
  if (tree.shape === 'pine') pine(ctx, tree.x, tree.base, tree.h, tree.w, t[tree.tones || 'pine'], tree.seed);
  else leafTree(ctx, tree.x, tree.base, tree.h, tree.w, tree.seed);
}
export function hillPine(ctx, tree) { drawTree(ctx, townTrees.find(item => item.hill === tree)); }

// ---------- everything else that stands up ----------
// Buildings own their windows and doors, recorded as parts while they draw. Each one has a box
// and the y of its foot, so it sorts with the trees in front of and behind it.
const building = (id, box, base, draw) => ({ id, kind: 'building', box, base, draw: ctx => dressed(ctx, id, c => { owner = id; draw(c); owner = null; }) });
export const townBuildings = [
  building('main-hall', [336, 156, 184, 131], 286, mainHall),
  building('stadium', [stadiumShape.x, 182, stadiumShape.w, stadiumShape.base - 182], stadiumShape.base, stadium),
  // the houses lining both sides of the avenue, far ones first, and the corner building
  ...['left', 'right'].flatMap(name => avenueLooks[name].map((look, i) => {
    const side = name === 'left' ? -1 : 1, k = i + 1;
    return building(`house-${name[0]}${k}`, avenueHouseBox(side, k, look), Math.round(lotY(k + houseLot.front)), ctx => avenueHouse(ctx, side, k, look));
  })),
  building('avenue-corner', [240, 296, 132, 260], 555, avenueCorner),
  // Runner's Edge's west wall up the avenue, just behind its front so the front's edge is clean
  building('runners-side', [494, 296, 80, 260], 555, runnersSide),
  building('runners-edge', [522, 295, 160, 261], 556, runnersEdge),
  building('basal', [679, 290, 141, 266], 556, basal),
  building('shakespeare', [817, 278, 179, 278], 556, shakespeare),
  building('sbg', [994, 297, 160, 259], 556, sbg),
  building('arcade', [1154, 376, 282, 180], 556, arcade),
  building('wilma', [52, 170, 214, 386], 556, wilma),
  building('cabin', [1352, 93, 131, 155], 247, cabin),
];
const thing = (id, kind, box, base, draw) => ({ id, kind, box, base, draw: ctx => dressed(ctx, id, draw) });
export const townThings = [
  // lamps up the avenue in pairs, one at each curb, smaller with distance
  ...avenueLamps.flatMap(({ y }, i) => [-1, 1].map(side => {
    const [x] = ap(side * (avenue.road + 5), y), h = Math.round(66 * avenueScale(y));
    return thing(`street-lamp-${i}${side < 0 ? 'l' : 'r'}`, 'lamp', [x - 8, y - h - 4, 16, h + 4], y, ctx => streetLamp(ctx, x, y, h));
  })),
  // the river walk and the park
  ...[[55, 648, 96], [802, 648, 96], [1441, 648, 96], [101, 978, 108], [464, 908, 90], [678, 936, 100]].map(([x, base, h], i) =>
    thing(`lamp-${i}`, 'lamp', [x - 8, base - h - 4, 16, h + 4], base, ctx => lamp(ctx, x, base, h))),
  // three on the river walk and one against the plaza's back wall, looking out over the
  // carousel's forecourt
  ...[[164, 648, 64], [520, 648, 80], [1198, 648, 68], [402, 906, 52]].map(([x, base, w], i) =>
    thing(`bench-${i}`, 'bench', [x - 2, base - 27, w + 4, 27], base, ctx => bench(ctx, x, base, w))),
  // and one on the near verge of the park path, facing the path and the river beyond it, so
  // it's seen from behind
  thing('bench-4', 'bench', [546, 933, 60, 27], 960, ctx => benchBack(ctx, 548, 960, 56)),
  ...[[252, 648], [997, 648]].map(([x, base], i) => thing(`bin-${i}`, 'bin', [x - 1, base - 33, 26, 33], base, ctx => trashCan(ctx, x, base))),
  // the mailbox where visitors say hello, beside the path up to the cabin door
  thing('mailbox', 'mailbox', [1412, 266, 24, 38], 304, ctx => mailbox(ctx, 1412, 304)),
  thing('plaza-planter', 'planter', [473, 883, 24, 22], 905, ctx => planter(ctx, 473, 905, 24, t.white[0], 31)),
  // the bridge's four posts: someone on the river path passes behind the two at the top
  ...bridgePosts.map(({ id, x, foot }) => thing(id, 'post', [x - 1, foot - bridge.post - 2, bridge.rail + 2, bridge.post + 2], foot, ctx => bridgePost(ctx, x, foot))),
  ...bridgeRailPosts.map(({ id, x, foot }) => thing(id, 'rail', [x, foot - bridge.hand - 7, 12, bridge.hand + 7], foot, ctx => bridgeRailPost(ctx, x, foot))),
  // the ospreys' nest pole on the north bank, west of the bridge
  thing('osprey-pole', 'pole', [437, 601, 32, 108], 708, ctx => { ospreyPole(ctx, 452, 708, 608); ospreyNest(ctx, 452, 608); }),
];

// Which of them sort with the people and the animals instead of being painted once. The tests
// check this against every spot a person or an animal can reach: anything someone can stand
// behind is a prop.
const propTreeAreas = new Set(['river', 'park', 'hill', 'street']);
for (const tree of townTrees) tree.prop = propTreeAreas.has(tree.area) && !(tree.area === 'hill' && tree.base < 262);
for (const item of townThings) item.prop = true;
export const townProps = [...townTrees.filter(tree => tree.prop), ...townThings.filter(item => item.prop)]
  .map(item => ({ ...item, y: item.base, draw: item.kind === 'tree' ? ctx => drawTree(ctx, item) : item.draw }));

// Buildings something can walk behind are drawn again over whatever is behind them, so a pine,
// Scout or an elk behind the arcade is hidden by it and never painted on top of it.
export const occluderIds = ['runners-edge', 'runners-side', 'basal', 'shakespeare', 'sbg', 'arcade', 'cabin'];
let sprites = null;
export function townOccluders() {
  if (!sprites && typeof document !== 'undefined') {
    const kept = parts.length;
    sprites = townBuildings.filter(b => occluderIds.includes(b.id)).map(b => {
      const [x, y, w, h] = b.box, c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.translate(-x, -y); b.draw(g);
      return { id: b.id, y: b.base, x, top: y, canvas: c };
    });
    parts.length = kept;
  }
  return sprites || [];
}

export function paintTown(ctx) {
  ctx = dressing.paint?.(ctx) ?? ctx;
  parts.length = 0;
  // the flat ground first, far to near
  mountains(ctx);
  box(ctx, 0, 300, town.width, town.height - 300, t.pine[4]);
  lHill(ctx); sentinel(ctx); forestBand(ctx);
  hill(ctx); gravelPath(ctx); campusGround(ctx);
  ground(ctx); bridgeDeck(ctx); park(ctx); carouselBack(ctx);
  // then everything that stands up, back to front by the y of its foot
  const standing = [...townTrees.filter(tree => !tree.prop).map(tree => ({ base: tree.base, draw: c => drawTree(c, tree) })),
    ...townBuildings, ...townThings.filter(item => !item.prop)];
  standing.sort((a, b) => a.base - b.base).forEach(item => item.draw(ctx));
}
// For the proof page: the whole town with its props in place and the carousel closed up.
export function paintTownWithProps(ctx) {
  paintTown(ctx);
  dressed(ctx, 'carousel', carouselFront);
  for (const prop of [...townProps].sort((a, b) => a.y - b.y)) prop.draw(ctx);
}

// The far side of town on its own, for the view from the arcade roof, which looks out over the
// shop roofs and paints what it sees from these same drawings. 'far' is the ranges, Mount Sentinel
// and the forest across the valley. 'near' is the campus, the avenue and everything else that
// stands this side of the forest. Only what reaches into the box [x, y, w, h] is drawn, back to
// front, as it's painted in spring whatever the season, and nothing drawn here is kept as a part.
// Each piece is handed to `each` with its id and the call that draws it, so whoever is painting
// can draw one its own way or add to it.
export function paintTownLayer(ctx, layer, [x, y, w, h], each = (item, draw) => draw()) {
  const worn = dressing, kept = parts.length;
  const inView = item => item.box[0] < x + w && item.box[0] + item.box[2] > x && item.box[1] < y + h && item.box[1] + item.box[3] > y;
  const ground = (id, draw) => each({ id, kind: 'ground' }, () => draw(ctx)), stand = item => each(item, () => item.kind === 'tree' ? drawTree(ctx, item) : item.draw(ctx));
  dressing = {};
  try {
    if (layer === 'far') {
      ground('ranges', mountains); if (x + w > 1228) ground('jumbo', lHill); ground('sentinel', sentinel); ground('forest', forestBand);
      townTrees.filter(tree => tree.area === 'forest' && inView(tree)).sort((a, b) => a.base - b.base).forEach(stand);
    } else {
      ground('campus', campusGround);
      [...townTrees.filter(tree => tree.area !== 'forest' && !tree.prop), ...townBuildings, ...townThings.filter(item => !item.prop)].filter(inView).sort((a, b) => a.base - b.base).forEach(stand);
      townProps.filter(inView).sort((a, b) => a.y - b.y).forEach(prop => each(prop, () => prop.draw(ctx)));
    }
  } finally { dressing = worn; parts.length = kept; }
}

// A carousel horse on the grid, mid gallop, its pole up to the roof.
export function carouselHorse(ctx, x, y, facing, coat, saddle) {
  const X = vx => x + vx * facing, poly = (pts, color) => fill(ctx, pts.map(([vx, vy]) => [X(vx), y + vy]), color);
  const r = (vx, vy, w, h, color) => box(ctx, facing > 0 ? x + vx : x - vx - w, y + vy, w, h, color);
  box(ctx, x, carouselBox.roofBottom, 2, y + 9 - carouselBox.roofBottom, t.gold[0]);
  poly([[-12, -9], [-9, -13], [6, -13], [11, -9], [8, -3], [-8, -3]], coat);
  poly([[5, -10], [7, -21], [11, -24], [17, -21], [18, -17], [11, -17], [10, -6]], coat);
  r(9, -26, 2, 5, coat); r(14, -22, 2, 2, '#343e36');
  r(5, -21, 3, 11, '#705140');
  poly([[-11, -12], [-16, -10], [-18, -3], [-15, -5], [-13, -8]], '#705140');
  poly([[-8, -4], [-12, 2], [-7, 6], [-5, 4], [-8, 1], [-4, -3]], coat);
  poly([[6, -5], [13, -1], [15, 3], [12, 4], [10, 1], [4, -1]], coat);
  r(-4, -14, 10, 4, saddle); r(-1, -10, 5, 5, saddle); r(0, -9, 2, 2, '#edc77e');
}

// The brass ring the dragon hands out now and then, the one that wins another ride. It's a band
// of brass lit from the upper left like everything else in town, with a glint where the light
// lands. cx, cy is the middle of the ring.
export function brassRing(ctx, cx, cy) {
  const outer = 8, inner = 4.4, tones = [t.gold[0], t.gold[1], t.gold[2], '#8f6a2c'];
  for (let dy = -outer; dy < outer; dy++) for (let dx = -outer; dx < outer; dx++) {
    const px = dx + .5, py = dy + .5, d = Math.hypot(px, py);
    if (d > outer || d < inner) continue;
    // how squarely this bit of the band faces the light: the outer half of the band catches it
    // on the upper left, the inner half on the lower right
    const lit = (-px - py) / d / Math.SQRT2 * (d > (outer + inner) / 2 ? 1 : -1);
    box(ctx, cx + dx, cy + dy, 1, 1, tones[lit > .5 ? 0 : lit > -.2 ? 1 : lit > -.75 ? 2 : 3]);
  }
  box(ctx, cx - 6, cy - 4, 1, 2, '#fffaf0'); box(ctx, cx - 5, cy - 6, 2, 1, '#fffaf0');
}
