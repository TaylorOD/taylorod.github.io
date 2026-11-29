import { box } from './people.js';

// Town wildlife on the same native grid as the people and Scout. Everything faces right and
// mirrors for left. No rotated drawings and no shadow bars, every pose is authored.
const sq = { fur: '#b5703f', light: '#d39a5c', dark: '#8a4f2a', belly: '#ecd2a6', tail: '#c27b44', tailTip: '#e0a768', eye: '#1d1a1c', nut: '#7a5230' };

function mirrored(ctx, x, y, f) { return (vx, vy, w, h, color) => box(ctx, f > 0 ? x + vx : x - vx - w, y + vy, w, h, color); }

// ---------- squirrel ----------
// Sitting up on the haunches with the big tail curled up the back. Frame 1 nibbles the nut.
export function squirrelSit(ctx, x, y, f = 1, frame = 0, alert = false) {
  const r = mirrored(ctx, x, y, f), nib = frame % 2;
  r(-8, -12, 4, 10, sq.tail); r(-9, -14, 4, 4, sq.tail); r(-7, -15, 3, 2, sq.tailTip); r(-6, -6, 2, 5, sq.dark);   // tail up the back
  r(-4, -7, 7, 7, sq.fur); r(-3, -8, 5, 1, sq.light); r(0, -6, 3, 5, sq.belly);                               // body
  r(-3, -1, 4, 1, sq.dark); r(1, -1, 3, 1, sq.dark);                                                            // feet
  r(-1, alert ? -13 : -12, 6, 5, sq.fur); r(0, alert ? -14 : -13, 2, 2, sq.fur); r(3, alert ? -11 : -10, 1, 1, sq.eye);   // head and ear
  r(5, alert ? -10 : -9, 1, 1, sq.dark);
  if (!alert) { r(3, -6 - nib, 3, 2, sq.nut); r(2, -6 - nib, 1, 2, sq.light); }                                // paws up holding a nut
  else r(2, -6, 2, 2, sq.light);
}

// Bounding run: stretched out, then gathered, the tail streaming behind.
export function squirrelRun(ctx, x, y, f = 1, frame = 0) {
  const r = mirrored(ctx, x, y, f), k = frame % 4, stretch = k === 1 || k === 2;
  if (stretch) {
    r(-12, -9, 4, 4, sq.tail); r(-14, -12, 4, 4, sq.tail); r(-14, -14, 3, 2, sq.tailTip);
    r(-8, -7, 11, 5, sq.fur); r(-7, -8, 9, 1, sq.light); r(-6, -3, 8, 1, sq.belly);
    r(-9, -3, 3, 2, sq.dark); r(3, -3, 3, 2, sq.dark);                                       // legs reaching out
    r(2, -9, 5, 4, sq.fur); r(3, -10, 2, 1, sq.fur); r(5, -8, 1, 1, sq.eye); r(7, -7, 1, 1, sq.dark);
  } else {
    r(-10, -10, 4, 5, sq.tail); r(-11, -12, 3, 3, sq.tail); r(-10, -13, 2, 1, sq.tailTip);
    r(-6, -8, 8, 6, sq.fur); r(-5, -9, 6, 1, sq.light); r(-3, -3, 4, 1, sq.belly);
    r(-5, -2, 3, 2, sq.dark); r(-1, -2, 3, 2, sq.dark);                                      // legs gathered under
    r(1, -11, 5, 4, sq.fur); r(2, -12, 2, 1, sq.fur); r(4, -10, 1, 1, sq.eye); r(6, -9, 1, 1, sq.dark);
  }
}

