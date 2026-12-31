// Compact people for the arcade proof area.
// Standing and walking frames reproduce the ac1533b drawing of Taylor block for block.
// The only deliberate change is that the old rectangular shadow bar is gone.
// Every other pose is authored from the same blocks, so nothing stretches.

export function box(ctx, x, y, w, h, color) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export const looks = {
  taylor: {
    name: 'Taylor', skin: '#d5aa86', skinLight: '#e5bd9a', beard: '#684c3b', eye: '#253b3c',
    shirt: '#82b5d9', shirtLight: '#b7d8e9', shirtHem: '#d3e5ee', shirtMid: '#a4cfe6', shirtDark: '#669ec9', sleeve: '#94c3e1', sleeveSide: '#a9d0e7',
    hood: '#b8d8e9', hoodDark: '#7caace', shorts: '#253039', legs: 'skin', shoes: '#ef553e', bison: true, hair: null,
  },
  rae: {
    name: 'Rae', skin: '#8a5a40', skinLight: '#9c6a4e', beard: null, eye: '#1d1a22',
    shirt: '#e1ad49', shirtLight: '#f0c873', shirtHem: '#f6dc9c', shirtMid: '#e9bb5d', shirtDark: '#c08f32', sleeve: '#e6b453', sleeveSide: '#edc067',
    hood: '#f0c873', hoodDark: '#c08f32', shorts: '#2e3b52', legs: '#2e3b52', shoes: '#f1ead6', bison: false, hair: '#261f2c', hairLight: '#3a2f40', curls: true,
  },
  sam: {
    name: 'Sam', skin: '#e2b38f', skinLight: '#efc6a4', beard: null, eye: '#25272d',
    shirt: '#2f5a46', shirtLight: '#43785b', shirtHem: '#f3dfb0', shirtMid: '#3b6a52', shirtDark: '#1f3f33', sleeve: '#356450', sleeveSide: '#43785b',
    hood: '#43785b', hoodDark: '#1f3f33', shorts: '#3a2f2a', legs: '#3a2f2a', shoes: '#1f2632', bison: false, hair: '#8c4738', hairLight: '#a65a48', apron: '#f3dfb0',
  },
  // Arcade regulars, built from the same blocks with their own colors.
  jo: {
    name: 'Jo', skin: '#efc3a0', skinLight: '#f8d6b8', beard: null, eye: '#2a2430',
    shirt: '#8a5fb0', shirtLight: '#a881c9', shirtHem: '#d9c8ea', shirtMid: '#9a70bd', shirtDark: '#6b4790', sleeve: '#9468b8', sleeveSide: '#a37ac3',
    hood: '#a881c9', hoodDark: '#6b4790', shorts: '#4a6a8f', legs: '#4a6a8f', shoes: '#f2f0e6', bison: false, hair: '#d9a648', hairLight: '#ecc46c',
  },
  ash: {
    name: 'Ash', skin: '#b78260', skinLight: '#c99573', beard: '#3a2a22', eye: '#1f2228',
    shirt: '#c8453d', shirtLight: '#de6a5c', shirtHem: '#f0b0a8', shirtMid: '#d45a4e', shirtDark: '#98322c', sleeve: '#d0544a', sleeveSide: '#d96558',
    hood: '#de6a5c', hoodDark: '#98322c', shorts: '#2a2d3a', legs: '#2a2d3a', shoes: '#e3ac4f', bison: false, hair: '#1f1a1c', hairLight: '#33292c',
  },
};

// Body landmarks in native pixels, measured up from the feet. Shared by every pose and by every prop.
export const body = { height: 46, head: [-46, -27], torso: [-29, -11], hips: -12, knee: -7, shoulder: -27 };

const legColor = look => look.legs === 'skin' ? look.skin : look.legs;
// Hands share the skin tone. Tests swap in a marker color to find them.
const handColor = look => look.hand || look.skin;

// A pose is drawn in two parts. The body sorts by the feet. Hands that rest on a surface
// sort with that surface, so a counter can hide the legs behind it but not the hands on top.
let only = null;

// A child is everybody's own blocks with some rows and columns of pixels left out, so the same
// drawing comes out smaller in every pose and in whatever they have on: a head a little smaller
// than a grown up's but big for the body under it, a short body, narrow shoulders, thin arms and
// short legs. look.kid is how old they are. Pip at eight comes out 31 tall where a grown up is 46,
// and Theo at six 28. Rows count up from the feet and columns out from the middle, so what's left
// closes up toward the ground and toward the middle. The head keeps the columns its eyes and nose
// are in, so it has columns of its own, which depend on the way it faces.
const eight = [-45, -39, -33, -28, -26, -24, -22, -20, -18, -16, -14, -10, -8, -6, -2];
const childFits = { 8: { rows: eight }, 6: { rows: [...eight, -42, -13, -9] } };
const bodyColumns = [-13, -12, -8, -6, -3, 3, 6, 8, 12, 13];
const headColumns = { down: [-6, 6], up: [-6, 6], left: [-2, 4], right: [-4, 2] };
// the child being drawn and the columns in use, both empty for a grown up
let fit = null, columns = bodyColumns;
const leftOut = (list, from, to) => { let n = 0; for (const d of list) if (d >= from && d < to) n++; return n; };
// where an edge at x or at y ends up once the columns or rows are left out
const fitX = (x, list = columns) => x > 0 ? x - leftOut(list, 0, x) : x + leftOut(list, x, 0);
const fitY = (y, rows = fit.rows) => y < 0 ? y + leftOut(rows, y, 0) : y;
function fitBox(ctx, x, y, w, h, color) {
  if (!fit) return box(ctx, x, y, w, h, color);
  const x0 = fitX(Math.round(x)), y0 = fitY(Math.round(y));
  box(ctx, x0, y0, fitX(Math.round(x + w)) - x0, fitY(Math.round(y + h)) - y0, color);
}
// Something a child holds, or a pattern on what they wear, keeps its own size: it's drawn whole,
// moved to where the fitted point x, y is.
function whole(ctx, x, y, draw) {
  if (!fit) return draw();
  const was = fit, dx = fitX(x) - x, dy = fitY(y) - y;
  fit = null; ctx.save(); ctx.translate(dx, dy); draw(); ctx.restore(); fit = was;
}
// For whatever another file draws on someone. A point on a grown up, x out from the middle and y
// up from the feet, is here on this look: the same place for a grown up, the fitted one for a child.
export function fitPoint(look, x, y) {
  const child = childFits[look.kid];
  return child ? [fitX(x, bodyColumns), fitY(y, child.rows)] : [x, y];
}
// And something drawn over the head by another file, a hood or a wool hat, drawn for someone whose
// feet are at x, y: this is ctx for a grown up, and for a child a stand in for it that leaves out
// the same rows and columns of the head, so the hat comes out the size of the head it's on.
export function sizedFor(ctx, look, x, y, direction = 'down') {
  const child = childFits[look.kid];
  if (!child) return ctx;
  const list = headColumns[direction] || headColumns.down;
  return {
    get fillStyle() { return ctx.fillStyle; }, set fillStyle(color) { ctx.fillStyle = color; },
    fillRect(rx, ry, w, h) {
      const x0 = fitX(rx - x, list), y0 = fitY(ry - y, child.rows), x1 = fitX(rx + w - x, list), y1 = fitY(ry + h - y, child.rows);
      if (x1 > x0 && y1 > y0) ctx.fillRect(x + x0, y + y0, x1 - x0, y1 - y0);
    },
  };
}

// How far down a pose sets the body to bring a row of it to the water or the floor: n for a grown
// up, and for a child as far as brings the same row of their shorter body to the same place.
const sunk = n => fit ? -fitY(-n) : n;

