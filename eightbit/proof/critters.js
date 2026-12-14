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
  // the barrel, with withers over the shoulder, a chest that hangs lower than the tucked flank,
  // and a thigh and a forearm over the tops of the near legs
  r(-15, -24 + by, 30, 10, c.body); r(-16, -23 + by, 1, 8, c.body); r(15, -23 + by, 1, 9, c.body);
  r(3, -26 + by, 12, 2, c.body); r(5, -27 + by, 8, 1, c.body);
  r(2, -14 + by, 14, 2, c.body); r(-13, -14 + by, 7, 3, c.body); r(10, -12 + by, 6, 2, c.body);
  // light along the back, shade under the belly and behind the shoulder
  r(-13, -25 + by, 16, 1, c.light); r(5, -28 + by, 8, 1, c.light);
  r(-6, -14 + by, 8, 1, c.dark); r(2, -12 + by, 8, 1, c.dark); r(-12, -11 + by, 5, 1, c.dark);
  // the dark mane comes down over the shoulder to the chest
  r(11, -25 + by, 5, 11, c.mane); r(9, -22 + by, 2, 6, c.mane);
  // pale rump patch and a stub of tail
  r(-16, -23 + by, 5, 8, c.rump); r(-17, -22 + by, 1, 6, c.rump); r(-18, -22 + by, 1, 3, c.dark);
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
const bear = { fur: '#2f2724', light: '#4c3f39', dark: '#1b1513', muzzle: '#a47b58', muzzleLight: '#c29a74', muzzleDark: '#7d5a3f', shadow: '#120e0d', nose: '#141010', eye: '#0e0c0a', claw: '#cdbfa6', fish: '#c9d6d8', fishLight: '#e8f0f0', fishDark: '#7d9296', water: '#106363', shade: '#0b4f4f', ripple: '#3f8c88', foam: '#d6ece6' };

// A rounded shape a column at a time: tops[i] is the top of the column at x0 + i, and bottom is
// where every column ends, or a list with one end for each.
function columns(r, x0, tops, bottom, color) { tops.forEach((top, i) => { const end = Array.isArray(bottom) ? bottom[i] : bottom; if (end > top) r(x0 + i, top, 1, end - top, color); }); }
// the same a row at a time: sides[i] is [left, right] of the row at y0 + i
function rows(r, y0, sides, color) { sides.forEach(([left, right], i) => r(left, y0 + i, right - left, 1, color)); }
// rows written as runs: [count, left, right] is that many rows with the same sides
const runs = list => list.flatMap(([count, left, right]) => Array.from({ length: count }, () => [left, right]));

