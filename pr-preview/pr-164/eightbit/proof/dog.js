import { box } from './people.js';

// Scout, a black and white border collie, on the same native grid as the people.
// About 18 pixels to the top of the head standing, so a little under half of Taylor.
// Everything faces right and mirrors for left.
const c = { black: '#222d35', dark: '#151f28', white: '#e9e5d2', shade: '#c9c4b0', nose: '#151f28', tongue: '#c86a85', collar: '#c8453d', tag: '#e3ac4f', eye: '#e3ac4f' };

function mirror(ctx, x, y, f, draw) {
  const r = (vx, vy, w, h, color) => box(ctx, f > 0 ? x + vx : x - vx - w, y + vy, w, h, color);
  draw(r);
}

// Curled up asleep: back to the room, head down on the white front paws, a white collar
// ring and blaze so it reads as a border collie, the tail wrapped round with its white tip.
export function scoutSleeping(ctx, x, y, f = 1, breath = 0) {
  mirror(ctx, x, y, f, r => {
    r(-11, -7 - breath, 14, 7 + breath, c.black); r(-9, -9 - breath, 10, 2, c.black); r(-7, -10 - breath, 6, 1, c.black);
    r(-9, -9 - breath, 6, 1, '#3c4b56'); r(-11, -6 - breath, 1, 4, '#3c4b56');   // light along the curled back
    r(2, -8, 3, 8, c.white);                                                        // collar ring of white fur
    r(5, -9, 8, 6, c.black); r(5, -11, 3, 2, c.dark); r(10, -10, 2, 1, c.dark);     // head and ears
    r(8, -9, 2, 4, c.white); r(10, -5, 4, 2, c.white); r(14, -5, 1, 1, c.nose);     // blaze and muzzle
    r(7, -6, 2, 1, '#55606a');                                                      // closed eye
    r(4, -2, 10, 2, c.white); r(5, -1, 8, 1, c.shade);                              // front paws under the chin
    r(-10, -2, 8, 2, c.black); r(-13, -2, 4, 2, c.white);                           // tail round the front, white tip
  });
}
// Lying with the head up, ears perked and tail going, for when someone comes over to pet Scout.
export function scoutAwake(ctx, x, y, f = 1, frame = 0) {
  const wag = [0, 1, 2, 1][frame % 4];
  mirror(ctx, x, y, f, r => {
    r(-16, -6 - wag, 4, 2, c.black); r(-18, -7 - wag * 2, 3, 2, c.white);       // tail going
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
    r(-14, -14, 4, 2, c.black); r(-16, -15, 3, 2, c.white);                   // tail out behind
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

// Walking away from the camera: tail up and going, white socks on the back feet.
export function scoutBack(ctx, x, y, frame = 0) {
  const s = [0, 1, 0, -1][frame % 4], wag = [0, 1, 0, -1][(frame + 1) % 4];
  const r = (vx, vy, w, h, color) => box(ctx, x + vx, y + vy, w, h, color);
  r(-5, -6, 3, 5 + s, c.black); r(2, -6, 3, 5 - s, c.black);
  r(-5, -2 + s, 3, 2, c.white); r(2, -2 - s, 3, 2, c.white);
  r(-5, -21, 10, 8, c.black); r(-6, -23, 3, 4, c.black); r(3, -23, 3, 4, c.black);
  r(-5, -15, 10, 2, c.white);                                              // white ruff round the neck
  r(-6, -13, 12, 8, c.black); r(-5, -13, 4, 1, '#3c4b56');
  // tail up and going, edged so it shows against the black coat, white tip on top
  r(-2 + wag, -16, 1, 8, '#3c4b56'); r(1 + wag, -16, 1, 8, '#3c4b56'); r(-1 + wag, -16, 2, 8, c.black); r(-1 + wag, -19, 2, 3, c.white);
}

// Standing at the foot of a tree, head up at the squirrel, tail going.
export function scoutWatch(ctx, x, y, f = 1, frame = 0) {
  const wag = [0, 1, 2, 1][frame % 4];
  mirror(ctx, x, y, f, r => {
    for (const lx of [-9, -5, 5, 9]) { r(lx, -7, 2, 6, c.white); r(lx, -1, 3, 1, c.white); }
    r(-14, -16 - wag, 4, 2, c.black); r(-16, -18 - wag, 3, 2, c.white);
    r(-11, -14, 21, 7, c.black); r(-9, -15, 15, 1, c.black);
    r(5, -14, 6, 8, c.white);
    r(8, -25, 8, 9, c.black); r(13, -27, 4, 4, c.white); r(16, -28, 1, 1, c.nose);   // head tipped up
    r(10, -25, 2, 7, c.white); r(7, -27, 3, 3, c.black); r(11, -27, 2, 2, c.dark);
    r(13, -23, 1, 1, c.eye); r(8, -16, 6, 1, c.collar);
  });
}