const b = (ctx, x, y, w, h, c) => { if (only !== 'hands') fitBox(ctx, x, y, w, h, c); };
const hb = (ctx, x, y, w, h, look) => { if (only !== 'body') fitBox(ctx, x, y, w, h, handColor(look)); };

function hair(ctx, look, direction) {
  if (!look.hair) return;
  if (look.flowing) return flowing(ctx, look, direction);
  const c = look.hair;
  // Long hair falls past the shoulders, behind the head from the front and down the back.
  if (look.long) {
    if (direction === 'up') b(ctx, -9, -44, 19, 22, c);
    else if (direction === 'left' || direction === 'right') { const m = (x, w) => direction === 'left' ? x : -x - w + 1; b(ctx, m(3, 7), -43, 7, 20, c); }
    else { b(ctx, -11, -43, 4, 19, c); b(ctx, 8, -43, 4, 19, c); }
  }
  if (direction === 'up') {
    // Rounded at the crown, cut short so the nape shows above the collar.
    b(ctx, -8, -45, 17, 11, c); b(ctx, -7, -47, 15, 2, c); b(ctx, -5, -48, 11, 1, c);
    b(ctx, -8, -34, 3, 3, c); b(ctx, 6, -34, 3, 3, c); b(ctx, -4, -34, 9, 1, c);
    b(ctx, -4, -46, 6, 1, look.hairLight || c);
    if (look.curls) { for (const [x, y] of [[-10, -46], [8, -46], [-10, -40], [8, -40], [-9, -35], [7, -35]]) b(ctx, x, y, 3, 4, c); for (let i = 0; i < 4; i++) b(ctx, -8 + i * 5, -50 + (i % 2), 4, 3, c); }
    return;
  }
  const hl = look.hairLight || c;
  if (direction === 'left' || direction === 'right') {
    // mirrored so the hair always covers the back of the head
    const m = (x, w) => direction === 'left' ? x : -x - w + 1;
    b(ctx, m(-6, 15), -48, 15, 6, c); b(ctx, m(2, 7), -43, 7, 10, c); b(ctx, m(-3, 6), -47, 6, 1, hl);
    if (look.curls) { for (const x of [-7, -3, 1, 5]) b(ctx, m(x, 4), -50, 4, 2, c); b(ctx, m(9, 2), -46, 2, 12, c); b(ctx, m(7, 3), -34, 3, 3, c); }
  } else {
    b(ctx, -9, -48, 19, 6, c); b(ctx, -9, -43, 3, 8, c); b(ctx, 7, -43, 3, 8, c); b(ctx, -5, -47, 7, 1, hl);
    if (look.curls) { for (const x of [-10, -6, -2, 2, 6]) b(ctx, x, -50, 4, 2, c); b(ctx, -11, -46, 2, 11, c); b(ctx, 10, -46, 2, 11, c); b(ctx, -10, -36, 3, 3, c); b(ctx, 8, -36, 3, 3, c); }
  }
}

// Pigtails: a bunch of hair tied out at each side of the head, a tie in a color of its own where
// each leaves the head. From the front and the back there's one each side. Side on there's the
// near one, hanging behind the ear to the shoulder.
function pigtails(ctx, look, direction) {
  const c = look.hair, tie = look.tie || '#e3ac4f';
  if (direction === 'left' || direction === 'right') {
    const r = (x, y, w, h, col) => b(ctx, direction === 'left' ? x : -x - w + 1, y, w, h, col);
    r(4, -37, 4, 2, tie); r(4, -35, 5, 5, c); r(5, -30, 3, 2, c); r(9, -34, 1, 3, c);
    return;
  }
  for (const s of [-1, 1]) {
    const r = (x, y, w, h, col) => b(ctx, s < 0 ? x : -x - w + 1, y, w, h, col);
    r(-13, -42, 3, 8, c); r(-14, -40, 1, 4, c); r(-12, -34, 2, 1, c);
    r(-10, -40, 1, 3, tie);
  }
}

// Long hair in soft waves: a side part with the bangs swept across, locks that frame the face and
// fall past the shoulders with a wave at the edge and the ends curling, and a shine down them.
function flowing(ctx, look, direction) {
  const c = look.hair, hl = look.hairLight || c, dk = look.hairDark || mixDark(c);
  // close to the head on top, fuller from the ears down
  const crown = r => { r(-5, -49, 11, 1, c); r(-7, -48, 15, 1, c); r(-9, -47, 19, 3, c); };
  if (direction === 'up') {
    crown((x, y, w, h, col) => b(ctx, x, y, w, h, col));
    b(ctx, -10, -44, 21, 10, c); b(ctx, -11, -38, 23, 10, c); b(ctx, -12, -35, 1, 4, c); b(ctx, 12, -35, 1, 4, c);
    b(ctx, -10, -28, 21, 2, c); b(ctx, -9, -26, 8, 1, c); b(ctx, 2, -26, 8, 1, c); b(ctx, -8, -25, 5, 1, c); b(ctx, 4, -25, 5, 1, c);
    b(ctx, -6, -48, 5, 1, hl);
    for (const [x, y, h] of [[-6, -45, 5], [3, -45, 6], [-8, -36, 6], [7, -37, 6], [0, -33, 5]]) b(ctx, x, y, 1, h, hl);
    for (const [x, y, h] of [[-2, -41, 6], [4, -32, 4], [-5, -30, 3]]) b(ctx, x, y, 1, h, dk);
    return;
  }
  if (direction === 'left' || direction === 'right') {
    // drawn facing left and mirrored, so the long hair always falls down the back
    const r = (x, y, w, h, col) => b(ctx, direction === 'left' ? x : -x - w + 1, y, w, h, col);
    crown(r);
    r(-9, -44, 5, 2, c); r(-9, -42, 2, 1, c);
    r(1, -44, 9, 9, c); r(2, -36, 8, 10, c); r(10, -41, 1, 4, c); r(10, -33, 1, 4, c); r(3, -26, 6, 1, c); r(4, -25, 4, 1, c);
    r(-5, -48, 5, 1, hl); r(4, -43, 1, 7, hl); r(7, -33, 1, 5, hl);
    r(8, -40, 1, 4, dk); r(4, -30, 1, 3, dk);
    return;
  }
  // from the front the locks frame the face and lie over the shoulders
  for (const s of [-1, 1]) {
    const r = (x, y, w, h, col) => b(ctx, s < 0 ? x : -x - w + 1, y, w, h, col);
    r(-10, -46, 3, 10, c); r(-12, -40, 3, 14, c); r(-10, -37, 2, 11, c); r(-13, -36, 1, 4, c); r(-13, -30, 1, 3, c);
    r(-11, -26, 3, 1, c); r(-10, -25, 2, 1, c);
    r(-11, -38, 1, 6, hl); r(-12, -30, 1, 3, dk);
  }
  crown((x, y, w, h, col) => b(ctx, x, y, w, h, col));
  // the part is just right of center and the bangs sweep across to the left temple
  b(ctx, -9, -44, 10, 1, c); b(ctx, 3, -44, 7, 1, c); b(ctx, -9, -43, 6, 1, c); b(ctx, -9, -42, 3, 1, c); b(ctx, 7, -43, 3, 2, c);
  b(ctx, -6, -48, 5, 1, hl); b(ctx, -5, -44, 3, 1, hl); b(ctx, 4, -47, 3, 1, hl);
}

