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
const bear = { fur: '#3a2a22', light: '#55402f', dark: '#22170f', muzzle: '#a47b58', nose: '#141010', eye: '#0e0c0a', claw: '#cdbfa6', fish: '#c9d6d8', fishLight: '#e8f0f0', fishDark: '#7d9296', water: '#106363', shade: '#0b4f4f', ripple: '#3f8c88', foam: '#d6ece6' };

// Side on, facing right with the feet on y. A big round rump, a shoulder hump, the head carried
// a little low. headDrop lowers the head toward the water.
function bearSide(r, headDrop = 0) {
  r(-26, -22, 3, 3, bear.fur);                                                       // stubby tail
  r(-24, -27, 6, 14, bear.fur); r(-22, -29, 6, 2, bear.fur);                        // rump
  r(-18, -30, 32, 19, bear.fur); r(2, -33, 13, 3, bear.fur); r(14, -29, 4, 15, bear.fur); // body and hump
  r(-21, -30, 22, 1, bear.light); r(2, -34, 11, 1, bear.light); r(-23, -26, 1, 9, bear.light);
  r(-20, -12, 34, 1, bear.dark);
  bearHead(r, 15, -29 + headDrop);
}
function bearHead(r, x, y) {
  r(x, y, 13, 11, bear.fur); r(x + 1, y - 3, 4, 3, bear.fur); r(x + 6, y - 3, 4, 3, bear.fur);
  r(x + 2, y - 2, 2, 2, bear.dark); r(x + 1, y - 1, 9, 1, bear.light);
  r(x + 12, y + 4, 7, 6, bear.muzzle); r(x + 12, y + 3, 4, 1, bear.fur);
  r(x + 18, y + 4, 2, 2, bear.nose); r(x + 13, y + 9, 5, 1, bear.dark); r(x + 9, y + 3, 2, 1, bear.eye);
}

// Walking side on: four heavy legs stepping in pairs.
export function bearWalk(ctx, x, y, f = 1, frame = 0) {
  const r = mirrored(ctx, x, y, f), s = [0, 2, 0, -2][frame % 4];
  for (const [lx, o, far] of [[-21, s, 1], [-14, -s, 0], [6, -s, 1], [13, s, 0]]) {
    const lift = Math.min(0, o);
    r(lx, -13, 6, 13 + lift, far ? bear.dark : bear.fur); r(lx, -1 + lift, 7, 1, bear.dark);
    if (!far) r(lx + 6, -1 + lift, 1, 1, bear.claw);
  }
  bearSide(r);
}

// Walking toward the camera, down the bank into the water.
export function bearFront(ctx, x, y, frame = 0) {
  const r = (vx, vy, w, h, color) => box(ctx, x + vx, y + vy, w, h, color), s = [0, 2, 0, -2][frame % 4];
  r(-14, -24, 28, 15, bear.fur); r(-12, -26, 24, 2, bear.fur); r(-11, -27, 22, 1, bear.light);
  r(-12, -11, 8, 11 + s, bear.fur); r(4, -11, 8, 11 - s, bear.fur);
  r(-12, -1 + s, 8, 1, bear.dark); r(4, -1 - s, 8, 1, bear.dark);
  for (const cx of [-11, -8, -5]) r(cx, s, 1, 1, bear.claw);
  for (const cx of [5, 8, 11]) r(cx, -s, 1, 1, bear.claw);
  r(-9, -37, 18, 14, bear.fur); r(-11, -40, 5, 5, bear.fur); r(6, -40, 5, 5, bear.fur);
  r(-10, -39, 2, 2, bear.dark); r(8, -39, 2, 2, bear.dark); r(-8, -38, 16, 1, bear.light);
  r(-4, -30, 8, 6, bear.muzzle); r(-2, -30, 4, 2, bear.nose); r(-1, -25, 2, 1, bear.dark);
  r(-5, -33, 2, 2, bear.eye); r(3, -33, 2, 2, bear.eye);
}

// Walking away up the bank: rump, stubby tail, the head beyond the shoulders.
export function bearBack(ctx, x, y, frame = 0) {
  const r = (vx, vy, w, h, color) => box(ctx, x + vx, y + vy, w, h, color), s = [0, 2, 0, -2][frame % 4];
  r(-8, -36, 16, 10, bear.dark); r(-10, -39, 5, 5, bear.fur); r(5, -39, 5, 5, bear.fur);
  r(-14, -27, 28, 18, bear.fur); r(-12, -29, 24, 2, bear.fur); r(-11, -30, 22, 1, bear.light);
  r(-12, -11, 8, 11 + s, bear.fur); r(4, -11, 8, 11 - s, bear.fur);
  r(-12, -1 + s, 8, 1, bear.dark); r(4, -1 - s, 8, 1, bear.dark);
  r(-2, -21, 4, 3, bear.light); r(-1, -12, 2, 3, bear.dark);
}

