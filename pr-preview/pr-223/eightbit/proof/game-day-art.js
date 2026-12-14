import { box } from './people.js';
import { signText, pixelText } from './font.js';

// Game day in maroon and silver: the pennants the fans carry, the flags on the avenue's lamp
// posts, the banner strung across the bottom of the avenue, and the parts of the stadium that change on
// game night: its light poles, the upper deck of the east side, the glass boxes and the screen.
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

// One of the stadium's light poles: a rack of lamps on a pole. x is the pole, y its foot and
// pole how tall it stands under the rack.
export function stadiumLights(ctx, x, y, lit = true, pole = 14) {
  const frame = '#39424a', lamp = lit ? '#fff6d6' : '#aab2b4';
  box(ctx, x, y - pole, 1, pole, frame);
  box(ctx, x - 6, y - pole - 8, 13, 8, frame);
  for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) box(ctx, x - 5 + col * 3, y - pole - 7 + row * 3, 2, 2, lamp);
}

// The upper deck of the east side, seen over the near stand's rim: silver bleachers on the two
// wings and the maroon seats of the middle block between them, with the steps in lighter lines.
// x0 to x1 is the top row and it widens by `spread` a side down to the bottom row. With a crowd
// in, every row fills with people in maroon, silver and white, the same every night.
const bleacher = { row: '#c9cbc8', shade: '#a9adab', step: '#e6e6e1', wall: '#b9b6ad' };
export function stadiumSeats(ctx, x0, x1, top, bottom, spread = 8, crowd = false) {
  const wing = Math.round((x1 - x0) * .15), m0 = x0 + wing, m1 = x1 - wing;
  for (let y = top; y < bottom; y++) {
    const out = Math.round(spread * (y - top) / (bottom - top)), left = x0 - out, w = x1 - x0 + out * 2, row = y - top;
    box(ctx, left, y, w, 1, row % 2 ? bleacher.shade : bleacher.row);
    box(ctx, m0, y, m1 - m0, 1, row % 2 ? griz.dark : griz.maroon);
    // the steps up each wing and through the middle block, and the low walls between them
    for (let x = left + 5; x < m0 - 2; x += 8) box(ctx, x, y, 1, 1, bleacher.step);
    for (let x = left + w - 6; x > m1 + 1; x -= 8) box(ctx, x, y, 1, 1, bleacher.step);
    for (let x = m0 + 13; x < m1 - 6; x += 13) box(ctx, x, y, 1, 1, griz.silver);
    box(ctx, m0 - 1, y, 1, 1, bleacher.wall); box(ctx, m1, y, 1, 1, bleacher.wall);
    if (crowd && row % 2 === 0) for (let x = left + 1; x < left + w - 1; x += 2) {
      const n = (x * 7 + y * 13) % 11;
      if (n < 9) box(ctx, x, y, 1, 1, n < 3 ? griz.light : n < 5 ? griz.cream : n < 7 ? griz.maroon : '#3b2a2e');
    }
  }
}

// The glass box on top of the upper deck: the white board that says MONTANA GRIZZLIES in maroon
// over two rows of glass, lit on game night. It is as wide as the words.
export function pressBox(ctx, x, y, w, lit = false) {
  box(ctx, x, y, w, 7, '#ecebe6'); box(ctx, x, y + 6, w, 1, griz.silver);
  pixelText(ctx, 'MONTANA GRIZZLIES', x + Math.floor(w / 2), y + 1, griz.maroon);
  box(ctx, x, y + 7, w, 8, '#d9d9d4');
  for (let row = 0; row < 2; row++) for (let wx = x + 1; wx + 4 <= x + w; wx += 5) box(ctx, wx, y + 8 + row * 4, 4, 3, lit ? '#f6c46e' : '#3b4a4d');
}

// The level under the upper deck: a concrete beam, a maroon band and the long row of glass along
// the stadium club and the boxes, lit on game night.
export function stadiumClub(ctx, x, y, w, lit = false) {
  box(ctx, x, y, w, 2, bleacher.wall); box(ctx, x, y + 1, w, 1, '#97958d');
  box(ctx, x, y + 2, w, 2, griz.maroon); box(ctx, x, y + 3, w, 1, griz.dark);
  box(ctx, x, y + 4, w, 6, '#39424a');
  for (let wx = x + 1; wx + 6 <= x + w; wx += 7) box(ctx, wx, y + 5, 6, 4, lit ? '#f6c46e' : '#7fa39a');
}

// The big screen at the south end, on its two legs. x, y is its top left corner and foot is
// where the legs stand. On game night it shows the score.
export function videoBoard(ctx, x, y, foot, lit = false) {
  box(ctx, x + 2, y + 9, 1, foot - y - 9, '#39424a'); box(ctx, x + 8, y + 9, 1, foot - y - 9, '#39424a');
  box(ctx, x, y, 11, 10, griz.dark); box(ctx, x, y, 11, 1, griz.maroon);
  box(ctx, x + 1, y + 2, 9, 6, lit ? '#2f6b4a' : '#2c3338');
  if (lit) { box(ctx, x + 1, y + 2, 9, 1, griz.maroon); box(ctx, x + 2, y + 4, 2, 3, griz.cream); box(ctx, x + 5, y + 5, 1, 1, griz.cream); box(ctx, x + 7, y + 4, 2, 3, griz.cream); }
}