function head(ctx, look, direction, side, facing) {
  // a child's head leaves out columns of its own, clear of the eyes and the nose
  const were = columns; if (fit) columns = headColumns[direction];
  face(ctx, look, direction, side, facing);
  columns = were;
}
function face(ctx, look, direction, side, facing) {
  const small = Boolean(fit) || look.nose === 'small';
  b(ctx, -8, -43, 17, 16, look.skin); b(ctx, -5, -46, 11, 4, look.skin);
  b(ctx, -5, -43, 7, 2, look.skinLight);
  if (direction !== 'up') {
    if (look.beard) {
      b(ctx, side ? facing < 0 ? -8 : 1 : -7, -33, side ? 8 : 15, 7, look.beard);
      b(ctx, side ? facing < 0 ? -6 : 2 : -4, -27, side ? 5 : 9, 3, look.beard);
    }
    const eye = direction === 'left' ? -7 : direction === 'right' ? 5 : -4;
    b(ctx, eye, -36, 2, 2, look.eye);
    if (direction === 'down') {
      b(ctx, 4, -36, 2, 2, look.eye);
      if (look.lips) { b(ctx, -1, -31, 3, 1, look.lips); b(ctx, -2, -32, 1, 1, look.lips); b(ctx, 2, -32, 1, 1, look.lips); }
      // a child's mouth is a short line, so it doesn't read as a moustache on a small face
      else if (fit) b(ctx, -1, -31, 3, 1, '#6b3f35');
      else b(ctx, -3, -31, 7, 2, look.beard ? look.skin : '#6b3f35');
    } else if (!look.beard) b(ctx, facing < 0 ? -6 : 4, -31, look.lips ? 2 : 3, 1, look.lips || '#6b3f35');
    if (side) b(ctx, facing < 0 ? (small ? -10 : -11) : 8, -35, small ? 2 : 3, small ? 3 : 4, look.skin);
    // taller eyes read softer, with thin brows above them a shade of the hair, and a little color
    // on the cheeks
    if (look.eyes === 'tall') {
      if (direction === 'down') { b(ctx, -4, -37, 2, 1, look.eye); b(ctx, 4, -37, 2, 1, look.eye); }
      else b(ctx, eye, -37, 2, 1, look.eye);
    }
    if (look.brows) {
      if (direction === 'down') { b(ctx, -5, -40, 3, 1, look.brows); b(ctx, 4, -40, 3, 1, look.brows); }
      else b(ctx, facing < 0 ? eye - 1 : eye, -40, 3, 1, look.brows);
    }
    if (look.blush) {
      if (direction === 'down') { b(ctx, -7, -33, 2, 1, look.blush); b(ctx, 6, -33, 2, 1, look.blush); }
      else b(ctx, facing < 0 ? eye + 2 : eye - 3, -33, 2, 1, look.blush);
    }
  }
  hair(ctx, look, direction);
  if (look.pigtails && look.hair) pigtails(ctx, look, direction);
  if (look.beanie) beanie(ctx, look); else if (look.hat) hat(ctx, look);
  if (look.helmet) { b(ctx, -9, -51, 19, 6, look.helmet); b(ctx, -7, -52, 15, 1, look.helmet); b(ctx, -10, -46, 21, 2, mixDark(look.helmet)); b(ctx, -5, -50, 6, 1, '#ffffff'); }
  if (look.glasses && direction !== 'up') glasses(ctx, look, direction);
}

// Thin frames round the eyes, a bridge between them from the front, one lens side on.
function glasses(ctx, look, direction) {
  const c = look.glasses === true ? '#2a2622' : look.glasses;
  const lens = x => { b(ctx, x, -38, 6, 1, c); b(ctx, x, -34, 6, 1, c); b(ctx, x, -37, 1, 3, c); b(ctx, x + 5, -37, 1, 3, c); };
  if (direction === 'down') { lens(-6); lens(2); b(ctx, 0, -36, 2, 1, c); return; }
  lens(direction === 'left' ? -9 : 3);
  b(ctx, direction === 'left' ? -3 : 0, -36, 3, 1, c);
}
const mixDark = c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * .75).toString(16).padStart(2, '0')).join('');

// A wide brimmed sun hat with a band, the same from every side.
function hat(ctx, look) {
  const c = look.hat === true ? '#daa34d' : look.hat;
  b(ctx, -8, -53, 17, 7, c); b(ctx, -6, -54, 13, 1, c); b(ctx, -8, -48, 17, 2, look.hatBand || '#8a5a32');
  b(ctx, -14, -46, 29, 3, c); b(ctx, -14, -44, 29, 1, '#b8873a');
}

// A knit beanie pulled down to the brows, with a folded cuff and a pom on top, the same from every
// side. It goes on over the hair, so long hair and curls still show below it, and it takes the
// place of a sun hat.
function beanie(ctx, look) {
  const c = look.beanie === true ? '#c8453d' : look.beanie, cuff = look.beanieCuff || mixDark(c);
  b(ctx, -9, -50, 19, 6, c); b(ctx, -7, -52, 15, 2, c); b(ctx, -4, -53, 9, 1, c);
  b(ctx, -9, -45, 19, 3, cuff);
  b(ctx, -2, -55, 5, 2, look.beaniePom || '#f4f0e2');
}

// A cane in the near hand, its crook under the palm.
function cane(ctx, look, x) {
  if (only === 'hands') return;
  box(ctx, x + 1, -11, 2, 11, '#b99c74'); box(ctx, x - 1, -12, 5, 2, '#b99c74'); box(ctx, x + 1, -1, 2, 1, '#7c6648');
}

// A bigger build is two pixels wider each side from the front and rounder in front side on. A
// slim build is a pixel narrower each side.
const girth = look => look.build === 'big' ? 2 : look.build === 'slim' ? -1 : 0;
function hoodie(ctx, look, direction, side) {
  const g = girth(look), left = side ? -7 - Math.max(0, g) : -10 - g, width = side ? 15 + Math.max(0, g) * 2 + Math.min(0, g) : 21 + g * 2;
  if (look.fitted) return fitted(ctx, look, direction, left, width);
  if (look.style) {
    // a plain top, then whatever goes over it
    b(ctx, left, -29, width, 18, look.shirt);
    b(ctx, left + 1, -27, 6, 4, look.shirtLight); b(ctx, left + width - 2, -26, 2, 14, look.shirtDark);
    garment(ctx, look, left, -29, width, 18, direction);
  } else {
    b(ctx, left, -29, width, 18, look.shirt);
    b(ctx, left, -27, 8, 5, look.shirtLight); b(ctx, 1, -22, side ? 6 : 9, 7, look.shirtMid);
    b(ctx, -6, -17, 8, 4, look.shirtHem); b(ctx, -2, -28, 5, 4, look.shirtDark);
  }
  if (direction === 'down' && look.bison) {
    b(ctx, -4, -23, 8, 4, '#edf0e8'); b(ctx, 3, -24, 3, 4, '#edf0e8');
    b(ctx, -4, -19, 2, 2, '#edf0e8'); b(ctx, 2, -19, 2, 2, '#edf0e8');
  }
  if (direction === 'down' && look.apron) { b(ctx, -6, -22, 13, 11, look.apron); b(ctx, -6, -22, 13, 1, '#fbf0d0'); }
}