// On the trunk going up: body upright against the bark, claws gripping, tail hanging below.
// The trunk is to the right of the squirrel's x, so the near side shows.
export function squirrelClimbUp(ctx, x, y, frame = 0) {
  const k = frame % 2;
  const r = (vx, vy, w, h, color) => box(ctx, x + vx, y + vy, w, h, color);
  r(-2, 0, 3, 6, sq.tail); r(-3, 4, 3, 4, sq.tail); r(-3, 7, 2, 2, sq.tailTip);        // tail hanging down the trunk
  r(-2, -9, 5, 9, sq.fur); r(-2, -9, 1, 9, sq.light); r(2, -7, 1, 5, sq.belly);
  r(3, -8 + k, 2, 2, sq.dark); r(3, -2 - k, 2, 2, sq.dark);                            // claws on the bark
  r(-1, -14, 4, 5, sq.fur); r(-2, -14, 1, 2, sq.fur); r(2, -12, 1, 1, sq.eye); r(1, -15, 2, 1, sq.dark);
}

// Coming down head first, tail up over the back.
export function squirrelClimbDown(ctx, x, y, frame = 0) {
  const k = frame % 2;
  const r = (vx, vy, w, h, color) => box(ctx, x + vx, y + vy, w, h, color);
  r(-3, -16, 3, 6, sq.tail); r(-3, -18, 2, 3, sq.tailTip);
  r(-2, -10, 5, 9, sq.fur); r(-2, -10, 1, 9, sq.light); r(2, -8, 1, 5, sq.belly);
  r(3, -9 + k, 2, 2, sq.dark); r(3, -3 - k, 2, 2, sq.dark);
  r(-1, -1, 4, 5, sq.fur); r(2, 1, 1, 1, sq.eye); r(1, 4, 2, 1, sq.dark);
}

// Perched up the trunk, side on, chattering down at Scout with the tail flicking.
export function squirrelPerch(ctx, x, y, f = -1, frame = 0) {
  const r = mirrored(ctx, x, y, f), flick = [0, 1, 0, 2][frame % 4];
  r(-7, -11 - flick, 3, 8, sq.tail); r(-8, -13 - flick, 3, 3, sq.tail); r(-7, -14 - flick, 2, 2, sq.tailTip);
  r(-4, -7, 7, 7, sq.fur); r(-3, -8, 5, 1, sq.light); r(0, -6, 3, 4, sq.belly);
  r(-4, -1, 8, 1, sq.dark);
  r(0, -11, 6, 5, sq.fur); r(1, -12, 2, 1, sq.fur); r(4, -10, 1, 1, sq.eye); r(6, -8 + (frame % 2), 1, 1, sq.dark);
  r(3, -5, 2, 2, sq.light);
}

// ---------- elk ----------
const c = { body: '#a9814f', light: '#c49a62', dark: '#7d5a36', mane: '#5e3f28', rump: '#e2cda2', leg: '#5a3e28', hoof: '#2e2420', antler: '#e3d6b4', antlerDark: '#b9a982', eye: '#1d1a1c', nose: '#2e2420' };

// One antler: a beam sweeping up and back from the skull with tines pointing forward.
function antler(r, x, y, color, tines = 4, low = false) {
  // head up the beam sweeps up and back; head down it lies back along the neck
  const beam = low ? [[0, 0], [-2, -2], [-4, -3], [-7, -4], [-10, -5], [-13, -5]] : [[0, 0], [-1, -3], [-3, -5], [-5, -8], [-7, -10], [-9, -13], [-10, -16]];
  beam.forEach(([dx, dy]) => r(x + dx, y + dy, 2, 3, color));
  r(x + 1, y - 2, 4, 1, color); r(x + 4, y - 3, 1, 1, color);                          // brow tine
  for (let i = 1; i < tines; i++) { const [dx, dy] = beam[i * 2 - 1 + (i > 1 ? 1 : 0)] || beam.at(-1); r(x + dx + 1, y + dy - 1, 3, 1, color); r(x + dx + 4, y + dy - 2, 1, 1, color); }
}

// Two legs per pair: the upper leg hangs from the body, the lower leg swings by dx.
function leg(r, x, top, dx, lift, color) {
  r(x, top, 3, 6, color);
  const steps = Math.abs(dx);
  for (let i = 0; i < 7; i++) r(x + Math.round(dx * i / 6), top + 6 + i - lift, 2, 1, color);
  r(x + dx - (dx < 0 ? 1 : 0), top + 13 - lift, 3, 1, c.hoof);
  return steps;
}

