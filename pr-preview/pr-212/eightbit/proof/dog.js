import { box } from './people.js';

// Scout, a black and white border collie with a nub tail, on the same native grid as the people.
// About 18 pixels to the top of the head standing, so a little under half of Taylor.
// Everything faces right and mirrors for left.
const c = { black: '#222d35', dark: '#151f28', white: '#e9e5d2', shade: '#c9c4b0', nose: '#151f28', tongue: '#c86a85', collar: '#c8453d', tag: '#e3ac4f', eye: '#e3ac4f' };

function mirror(ctx, x, y, f, draw) {
  const r = (vx, vy, w, h, color) => box(ctx, f > 0 ? x + vx : x - vx - w, y + vy, w, h, color);
  draw(r);
}

// Curled up asleep: back to the room, head down on the white front paws, a white collar
// ring and blaze so it reads as a border collie, and the little nub of a tail at the back.
export function scoutSleeping(ctx, x, y, f = 1, breath = 0) {
  mirror(ctx, x, y, f, r => {
    r(-11, -7 - breath, 14, 7 + breath, c.black); r(-9, -9 - breath, 10, 2, c.black); r(-7, -10 - breath, 6, 1, c.black);
    r(-9, -9 - breath, 6, 1, '#3c4b56'); r(-11, -6 - breath, 1, 4, '#3c4b56');   // light along the curled back
    r(2, -8, 3, 8, c.white);                                                        // collar ring of white fur
    r(5, -9, 8, 6, c.black); r(5, -11, 3, 2, c.dark); r(10, -10, 2, 1, c.dark);     // head and ears
    r(8, -9, 2, 4, c.white); r(10, -5, 4, 2, c.white); r(14, -5, 1, 1, c.nose);     // blaze and muzzle
    r(7, -6, 2, 1, '#55606a');                                                      // closed eye
    r(4, -2, 10, 2, c.white); r(5, -1, 8, 1, c.shade);                              // front paws under the chin
    r(-13, -6 - breath, 2, 2, c.black);                                             // nub tail
  });
}
// Lying with the head up, ears perked and the nub going, for when someone comes over to pet Scout.
export function scoutAwake(ctx, x, y, f = 1, frame = 0) {
  const wag = [0, 1, 2, 1][frame % 4];
  mirror(ctx, x, y, f, r => {
    r(-14, -8 - (wag > 1 ? 1 : 0), 2, 2, c.black);                             // nub wagging
    r(-12, -7, 18, 7, c.black); r(-10, -8, 12, 1, c.black); r(-10, -7, 7, 1, '#34424c');
    r(-11, -2, 6, 2, c.white); r(5, -2, 8, 2, c.white);                         // back and front paws
    r(3, -9, 6, 8, c.white);                                                    // white chest
    r(4, -17, 9, 9, c.black); r(11, -13, 5, 4, c.white); r(15, -13, 2, 2, c.nose);
    r(7, -17, 2, 8, c.white);                                                   // white blaze
    r(4, -20, 3, 4, c.black); r(10, -20, 3, 3, c.black); r(11, -18, 2, 1, c.dark);
    r(10, -15, 2, 1, c.eye);
    r(12, -10, 3, 2, c.tongue);
    r(4, -9, 7, 1, c.collar); r(9, -8, 1, 1, c.tag);
  });
}

// Walking in profile with four white socks.
export function scoutWalking(ctx, x, y, f = 1, frame = 0) {
  const s = [0, 1, 0, -1][frame % 4];
  mirror(ctx, x, y, f, r => {
    for (const [lx, o] of [[-9, s], [-5, -s], [5, -s], [9, s]]) { r(lx, -7, 2, 6 + o, c.white); r(lx, -1 + o, 3, 1, c.white); }
    r(-13, -15, 2, 2, c.black);                                               // nub tail
    r(-11, -14, 21, 7, c.black); r(-9, -15, 15, 1, c.black); r(-9, -14, 8, 1, '#34424c');
    r(5, -12, 6, 6, c.white);                                                 // chest
    r(7, -20, 8, 8, c.black); r(13, -16, 4, 3, c.white); r(16, -16, 1, 1, c.nose);
    r(9, -20, 2, 7, c.white); r(7, -22, 3, 3, c.black); r(11, -22, 3, 2, c.dark);
    r(12, -18, 1, 1, c.eye); r(7, -12, 6, 1, c.collar);
  });
}

