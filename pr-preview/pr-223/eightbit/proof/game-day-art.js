import { box } from './people.js';
import { signText } from './font.js';

// Game day in maroon and silver: the pennants the fans carry, the flags on the avenue's lamp
// posts, the banner strung across the bottom of the avenue and the stadium's light towers.
// Everything is flat color on whole pixels, and shrinks with distance up the avenue.
export const griz = { maroon: '#7a2436', dark: '#5c1a29', light: '#96384a', silver: '#c9cbc8', cream: '#f1ece0', stick: '#d8c9a4', cord: '#3a3136' };

// A pennant on a stick. x, y is the hand that holds it, f is the side the pennant flies to, k is
// how far away it is (1 on main street, a quarter at the top of the avenue) and the two frames
// are the tip lifting and dropping as the fan walks.
export function pennant(ctx, x, y, f = 1, k = 1, frame = 0) {
  const u = n => Math.max(1, Math.round(n * k)), stick = u(40), long = u(16), tall = u(11), top = y - stick;
  box(ctx, x, top, 1, stick, griz.stick);
  for (let c = 0; c < long; c++) {
    const h = Math.max(1, Math.round(tall * (1 - c / long))), drop = frame % 2 && c >= long / 2 ? 1 : 0;
    box(ctx, f > 0 ? x + 1 + c : x - 1 - c, top + Math.floor((tall - h) / 2) + drop, 1, h, long >= 8 && c >= 2 && c < 4 ? griz.silver : griz.maroon);
  }
}

// A flag hung from a lamp post on game day, on the side f of the post. x and base are the foot
// of the lamp and h its height, so the flags get smaller up the avenue with the lamps.
export function lampFlag(ctx, x, base, h, f = 1) {
  const post = h >= 60 ? 2 : h > 34 ? 1 : h > 20 ? 1 : 0, w = Math.max(2, Math.round(h * .15)), tall = Math.max(4, Math.round(h * .3));
  const top = base - h + Math.max(4, Math.round(h * .3)), left = f > 0 ? x + post + 2 : x - post - 1 - w;
  // the arm it hangs from
  box(ctx, f > 0 ? x + post + 1 : x - post - 1 - w, top - 1, w + 1, 1, griz.cord);
  box(ctx, left, top, w, tall, griz.maroon);
  if (w >= 5) {
    box(ctx, left, top + 2, w, 2, griz.silver); box(ctx, left + w - 1, top, 1, tall, griz.dark);
    // a swallowtail cut into the bottom edge
    const mid = left + Math.floor(w / 2);
    box(ctx, left, top + tall, Math.floor(w / 2) - 1, 2, griz.maroon); box(ctx, mid + 2, top + tall, w - Math.floor(w / 2) - 2, 2, griz.maroon);
    box(ctx, left + w - 1, top + tall, 1, 2, griz.dark);
  } else if (tall >= 6) box(ctx, left, top + 1, w, 1, griz.silver);
}

// The banner strung between the two lamps at the bottom of the avenue. x0 and x1 are the two
// posts and y is the top edge of the cloth.
export function streetBanner(ctx, x0, x1, y, words = 'GO GRIZ') {
  const left = x0 + 9, right = x1 - 9, w = right - left + 1, tall = 13;
  // the cords from each post to the corners of the cloth
  for (const [post, corner] of [[x0 + 3, left], [x1 - 3, right]]) {
    const n = Math.abs(corner - post);
    for (let i = 0; i <= n; i++) { box(ctx, post + Math.sign(corner - post) * i, y + 1, 1, 1, griz.cord); box(ctx, post + Math.sign(corner - post) * i, y + tall - 2, 1, 1, griz.cord); }
  }
  box(ctx, left, y, w, tall, griz.maroon);
  box(ctx, left, y, w, 1, griz.light); box(ctx, left, y + tall - 1, w, 1, griz.dark);
  box(ctx, left + 1, y + 1, w - 2, 1, griz.silver); box(ctx, left + 1, y + tall - 2, w - 2, 1, griz.silver);
  // a paw print at each end: a pad and three toes
  for (const px of [left + 6, right - 10]) {
    box(ctx, px, y + 6, 5, 3, griz.silver); box(ctx, px + 1, y + 9, 3, 1, griz.silver);
    box(ctx, px - 1, y + 4, 2, 2, griz.silver); box(ctx, px + 2, y + 3, 2, 2, griz.silver); box(ctx, px + 5, y + 4, 2, 2, griz.silver);
  }
  signText(ctx, words, Math.round((left + right + 1) / 2), y + 3, griz.cream, { bold: true });
}

// One of the stadium's light towers, seen from town over the tops of the pines: a rack of lamps
// on a pole. x is the pole and y the bottom of what shows above the trees.
export function stadiumLights(ctx, x, y, lit = true) {
  const frame = '#39424a', lamp = lit ? '#fff6d6' : '#aab2b4';
  box(ctx, x, y - 14, 1, 14, frame);
  box(ctx, x - 6, y - 22, 13, 8, frame);
  for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) box(ctx, x - 5 + col * 3, y - 21 + row * 3, 2, 2, lamp);
}