// Side on, facing right with the feet on y. A black bear's shape: the rump the highest point and
// round behind, the back running down a little to the shoulders, a deep chest, and the head
// carried low on a thick neck. `drop` lowers the head toward the water.
const sideTop = [-24, -27, -29, -30, -31, -31, -32, -32, -32, -32, -32, -32, -32, -32, -32, -32, -31, -31, -31, -31, -31, -31, -31, -31, -31, -30, -30, -30, -30, -30, -30, -30, -30, -30, -29, -29, -29, -29, -29, -29, -28, -28, -28];
const sideBottom = [-18, -15, -13, -12, -12, -12, -12, -12, -12, -12, -12, -11, -11, -11, -11, -11, -11, -10, -10, -10, -10, -10, -10, -10, -10, -10, -10, -10, -11, -11, -11, -11, -12, -12, -12, -12, -12, -12, -12, -12, -13, -14, -15];
function bearSide(r, drop = 0) {
  columns(r, -27, sideTop, sideBottom, bear.fur);
  r(-29, -24, 2, 3, bear.fur);                                                       // stubby tail
  // light along the top of the back, the rump rounding into shade behind, shade under the belly
  columns(r, -23, sideTop.slice(4, 40), sideTop.slice(4, 40).map(top => top + 1), bear.light);
  r(-19, -30, 9, 1, bear.light); r(-26, -24, 1, 7, bear.dark); r(-25, -18, 1, 4, bear.dark);
  r(-15, -12, 19, 1, bear.dark); r(-9, -11, 12, 1, bear.dark);
  r(-12, -26, 1, 3, bear.dark); r(-11, -23, 1, 4, bear.dark); r(-10, -19, 1, 4, bear.dark);   // the curve of the haunch
  r(6, -25, 1, 2, bear.dark); r(5, -23, 1, 5, bear.dark); r(6, -18, 1, 3, bear.dark);         // behind the shoulder
  // the neck, thick from the shoulders to the back of the skull
  r(11, -28 + Math.round(drop / 2), 6, 15, bear.fur); r(12, -29 + Math.round(drop / 2), 4, 1, bear.light);
  bearHead(r, 14, -28 + drop);
}
// The head side on, with its top left corner at x, y: a round skull, round ears set well apart,
// a straight profile running down to a long tan muzzle, a black nose and a small dark eye.
function bearHead(r, x, y) {
  r(x + 7, y - 2, 4, 3, bear.dark); r(x + 8, y - 3, 2, 1, bear.dark);                // the far ear
  rows(r, y, [[x + 2, x + 11], [x + 1, x + 13], [x, x + 14], [x, x + 14], [x, x + 14], [x, x + 14], [x, x + 14], [x, x + 14], [x, x + 14], [x, x + 13], [x + 1, x + 13], [x + 2, x + 12], [x + 3, x + 11]], bear.fur);
  r(x + 2, y, 9, 1, bear.light); r(x + 1, y + 1, 2, 1, bear.light);
  r(x + 1, y - 3, 5, 4, bear.fur); r(x + 2, y - 4, 3, 1, bear.fur); r(x + 2, y - 4, 2, 1, bear.light); r(x + 2, y - 2, 3, 2, bear.dark);   // the near ear
  // the muzzle: lit on top, the nose at its end, the mouth and the chin under it
  r(x + 13, y + 3, 2, 2, bear.fur); r(x + 12, y + 5, 9, 6, bear.muzzle); r(x + 13, y + 4, 6, 1, bear.muzzle);
  r(x + 14, y + 4, 5, 1, bear.muzzleLight); r(x + 13, y + 5, 5, 1, bear.muzzleLight);
  r(x + 18, y + 4, 3, 3, bear.nose); r(x + 13, y + 9, 7, 1, bear.dark); r(x + 13, y + 10, 6, 1, bear.muzzleDark); r(x + 12, y + 11, 5, 1, bear.fur);
  r(x + 9, y + 4, 2, 2, bear.eye); r(x + 9, y + 3, 3, 1, bear.light);
}
// One leg side on, its paw flat on the ground at `lift` above y: `far` legs are in shade. The
// hind legs have a thigh, the front ones come straight down from the shoulder.
function bearLeg(r, x, lift, far, hind) {
  const fur = far ? bear.dark : bear.fur, foot = lift;
  if (hind && !far) r(x - 2, -18, 10, 8, fur);
  r(x, -13, 6, 12 + foot, fur); r(x - (hind ? 1 : 0), -3 + foot, 8, 3, fur);
  r(x - (hind ? 1 : 0), -1 + foot, 8, 1, bear.dark);
  if (!far) { r(x + 7, -2 + foot, 1, 1, bear.claw); r(x + 5, -1 + foot, 1, 1, bear.claw); r(x, -12, 1, 9 + foot, bear.light); }
}

// Walking side on: four heavy legs stepping in pairs, each swinging forward as it lifts.
export function bearWalk(ctx, x, y, f = 1, frame = 0) {
  const r = mirrored(ctx, x, y, f), k = frame % 4, a = [0, -2, 0, 0][k], b = [0, 0, 0, -2][k], swing = [-1, 1, 1, -1][k];
  bearLeg(r, -19 - swing, b, true, true); bearLeg(r, 8 + swing, a, true, false);
  bearLeg(r, -22 + swing, a, false, true); bearLeg(r, 3 - swing, b, false, false);
  bearSide(r);
}

