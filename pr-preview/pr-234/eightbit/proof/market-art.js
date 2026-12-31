import { box as px } from './people.js';
import { pixelText } from './font.js';

// The Saturday market: three stalls on the lawn by the carousel and the board that stands by
// them. A stall is a table under a striped canopy on four poles, drawn from the front so whoever
// runs it stands behind the table and under the canopy. Three tones to a material.
const cream = ['#f6efdc', '#e6dcc2', '#c9bd9f'];
const post = ['#f1ead6', '#cfc6ae', '#a39b86'];
const wood = ['#c79a5e', '#a8804a', '#7a5a3a'];
const crust = ['#e2b06a', '#c4873f', '#94602c'];
const tin = ['#c9d0d0', '#a3adae', '#7d888a'];
const slate = ['#4a5f56', '#3a4d45', '#2c3b35'];
// what each stall sells, the color of its canopy and what its board says
export const stallKinds = {
  bread: { tones: ['#e06a58', '#c8453d', '#9a3530'], board: 'BREAD' },
  prints: { tones: ['#f0c56a', '#e3ac4f', '#b88538'], board: 'PRINTS' },
  farm: { tones: ['#74ad72', '#4f8a5a', '#3b6b47'], board: 'FARM' },
};
export const stallSize = { w: 40, h: 80 };

// one row of the canopy from x0 to x1, in stripes four pixels wide that line up down the roof
function stripes(ctx, cx, y, x0, x1, color, plain) {
  for (let x = x0; x < x1;) {
    const band = Math.floor((x - (cx - 20)) / 4), end = Math.min(x1, cx - 20 + (band + 1) * 4);
    px(ctx, x, y, end - x, 1, band % 2 ? plain : color);
    x = end;
  }
}
function canopy(ctx, cx, y, tones) {
  // the roof slopes up and back, so it narrows toward the top
  for (let r = 0; r < 10; r++) {
    const half = 12 + Math.round(r * 7 / 9);
    stripes(ctx, cx, y - 78 + r, cx - half, cx + half, r === 0 ? tones[0] : tones[1], r === 0 ? cream[0] : cream[1]);
  }
  // the valance hangs along the front, darker under the eave, with a scalloped edge
  stripes(ctx, cx, y - 68, cx - 20, cx + 20, tones[2], cream[2]);
  for (let r = 1; r < 4; r++) stripes(ctx, cx, y - 68 + r, cx - 20, cx + 20, tones[1], cream[0]);
  for (let x = cx - 20; x < cx + 20; x += 4) px(ctx, x + 1, y - 64, 2, 1, Math.floor((x - (cx - 20)) / 4) % 2 ? cream[0] : tones[1]);
}
function poles(ctx, cx, y) {
  for (const x of [cx - 19, cx + 17]) { px(ctx, x, y - 64, 2, 64, post[0]); px(ctx, x + 1, y - 64, 1, 64, post[1]); px(ctx, x, y - 1, 2, 1, post[2]); }
}
function table(ctx, cx, y) {
  px(ctx, cx - 14, y - 3, 2, 3, wood[2]); px(ctx, cx + 12, y - 3, 2, 3, wood[2]);
  px(ctx, cx - 15, y - 26, 30, 5, cream[0]); px(ctx, cx - 15, y - 21, 30, 1, cream[1]);
  px(ctx, cx - 15, y - 20, 30, 16, cream[1]); px(ctx, cx - 15, y - 5, 30, 1, cream[2]);
  for (const x of [cx - 9, cx + 8]) px(ctx, x, y - 19, 1, 14, cream[2]);
}
function crate(ctx, x, y, w = 10, h = 6) {
  px(ctx, x, y - h, w, h, wood[1]); px(ctx, x, y - h, w, 1, wood[0]); px(ctx, x, y - 1, w, 1, wood[2]);
  px(ctx, x, y - Math.ceil(h / 2), w, 1, wood[2]);
}
function board(ctx, cx, y, words) {
  px(ctx, cx - 13, y - 17, 26, 9, slate[1]); px(ctx, cx - 13, y - 17, 26, 1, slate[0]); px(ctx, cx - 13, y - 9, 26, 1, slate[2]);
  pixelText(ctx, words, cx, y - 15, cream[0]);
}
// a framed print: a little picture in a cream mount
function print(ctx, x, y, picture) {
  px(ctx, x, y, 7, 8, cream[0]); px(ctx, x, y + 7, 7, 1, cream[2]);
  if (picture === 'peak') { px(ctx, x + 1, y + 1, 5, 5, '#9fc4d0'); px(ctx, x + 3, y + 2, 1, 1, '#f6efdc'); px(ctx, x + 2, y + 3, 3, 1, '#5f7f8e'); px(ctx, x + 1, y + 4, 5, 2, '#5f7f8e'); }
  else if (picture === 'sun') { px(ctx, x + 1, y + 1, 5, 5, '#f0c56a'); px(ctx, x + 2, y + 2, 3, 2, '#e06a58'); px(ctx, x + 1, y + 4, 5, 2, '#2a7476'); }
  else if (picture === 'pine') { px(ctx, x + 1, y + 1, 5, 5, '#e6dcc2'); px(ctx, x + 3, y + 1, 1, 1, '#3a8241'); px(ctx, x + 2, y + 2, 3, 2, '#3a8241'); px(ctx, x + 1, y + 4, 5, 1, '#2b6c39'); px(ctx, x + 3, y + 5, 1, 1, '#6b4a32'); }
  else { px(ctx, x + 1, y + 1, 5, 5, '#2a7476'); px(ctx, x + 2, y + 3, 3, 1, '#e77fb0'); px(ctx, x + 1, y + 2, 1, 3, '#e77fb0'); px(ctx, x + 4, y + 3, 1, 1, '#f6efdc'); }
}
// a bunch of cut flowers standing in a tin bucket
function bucket(ctx, x, y, blooms) {
  for (const [i, h] of [[0, 7], [2, 9], [4, 8]]) px(ctx, x + i, y - 5 - h, 1, h, '#4f8a45');
  blooms.forEach((color, i) => { const bx = x - 1 + i * 2, by = y - 14 - (i % 2) * 2; px(ctx, bx, by, 2, 2, color); px(ctx, bx, by, 1, 1, '#fffaf0'); });
  px(ctx, x - 1, y - 5, 7, 5, tin[1]); px(ctx, x - 1, y - 5, 7, 1, tin[0]); px(ctx, x - 1, y - 1, 7, 1, tin[2]);
}
const goods = {
  // baskets of rolls, a round loaf scored on top, and baguettes standing in a crock
  bread(ctx, cx, y) {
    px(ctx, cx - 14, y - 28, 11, 4, wood[1]); px(ctx, cx - 14, y - 28, 11, 1, wood[0]); px(ctx, cx - 14, y - 25, 11, 1, wood[2]);
    for (const [x, h] of [[-13, 3], [-9, 4], [-6, 3]]) { px(ctx, cx + x, y - 28 - h, 3, h, crust[1]); px(ctx, cx + x, y - 28 - h, 3, 1, crust[0]); }
    px(ctx, cx - 1, y - 29, 8, 5, crust[1]); px(ctx, cx, y - 30, 6, 1, crust[0]); px(ctx, cx - 1, y - 25, 8, 1, crust[2]);
    px(ctx, cx + 1, y - 29, 1, 2, crust[0]); px(ctx, cx + 4, y - 29, 1, 2, crust[0]);
    for (const [x, h] of [[9, 11], [11, 13], [13, 10]]) { px(ctx, cx + x, y - 28 - h, 2, h, crust[1]); px(ctx, cx + x, y - 28 - h, 1, h, crust[0]); px(ctx, cx + x, y - 24 - h, 2, 1, crust[2]); }
    px(ctx, cx + 8, y - 29, 7, 5, cream[0]); px(ctx, cx + 8, y - 29, 7, 1, cream[1]); px(ctx, cx + 8, y - 25, 7, 1, cream[2]);
  },
  // prints clipped to a line under the canopy and framed ones stood along the table
  prints(ctx, cx, y) {
    px(ctx, cx - 17, y - 62, 34, 1, wood[2]);
    print(ctx, cx - 16, y - 61, 'peak'); print(ctx, cx + 9, y - 61, 'fish');
    print(ctx, cx - 14, y - 33, 'sun'); print(ctx, cx - 5, y - 33, 'pine'); print(ctx, cx + 5, y - 33, 'peak');
    px(ctx, cx - 14, y - 25, 26, 1, cream[2]);
  },
  // buckets of cut flowers, and crates of tomatoes, carrots and greens
  farm(ctx, cx, y) {
    bucket(ctx, cx - 13, y - 23, ['#e77fb0', '#f2c230', '#fffaf0', '#e77fb0']);
    bucket(ctx, cx - 5, y - 23, ['#f2c230', '#e06a58', '#f2c230', '#fffaf0']);
    crate(ctx, cx + 3, y - 22, 12, 5);
    for (let i = 0; i < 4; i++) px(ctx, cx + 4 + i * 3, y - 29, 2, 2, i % 2 ? '#e8833a' : '#d9483d');
    px(ctx, cx + 4, y - 31, 10, 2, '#5f9a4c'); px(ctx, cx + 5, y - 32, 3, 1, '#7fb060'); px(ctx, cx + 10, y - 32, 3, 1, '#7fb060');
  },
};