// What goes over a plain top, on the torso's own rectangle so it reads the same in every pose: a
// flannel's check, stripes, a quilted vest with the shirt's sleeves showing, an open jacket over the
// shirt, a button up's collar, or a jersey's bands and its number. Fronts, zips and collars only
// show from the front. A jersey's number shows front and back, and side on it's a block on the sleeve.
const jerseyDigits = ['111101101101111', '010110010010111', '110001010100111', '110001010001110', '101101111001001', '111100110001110', '011100111101111', '111001010010010', '111101111101111', '111101111001110'];
const mixLight = (c, k = .25) => '#' + [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
function garment(ctx, look, left, top, width, height, direction) {
  // on a child the pattern keeps its own size and goes on the torso's fitted rectangle
  if (fit) {
    const was = fit, x = fitX(left), y = fitY(top), w = fitX(left + width) - x, h = fitY(top + height) - y;
    fit = null; garment(ctx, look, x, y, w, h, direction); fit = was;
    return;
  }
  const front = direction === 'down', right = left + width, style = look.style;
  if (style === 'plaid') {
    const line = look.check || mixDark(look.shirt);
    for (let x = left + 2; x < right; x += 4) b(ctx, x, top, 1, height, line);
    for (let y = top + 2; y < top + height; y += 4) b(ctx, left, y, width, 1, line);
    for (let x = left + 2; x < right; x += 4) for (let y = top + 2; y < top + height; y += 4) b(ctx, x, y, 1, 1, mixDark(line));
  } else if (style === 'stripes') {
    for (let y = top + 2; y < top + height; y += 3) b(ctx, left, y, width, 1, look.stripe || mixLight(look.shirt, .55));
  } else if (style === 'vest') {
    const v = look.vest, dark = mixDark(v);
    b(ctx, left, top + 1, width, height - 1, v); b(ctx, left + 1, top + 2, 5, 3, mixLight(v, .2));
    for (let y = top + 5; y < top + height - 1; y += 4) b(ctx, left, y, width, 1, dark);
    b(ctx, right - 2, top + 3, 2, height - 4, dark);
    if (front) { b(ctx, 0, top + 2, 1, height - 2, dark); b(ctx, -3, top + 1, 7, 2, look.shirt); }
  } else if (style === 'jacket') {
    const j = look.jacket, dark = mixDark(j);
    b(ctx, left, top, width, height, j); b(ctx, left + 1, top + 2, 5, 4, mixLight(j, .2)); b(ctx, right - 2, top + 3, 2, height - 3, dark);
    if (front) { b(ctx, -3, top, 7, height, look.shirt); b(ctx, -4, top + 2, 1, height - 2, dark); b(ctx, 4, top + 2, 1, height - 2, dark); }
  } else if (style === 'jersey') {
    // a team jersey: a band at each shoulder and round the hem, and the number front and back.
    // On a short torso, a child's, the bands are thinner and the number sits right under them.
    const trim = look.trim || mixLight(look.shirt, .6), mid = left + (width >> 1), short = height < 14, drop = short ? 2 : 5;
    b(ctx, left, top + 1, short ? 2 : 3, short ? 1 : 2, trim); b(ctx, right - (short ? 2 : 3), top + 1, short ? 2 : 3, short ? 1 : 2, trim);
    b(ctx, left, top + height - (short ? 2 : 3), width, 1, trim);
    if (direction === 'down' || direction === 'up') {
      const digits = String(look.number ?? ''), x0 = mid - Math.floor((digits.length * 4 - 1) / 2);
      [...digits].forEach((d, n) => { for (let i = 0; i < 15; i++) if (jerseyDigits[d][i] === '1') b(ctx, x0 + n * 4 + (i % 3), top + drop + Math.floor(i / 3), 1, 1, trim); });
    } else b(ctx, mid - 1, top + drop, 3, short ? 3 : 5, trim);
  } else if (style === 'collar' && front) {
    const collar = look.collar || mixLight(look.shirt, .45);
    b(ctx, -4, top + 2, 3, 2, collar); b(ctx, 2, top + 2, 3, 2, collar); b(ctx, 0, top + 3, 1, height - 4, look.shirtDark);
    for (let y = top + 6; y < top + height - 1; y += 4) b(ctx, 0, y, 1, 1, collar);
  }
}

// A fitted top tucked into the jeans with a belt, so the legs look longer than under a hoodie,
// with a scoop neck and a little gold pendant from the front.
function fitted(ctx, look, direction, left, width) {
  b(ctx, left, -29, width, 13, look.shirt);
  b(ctx, left + 1, -27, 5, 4, look.shirtLight); b(ctx, left + width - 2, -26, 2, 9, look.shirtDark);
  b(ctx, left + 1, -16, width - 2, 1, look.belt || '#5a3a2a');
  if (direction === 'down') {
    b(ctx, 0, -16, 2, 1, '#e3c06a');
    b(ctx, -3, -27, 7, 1, look.skin); b(ctx, -2, -26, 5, 1, look.skin); b(ctx, 0, -25, 1, 1, '#e3c06a');
  }
}

// The hood sits over the back of the neck, so it draws after the head. A fitted top has none.
function hood(ctx, look) { if (look.fitted || look.style) return; b(ctx, -9, -29, 19, 6, look.hood); b(ctx, -6, -24, 13, 3, look.hoodDark); }
function apronTies(ctx, look) { if (look.apron) { b(ctx, -10, -19, 21, 2, look.apron); b(ctx, 0, -18, 2, 4, look.apron); } }

// The pizza box from ac1533b, with its P drawn on the pixel grid instead of a font.
const pizzaP = '110101110100100';
function pizzaBox(ctx, x, y) {
  b(ctx, x, y, 22, 10, '#80664a'); b(ctx, x + 2, y + 2, 18, 6, '#e2bd85');
}
function pizzaFront(ctx, px) {
  pizzaBox(ctx, px, -24);
  for (let i = 0; i < 15; i++) if (pizzaP[i] === '1') b(ctx, px + 10 + (i % 3), -21 + Math.floor(i / 3), 1, 1, '#9b5f4b');
  b(ctx, px + 6, -15, 10, 3, '#d2a282');
}

// ac1533b standing and walking frames. Carrying holds the pizza box like the original.
export function standing(ctx, look, direction = 'down', frame = 0, carry = false, hold = null, gait = null) {
  // a jog takes long strides, Shirley's shuffle tiny ones
  // A child takes short steps. Their legs and arms are fitted where they hang and then swing whole,
  // a pixel up or down, so a block never stretches over a row that's left out.
  const child = Boolean(fit), reach = child ? 1 : gait === 'jog' ? 3 : gait === 'shuffle' ? 1 : 2, swung = [0, reach, 0, -reach][frame % 4], g = girth(look);
  const step = child ? 0 : swung;
  const swing = (dy, draw) => { if (child && dy) { ctx.save(); ctx.translate(0, dy); draw(); ctx.restore(); } else draw(); };
  const side = direction === 'left' || direction === 'right';
  const facing = direction === 'left' ? -1 : 1;
  swing(-swung, () => b(ctx, -7, -14, 6, 13 - step, legColor(look))); swing(swung, () => b(ctx, 2, -14, 6, 11 + step, legColor(look)));
  b(ctx, -8, -16, 8, 8, look.shorts); b(ctx, 1, -16, 8, 8, look.shorts);
  swing(-swung, () => b(ctx, -9, -3 - step, 9, 4, look.shoes)); swing(swung, () => b(ctx, 2, -3 + step, 9, 4, look.shoes));
  if (carry && direction === 'up') pizzaBox(ctx, 7, -30);
  hoodie(ctx, look, direction, side);
  if (!side) {
    const lift = hold && direction === 'down' && hold !== 'bag' && hold !== 'broom';
    swing(swung, () => b(ctx, -14 - g, -27 + step, 5, 15, look.sleeve));
    if (lift) { b(ctx, 11 + g, -27, 5, 8, look.sleeve); b(ctx, 8 + g, -22 - (hold === 'food' && frame % 2 ? 6 : 0), 6, 5, look.sleeve); }
    else swing(carry ? 0 : -swung, () => b(ctx, 11 + g, carry ? -22 : -27 - step, 5, carry ? 8 : 15, look.sleeve));
    swing(swung, () => hb(ctx, -14 - g, -13 + step, 5, 4, look));
    if (lift) hb(ctx, 6 + g, -23 - (hold === 'food' && frame % 2 ? 6 : 0), 4, 4, look); else swing(carry ? 0 : -swung, () => hb(ctx, 11 + g, carry ? -15 : -13 - step, 5, 4, look));
    if (look.cane && direction === 'down') cane(ctx, look, 12);
  } else if (gait === 'jog' || gait === 'shuffle') {
    // arms bent at the elbow pumping. Shirley's elbows stick out behind and flap.
    const m = (vx, w) => facing > 0 ? vx : -vx - w, pump = frame % 2;
    if (gait === 'shuffle') { b(ctx, m(-14 - pump, 8), -26 + pump, 8, 4, look.sleeveSide); b(ctx, m(-8, 14), -23, 14, 3, look.sleeveSide); hb(ctx, m(5, 3), -25 + pump, 3, 3, look); }
    else { b(ctx, m(pump ? 1 : 4, 5), -27, 5, 7, look.sleeveSide); b(ctx, m(pump ? 3 : 7, 6), pump ? -22 : -24, 6, 4, look.sleeveSide); hb(ctx, m(pump ? 8 : 12, 3), pump ? -22 : -24, 3, 3, look); }
  } else if (hold) {
    // the near arm bends at the elbow and holds something out in front: a rod up high, a leash low
    const m = (vx, w) => facing > 0 ? vx : -vx - w;
    const high = hold === 'rod' || hold === 'book' || hold === 'cup' || (hold === 'food' && frame % 2);
    b(ctx, m(5, 5), -27, 5, 8, look.sleeveSide);
    b(ctx, m(8, 6), high ? -24 : -20, 6, 4, look.sleeveSide);
    hb(ctx, m(13, 4), high ? -25 : -20, 4, 4, look);
    if (hold !== 'rod' && hold !== 'leash') held(ctx, hold, m, high ? -25 : -20, frame);
  } else {
    const arm = facing < 0 ? -9 : 6;
    swing(carry ? 0 : swung, () => { b(ctx, arm, carry ? -23 : -27 + step, 5, carry ? 9 : 15, look.sleeveSide); hb(ctx, arm, carry ? -15 : -13 + step, 5, 4, look); });
    if (look.cane) cane(ctx, look, arm + 1);
  }
  head(ctx, look, direction, side, facing);
  if (direction === 'up') { hood(ctx, look); apronTies(ctx, look); }
  if (carry && direction !== 'up') pizzaFront(ctx, direction === 'left' ? -29 : direction === 'down' ? -10 : 7);
  if (hold && direction === 'down') held(ctx, hold, (vx, w) => vx, hold === 'bag' || hold === 'broom' ? -13 : hold === 'food' && frame % 2 ? -29 : -23, frame, g);
}

// Things people carry, at the hand: a coffee, a Basal takeout bag, a book, a sandwich or wrap,
// and a broom.
function held(ctx, hold, m, y, frame, g = 0) {
  const at = (vx, vy, w, h, c) => b(ctx, m(vx, w), vy, w, h, c);
  // a cup, a book and a bite to eat are the same size in a child's hand. A bag and a broom are
  // fitted with the child, so a bag doesn't drag on the ground.
  if (fit && (hold === 'cup' || hold === 'book' || hold === 'food')) return whole(ctx, m(13 + g, 4), y, () => held(ctx, hold, m, y, frame, g));
  if (hold === 'cup') { at(13 + g, y - 5, 4, 6, '#f4f0e6'); at(13 + g, y - 3, 4, 2, '#8a5a3a'); at(13 + g, y - 6, 4, 1, '#3a2a22'); }
  else if (hold === 'bag') { at(10 + g, y + 3, 8, 9, '#c79a5e'); at(10 + g, y + 3, 8, 1, '#a8804a'); at(12 + g, y + 6, 4, 3, '#3f6b4a'); }
  else if (hold === 'book') { at(12 + g, y - 6, 6, 7, '#7a3a3a'); at(13 + g, y - 5, 4, 5, '#efe6cf'); }
  else if (hold === 'food') { at(12 + g, y - 2, 7, 4, '#d9b26a'); at(12 + g, y - 2, 7, 1, '#6a9a4a'); at(13 + g, y + 1, 5, 1, '#c84a3a'); }
  else if (hold === 'broom') {
    for (let i = 0; i < 20; i++) at(12 + g + Math.round(i / 3), y - 14 + i, 2, 1, '#b08a5a');
    at(14 + g, y + 6, 9, 3, '#d9c27a'); at(14 + g, y + 9, 9, 1, '#b89a52');
  }
}

// Sitting on a bench facing the camera. The compact legs barely fold, so the body drops only
// two pixels: the thighs come toward us as a wide block, the shins hang to the ground and
// the hands rest on the knees.
export function seatFront(ctx, look, frame = 0, hold = null) {
  const tap = frame % 2, g = girth(look);
  b(ctx, -7, -9, 6, 8, legColor(look)); b(ctx, 2, -9, 6, 8, legColor(look));
  b(ctx, -9, -16, 19, 8, look.shorts); b(ctx, -9, -10, 19, 1, look.shorts);
  b(ctx, -8, -3, 8, 4, look.shoes); b(ctx, 2, -3 - tap, 8, 4, look.shoes);
  ctx.save(); ctx.translate(0, 2);
  hoodie(ctx, look, 'down', false);
  b(ctx, -14 - g, -27, 5, 12, look.sleeve); b(ctx, 11 + g, -27, 5, 12, look.sleeve);
  b(ctx, -12 - g, -17, 5, 3, look.sleeve);
  hb(ctx, -9, -16, 5, 3, look);
  // eating: the takeout box on the lap and a bite going up; reading: a book held up
  if (hold === 'food') { b(ctx, -6, -16, 13, 4, '#c79a5e'); b(ctx, -5, -16, 11, 1, '#f1e6cf'); b(ctx, 8 + g, tap ? -26 : -18, 5, tap ? 11 : 3, look.sleeve); hb(ctx, 5 + g, tap ? -30 : -16, 5, 3, look); if (tap) b(ctx, 4, -31, 4, 2, '#d9b26a'); }
  else if (hold === 'book') { b(ctx, 8 + g, -21, 5, 6, look.sleeve); b(ctx, -4, -25, 12, 8, '#3f5a7a'); b(ctx, -3, -24, 10, 6, '#efe6cf'); b(ctx, 2, -24, 1, 6, '#3f5a7a'); hb(ctx, 5, -19, 5, 3, look); }
  else if (hold === 'cup') { b(ctx, 8 + g, -17, 5, 3, look.sleeve); hb(ctx, 5, -16, 5, 3, look); b(ctx, 6, -21, 4, 5, '#f4f0e6'); b(ctx, 6, -19, 4, 2, '#8a5a3a'); }
  else { b(ctx, 8 + g, -17, 5, 3, look.sleeve); hb(ctx, 5, -16, 5, 3, look); }
  head(ctx, look, 'down', false, 1);
  if (look.cane) { box(ctx, 14, -18, 2, 18, '#b99c74'); box(ctx, 12, -19, 5, 2, '#b99c74'); }
  ctx.restore();
}

// The body from the hips up, side on, for poses where the legs do something of their own.
function upperSide(ctx, look, direction, arms) {
  const facing = direction === 'left' ? -1 : 1;
  hoodie(ctx, look, direction, true);
  arms?.(facing);
  head(ctx, look, direction, true, facing);
}

// On a bike, side on. The saddle is at 19, the pedals go round below it and the hands reach
// forward and down to the bars. bikes.js draws the bike around the rider.
export function ride(ctx, look, direction = 'right', frame = 0) {
  const f = direction === 'left' ? -1 : 1, m = (vx, w) => f > 0 ? vx : -vx - w;
  const r = (vx, y, w, h, c) => b(ctx, m(vx, w), y, w, h, c);
  const pedal = [[1, -12], [4, -9], [1, -6], [-2, -9]];
  const [nx, ny] = pedal[frame % 4], [fx, fy] = pedal[(frame + 2) % 4];
  const far = look.shortsDark || look.shorts;
  r(-2, -22, 9, 5, far); r(fx + 2, -18, 4, fy + 18, legColor(look)); r(fx, fy, 7, 3, look.shoes);
  r(-4, -23, 10, 6, look.shorts); r(3, -21, 6, 5, look.shorts);
  r(nx + 2, -17, 4, ny + 17, legColor(look)); r(nx, ny, 7, 3, look.shoes);
  ctx.save(); ctx.translate(f, -8);
  upperSide(ctx, look, direction, () => { r(4, -27, 5, 8, look.sleeveSide); r(7, -20, 5, 3, look.sleeveSide); hb(ctx, m(10, 4), -18, 4, 3, look); });
  ctx.restore();
}

// Riding a surfboard, side on to it and looking the way it points: feet wide apart, knees bent out
// over them and the hips low between, the body leaning forward into the wave, the front arm out
// ahead and a little down and the back arm up and out behind. The four frames are small shifts of
// balance: level, sinking into the knees with the arms tipping, level, and up a touch the other way.
export function surf(ctx, look, direction = 'right', frame = 0) {
  const f = direction === 'left' ? -1 : 1, m = (vx, w) => f > 0 ? vx : -vx - w;
  const r = (vx, y, w, h, c) => b(ctx, m(vx, w), y, w, h, c);
  const tip = [0, 1, 0, -1][frame % 4], sink = tip > 0 ? 1 : 0, leg = legColor(look);
  // the back leg, then the front one with its knee pushed out ahead
  r(-12, -7, 5, 4, leg); r(-12, -10 + sink, 6, 4, look.shorts); r(-13, -3, 8, 3, look.shoes);
  r(8, -7, 5, 4, leg); r(8, -11 + sink, 6, 5, look.shorts); r(6, -3, 8, 3, look.shoes);
  r(-8, -14 + sink, 15, 7, look.shorts);
  ctx.save(); ctx.translate(2 * f, 4 + sink);
  // the back arm goes on first, behind the body
  r(-13, -27 - tip, 8, 3, look.sleeveSide); r(-16, -29 - tip, 5, 3, look.sleeveSide); hb(ctx, m(-18, 3), -31 - tip, 3, 3, look);
  hoodie(ctx, look, direction, true);
  r(4, -27, 5, 5, look.sleeveSide); r(8, -24 + tip, 6, 3, look.sleeveSide); hb(ctx, m(14, 3), -23 + tip, 3, 3, look);
  ctx.translate(f, 0);
  head(ctx, look, direction, true, f);
  ctx.restore();
}

// Sitting low in a kayak, facing the camera from the waist up, paddle across the body. With a
// direction it's someone in a raft instead, side on, see rafting below.
export function paddle(ctx, look, frame = 0, direction = 'down') {
  if (direction === 'left' || direction === 'right') return rafting(ctx, look, direction, frame);
  const stroke = [0, 2, 0, -2][frame % 4];
  ctx.save(); ctx.translate(0, sunk(24));
  hoodie(ctx, look, 'down', false);
  b(ctx, -13, -27, 5, 9, look.sleeve); b(ctx, 10, -27, 5, 9, look.sleeve);
  if (only !== 'hands') { box(ctx, -16, -26 + stroke, 2, 2, '#d7c39a'); for (let i = 0; i < 12; i++) box(ctx, -14 + i * 2, -24 + stroke - i + (i * stroke) / 6, 2, 2, '#d7c39a'); box(ctx, 9, -38 + stroke, 4, 6, '#dfb367'); }
  hb(ctx, -11, -21 + stroke, 4, 3, look); hb(ctx, 7, -27 - stroke, 4, 3, look);
  head(ctx, look, 'down', false, 1);
  ctx.restore();
}

// A raft paddle through one stroke, for someone sitting side on and facing right: where the grip
// at the top is and where the tip of the blade is, in the paddler's own pixels. The catch out
// ahead, the pull, the finish back by the hip, and the blade lifted clear and swung forward again.
// Whoever draws the raft draws the paddle from these, over the raft's near side.
export const paddleStroke = [
  { grip: [12, -13], tip: [21, 3] }, { grip: [13, -14], tip: [15, 3] }, { grip: [15, -13], tip: [9, 3] }, { grip: [13, -12], tip: [20, -6] },
];
// The hand on the shaft, part way down it from the hand on the grip.
export const paddleHold = ({ grip, tip }) => [Math.round(grip[0] + (tip[0] - grip[0]) * .45), Math.round(grip[1] + (tip[1] - grip[1]) * .45)];

// Sitting in a raft, side on and from the waist up, both arms out ahead: the far hand on the grip
// of the paddle in front of the chin and the near hand lower down on its shaft, both following
// the stroke. y is the water under the seat, 18 above where the feet of someone standing would put
// the same shoulders.
function rafting(ctx, look, direction, frame) {
  const f = direction === 'left' ? -1 : 1, m = (vx, w) => f > 0 ? vx : -vx - w;
  const r = (vx, y, w, h, c) => b(ctx, m(vx, w), y, w, h, c);
  const stroke = paddleStroke[frame % 4], [gx, gy] = stroke.grip, [hx, hy] = paddleHold(stroke);
  const seat = sunk(18);
  ctx.save(); ctx.translate(0, seat);
  hoodie(ctx, look, direction, true);
  ctx.restore();
  // the far arm goes on before the head, the near one after it
  r(6, gy - 1, gx - 7, 3, look.sleeve);
  ctx.save(); ctx.translate(0, seat);
  head(ctx, look, direction, true, f);
  ctx.restore();
  r(2, -9, 5, hy + 10, look.sleeveSide); r(5, hy - 1, hx - 6, 3, look.sleeveSide);
  hb(ctx, m(gx - 1, 3), gy - 1, 3, 3, look); hb(ctx, m(hx - 1, 3), hy - 1, 3, 3, look);
}

// Seated with the back to the camera. Only the hips and back show above the stool seat.
// The lower legs hang on the far side of the seat, so the stool front layer hides them.
export function seatedBack(ctx, look, frame = 0) {
  const tap = frame % 2;
  b(ctx, -8, -16, 17, 7, look.shorts);
  b(ctx, -8, -4, 4, 3, look.shoes); b(ctx, 5, -4, 4, 3, look.shoes);
  hoodie(ctx, look, 'up', false);
  // Upper arms come forward from the shoulders, hands rest on the panel just past the head.
  b(ctx, -15, -27, 5, 8, look.sleeve); b(ctx, 11, -27, 5, 8, look.sleeve);
  b(ctx, -14, -32, 4, 6, look.sleeve); b(ctx, 11, -32, 4, 6, look.sleeve);
  hb(ctx, -14, -35, 4, 3, look); hb(ctx, 11, -35 - tap, 4, 3, look);
  head(ctx, look, 'up', false, 1); hood(ctx, look);
}

// Standing with the back to the camera, hands forward on a counter at shoulder height.
// Frame 1 slides the right hand along, like wiping the bar.
export function counterBack(ctx, look, frame = 0) {
  const wipe = [0, 2, 0, -2][frame % 4];
  b(ctx, -7, -14, 6, 13, legColor(look)); b(ctx, 2, -14, 6, 13, legColor(look));
  b(ctx, -8, -16, 8, 8, look.shorts); b(ctx, 1, -16, 8, 8, look.shorts);
  b(ctx, -9, -3, 9, 4, look.shoes); b(ctx, 2, -3, 9, 4, look.shoes);
  hoodie(ctx, look, 'up', false);
  b(ctx, -15, -27, 5, 7, look.sleeve); b(ctx, 11, -27, 5, 7, look.sleeve);
  b(ctx, -14, -29, 4, 3, look.sleeve); b(ctx, 11 + wipe, -29, 4, 3, look.sleeve);
  hb(ctx, -14, -32, 4, 3, look); hb(ctx, 11 + wipe, -32, 4, 3, look);
  head(ctx, look, 'up', false, 1); hood(ctx, look); apronTies(ctx, look);
}

// Facing the camera from behind a counter. Forearms come forward, hands rest on the top.
// Frame 1 lifts a glass to the mouth with the right hand.
export function counterFront(ctx, look, frame = 0) {
  const sip = frame % 2;
  b(ctx, -7, -14, 6, 13, legColor(look)); b(ctx, 2, -14, 6, 13, legColor(look));
  b(ctx, -8, -16, 8, 8, look.shorts); b(ctx, 1, -16, 8, 8, look.shorts);
  b(ctx, -9, -3, 9, 4, look.shoes); b(ctx, 2, -3, 9, 4, look.shoes);
  hoodie(ctx, look, 'down', false);
  b(ctx, -14, -27, 5, 13, look.sleeve); hb(ctx, -13, -14, 5, 3, look);
  if (sip) {
    b(ctx, 11, -27, 5, 6, look.sleeve); b(ctx, 7, -24, 5, 4, look.sleeve);
    head(ctx, look, 'down', false, 1);
    if (only !== 'body') { box(ctx, 2, -33, 4, 6, '#e3ac4f'); box(ctx, 2, -33, 4, 2, '#fbf0d0'); }
    hb(ctx, 5, -28, 4, 3, look);
  } else {
    b(ctx, 11, -27, 5, 13, look.sleeve); hb(ctx, 10, -14, 5, 3, look);
    if (only !== 'body') { box(ctx, 15, -16, 4, 5, '#e3ac4f'); box(ctx, 15, -16, 4, 2, '#fbf0d0'); }
    head(ctx, look, 'down', false, 1);
  }
}

// Three quarter view from behind and to the right, for the diagonal pinball machines.
// The near hand works the button on the near corner, the far hand is hidden by the body.
export function pinballBack(ctx, look, frame = 0) {
  const flip = frame % 2;
  b(ctx, -7, -14, 6, 13, legColor(look)); b(ctx, 2, -14, 6, 13, legColor(look));
  b(ctx, -8, -16, 8, 8, look.shorts); b(ctx, 1, -16, 8, 8, look.shorts);
  b(ctx, -9, -3, 9, 4, look.shoes); b(ctx, 2, -3, 9, 4, look.shoes);
  b(ctx, 10, -27, 4, 8, look.sleeve);
  b(ctx, -9, -29, 19, 18, look.shirt); b(ctx, 3, -27, 7, 5, look.shirtLight); b(ctx, -9, -22, 8, 7, look.shirtMid); b(ctx, -2, -17, 8, 4, look.shirtHem);
  garment(ctx, look, -9, -29, 19, 18, 'up');
  b(ctx, -13, -27, 5, 7, look.sleeve); b(ctx, -16, -23, 5, 4, look.sleeveSide);
  hb(ctx, -19, -22 - flip, 4, 3, look);
  head(ctx, look, 'up', false, 1);
  b(ctx, -10, -36, 2, 4, look.skin);
  if (look.beard) b(ctx, -9, -33, 2, 6, look.beard);
  hair(ctx, look, 'up');
  hood(ctx, look);
}

// Halfway between standing and sitting, used for one beat in each direction.
export function lowering(ctx, look, direction = 'up') {
  const side = direction === 'left' || direction === 'right';
  const facing = direction === 'left' ? -1 : 1;
  ctx.save(); ctx.translate(0, 1);
  if (side) {
    b(ctx, -5, -15, 10, 7, look.shorts); b(ctx, 3 * facing - 3, -9, 6, 8, legColor(look));
    b(ctx, facing < 0 ? -9 : 0, -2, 9, 3, look.shoes);
  } else {
    b(ctx, -7, -9, 6, 8, legColor(look)); b(ctx, 2, -9, 6, 8, legColor(look));
    b(ctx, -8, -16, 17, 8, look.shorts);
    b(ctx, -9, -2, 9, 3, look.shoes); b(ctx, 2, -2, 9, 3, look.shoes);
  }
  hoodie(ctx, look, direction, side);
  if (side) { const arm = facing < 0 ? -9 : 6; b(ctx, arm, -27, 5, 12, look.sleeveSide); hb(ctx, arm + facing * 2, -16, 5, 4, look); }
  else { b(ctx, -14, -27, 5, 13, look.sleeve); b(ctx, 11, -27, 5, 13, look.sleeve); hb(ctx, -14, -14, 5, 4, look); hb(ctx, 11, -14, 5, 4, look); }
  head(ctx, look, direction, side, facing);
  if (direction === 'up') hood(ctx, look);
  ctx.restore();
}

// Seated in profile on a chair. Thigh runs level to the knee, shin drops to the floor.
// The arm bends at an elbow below the shoulder, and the hand lands on the table surface.
export function seatedSide(ctx, look, direction = 'right', frame = 0, seat = 7, surface = 20) {
  const f = direction === 'left' ? -1 : 1;
  const x = (vx, w) => f > 0 ? vx : -vx - w;
  const r = (vx, y, w, h, c) => b(ctx, x(vx, w), y, w, h, c);
  const hip = -seat;
  r(-5, hip - 7, 10, 7, look.shorts);            // seat of the shorts
  r(3, hip - 6, 8, 6, look.shorts);              // thigh
  r(7, hip, 5, seat - 2, legColor(look));        // shin
  r(6, -3, 9, 3, look.shoes);                    // foot flat on the floor
  const top = hip - 4 - 18;
  r(-7, top, 15, 18, look.shirt);
  garment(ctx, look, x(-7, 15), top, 15, 18, direction);
  r(-7, top + 2, 8, 5, look.shirtLight); r(1, top + 7, 6, 7, look.shirtMid); r(-2, top + 1, 5, 4, look.shirtDark);
  const lift = frame % 2;
  // Upper arm hangs from the shoulder to an elbow at table height, forearm lies on the felt.
  r(0, top + 2, 5, 7, look.sleeveSide);
  r(1, -surface - 3, 5, 4, look.sleeveSide);
  r(5, -surface - 3, 6, 3, look.sleeveSide);
  hb(ctx, x(10, 5), -surface - 3 - lift, 5, 3, look);
  // The head rides on the torso, so a lower seat lowers it by the same amount.
  ctx.save(); ctx.translate(0, top + 29); head(ctx, look, direction, true, f); ctx.restore();
}

// Back to the camera at a bookshelf. One hand hangs, the other reaches a shelf above the head
// and slides along the spines from frame to frame.
export function reachUp(ctx, look, frame = 0) {
  const slide = [0, 2, 4, 2][frame % 4];
  b(ctx, -7, -14, 6, 13, legColor(look)); b(ctx, 2, -14, 6, 13, legColor(look));
  b(ctx, -8, -16, 8, 8, look.shorts); b(ctx, 1, -16, 8, 8, look.shorts);
  b(ctx, -9, -3, 9, 4, look.shoes); b(ctx, 2, -3, 9, 4, look.shoes);
  hoodie(ctx, look, 'up', false);
  b(ctx, -14, -27, 5, 15, look.sleeve); hb(ctx, -14, -13, 5, 4, look);
  head(ctx, look, 'up', false, 1); hood(ctx, look);
  // the raised arm rises past the ear, the elbow a little out from the shoulder
  b(ctx, 11, -30, 5, 7, look.sleeve); b(ctx, 12 + slide / 2, -37, 4, 7, look.sleeve);
  hb(ctx, 12 + slide, -41, 4, 4, look);
}

// Down on one knee in profile, reaching forward low to pet a dog. The near knee is up,
// the far knee rests on the floor, and the whole body sits six pixels lower than standing.
export function kneel(ctx, look, direction = 'right', frame = 0) {
  const f = direction === 'left' ? -1 : 1;
  const x = (vx, w) => f > 0 ? vx : -vx - w;
  const r = (vx, y, w, h, c) => b(ctx, x(vx, w), y, w, h, c);
  const stroke = [0, 1, 2, 1][frame % 4];
  r(-11, -3, 9, 3, legColor(look)); r(-14, -3, 4, 3, look.shoes);   // far shin flat on the floor
  r(-6, -9, 9, 6, look.shorts);                                       // seat of the shorts over the far knee
  r(1, -9, 8, 4, look.shorts);                                        // near thigh forward
  r(6, -6, 4, 4, legColor(look)); r(5, -3, 9, 3, look.shoes);         // near shin down to a flat foot
  const top = -23;
  r(-6, top, 14, 17, look.shirt);
  garment(ctx, look, x(-6, 14), top, 14, 17, direction);
  r(-6, top + 2, 7, 5, look.shirtLight); r(1, top + 7, 6, 6, look.shirtMid); r(-3, top + 1, 5, 4, look.shirtDark);
  // the arm reaches forward and down from the shoulder to the dog's head
  r(1, top + 2, 5, 6, look.sleeveSide);
  r(4, top + 7, 6, 4, look.sleeveSide);
  hb(ctx, x(9, 5), top + 9 + stroke, 5, 3, look);
  ctx.save(); ctx.translate(0, 6); head(ctx, look, direction, true, f); ctx.restore();
}

// Sitting down in an inner tube on the river, facing the camera. The body sinks into the hole so
// the tube's near rim covers the hips, the arms rest out along the rim, and the shins and feet
// stick out over the front (drawn by tubeFeet after the rim). A look with a swim suit floats in it,
// with bare arms unless the suit has sleeves; anyone else floats in what they have on.
export function tube(ctx, look, frame = 0) {
  const lean = frame % 2, arm = look.swim && look.swim !== 'sunshirt' ? look.skin : look.sleeve;
  ctx.save(); ctx.translate(0, sunk(13));
  if (look.swim) swimsuit(ctx, look); else hoodie(ctx, look, 'down', false);
  // arms out and resting along the top of the tube
  b(ctx, -15, -27, 5, 5, arm); b(ctx, 11, -27, 5, 5, arm);
  b(ctx, -20, -24, 7, 3, arm); b(ctx, 14, -24, 7, 3, arm);
  hb(ctx, -23, -24 + lean, 3, 3, look); hb(ctx, 21, -24 - lean, 3, 3, look);
  head(ctx, look, 'down', false, 1);
  if (look.shades) b(ctx, -6, -37, 13, 3, '#1a1d22');
  ctx.restore();
}

// Swimwear from the front, on the torso's own rectangle. look.swim is the cut and look.suit its
// color (the shirt's color when there is none):
//   trunks    a bare chest and swim trunks with a drawstring
//   onepiece  a one piece suit with straps and a scooped neck
//   twopiece  a swim top and bottoms with the middle bare
//   sunshirt  a long sleeved swim shirt (the look's shirt) over trunks
// Only the waistband of trunks or bottoms shows above the tube.
function swimsuit(ctx, look) {
  const g = girth(look), left = -10 - g, width = 21 + g * 2, right = left + width;
  const suit = look.suit || look.shirt, light = mixLight(suit, .3), dark = mixDark(suit), shade = mixSkin(look.skin);
  const bare = () => { b(ctx, left, -29, width, 18, look.skin); b(ctx, left + 1, -26, 4, 2, look.skinLight); b(ctx, right - 2, -26, 2, 14, shade); };
  const waist = c => { b(ctx, left, -18, width, 7, c); b(ctx, left, -18, width, 1, mixLight(c, .3)); b(ctx, right - 2, -17, 2, 6, mixDark(c)); };
  if (look.swim === 'sunshirt') {
    b(ctx, left, -29, width, 18, look.shirt); b(ctx, left + 1, -27, 6, 4, look.shirtLight); b(ctx, right - 2, -26, 2, 14, look.shirtDark);
    b(ctx, -3, -29, 7, 2, look.skin);
    waist(suit); b(ctx, -1, -17, 3, 2, '#f4f0e2');
  } else if (look.swim === 'onepiece') {
    bare();
    b(ctx, left, -25, width, 14, suit); b(ctx, left + 1, -24, 5, 3, light); b(ctx, right - 2, -24, 2, 12, dark);
    b(ctx, left + 3, -29, 3, 4, suit); b(ctx, right - 6, -29, 3, 4, suit);
    b(ctx, -3, -25, 7, 2, look.skin); b(ctx, -2, -23, 5, 1, look.skin);
  } else if (look.swim === 'twopiece') {
    bare();
    b(ctx, left, -26, width, 4, suit); b(ctx, left + 1, -25, 5, 2, light); b(ctx, right - 2, -25, 2, 3, dark);
    b(ctx, left + 3, -29, 2, 3, suit); b(ctx, right - 5, -29, 2, 3, suit);
    b(ctx, -2, -26, 5, 2, look.skin);
    waist(suit);
  } else {
    bare();
    b(ctx, -1, -23, 3, 1, shade);
    waist(suit); b(ctx, -1, -17, 3, 2, '#f4f0e2');
  }
}
// Skin a little in shadow, for the far side of a bare chest.
const mixSkin = c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * .88).toString(16).padStart(2, '0')).join('');
export function tubeFeet(ctx, look, frame = 0) {
  const kick = frame % 2;
  b(ctx, -8, -2, 5, 5, legColor(look)); b(ctx, 4, -2, 5, 5, legColor(look));
  b(ctx, -9, 2 + kick, 6, 3, look.feet || look.skin); b(ctx, 4, 2 - kick, 6, 3, look.feet || look.skin);
}