// Walking toward the camera, down the bank into the water: the round head low between the
// shoulders, the body broad behind it, the front legs stepping.
export function bearFront(ctx, x, y, frame = 0) {
  const r = (vx, vy, w, h, color) => box(ctx, x + vx, y + vy, w, h, color), s = [0, 2, 0, -2][frame % 4];
  // the rump and back beyond the shoulders, then the shoulders
  rows(r, -31, [[-9, 9], [-12, 12], [-13, 13], [-14, 14]], bear.dark);
  rows(r, -27, [[-14, 14], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-14, 14], [-14, 14], [-13, 13], [-12, 12], [-11, 11], [-10, 10]], bear.fur);
  r(-12, -27, 24, 1, bear.light); r(-15, -25, 1, 8, bear.dark); r(14, -25, 1, 8, bear.dark);
  // front legs, the one stepping drawn shorter, paws and claws
  for (const [lx, o] of [[-13, s], [5, -s]]) {
    const lift = Math.min(0, -Math.abs(o) * (o > 0 ? 1 : 0));
    r(lx, -13, 8, 13 + lift, bear.fur); r(lx - 1, -3 + lift, 10, 3, bear.fur); r(lx - 1, -1 + lift, 10, 1, bear.dark);
    for (const cx of [lx, lx + 3, lx + 6]) r(cx, lift, 1, 1, bear.claw);
    r(lx, -13, 1, 10 + lift, bear.light);
  }
  r(-5, -12, 10, 6, bear.dark);                                                      // the chest in shade between the legs
  // the head: round, ears out to the sides, the muzzle and nose in the middle
  rows(r, -40, [[-6, 6], [-8, 8], [-9, 9], [-10, 10], [-10, 10], [-10, 10], [-10, 10], [-10, 10], [-10, 10], [-10, 10], [-10, 10], [-9, 9], [-8, 8], [-7, 7], [-5, 5]], bear.fur);
  for (const side of [-1, 1]) { const ex = side < 0 ? -12 : 8; r(ex, -42, 4, 5, bear.fur); r(ex + 1, -43, 2, 1, bear.fur); r(ex + 1, -41, 2, 2, bear.dark); }
  r(-6, -40, 12, 1, bear.light); r(-12, -43, 1, 1, bear.light); r(9, -43, 1, 1, bear.light);
  rows(r, -33, [[-3, 3], [-4, 4], [-5, 5], [-5, 5], [-5, 5], [-4, 4], [-3, 3]], bear.muzzle);
  r(-3, -33, 6, 1, bear.muzzleLight); r(-2, -32, 4, 3, bear.nose); r(-1, -29, 2, 1, bear.dark); r(-3, -28, 6, 1, bear.dark); r(-2, -27, 4, 1, bear.muzzleDark);
  r(-7, -35, 2, 2, bear.eye); r(5, -35, 2, 2, bear.eye); r(-7, -36, 3, 1, bear.light); r(4, -36, 3, 1, bear.light);
}

// Walking away up the bank: the broad round rump with its stubby tail, the hind legs stepping,
// the shoulders and the ears beyond.
export function bearBack(ctx, x, y, frame = 0) {
  const r = (vx, vy, w, h, color) => box(ctx, x + vx, y + vy, w, h, color), s = [0, 2, 0, -2][frame % 4];
  // the head beyond the shoulders
  rows(r, -40, [[-5, 5], [-7, 7], [-8, 8], [-8, 8], [-8, 8], [-8, 8], [-8, 8]], bear.dark);
  for (const ex of [-10, 7]) { r(ex, -42, 4, 4, bear.fur); r(ex + 1, -43, 2, 1, bear.fur); }
  rows(r, -34, [[-9, 9], [-11, 11], [-12, 12]], bear.dark);
  // the rump
  rows(r, -31, [[-11, 11], [-13, 13], [-14, 14], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-15, 15], [-14, 14], [-14, 14], [-13, 13], [-12, 12]], bear.fur);
  r(-10, -31, 20, 1, bear.light); r(-12, -30, 3, 1, bear.light); r(-15, -27, 1, 9, bear.dark); r(14, -27, 1, 9, bear.dark);
  // hind legs with the soles showing as they lift
  for (const [lx, o] of [[-14, s], [6, -s]]) {
    const lift = o > 0 ? -2 : 0;
    r(lx, -13, 8, 13 + lift, bear.fur); r(lx, -1 + lift, 8, 1, bear.dark);
    if (lift) r(lx + 1, -3 + lift, 6, 2, bear.muzzleDark);
  }
  r(-6, -13, 12, 5, bear.dark);                                                      // between the legs
  r(-2, -24, 4, 4, bear.fur); r(-2, -24, 4, 1, bear.light); r(-2, -20, 4, 1, bear.dark);   // the tail
  r(-1, -15, 2, 3, bear.dark);
}