// A stall standing on its feet at x, y: `kind` is what it sells, and it's `open` with everything
// laid out, or still being set up or packed away, with the table bare and the crates out.
export function marketStall(ctx, x, y, kind = 'bread', open = true) {
  const { tones, board: words } = stallKinds[kind];
  poles(ctx, x, y);
  table(ctx, x, y);
  if (open) { goods[kind](ctx, x, y); board(ctx, x, y, words); }
  else { crate(ctx, x - 12, y - 26); crate(ctx, x - 1, y - 26, 9, 5); crate(ctx, x + 3, y, 11, 8); }
  canopy(ctx, x, y, tones);
}

// The folding board that stands by the stalls while the market's on.
export function marketBoard(ctx, x, y) {
  px(ctx, x - 14, y - 4, 2, 4, wood[2]); px(ctx, x + 12, y - 4, 2, 4, wood[2]);
  px(ctx, x - 15, y - 25, 30, 22, wood[1]); px(ctx, x - 15, y - 25, 30, 1, wood[0]); px(ctx, x - 15, y - 4, 30, 1, wood[2]);
  px(ctx, x - 13, y - 23, 26, 18, slate[1]); px(ctx, x - 13, y - 23, 26, 1, slate[2]);
  pixelText(ctx, 'SAT', x, y - 21, cream[0]); pixelText(ctx, 'MARKET', x, y - 13, cream[0]);
  px(ctx, x - 11, y - 20, 2, 2, '#f2c230'); px(ctx, x + 9, y - 20, 2, 2, '#e77fb0');
}