// Walking toward the camera: the white blaze and chest face out, the front legs step in turn.
export function scoutFront(ctx, x, y, frame = 0) {
  const s = [0, 1, 0, -1][frame % 4];
  const r = (vx, vy, w, h, color) => box(ctx, x + vx, y + vy, w, h, color);
  r(-6, -14, 12, 8, c.black);                                              // shoulders and back behind the chest
  r(-5, -7, 3, 6 + s, c.white); r(2, -7, 3, 6 - s, c.white);               // front legs
  r(-5, -1 + s, 3, 1, c.shade); r(2, -1 - s, 3, 1, c.shade);
  r(-3, -13, 6, 8, c.white);                                               // chest
  r(-5, -22, 10, 9, c.black); r(-7, -24, 3, 4, c.black); r(4, -24, 3, 4, c.black); r(-6, -23, 1, 2, c.dark); r(5, -23, 1, 2, c.dark);
  r(-1, -22, 2, 6, c.white); r(-2, -16, 4, 3, c.white); r(-1, -16, 2, 1, c.nose);
  r(-4, -19, 2, 1, c.eye); r(2, -19, 2, 1, c.eye);
  r(-1, -13, 2, 2, c.tongue); r(-5, -13, 10, 1, c.collar); r(0, -12, 1, 1, c.tag);
}

// Walking away from the camera: the nub going over the rump, white socks on the back feet.
export function scoutBack(ctx, x, y, frame = 0) {
  const s = [0, 1, 0, -1][frame % 4], wag = [0, 1, 0, -1][(frame + 1) % 4];
  const r = (vx, vy, w, h, color) => box(ctx, x + vx, y + vy, w, h, color);
  r(-5, -6, 3, 5 + s, c.black); r(2, -6, 3, 5 - s, c.black);
  r(-5, -2 + s, 3, 2, c.white); r(2, -2 - s, 3, 2, c.white);
  r(-5, -21, 10, 8, c.black); r(-6, -23, 3, 4, c.black); r(3, -23, 3, 4, c.black);
  r(-5, -15, 10, 2, c.white);                                              // white ruff round the neck
  r(-6, -13, 12, 8, c.black); r(-5, -13, 4, 1, '#3c4b56');
  // the nub, edged so it shows against the black coat
  r(-1 + wag, -12, 2, 1, '#55606a'); r(-1 + wag, -11, 2, 1, '#3c4b56');
}

// Looking up uses Scout's own side-view head from the walking pose, tipped back pixel by
// pixel round the back of the skull, so it is the same head she always has: same ears,
// blaze, eye and muzzle. Barking adds the open mouth under the muzzle before tipping.
// The blaze is one pixel here so tipping it doesn't spread it into a wedge.
const sideHead = [[7, -20, 8, 8, 'black'], [10, -20, 1, 6, 'white'], [11, -15, 2, 1, 'white'], [13, -16, 4, 3, 'white'], [16, -16, 1, 1, 'nose'],
  [7, -22, 3, 3, 'black'], [11, -22, 3, 2, 'dark'], [12, -18, 1, 1, 'eye']];
const tipped = new Map();
function tippedHead(angle, bark) {
  const key = `${angle},${bark}`;
  if (tipped.has(key)) return tipped.get(key);
  const grid = new Map(), px = 9, py = -14;
  for (const [x, y, w, h, k] of sideHead) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) grid.set(`${x + i},${y + j}`, c[k]);
  if (bark) { grid.set('13,-13', c.tongue); grid.set('14,-13', c.tongue); grid.set('15,-13', c.white); }
  const cos = Math.cos(angle), sin = Math.sin(angle), out = [];
  for (let y = -16; y <= 6; y++) for (let x = -8; x <= 12; x++) {
    const color = grid.get(`${Math.round(px + x * cos - y * sin)},${Math.round(py + x * sin + y * cos)}`);
    if (color) out.push([x, y, color]);
  }
  tipped.set(key, out);
  return out;
}
function lookUp(r, nx, ny, angle, bark) { for (const [x, y, color] of tippedHead(angle, bark)) r(nx + x, ny + y, 1, 1, color); }