// A bull with antlers or a cow without. Poses: graze (head down), alert (head up), walk, run.
export function elk(ctx, x, y, f = 1, pose = 'graze', frame = 0, bull = true) {
  const r = mirrored(ctx, x, y, f), k = frame % 4;
  const run = pose === 'run', by = run ? -[0, 2, 3, 1][k] : 0;
  // fore and hind legs: stretched out, then gathered under, for the gallop
  const gait = run ? [[4, -4, 3, -3], [1, -1, 1, -1], [-3, 3, -2, 2], [0, 0, 0, 0]][k]
    : pose === 'walk' ? [[2, 0, -1, 1], [1, 1, 0, 0], [0, 2, 1, -1], [1, 1, 0, 0]][k] : [0, 0, 0, 0];
  const lift = run && k === 2 ? 2 : 0;
  leg(r, 9, -13 + by, gait[0], lift, c.dark); leg(r, -13, -13 + by, gait[2], lift, c.dark);   // far legs, darker
  leg(r, 12, -13 + by, gait[1], lift, c.leg); leg(r, -10, -13 + by, gait[3], lift, c.leg);
  // body, light rump patch, dark belly line
  r(-16, -24 + by, 32, 11, c.body); r(-14, -25 + by, 26, 1, c.light); r(-14, -14 + by, 28, 1, c.dark);
  r(-17, -23 + by, 6, 9, c.rump); r(-18, -22 + by, 2, 3, c.dark);
  if (pose === 'graze') {
    // the neck slopes down from the shoulder to the grass and the head is down, chewing
    const chew = k % 2;
    for (let i = 0; i < 6; i++) r(11 + i * 2, -24 + by + i * 3, 6, 6, c.mane);
    r(21, -8 + chew, 6, 5, c.body); r(26, -5 + chew, 2, 3, c.nose); r(22, -7 + chew, 1, 1, c.eye); r(20, -10 + chew, 2, 3, c.dark);
    if (bull) { antler(r, 20, -11 + chew, c.antlerDark, 3, true); antler(r, 22, -10 + chew, c.antler, 3, true); }
    return;
  }
  // neck up, head forward. Alert stands taller with the ears forward, running stretches out.
  const reach = run ? 3 : 0, tall = pose === 'alert' ? -2 : 0, hy = -36 + by + tall;
  r(10 + reach, hy + 4, 7, 12, c.mane); r(12 + reach, hy, 8, 6, c.body);
  r(18 + reach, hy + 1, 5, 4, c.body); r(22 + reach, hy + 2, 2, 2, c.nose); r(17 + reach, hy + 1, 1, 1, c.eye);
  r(11 + reach, hy - 3, 2, 3, c.dark); r(13 + reach, hy - 2, 1, 2, c.dark);
  if (bull) { antler(r, 13 + reach, hy - 1, c.antlerDark); antler(r, 15 + reach, hy - 1, c.antler); }
}
// ---------- black bear ----------
const bear = { fur: '#3a2a22', light: '#55402f', dark: '#22170f', muzzle: '#a47b58', nose: '#141010', eye: '#0e0c0a', fish: '#c9d6d8', fishDark: '#7d9296', water: '#106363', ripple: '#3f8c88', foam: '#d6ece6' };

// Walking side on: heavy legs, a round body with a light line along the back, a small shoulder hump.
export function bearWalk(ctx, x, y, f = 1, frame = 0) {
  const r = mirrored(ctx, x, y, f), s = [0, 1, 0, -1][frame % 4];
  for (const [lx, o, far] of [[-13, s, 1], [-8, -s, 0], [6, -s, 1], [11, s, 0]]) { r(lx, -8, 4, 8 + Math.min(0, o), far ? bear.dark : bear.fur); r(lx - (f > 0 ? 0 : 0), -1 + Math.min(0, o), 5, 1, bear.dark); }
  bearBody(r);
}
function bearBody(r) {
  r(-15, -17, 4, 8, bear.fur); r(-12, -19, 24, 12, bear.fur); r(3, -21, 8, 2, bear.fur);
  r(-11, -20, 20, 1, bear.light); r(-14, -16, 1, 5, bear.light); r(-11, -8, 21, 1, bear.dark);
  r(-17, -15, 2, 2, bear.fur);                                                     // stubby tail
  r(12, -19, 8, 8, bear.fur); r(12, -21, 2, 2, bear.fur); r(16, -21, 2, 2, bear.fur); r(13, -20, 1, 1, bear.dark);
  r(19, -16, 4, 3, bear.muzzle); r(22, -16, 1, 1, bear.nose); r(17, -17, 1, 1, bear.eye);
}