export const poseKinds = ['stand', 'walk', 'lower', 'seatBack', 'seatSide', 'pinballBack', 'counterBack', 'counterFront', 'reachUp', 'kneel', 'seatFront', 'ride', 'surf', 'paddle', 'tube', 'stepDown'];

export function drawPose(ctx, look, pose, x, y, part = null) {
  only = part; fit = childFits[look.kid] || null; columns = bodyColumns;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  const { kind, direction = 'down', frame = 0 } = pose;
  if (kind === 'stand' || kind === 'walk') standing(ctx, look, direction, kind === 'walk' ? frame : pose.hold === 'food' ? frame : 0, pose.carry, pose.hold);
  else if (kind === 'jog') { ctx.translate(0, -(frame % 2) * (pose.gait === 'shuffle' ? 2 : 1)); standing(ctx, look, direction, frame, false, null, pose.gait || 'jog'); }
  else if (kind === 'seatFront') seatFront(ctx, look, frame, pose.hold);
  else if (kind === 'ride') ride(ctx, look, direction, frame);
  else if (kind === 'surf') surf(ctx, look, direction, frame);
  else if (kind === 'paddle') paddle(ctx, look, frame, direction);
  else if (kind === 'tube') tube(ctx, look, frame);
  else if (kind === 'seatBack') seatedBack(ctx, look, frame);
  else if (kind === 'lower') lowering(ctx, look, direction);
  else if (kind === 'seatSide') seatedSide(ctx, look, direction, frame, pose.seat, pose.surface);
  else if (kind === 'pinballBack') pinballBack(ctx, look, frame);
  else if (kind === 'counterBack') counterBack(ctx, look, frame);
  else if (kind === 'counterFront') counterFront(ctx, look, frame);
  else if (kind === 'reachUp') reachUp(ctx, look, frame);
  else if (kind === 'kneel') kneel(ctx, look, direction, frame);
  // a step down into a stair opening: the standing frame, lower, so the opening's wall hides the legs
  else if (kind === 'stepDown') { ctx.translate(0, sunk(16)); standing(ctx, look, direction, 0); }
  ctx.restore();
  only = null; fit = null;
}
