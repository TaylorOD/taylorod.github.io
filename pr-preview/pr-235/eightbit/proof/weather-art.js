// What the weather looks like: what falls and blows, the cloud over the sky, the fog in the
// valley, and what people put up or on when they're out in it. Everything is flat color on whole
// pixels, the same as the town. Things that fall are worked out from the time alone, so a moment
// always looks the same, and a still frame is just a time that doesn't move.
import { box } from './people.js';
import { riverTop, riverBottom } from './river-shape.js';

const shade = (c, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
// a steady number from 0 up to 1 for one of a crowd of things and a question about it
function pick(i, k) {
  let h = (Math.imul(i + 1, 374761393) ^ Math.imul(k + 1, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const wrap = (v, size) => ((v % size) + size) % size;
// everything that falls is spread over the whole town and comes round again at its edges
const fieldW = 1536, fieldH = 1024;

// ---------- what people wear ----------
// All of these are drawn over someone already standing at x, y, their feet, with the head where
// every pose keeps it. A bench sitter's head rides two pixels lower: whoever draws them passes a y
// that much lower. A child's head is lower and smaller, so whoever draws on a child passes these
// what sizedFor in people.js gives in place of ctx.

// An umbrella held up in the hand on the f side: the shaft from the grip up past the ear, and
// the canopy tipped in just over the head. grip is how high the hand is, up from the feet.
export function umbrella(ctx, x, y, f = 1, color = '#5a5f6a', grip = -22) {
  const shaft = x + f * 9, cx = x + f * 4, light = shade(color, .28), dark = shade(color, -.28);
  box(ctx, shaft, y - 52, 1, 52 + grip, '#3f3a36');
  // the crook of the handle under the hand
  box(ctx, shaft - (f > 0 ? 0 : 1), y + grip + 4, 2, 1, '#3f3a36'); box(ctx, shaft + f, y + grip + 2, 1, 2, '#3f3a36');
  // the canopy: a low dome a row at a time, lit along the top, dark along the rim
  const rows = [[9, 0], [17, 1], [23, 2], [29, 3], [33, 4], [35, 5], [35, 6], [35, 7]];
  for (const [w, row] of rows) box(ctx, cx - (w - 1) / 2, y - 61 + row, w, 1, row > 6 ? dark : color);
  box(ctx, cx - 6, y - 60, 7, 1, light); box(ctx, cx - 10, y - 59, 6, 1, light); box(ctx, cx - 13, y - 58, 4, 1, light);
  // the ribs run down to the points of the rim, and the cloth hangs in scallops between them
  for (const rib of [-17, -9, 0, 9, 17]) box(ctx, cx + rib, y - 53, 1, 1, dark);
  for (const rib of [-9, 9]) box(ctx, cx + rib, y - 57, 1, 3, dark);
  box(ctx, cx, y - 63, 1, 2, '#3f3a36');
}

// A hood pulled up: round the face from the front, over the whole head from behind, and over
// the crown and the back of the head side on.
export function hood(ctx, x, y, direction = 'down', color = '#b8d8e9', dark = '#7caace') {
  const r = (dx, dy, w, h, c) => box(ctx, x + dx, y + dy, w, h, c);
  if (direction === 'up') {
    r(-10, -49, 21, 22, color); r(-8, -51, 17, 2, color); r(-10, -29, 21, 2, dark); r(0, -48, 1, 17, dark);
    return;
  }
  if (direction === 'left' || direction === 'right') {
    // drawn facing left and mirrored, so the hood always covers the back of the head
    const m = (dx, dy, w, h, c) => r(direction === 'left' ? dx : -dx - w + 1, dy, w, h, c);
    m(-7, -50, 18, 7, color); m(-5, -51, 14, 1, color); m(1, -44, 10, 17, color);
    m(-7, -44, 8, 1, dark); m(1, -43, 1, 16, dark); m(9, -29, 2, 2, dark);
    return;
  }
  r(-10, -50, 21, 7, color); r(-8, -51, 17, 1, color); r(-11, -44, 3, 18, color); r(9, -44, 3, 18, color);
  r(-8, -44, 17, 1, dark); r(-8, -43, 1, 15, dark); r(8, -43, 1, 15, dark);
}

// A wool hat with a turned up band and a bobble, the same from every side.
export function woolHat(ctx, x, y, color = '#c8453d') {
  const light = shade(color, .3), dark = shade(color, -.25);
  box(ctx, x - 9, y - 50, 19, 5, color); box(ctx, x - 7, y - 52, 15, 2, color); box(ctx, x - 5, y - 53, 11, 1, color);
  box(ctx, x - 6, y - 51, 5, 1, light);
  box(ctx, x - 10, y - 46, 21, 3, dark); box(ctx, x - 10, y - 46, 21, 1, color);
  for (let i = -8; i < 10; i += 3) box(ctx, x + i, y - 45, 1, 2, color);
  box(ctx, x - 2, y - 56, 5, 3, light); box(ctx, x - 1, y - 57, 3, 1, light);
}

// ---------- what falls and blows ----------
// Each of these fills the box x, y, w, h of the town at a moment. amount runs from 0 as the
// weather comes in to 1 when it's all the way here.
const within = (px, py, x, y, w, h) => px >= x - 2 && px < x + w + 2 && py >= y - 10 && py < y + h;

// Rain: short slanted streaks coming down fast and a little out of the east, near ones lighter
// than far ones, and small splashes where they land on the ground.
export function rainfall(ctx, x, y, w, h, time = 0, amount = 1) {
  const count = Math.round(560 * amount);
  for (let i = 0; i < count; i++) {
    const px = Math.round(wrap(pick(i, 1) * fieldW - time * .08, fieldW)), py = Math.round(wrap(pick(i, 2) * fieldH + time * (.42 + pick(i, 3) * .18), fieldH));
    if (!within(px, py, x, y, w, h)) continue;
    const color = i % 3 ? '#9db1bf' : '#c9d7e0';
    box(ctx, px, py, 1, 4, color); box(ctx, px - 1, py + 4, 1, 4, color);
  }
  // splashes last a moment each, on the streets and the paths below the shops
  const beat = Math.floor(time / 170);
  for (let j = 0; j < Math.round(110 * amount); j++) {
    const px = Math.round(pick(j, beat) * fieldW), py = 560 + Math.round(pick(j, beat + 5) * (fieldH - 560));
    if (within(px, py, x, y, w, h)) { box(ctx, px - 1, py, 1, 1, '#dbe6ec'); box(ctx, px + 1, py, 1, 1, '#dbe6ec'); box(ctx, px, py - 1, 1, 1, '#dbe6ec'); }
  }
}

// Snow: single flakes far off and bigger ones near, coming down slowly and swaying as they fall.
// Each one has a gray-blue pixel under it, so it shows against the snow on the ground as well as
// against the trees and the brick.
export function snowfall(ctx, x, y, w, h, time = 0, amount = 1) {
  const count = Math.round(900 * amount);
  for (let i = 0; i < count; i++) {
    const near = i % 4 === 0, sway = Math.sin(time / 1100 + i) * (near ? 5 : 3);
    const px = Math.round(wrap(pick(i, 1) * fieldW + sway - time * .012, fieldW)), py = Math.round(wrap(pick(i, 2) * fieldH + time * (near ? .06 : .03 + pick(i, 3) * .02), fieldH));
    if (!within(px, py, x, y, w, h)) continue;
    const size = near ? 2 : 1;
    box(ctx, px, py + size, size, 1, '#9fb0c2'); box(ctx, px, py, size, size, '#f8fafc');
  }
}

// Wind: it comes down the valley out of the Hellgate canyon, east to west, in gusts. Long thin
// streaks of it cross the town, and whatever is loose goes with it: leaves, snow off the roofs,
// blossom, cottonwood fluff. bits is the color of what it carries.
export function gusts(ctx, x, y, w, h, time = 0, amount = 1, bits = '#f4f0e6') {
  const gust = .45 + .55 * (.5 + .5 * Math.sin(time / 2300)), span = fieldW + 240;
  for (let i = 0; i < Math.round(130 * amount * gust); i++) {
    const length = 18 + Math.round(pick(i, 4) * 34);
    const px = Math.round(wrap(pick(i, 1) * span - time * (.5 + pick(i, 3) * .35), span)) - 120, py = Math.round(pick(i, 2) * fieldH);
    if (px + length < x || px >= x + w || py < y || py >= y + h) continue;
    // a pale streak with a gray one under its tail, so it shows over snow as well as over grass
    box(ctx, px + 6, py + 1, length - 6, 1, '#9aa9b4'); box(ctx, px, py, length, 1, '#f1f5f7'); box(ctx, px + length + 3, py, 5, 1, '#f1f5f7');
  }
  const dark = shade(bits, -.3);
  for (let i = 0; i < Math.round(170 * amount); i++) {
    const px = Math.round(wrap(pick(i, 5) * fieldW - time * (.2 + pick(i, 6) * .22), fieldW));
    const py = Math.round(wrap(pick(i, 7) * fieldH + Math.sin(time / 420 + i) * 9 + time * .018, fieldH));
    if (!within(px, py, x, y, w, h)) continue;
    // each bit tumbles: lying flat one moment, on end the next
    const flat = Math.floor(time / 130 + i) % 2;
    box(ctx, px, py, flat ? 3 : 2, flat ? 2 : 3, dark); box(ctx, px, py, flat ? 2 : 1, flat ? 1 : 2, bits);
  }
}

// How high the fog reaches at each x: level across the valley, and lower against the hill the
// cabin stands on, which rises out of it on the east side.
const fogTop = x => x < 1180 ? 206 : 206 + Math.round((x - 1180) * .28);
// The fog of an inversion: cold air sits in the valley and the cloud sits in it, level as a
// lake. It fills the town from the foot of the mountains down, thickest over the trees behind
// town and thinning all the way to the front, so the far side of the street goes soft and
// whoever is walking past is still plain to see. The peaks, the M, the L and the cabin stand
// above it in the clear. It goes on in flat bands, like the sky, with a few wisps along its top.
export function fogBank(ctx, x, y, w, h, time = 0, amount = 1, color = '#dadfde') {
  const thick = py => (py < 330 ? .5 : py < 660 ? .5 - (py - 330) / 330 * .32 : .18) * amount;
  ctx.save();
  for (let py = Math.max(200, Math.floor(y / 8) * 8); py < y + h; py += 8) {
    // across the valley a band is one long strip, soft over its first few rows
    const west = Math.max(x, 0), east = Math.min(x + w, 1184);
    if (east > west) { ctx.globalAlpha = thick(py) * Math.min(1, (py - 198) / 40); box(ctx, west, py, east - west, 8, color); }
    // against the hill it's squares, each as thick as it is deep under the top of the fog there
    for (let px = Math.max(1184, Math.floor(x / 8) * 8); px < Math.min(x + w, fieldW); px += 8) {
      const depth = py - fogTop(px) + 8;
      if (depth <= 0) continue;
      ctx.globalAlpha = thick(py) * Math.min(1, depth / 40); box(ctx, px, py, 8, 8, color);
    }
  }
  // wisps drifting slowly along the top
  ctx.globalAlpha = .36 * amount;
  for (let i = 0; i < 7; i++) {
    const length = 90 + Math.round(pick(i, 1) * 120), px = Math.round(wrap(pick(i, 2) * 1500 - time * .004, 1500)) - 160, py = 190 + Math.round(pick(i, 3) * 3) * 4;
    if (px + length < x || px >= Math.min(x + w, 1184) || py < y || py >= y + h) continue;
    const end = Math.min(px + length, 1184);
    box(ctx, px, py, end - px, 4, color); if (end - px > 44) box(ctx, px + 20, py - 4, end - px - 44, 4, color);
  }
  ctx.restore();
}

// The cloud that comes over with rain and snow: long flat layers across the whole sky, heaped
// the way the fair weather clouds are, drifting slowly west. width is how wide the sky is.
export function cloudDeck(ctx, width, time = 0, amount = 1, color = '#7f8b97') {
  const light = shade(color, .16), span = width + 400;
  ctx.save(); ctx.globalAlpha = amount;
  for (let i = 0; i < 16; i++) {
    const length = 180 + Math.round(pick(i, 1) * 260), top = 4 + Math.round(pick(i, 2) * 40) * 4;
    const px = Math.round(wrap(pick(i, 3) * span - time * (.003 + pick(i, 4) * .003), span)) - 300;
    box(ctx, px, top, length, 8, i % 2 ? color : light); box(ctx, px + 24, top - 4, length - 60, 4, i % 2 ? color : light);
    box(ctx, px + 50, top - 8, Math.round(length * .4), 4, i % 2 ? color : light); box(ctx, px + Math.round(length * .4), top + 8, Math.round(length * .45), 4, i % 2 ? color : light);
  }
  ctx.restore();
}

// Rain on the river: each drop leaves a ring that opens out and is gone. They're drawn onto the
// water before anyone on it, clear of the bridge, a new place for each ring every time round.
export function rainRings(ctx, time = 0, amount = 1) {
  for (let i = 0; i < Math.round(110 * amount); i++) {
    const turn = time / 620 + pick(i, 1) * 9, round = Math.floor(turn), age = turn - round;
    const px = Math.round(pick(i + round * 131, 2) * fieldW);
    if (px > 808 && px < 990) continue;
    const top = riverTop(px) + 6, py = Math.round(top + pick(i + round * 131, 3) * (riverBottom(px) - 6 - top));
    if (age < .34) box(ctx, px, py, 2, 1, '#d6ece6');
    else if (age < .68) { box(ctx, px - 2, py, 2, 1, '#b1d0bd'); box(ctx, px + 2, py, 2, 1, '#b1d0bd'); }
    else { box(ctx, px - 4, py, 2, 1, '#75aaa3'); box(ctx, px + 4, py, 2, 1, '#75aaa3'); }
  }
}

// Fog seen from up on the roof or out of a window: flat bands again, thickest along the top of
// the bank at `top` and thinning toward the bottom of the view, from `far` down to `near`.
export function mist(ctx, x, y, w, h, top = y, far = .5, near = .15, amount = 1, color = '#dadfde') {
  ctx.save();
  for (let py = Math.max(y, top); py < y + h; py += 4) {
    const k = (py - top) / Math.max(1, y + h - top);
    ctx.globalAlpha = (far + (near - far) * k) * Math.min(1, (py - top + 4) / 16) * amount;
    box(ctx, x, py, w, Math.min(4, y + h - py), color);
  }
  ctx.restore();
}