// Walking toward the camera, down the bank into the water.
export function bearFront(ctx, x, y, frame = 0) {
  const r = (vx, vy, w, h, color) => box(ctx, x + vx, y + vy, w, h, color), s = [0, 1, 0, -1][frame % 4];
  r(-9, -15, 18, 10, bear.fur); r(-8, -16, 16, 1, bear.light);
  r(-7, -7, 5, 7 + s, bear.fur); r(2, -7, 5, 7 - s, bear.fur); r(-7, -1 + s, 5, 1, bear.dark); r(2, -1 - s, 5, 1, bear.dark);
  r(-6, -23, 12, 9, bear.fur); r(-7, -25, 3, 3, bear.fur); r(4, -25, 3, 3, bear.fur); r(-6, -24, 1, 1, bear.dark); r(5, -24, 1, 1, bear.dark);
  r(-2, -18, 4, 3, bear.muzzle); r(-1, -18, 2, 1, bear.nose); r(-4, -20, 1, 1, bear.eye); r(3, -20, 1, 1, bear.eye);
}

// Walking away up the bank: rump, stubby tail, the head beyond the shoulders.
export function bearBack(ctx, x, y, frame = 0) {
  const r = (vx, vy, w, h, color) => box(ctx, x + vx, y + vy, w, h, color), s = [0, 1, 0, -1][frame % 4];
  r(-6, -22, 12, 7, bear.dark); r(-7, -24, 3, 3, bear.fur); r(4, -24, 3, 3, bear.fur);
  r(-9, -16, 18, 11, bear.fur); r(-8, -17, 16, 1, bear.light);
  r(-7, -7, 5, 7 + s, bear.fur); r(2, -7, 5, 7 - s, bear.fur); r(-7, -1 + s, 5, 1, bear.dark); r(2, -1 - s, 5, 1, bear.dark);
  r(-1, -13, 2, 2, bear.light);
}

// Standing in the river up to the belly. Mode: 'stand', 'raise' (paw up), 'slam' (paw in with a
// splash) or 'fish' (head up with a fish in the mouth). The water band hides the legs.
export function bearWade(ctx, x, y, f = 1, mode = 'stand', frame = 0) {
  const r = mirrored(ctx, x, y, f);
  bearBody(r);
  if (mode === 'raise') { r(11, -26, 4, 9, bear.fur); r(11, -27, 5, 2, bear.dark); }
  if (mode === 'fish') {
    r(17, -15, 9, 3, bear.fish); r(17, -15, 9, 1, '#e8f0f0'); r(26, -17, 2, 2, bear.fishDark); r(26, -13, 2, 2, bear.fishDark); r(16, -14, 1, 1, bear.fishDark);
    if (frame % 2) r(27, -16, 1, 2, bear.fishDark);
  }
  // the river covers everything below the belly, with rings of ripples round the bear
  r(-20, -6, 44, 6, bear.water);
  const k = frame % 4;
  r(-19 - k, -6, 5, 1, bear.ripple); r(16 + k, -6, 6, 1, bear.ripple); r(-16 - k, -3, 4, 1, bear.ripple); r(18 + k, -3, 4, 1, bear.ripple);
  if (mode === 'slam') {
    r(11, -9, 5, 4, bear.fur);
    for (const [dx, dy] of [[9, -12], [14, -15], [19, -12], [12, -18], [17, -19], [21, -9]]) r(dx, dy, 1, 1, bear.foam);
    r(9, -7, 12, 1, bear.foam);
  }
}