// Standing in the river up to the belly. Mode: 'stand' (head down, watching the water), 'raise'
// (rears up on the hind legs, front paws high), 'slam' (pounces, paws and nose in with a splash)
// or 'fish' (head up with a fish in its jaws). The river covers the legs to the knees.
export function bearWade(ctx, x, y, f = 1, mode = 'stand', frame = 0) {
  const r = mirrored(ctx, x, y, f), line = -9, k = frame % 4;
  if (mode === 'raise') {
    // up on the hind legs: the back a long curve from the haunches to the shoulders, the belly
    // out in front, both front legs held out over the water with the paws hanging, the far one
    // a little higher
    r(8, -41, 13, 4, bear.dark); r(18, -41, 6, 8, bear.dark); r(19, -33, 5, 1, bear.shadow);     // far front leg and paw
    for (const cx of [19, 21, 23]) r(cx, -32, 1, 2, bear.claw);
    rows(r, -45, runs([[1, -6, 4], [1, -8, 6], [1, -10, 7], [1, -11, 8], [2, -12, 9], [2, -13, 9], [3, -14, 9], [3, -15, 9], [3, -15, 10], [3, -16, 10], [3, -16, 11], [3, -16, 12], [3, -17, 13], [5, -17, 14], [3, -18, 13], [8, -18, 12]]), bear.fur);
    rows(r, -43, runs([[1, -10, -8], [1, -11, -9], [2, -12, -11], [2, -13, -12], [3, -14, -13], [6, -15, -14], [6, -16, -15]]), bear.light);   // light down the back
    rows(r, -25, runs([[3, 10, 11], [3, 11, 12], [3, 12, 13], [5, 13, 14]]), bear.dark);                // the belly in shade
    // the near haunch, a round thigh with the knee forward
    rows(r, -24, runs([[1, -9, 2], [1, -11, 4], [2, -12, 5], [8, -13, 6], [3, -12, 6]]), bear.fur);
    r(-9, -24, 11, 1, bear.light); r(-11, -23, 2, 1, bear.light); r(6, -21, 1, 11, bear.dark); r(4, -23, 2, 2, bear.dark);
    r(-6, -45, 11, 4, bear.fur);                                                          // the neck
    bearHead(r, -4, -56);
    // near front leg: out from the shoulder, the paw hanging with its claws showing
    rows(r, -39, runs([[1, 0, 14], [1, -1, 20], [4, -2, 21], [1, -1, 21], [1, 1, 21]]), bear.fur);
    r(13, -31, 8, 6, bear.fur); r(14, -25, 6, 1, bear.dark);
    r(1, -39, 12, 1, bear.light); r(13, -38, 6, 1, bear.light); r(1, -31, 12, 1, bear.dark);
    for (const cx of [14, 16, 18]) r(cx, -24, 1, 2, bear.claw);
  } else if (mode === 'slam') {
    // pounced: the rump high, the back running down to the shoulders, the head and the front
    // legs driven into the water
    for (const [lx, far] of [[-19, 1], [-23, 0]]) bearLeg(r, lx, 0, far, true);
    const top = [-26, -30, -33, -35, -36, -37, -38, -38, -38, -38, -38, -38, -38, -38, -37, -37, -37, -36, -36, -36, -35, -35, -34, -34, -33, -33, -32, -32, -31, -31, -30, -30, -30, -30, -30, -30, -29, -28, -27, -25, -23, -21];
    columns(r, -28, top, -11, bear.fur);
    columns(r, -24, top.slice(4, 38), top.slice(4, 38).map(t => t + 1), bear.light);
    r(-30, -27, 2, 3, bear.fur); r(-27, -26, 1, 8, bear.dark); r(-18, -12, 22, 1, bear.dark);
    r(-12, -32, 1, 3, bear.dark); r(-11, -29, 1, 4, bear.dark); r(-10, -25, 1, 5, bear.dark);   // the haunch
    r(4, -25, 1, 2, bear.dark); r(3, -23, 1, 6, bear.dark);                                     // behind the shoulder
    r(6, -18, 9, 18, bear.fur);                                                           // the near front leg, straight down
    r(9, -26, 9, 16, bear.fur);                                                           // the neck, bent down
    bearHead(r, 13, -20);
  } else {
    bearLeg(r, -19, 0, true, true); bearLeg(r, 8, 0, true, false); bearLeg(r, -22, 0, false, true); bearLeg(r, 3, 0, false, false);
    bearSide(r, mode === 'stand' ? 6 : 0);
    if (mode === 'fish') {
      const flop = frame % 2;
      r(30, -20, 7, 3, bear.fish); r(30, -20, 7, 1, bear.fishLight); r(36, -18, 3, 3, bear.fish); r(37, -15 - flop, 2, 2, bear.fish);
      r(38, -13 - flop, 3, 1, bear.fishDark); r(36, -12 - flop, 2, 1, bear.fishDark); r(32, -19, 1, 1, bear.fishDark);
    }
  }
  // the river comes up over the belly, a dark band right under the waterline, ripples round it
  r(-30, line, 66, -line, bear.water); r(-22, line + 1, 40, 1, bear.shade);
  r(-29 - k, line, 6, 1, bear.ripple); r(20 + k, line, 8, 1, bear.ripple);
  r(-25 - k, line + 4, 5, 1, bear.ripple); r(24 + k, line + 4, 5, 1, bear.ripple);
  if (mode === 'slam') {
    for (const [dx, dy] of [[14, -20], [20, -26], [27, -22], [32, -28], [37, -19], [24, -31], [11, -24], [35, -24]]) r(dx, dy, 2, 2, bear.foam);
    r(10, line, 30, 1, bear.foam); r(14, line - 1, 20, 1, bear.foam);
  }
}
