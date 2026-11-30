import { box } from './people.js';

// Bigfoot on the town grid, about a head taller than Taylor. He's built pixel by pixel instead of
// from blocks: a body shaped row by row and shaded from the sun at the upper left, limbs drawn as
// tapered segments with a lit edge, a shadow edge and shaggy fur at the outline, and faces drawn
// by hand. Everything faces right and mirrors for left. Each frame is worked out once and kept.

// fur from highlight to deep shadow, then the bare skin of the face, hands and feet
const sasquatchColors = {
  H: '#7d5534', L: '#5e3f26', M: '#45301f', D: '#302117', K: '#1d140e',
  s: '#54402f', S: '#2c2019', E: '#0b0706', e: '#d9b77a',
};
// the far arm and leg are in the body's shadow, a step darker all over
const far = { H: 'L', L: 'M', M: 'D', D: 'K', K: 'K', s: 'S', S: 'K', E: 'E', e: 'e' };

const hash = (x, y) => {
  let h = Math.imul(x + 1013, 374761393) ^ Math.imul(y + 2029, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// The body from the trapezius behind the head to the crotch, as the span of each row.
const bodyRows = {
  '-54': [-1, 3], '-53': [-4, 5], '-52': [-6, 6], '-51': [-8, 7], '-50': [-9, 8], '-49': [-9, 9],
  '-48': [-10, 10], '-47': [-10, 11], '-46': [-11, 11], '-45': [-11, 11], '-44': [-11, 11], '-43': [-11, 11], '-42': [-11, 11],
  '-41': [-11, 11], '-40': [-11, 11], '-39': [-11, 11], '-38': [-11, 10], '-37': [-11, 10], '-36': [-10, 10], '-35': [-10, 10],
  '-34': [-10, 10], '-33': [-10, 9], '-32': [-10, 9], '-31': [-10, 9], '-30': [-11, 9], '-29': [-11, 8], '-28': [-11, 8],
  '-27': [-11, 8], '-26': [-11, 7], '-25': [-10, 7], '-24': [-9, 5], '-23': [-7, 3],
};
const inBody = (x, y) => { const row = bodyRows[y]; return !!row && x >= row[0] && x <= row[1]; };

function body(put, bob) {
  for (const [key, [x0, x1]] of Object.entries(bodyRows)) {
    const y = Number(key);
    for (let x = x0; x <= x1; x++) {
      let up = 0; while (inBody(x, y - up - 1)) up++;
      let down = 0; while (inBody(x, y + down + 1)) down++;
      const back = x - x0, front = x1 - x;
      let c = 'M';
      // fur hangs in strands, so the texture runs down in streaks
      const strand = hash(x, Math.floor((y + (x & 3)) / 4));
      if (back === 0 && y < -38 || up === 0 && x < 3) c = 'H';
      else if (back <= 1 || up <= 1) c = 'L';
      else if (x < -5 && y < -43) c = strand > .45 ? 'L' : 'M';
      else if (front <= 1 || down <= 1) c = 'D';
      if (c === 'M' && strand > .88) c = 'L'; else if (c === 'M' && strand < .08) c = 'D';
      put(x, y + bob, c);
    }
    // shaggy fur along the back
    if (hash(-40, y) > .55 && y > -52 && y < -24) put(x0 - 1, y + bob, y < -40 ? 'L' : 'M');
  }
  // the chest turns away from the sun, the rump rounds off behind and the thighs crease under it
  for (let y = -46; y <= -37; y++) put(9, y + bob, 'D');
  for (let x = -9; x <= -5; x++) put(x, -24 + bob, 'K');
  put(-10, -25 + bob, 'D'); put(-11, -29 + bob, 'L'); put(-11, -28 + bob, 'L');
}

// A tapered segment from joint to joint, shaded across its width toward the light, with a ragged
// edge for fur. skin draws the bare hands and feet instead.
function segment(put, [ax, ay, ra], [bx, by, rb], skin = false, shag = true, bias = 0) {
  const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
  for (let y = Math.floor(Math.min(ay - ra, by - rb)) - 1; y <= Math.ceil(Math.max(ay + ra, by + rb)) + 1; y++) {
    for (let x = Math.floor(Math.min(ax - ra, bx - rb)) - 1; x <= Math.ceil(Math.max(ax + ra, bx + rb)) + 1; x++) {
      const px = x + .5, py = y + .5, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
      const ox = px - (ax + dx * t), oy = py - (ay + dy * t), r = ra + (rb - ra) * t, d = Math.hypot(ox, oy);
      if (d > r + (shag && hash(x * 7, y) > .8 ? .8 : 0)) continue;
      const lit = (ox * -.6 + oy * -.8) / Math.max(r, 1) + bias;
      let c = lit > .5 ? 'L' : lit < -.4 ? 'D' : 'M';
      if (!skin && c === 'M' && hash(x, Math.floor(y / 4)) > .86) c = 'L';
      if (!skin && c === 'L' && lit > .85) c = 'H';
      if (skin) c = c === 'L' ? 's' : c === 'D' ? 'K' : 'S';
      put(x, y, c);
    }
  }
}

// One arm from the shoulder: upper arm, forearm and a big bare hand that reaches the knee.
const arms = {
  back: [[2, -46, 3.6], [-2, -35, 3], [-5, -24, 2.5], [-7, -17, 2]],
  down: [[2, -46, 3.6], [2, -35, 3], [3, -24, 2.5], [3, -17, 2]],
  fwd: [[2, -46, 3.6], [6, -35, 3], [10, -25, 2.5], [13, -19, 2]],
};
// The near arm catches more of the sun than the body behind it, so it stands out in front.
function arm(put, pose, bob, bias = 0) {
  const [s, e, w, f] = arms[pose].map(([x, y, r]) => [x, y + bob, r]);
  segment(put, s, e, false, true, bias); segment(put, e, w, false, true, bias); segment(put, w, f, true, false, bias);
}

// One leg from the hip: thigh, shin and a long flat foot, the heel down at the front of the step
// and up at the back of it.
const legs = {
  fwd: [[1, -25, 4.6], [5, -13, 3.6], [8, -4, 2.6], [6, -2], [15, -3]],
  back: [[-1, -25, 4.6], [-4, -13, 3.6], [-8, -5, 2.6], [-10, -5], [-2, -2]],
  support: [[0, -25, 4.6], [1, -13, 3.6], [0, -4, 2.6], [-3, -2], [8, -2]],
  lift: [[0, -25, 4.6], [5, -15, 3.6], [1, -7, 2.6], [-2, -6], [6, -5]],
};
function leg(put, pose, bob) {
  const [h, k, a, heel, toe] = legs[pose];
  segment(put, [h[0], h[1] + bob, h[2]], k); segment(put, k, a);
  segment(put, [heel[0], heel[1], 1.7], [toe[0], toe[1], 1.5], true, false);
}

// The heads, drawn by hand, tall and narrow with the crown coming to a point at the back the way
// he looks in the old film. Side on: a sloping forehead, a heavy brow over a deep set eye, a flat
// nose and a long jaw. To the camera: the same peak, both eyes under the brow with a glint in them.
const sideHead = [
  '....HL........',
  '...HLLM.......',
  '...HLLMM......',
  '..HLLMMMM.....',
  '..HLMLMMMD....',
  '.HLLMMMMMDD...',
  '.LLMLMMMLLLL..',
  '.LMLMMMDDDDDK.',
  '.LMMMMMDSKEKs.',
  '.MLMMMMDSssssS',
  '.MMMMMMDSssssS',
  '.MMLMMMDSsssSK',
  '..MMMMMDDSsssS',
  '..MMMMMDDSKKK.',
  '..MMMMDDDSssS.',
  '...MMMDDSSD...',
  '...MMDDDDD....',
  '....DDDDD.....',
];
const frontHead = [
  '.....H.....',
  '....HLL....',
  '....HLLM...',
  '...HLLMMD..',
  '...HLMMMD..',
  '..HLLMMMMD.',
  '..LLMLMMMD.',
  '.LLMMMMMMDD',
  'LDDDDDDDDDD',
  'LDKKSsSKKDD',
  'LDeESsSeEDD',
  'MDSssSssSDD',
  'MDSsSSSsSDD',
  'MDSsKSKsSDD',
  'MDDSsssSDDD',
  'MDDSKKKSDDD',
  '.MDDSssSDD.',
  '..MDDDDDDD.',
];
function head(put, rows, x0, bob) {
  rows.forEach((row, i) => [...row].forEach((c, j) => { if (c !== '.') put(x0 + j, -63 + i + bob, c); }));
}

// frame: near leg, far leg, near arm, far arm, and the bob on the passing steps
const steps = [['fwd', 'back', 'back', 'fwd', 0], ['support', 'lift', 'down', 'down', -1], ['back', 'fwd', 'fwd', 'back', 0], ['lift', 'support', 'down', 'down', -1]];
const cache = new Map();
function bigfootPixels(frame = 0, look = false) {
  const key = `${frame % 4}${look ? 'l' : ''}`;
  if (cache.has(key)) return cache.get(key);
  const grid = new Map(), [nearLeg, farLeg, nearArm, farArm, bob] = steps[look ? 0 : frame % 4];
  const put = (x, y, c) => grid.set(`${x},${y}`, [x, y, c]);
  const shaded = (x, y, c) => put(x - 1, y, far[c]);
  arm(shaded, farArm, bob); leg(shaded, farLeg, bob);
  body(put, bob);
  leg(put, nearLeg, bob);
  if (look) head(put, frontHead, 1, bob); else head(put, sideHead, 0, bob);
  // the near arm goes over everything and throws a shadow down and to the right of it
  const near = new Set();
  arm((x, y, c) => { near.add(`${x},${y}`); put(x, y, c); }, nearArm, bob, .35);
  for (const k of near) {
    const [x, y] = k.split(',').map(Number);
    for (const n of [`${x + 1},${y}`, `${x},${y + 1}`]) if (!near.has(n) && grid.has(n)) { const [nx, ny, c] = grid.get(n); grid.set(n, [nx, ny, far[c]]); }
  }
  // runs of one color along each row, so drawing is a handful of rectangles
  const rows = new Map();
  for (const [x, y, c] of grid.values()) (rows.get(y) || rows.set(y, []).get(y)).push([x, c]);
  const runs = [];
  for (const [y, cells] of rows) {
    cells.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < cells.length;) {
      let j = i; while (j + 1 < cells.length && cells[j + 1][0] === cells[j][0] + 1 && cells[j + 1][1] === cells[i][1]) j++;
      runs.push([cells[i][0], y, cells[j][0] - cells[i][0] + 1, sasquatchColors[cells[i][1]]]); i = j + 1;
    }
  }
  cache.set(key, runs);
  return runs;
}

// Walking upright facing right with his feet on y. look stops mid stride with his head turned to
// the camera, the way he looks back in the old film.
export function bigfoot(ctx, x, y, f = 1, frame = 0, look = false) {
  for (const [vx, vy, w, color] of bigfootPixels(frame, look)) box(ctx, f > 0 ? x + vx : x - vx - w + 1, y + vy, w, 1, color);
}