// At the foot of a tree on all fours, head tipped back at the squirrel. Odd frames bark.
export function scoutWatch(ctx, x, y, f = 1, frame = 0) {
  const wag = [0, 1, 2, 1][frame % 4], bark = frame % 2;
  mirror(ctx, x, y, f, r => {
    for (const lx of [-9, -5, 5, 9]) { r(lx, -7, 2, 6, c.white); r(lx, -1, 3, 1, c.white); }
    r(-13, -16 - (wag > 1 ? 1 : 0), 2, 2, c.black);                           // nub wagging
    r(-11, -14, 21, 7, c.black); r(-9, -15, 15, 1, c.black); r(-9, -14, 8, 1, '#34424c');
    r(5, -12, 6, 6, c.white);                                                 // chest
    r(6, -16, 6, 4, c.black);                                                 // neck
    lookUp(r, 9, -15, .75, bark);
    r(6, -12, 6, 1, c.collar);
  });
}

// Up on the hind legs with both front paws on the trunk, head tipped back looking up the tree.
// The trunk is just past the paws, so draw Scout about 16 pixels short of the trunk.
export function scoutPawsUp(ctx, x, y, f = 1, frame = 0) {
  const wag = [0, 1, 2, 1][frame % 4], stretch = frame % 4 === 2 ? 1 : 0;
  mirror(ctx, x, y, f, r => {
    r(-4, -6, 2, 6, c.white); r(-1, -6, 2, 6, c.white); r(-5, -1, 4, 1, c.white); r(-1, -1, 4, 1, c.white);   // hind legs
    r(-8, -12 - (wag > 1 ? 1 : 0), 2, 2, c.black);                                                           // nub
    r(-6, -12, 8, 7, c.black); r(-4, -17, 8, 6, c.black); r(-1, -22 - stretch, 8, 6, c.black);              // body angled up the trunk
    r(-5, -12, 1, 5, '#34424c'); r(-3, -17, 1, 4, '#34424c');
    r(4, -22 - stretch, 4, 9, c.white);                                                                       // chest
    r(7, -21 - stretch, 6, 2, c.white); r(12, -22 - stretch, 2, 3, c.white);                                 // near paw on the bark
    r(7, -17, 5, 2, c.white); r(11, -18, 2, 2, c.shade);                                                      // far paw lower down
    lookUp(r, 2, -24 - stretch, .9, false);
    r(1, -23 - stretch, 7, 1, c.collar);
  });
}
// Play bow: chest down on the front legs, rump and nub up, ready to chase.
export function scoutPlayBow(ctx, x, y, f = 1, frame = 0) {
  const wag = [0, 1, 2, 1][frame % 4];
  mirror(ctx, x, y, f, r => {
    r(-9, -8, 2, 7, c.white); r(-5, -8, 2, 7, c.white); r(-10, -1, 3, 1, c.white); r(-6, -1, 3, 1, c.white);   // hind legs straight
    r(-13, -18 - (wag > 1 ? 1 : 0), 2, 2, c.black);                                                        // nub up high
    r(-11, -17, 9, 7, c.black); r(-3, -14, 8, 6, c.black); r(4, -11, 6, 6, c.black);                    // back sloping down
    r(-10, -17, 6, 1, '#34424c');
    r(5, -9, 5, 5, c.white);                                                                               // chest near the floor
    r(6, -3, 9, 2, c.white); r(7, -1, 9, 1, c.shade);                                                      // front legs flat out
    r(9, -16, 8, 8, c.black); r(9, -18, 3, 3, c.black); r(14, -18, 3, 2, c.dark);                          // head low, ears up
    r(12, -16, 2, 7, c.white); r(15, -12, 4, 3, c.white); r(18, -12, 1, 1, c.nose);
    r(14, -14, 1, 1, c.eye); r(16, -9, 2, 2, c.tongue); r(9, -9, 6, 1, c.collar);
  });
}

// Scout's ball: yellow and red halves that swap as it rolls.
export function scoutBall(ctx, x, y, frame = 0) {
  const [a, b] = frame % 2 ? ['#f2c230', '#d8402f'] : ['#d8402f', '#f2c230'];
  box(ctx, x - 2, y - 5, 4, 1, a); box(ctx, x - 3, y - 4, 6, 2, a);
  box(ctx, x - 3, y - 2, 6, 1, b); box(ctx, x - 2, y - 1, 4, 1, b);
  box(ctx, x - 1, y - 4, 1, 1, '#fff3c0');
}