// Standing in the river up to the belly. Mode: 'stand' (head down, watching the water), 'raise'
// (rears up on the hind legs, front paws high), 'slam' (pounces, paws and nose in with a splash)
// or 'fish' (head up with a fish in its jaws). The river covers the legs to the knees.
export function bearWade(ctx, x, y, f = 1, mode = 'stand', frame = 0) {
  const r = mirrored(ctx, x, y, f), line = -9, k = frame % 4;
  if (mode === 'raise') {
    r(-14, -14, 7, 14, bear.dark); r(-8, -14, 7, 14, bear.fur);
    r(-14, -22, 20, 12, bear.fur); r(-12, -36, 18, 16, bear.fur); r(-10, -38, 14, 2, bear.fur);
    r(-8, -46, 14, 9, bear.fur); r(-13, -34, 1, 12, bear.light); r(-9, -44, 1, 7, bear.light);
    r(4, -43, 8, 5, bear.dark); r(10, -42, 4, 5, bear.dark);                        // far paw
    bearHead(r, -4, -56);
    r(4, -38, 9, 5, bear.fur); r(10, -37, 5, 7, bear.fur);                          // near paw hanging
    for (const cx of [10, 12, 14]) r(cx, -30, 1, 1, bear.claw);
  } else if (mode === 'slam') {
    r(-26, -26, 3, 3, bear.fur); r(-24, -32, 8, 16, bear.fur); r(-18, -34, 14, 20, bear.fur);
    r(-22, -16, 6, 16, bear.fur); r(-14, -14, 6, 14, bear.dark); r(10, -14, 6, 14, bear.fur); r(4, -14, 6, 14, bear.dark);
    r(-6, -31, 12, 17, bear.fur); r(4, -27, 10, 13, bear.fur); r(-22, -35, 14, 1, bear.light); r(-6, -32, 8, 1, bear.light);
    bearHead(r, 12, -24);
    r(8, -18, 7, 4, bear.fur);
  } else {
    for (const [lx, far] of [[-21, 1], [-14, 0], [6, 1], [13, 0]]) r(lx, -13, 6, 13, far ? bear.dark : bear.fur);
    bearSide(r, mode === 'stand' ? 5 : 0);
    if (mode === 'fish') {
      const flop = frame % 2;
      r(30, -21, 7, 3, bear.fish); r(30, -21, 7, 1, bear.fishLight); r(36, -19, 3, 3, bear.fish); r(37, -16 - flop, 2, 2, bear.fish);
      r(38, -14 - flop, 3, 1, bear.fishDark); r(36, -13 - flop, 2, 1, bear.fishDark); r(32, -20, 1, 1, bear.fishDark);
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

// ---------- Bigfoot ----------
const sas = { fur: '#4a3122', light: '#6b4a33', dark: '#2b1c13', face: '#6e5444', faceDark: '#4e3a2e', eye: '#120d0a' };

// One leg from the hip, the shin and foot out ahead or behind by the stride.
function sasLeg(r, hip, stride, color, edge) {
  r(hip + Math.round(stride / 2), -25, 7, 12, color); r(hip + stride, -14, 6, 12, color); r(hip + stride, -3, 9, 3, color);
  r(hip + stride, -14, 1, 11, edge);
}
// One arm from the shoulder, long enough that the hand swings by the knee, with a dark edge down
// the back of it so it shows against the body.
function sasArm(r, swing, color, edge, hand) {
  r(Math.round(swing / 2), -46, 5, 13, color); r(swing, -34, 5, 13, color);
  r(Math.round(swing / 2), -45, 1, 11, edge); r(swing, -34, 1, 12, edge);
  r(swing, -22, 5, 5, hand); r(swing + 1, -17, 1, 1, hand); r(swing + 3, -17, 1, 1, hand);
}

// Walking upright, facing right with the feet on y: a hump of a back and broad shoulders, a pointed
// crown, no neck to speak of and long arms swinging. look stops mid stride with the head turned to
// the camera, the way he looks back in the old film.
export function bigfoot(ctx, x, y, f = 1, frame = 0, look = false) {
  const r = mirrored(ctx, x, y, f), s = look ? 4 : [4, 0, -4, 0][frame % 4];
  sasArm(r, s, sas.dark, sas.dark, sas.faceDark); sasLeg(r, -4, -s, sas.dark, sas.dark);
  // the body, broad at the shoulders and in at the waist, the rump behind
  r(-4, -50, 8, 1, sas.fur); r(-6, -49, 12, 2, sas.fur); r(-8, -47, 16, 7, sas.fur); r(-8, -40, 15, 7, sas.fur);
  r(-7, -33, 13, 6, sas.fur); r(-9, -27, 14, 5, sas.fur);
  r(-4, -50, 6, 1, sas.light); r(-7, -48, 5, 1, sas.light); r(-8, -46, 1, 12, sas.light); r(-9, -27, 1, 4, sas.light);
  r(-8, -23, 13, 1, sas.dark); r(5, -38, 2, 10, sas.dark);
  sasLeg(r, -3, s, sas.fur, sas.dark); r(-2 + Math.round(s / 2), -24, 1, 8, sas.light);
  sasArm(r, -s, sas.fur, sas.dark, sas.faceDark); r(Math.round(-s / 2) + 1, -46, 3, 1, sas.light);
  if (look) {
    r(3, -58, 5, 1, sas.fur); r(1, -57, 9, 1, sas.fur); r(0, -56, 11, 11, sas.fur); r(2, -57, 4, 1, sas.light);
    r(2, -53, 7, 7, sas.face); r(1, -54, 9, 1, sas.dark);
    r(3, -52, 2, 1, sas.eye); r(6, -52, 2, 1, sas.eye); r(4, -50, 3, 2, sas.faceDark); r(3, -47, 5, 1, sas.faceDark);
    return;
  }
  r(4, -58, 4, 1, sas.fur); r(3, -57, 7, 1, sas.fur); r(2, -56, 9, 10, sas.fur); r(4, -46, 7, 2, sas.fur); r(3, -57, 4, 1, sas.light);
  r(7, -53, 4, 7, sas.face); r(6, -54, 6, 1, sas.dark);
  r(8, -52, 1, 1, sas.eye); r(10, -51, 2, 2, sas.faceDark); r(8, -48, 3, 1, sas.faceDark);
}
