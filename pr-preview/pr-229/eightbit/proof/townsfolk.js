import { box, looks, drawPose } from './people.js';
import { fill } from './room.js';

// Everyone who lives in town, built from the same blocks as Taylor at the same pixel size.
// A look starts from a skin, hair, shirt, legs and shoes. The light and dark shades of the
// shirt are mixed from it, the way Rae, Jo and Ash were made.
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export function mix(a, b, k) {
  const [x, y] = [hex(a), hex(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
export function makeLook(name, { skin, hair, shirt, legs, shoes = '#2a2d36', beard = null, ...extra }) {
  return {
    name, skin, skinLight: mix(skin, '#ffffff', .16), beard, eye: '#22262e',
    shirt, shirtLight: mix(shirt, '#ffffff', .25), shirtHem: mix(shirt, '#ffffff', .5), shirtMid: mix(shirt, '#ffffff', .12), shirtDark: mix(shirt, '#000000', .22),
    sleeve: mix(shirt, '#ffffff', .08), sleeveSide: mix(shirt, '#ffffff', .18), hood: mix(shirt, '#ffffff', .25), hoodDark: mix(shirt, '#000000', .22),
    shorts: legs === 'skin' ? mix(shirt, '#000000', .45) : legs, legs, shoes, bison: false, hair, hairLight: hair && mix(hair, '#ffffff', .15), ...extra,
  };
}

// The neighbors, in the order residents.js lists them: different ages, builds and hair.
export const neighborLooks = [
  looks.rae,
  makeLook('Walt', { skin: '#e4b08c', hair: '#d9d6c7', shirt: '#8aafbd', legs: '#5a5f6a', shoes: '#4a3a2e', cane: true, beard: '#d9d6c7' }),
  makeLook('Mina', { skin: '#b7815b', hair: '#383043', shirt: '#d173ab', legs: '#2e3b52', shoes: '#f1ead6' }),
  makeLook('Pip', { skin: '#f0c8a1', hair: '#8c4738', shirt: '#789a71', legs: '#4a6a8f', shoes: '#e3ac4f', kid: 8, pigtails: true, tie: '#e3ac4f' }),
  makeLook('Lena', { skin: '#edc4a4', hair: '#212831', shirt: '#8d87c7', legs: '#2a2d3a', shoes: '#c8453d', long: true }),
  makeLook('Ray', { skin: '#e2b38f', hair: '#25272d', shirt: '#f08168', legs: '#3a4a5a', shoes: '#f1ead6', hat: true }),
  makeLook('June', { skin: '#d3a17d', hair: '#cbb695', shirt: '#5a9b9e', legs: '#4a3a5a', shoes: '#2a2d36', long: true }),
  makeLook('Theo', { skin: '#e7bd9e', hair: '#392f2d', shirt: '#b8ba74', legs: '#3a4a3a', shoes: '#c8453d', kid: 6 }),
];
export const studentLooks = [
  makeLook('Ivy', { skin: '#e7bd99', hair: '#6a4332', shirt: '#773f50', legs: '#2e3b52', long: true }),
  makeLook('Dev', { skin: '#bd8d68', hair: '#292c32', shirt: '#c1b16f', legs: '#3a3a44' }),
  makeLook('Nora', { skin: '#e4b18c', hair: '#b0a17d', shirt: '#739ca8', legs: '#4a3a3a' }),
];
export const fisherLook = makeLook('Gus', { skin: '#b58261', hair: '#dad4bd', shirt: '#b46f44', legs: '#4f5a3e', shoes: '#4a3a2e', hat: '#c9b27a', beard: '#dad4bd' });
export const surferLook = makeLook('Kai', { skin: '#c89c76', hair: '#38433a', shirt: '#b85e48', legs: '#344b53', shoes: '#c89c76' });
export const rafterLooks = [
  makeLook('Bo', { skin: '#bb9270', hair: '#5a3d2e', shirt: '#d5a34a', legs: '#344b53' }),
  makeLook('Cy', { skin: '#e2b38f', hair: '#2a2430', shirt: '#d5a34a', legs: '#344b53', long: true }),
];
export const riderLooks = [
  makeLook('Fern', { skin: '#e2b18c', hair: '#6a4332', shirt: '#ddaf64', legs: '#344353', helmet: '#5f96ab' }),
  makeLook('Rob', { skin: '#c99573', hair: '#2a2430', shirt: '#9b6584', legs: '#344353', helmet: '#c3d8ca' }),
];
// People floating the river in inner tubes, each in a swimsuit of their own (people.js draws the
// cuts), some in hats or shades. The shirt color is the suit's unless there is a suit color too.
export const tuberLooks = [
  makeLook('Tess', { skin: '#e7bd99', hair: '#6a4332', shirt: '#e2483d', legs: 'skin', long: true, shades: true, swim: 'onepiece' }),
  makeLook('Abe', { skin: '#8a5a40', hair: '#1f1a1c', shirt: '#3f8fd0', legs: 'skin', hat: '#e8d7ad', swim: 'trunks' }),
  makeLook('Kit', { skin: '#efc3a0', hair: '#d9a648', shirt: '#4fb072', legs: 'skin', shades: true, swim: 'twopiece' }),
  makeLook('Moe', { skin: '#b78260', hair: '#2a2430', shirt: '#f2c230', legs: 'skin', beard: '#2a2430', swim: 'trunks' }),
  makeLook('Uma', { skin: '#d3a17d', hair: '#383043', shirt: '#e77fb0', legs: 'skin', curls: true, swim: 'onepiece' }),
  makeLook('Hal', { skin: '#e2b38f', hair: '#8c4738', shirt: '#f4f0e2', legs: 'skin', hat: '#c8453d', hatBand: '#8f2f28', swim: 'sunshirt', suit: '#c8453d' }),
  makeLook('Bea', { skin: '#c99573', hair: '#e8d0a0', shirt: '#8a5fb0', legs: 'skin', long: true, swim: 'twopiece' }),
  makeLook('Sol', { skin: '#754b38', hair: '#261f2c', shirt: '#5a9b9e', legs: 'skin', shades: true, swim: 'trunks' }),
];
export const tubeColors = ['#2b2e33', '#e2483d', '#f2c230', '#3f8fd0', '#e77fb0', '#4fb072'];

export function visitorLook(visitor) {
  return makeLook(visitor.kind, { skin: visitor.skin, hair: visitor.hair, shirt: visitor.shirt, legs: visitor.kind === 'jogger' ? visitor.skin : '#3a4252', shorts: '#33434e', shoes: visitor.kind === 'jogger' ? '#e8ddbd' : '#2a2d36' });
}

// A walking dog on the grid for the dog walkers: three sizes, floppy or pointed ears,
// patches, spots or curls, and a tail that wags. Faces right and mirrors for left.
export function dogWalk(ctx, x, y, f, frame, coat) {
  const s = coat.size >= 1.1 ? 'big' : coat.size <= .8 ? 'small' : 'mid';
  const L = { small: [16, 7, 6], mid: [20, 9, 8], big: [24, 11, 10] }[s], [len, hgt, leg] = L;
  const r = (vx, vy, w, h, c) => box(ctx, f > 0 ? x + vx : x - vx - w, y + vy, w, h, c);
  const dark = mix(coat.coat, '#000000', .25), light = mix(coat.coat, '#ffffff', .2), step = [0, 1, 0, -1][frame % 4];
  const back = -len / 2, front = len / 2;
  for (const [lx, o, near] of [[back + 1, step, 0], [back + 4, -step, 1], [front - 6, -step, 0], [front - 3, step, 1]]) {
    r(lx + o, -leg, 3, leg, near ? coat.coat : dark); r(lx + o, -1, 4, 1, near ? coat.muzzle : dark);
  }
  r(back, -leg - hgt + 1, len, hgt, coat.coat); r(back + 1, -leg - hgt + 1, len - 3, 1, light);
  if (coat.patches) r(back + 4, -leg - hgt + 1, 6, hgt, coat.muzzle);
  if (coat.spots) for (const [sx, sy] of [[back + 3, -leg - hgt + 3], [back + 9, -leg - 3], [front - 6, -leg - hgt + 4]]) r(sx, sy, 3, 2, '#3d3b3b');
  if (coat.curly) for (let cx = back; cx < front - 2; cx += 4) r(cx, -leg - hgt, 3, 2, coat.coat);
  // tail up and wagging
  const wag = frame % 2;
  r(back - 3, -leg - hgt - 2 - wag, 3, 4, coat.coat); r(back - 4, -leg - hgt - 4 - wag, 2, 3, coat.coat);
  // head, muzzle, nose, eye, ears
  const hx = front - 2, hy = -leg - hgt - 5;
  r(hx, hy, 8, 8, coat.coat); r(hx + 6, hy + 3, 5, 4, coat.muzzle); r(hx + 10, hy + 3, 2, 2, '#252d30'); r(hx + 5, hy + 2, 1, 1, '#1a1a1a');
  if (coat.ears === 'pointed') { r(hx + 1, hy - 3, 3, 3, coat.coat); r(hx + 2, hy - 4, 1, 1, coat.coat); }
  else r(hx, hy + 1, 3, 6, dark);
  r(hx + 1, hy + 7, 5, 1, '#b96e67');
}

// A small bike sized for the compact riders: wheels, frame, saddle and bars on whole pixels.
export function bike(ctx, x, y, f, frame, paint) {
  const r = (vx, vy, w, h, c) => box(ctx, f > 0 ? x + vx : x - vx - w, y + vy, w, h, c);
  const X = vx => f > 0 ? x + vx : x - vx;
  for (const wx of [-14, 14]) {
    const cx = X(wx), cy = y - 9;
    // a solid tire two pixels thick, a light rim inside it, and two spokes that turn
    for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) {
      const d = Math.hypot(dx, dy);
      if (d <= 9.2 && d > 7.2) box(ctx, cx + dx, cy + dy, 1, 1, '#263b40');
      else if (d <= 7.2 && d > 6.2) box(ctx, cx + dx, cy + dy, 1, 1, '#a4b4a0');
    }
    const spin = (frame % 2) * Math.PI / 4;
    for (const k of [0, Math.PI / 2]) for (let d = -6; d <= 6; d++) box(ctx, Math.round(cx + Math.cos(k + spin) * d), Math.round(cy + Math.sin(k + spin) * d), 1, 1, '#7a8a84');
    box(ctx, cx - 1, cy - 1, 2, 2, '#334a4b');
  }
  fill(ctx, [[X(-14), y - 9], [X(-3), y - 20], [X(-1), y - 20], [X(-12), y - 7]], paint);
  fill(ctx, [[X(-3), y - 19], [X(10), y - 21], [X(10), y - 19], [X(-2), y - 17]], paint);
  fill(ctx, [[X(-2), y - 19], [X(0), y - 8], [X(-2), y - 8], [X(-4), y - 19]], paint);
  fill(ctx, [[X(-12), y - 8], [X(0), y - 8], [X(0), y - 7], [X(-12), y - 7]], paint);
  fill(ctx, [[X(10), y - 24], [X(15), y - 9], [X(13), y - 9], [X(8), y - 24]], '#d2b58c');
  r(-6, -22, 7, 2, '#334a4b'); r(9, -26, 7, 2, '#334a4b');
  for (const [cx, cy] of [[0, -11], [3, -8], [0, -5], [-3, -8]].filter((_, i) => i % 2 === frame % 2)) r(cx - 1, cy, 3, 1, '#334a4b');
}

// Draw one town person through the proof poses. Far up the street toward campus a person is
// smaller: they are drawn at full size off screen, then copied down with nearest neighbor so
// every pixel stays a hard square of color.
const sprite = typeof document !== 'undefined' ? document.createElement('canvas') : null;
if (sprite) { sprite.width = 64; sprite.height = 80; }
export function drawTownsperson(ctx, look, pose, x, y, scale = 1) {
  if (scale >= .999 || !sprite) return drawPose(ctx, look, pose, x, y);
  const s = sprite.getContext('2d'); s.clearRect(0, 0, 64, 80);
  drawPose(s, look, pose, 32, 70);
  const k = Math.max(.25, Math.round(scale * 16) / 16), w = Math.round(64 * k), h = Math.round(80 * k);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, Math.round(x - 32 * k), Math.round(y - 70 * k), w, h);
  ctx.restore();
}
