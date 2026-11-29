import { box } from './people.js';
import { pixelText } from './font.js';

// One grid for the whole room: 384 by 256 native pixels, shown at a whole number scale.
// Floor y is screen y. Heights lift straight up. Real depth is drawn at half size.
export const room = { width: 384, height: 256, floor: 122, bounds: [8, 136, 376, 252], door: { x: 208, y: 244 } };

// Three tones per material, no gradients, no transparency.
export const tones = {
  brick: ['#c9684d', '#b4523b', '#953f2e'], mortar: '#d17f60',
  trim: ['#43785b', '#2f5a46', '#1f3f33'],
  gold: ['#f4d08a', '#e3ac4f', '#b07a2e'],
  floor: ['#e48a6b', '#d9795b', '#c86a4e'],
  wood: ['#ad6f3f', '#8b5331', '#64391f'],
  felt: ['#529a5c', '#3f7a4a', '#2d5c37'],
  metal: ['#4a4f63', '#2a2d3a', '#181a22'],
  leaf: ['#6aa457', '#3f7d43', '#2c5e33'],
  cream: ['#fbf0d0', '#f3dfb0', '#d9c08a'],
  rug: ['#9a4048', '#7a2f35', '#5c2328'],
};

export const projects = [
  { id: 'lilgotchi', label: 'LILGO', name: 'lilgotchi', body: ['#e27a9c', '#c85a80', '#9e4363'], screen: 'pet' },
  { id: 'snowcrust', label: 'SNOW', name: 'snowcrust', body: ['#5fb3a6', '#3e8f86', '#2c6c66'], screen: 'peak' },
  { id: 'relay', label: 'RELAY', name: 'relay', body: ['#f2b452', '#e39a2e', '#b67520'], screen: 'net' },
  { id: 'fight', label: 'FIGHT', name: 'fight terminal', body: ['#de6a5c', '#c8453d', '#98322c'], screen: 'fight' },
  { id: 'sweat', label: 'SWEAT', name: 'mr game and sweat', body: ['#a9ad55', '#8a8f3c', '#676b2b'], screen: 'heart' },
  { id: 'moonbean', label: 'MOON', name: 'moonbean coffee', body: ['#5b6cb0', '#3a4a8a', '#2a376a'], screen: 'moon' },
  { id: 'reachoutt', label: 'REACH', name: 'reachoutt', body: ['#4fae7a', '#2f8a5a', '#226845'], screen: 'wave' },
];

// Every interactive prop lives here. Drawing, collision, approach, seats, hands and
// layers all read from these records, so there is one source of truth per object.
const cabinetX = i => 102 + i * 30;
export const objects = [
  ...projects.map((project, i) => ({
    id: `cabinet-${project.id}`, kind: 'cabinet', project, x: cabinetX(i), y: room.floor,
    collision: [cabinetX(i) - 14, room.floor - 10, 28, 10],
    station: {
      id: `stool-${project.id}`, pose: 'seatBack', seat: 8, facing: 'up',
      approach: { x: cabinetX(i), y: 146 }, anchor: { x: cabinetX(i), y: room.floor + 10 },
      wait: { x: cabinetX(i) + 22, y: 150, facing: 'left' },
      hands: [{ x: cabinetX(i) - 12, y: room.floor - 24 }, { x: cabinetX(i) + 13, y: room.floor - 24 }],
      collision: [cabinetX(i) - 6, room.floor + 6, 12, 6],
    },
  })),
  ...[150, 176, 202].map((y, i) => ({
    id: `pinball-${i}`, kind: 'pinball', x: 6, y, length: 50, depth: 12, height: 18, art: i,
    collision: [6, y - 12, 50, 12],
    station: {
      id: `pinball-${i}`, pose: 'pinball', reach: 17, facing: 'left',
      approach: { x: 69, y: y - 6 }, anchor: { x: 69, y: y - 6 },
      wait: { x: 92, y: Math.min(y - 2, 190), facing: 'left' },
      hands: [{ x: 56, y: y - 6 - 17 }],
    },
  })),
  {
    id: 'poker', kind: 'poker', x: 288, y: 172, w: 80, d: 26, height: 20,
    collision: [248, 159, 80, 26],
    station: {
      id: 'poker-seat', pose: 'seatSide', seat: 7, surface: 20, facing: 'right',
      approach: { x: 242, y: 194 }, anchor: { x: 242, y: 172 },
      wait: { x: 220, y: 206, facing: 'up' },
      hands: [{ x: 254, y: 172 - 21 }],
      collision: [233, 166, 14, 8],
    },
  },
];
export const fixtures = [
  { id: 'bar', collision: [[72, 204, 114, 12], [172, 216, 14, 32]] },
  { id: 'stairs', collision: [[330, 136, 54, 108]] },
  { id: 'plants', collision: [[64, 112, 16, 10], [304, 112, 16, 10]] },
];

export const stations = objects.map(o => ({ ...o.station, object: o.id }));

export function obstacles() {
  return [
    ...objects.flatMap(o => [o.collision, o.station.collision].filter(Boolean)),
    ...fixtures.flatMap(f => f.collision),
  ];
}

function rect(ctx, x, y, w, h, [light, base, dark], edge = true) {
  box(ctx, x, y, w, h, base);
  if (edge) { box(ctx, x, y, w, 1, light); box(ctx, x, y + h - 1, w, 1, dark); }
}

function screenArt(ctx, kind, x, y, w, h, color, frame) {
  box(ctx, x, y, w, h, '#14202a');
  const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2);
  const blink = frame % 2;
  if (kind === 'pet') { box(ctx, cx - 4, cy - 3, 8, 7, '#f3c6d6'); box(ctx, cx - 2, cy - 1, 1, 1, '#14202a'); box(ctx, cx + 1, cy - 1, 1, 1, '#14202a'); box(ctx, x, y + h - 3, w, 3, '#3f7d43'); }
  else if (kind === 'peak') { for (let i = 0; i < 6; i++) box(ctx, cx - i, cy - 3 + i, i * 2 + 1, 1, '#dff1f2'); box(ctx, x, y + h - 3, w, 3, '#3e8f86'); }
  else if (kind === 'net') { for (let i = 0; i < 3; i++) { box(ctx, x + 2 + i * 6, cy - 1, 4, 3, color); if (i < 2) box(ctx, x + 6 + i * 6, cy, 2, 1, '#8bc4c9'); } box(ctx, x + 2 + (frame % 3) * 6, cy - 1, 1, 1, '#fff'); }
  else if (kind === 'fight') { box(ctx, cx - 6, cy - 3, 3, 7, '#f0a2b4'); box(ctx, cx + 3, cy - 3, 3, 7, '#9fcacf'); box(ctx, cx - 3 + blink, cy - 1, 4, 1, '#f3d6ba'); }
  else if (kind === 'heart') { box(ctx, cx - 3, cy - 2, 2, 2, '#f2f0e6'); box(ctx, cx + 1, cy - 2, 2, 2, '#f2f0e6'); box(ctx, cx - 3, cy, 6, 2, '#f2f0e6'); box(ctx, cx - 1, cy + 2, 2, 1, '#f2f0e6'); }
  else if (kind === 'moon') { box(ctx, cx - 3, cy - 3, 5, 6, '#f4e3a1'); box(ctx, cx - 1, cy - 3, 3, 4, '#14202a'); box(ctx, cx + 3, cy - 4 + blink, 1, 1, '#f4e3a1'); }
  else if (kind === 'wave') { box(ctx, cx - 1, cy - 3, 2, 6, '#e8f2d0'); box(ctx, cx - 4, cy - 2 - blink, 1, 3, '#e8f2d0'); box(ctx, cx + 3, cy - 2 - blink, 1, 3, '#e8f2d0'); }
  box(ctx, x, y, w, 1, '#2a3946');
}

function cabinet(ctx, o, frame) {
  const { x, y, project } = o, [l, b, d] = project.body;
  box(ctx, x - 14, y - 1, 30, 2, tones.floor[2]);                     // contact line on the floor
  box(ctx, x + 11, y - 52, 4, 52, d);                                 // right side face
  box(ctx, x - 14, y - 56, 25, 56, b);                                // body
  box(ctx, x - 14, y - 56, 1, 56, l);
  box(ctx, x - 14, y - 56, 29, 10, tones.metal[2]); box(ctx, x - 13, y - 55, 27, 8, '#1b1d27');
  box(ctx, x - 14, y - 56, 29, 1, l);
  pixelText(ctx, project.label, x, y - 53, l);
  box(ctx, x - 13, y - 45, 24, 19, tones.metal[2]);                   // bezel
  screenArt(ctx, project.screen, x - 11, y - 43, 20, 15, l, frame);
  box(ctx, x - 15, y - 26, 30, 5, tones.metal[1]); box(ctx, x - 15, y - 26, 30, 1, tones.metal[0]);  // control panel
  box(ctx, x - 12, y - 29, 1, 3, tones.metal[2]); box(ctx, x - 13, y - 31, 3, 2, '#d8433a');        // joystick
  box(ctx, x + 9, y - 25, 2, 1, '#d8433a'); box(ctx, x + 12, y - 25, 2, 1, '#f0c24a');            // buttons
  box(ctx, x - 13, y - 21, 24, 1, d);
  box(ctx, x - 4, y - 15, 7, 6, tones.metal[2]); box(ctx, x - 3, y - 14, 2, 2, tones.gold[1]); box(ctx, x + 1, y - 14, 1, 2, tones.gold[1]);
  box(ctx, x - 14, y - 3, 25, 3, d);
}

function stoolTop(ctx, s) {
  const { x, y } = s.anchor;
  box(ctx, x - 6, y - 10, 12, 3, tones.wood[0]); box(ctx, x - 5, y - 11, 10, 1, tones.wood[0]);
}
function stoolFront(ctx, s) {
  const { x, y } = s.anchor;
  box(ctx, x - 6, y - 7, 12, 2, tones.wood[2]);
  box(ctx, x - 5, y - 5, 2, 5, tones.metal[1]); box(ctx, x + 3, y - 5, 2, 5, tones.metal[1]);
  box(ctx, x - 1, y - 5, 2, 4, tones.metal[2]);
  box(ctx, x - 5, y - 3, 10, 1, tones.gold[2]);
}

const pinArt = [['#e4573f', '#f5d36b', '#1f2a5a'], ['#7a5cc4', '#f0a2d0', '#20183c'], ['#3ca0c8', '#f2f0e6', '#1a2d48']];
function pinball(ctx, o, frame) {
  const { x, y, length, height: H } = o, [hot, light, deep] = pinArt[o.art];
  const near = y, far = y - 12, end = x + length, chrome = '#c9cdd8';
  // The cabinet top rises 4 pixels from the player end to the backbox, in 12 pixel steps.
  const rise = px => Math.min(4, Math.floor((end - px) / 12));
  // legs, far pair first, each with a foot
  for (const lx of [x + 13, end - 6]) box(ctx, lx, far - H + 8, 2, H - 8, tones.metal[2]);
  for (const lx of [x + 10, end - 8]) { box(ctx, lx, near - H + 8, 3, H - 8, tones.metal[1]); box(ctx, lx, near - H + 8, 1, H - 8, tones.metal[0]); box(ctx, lx - 1, near - 1, 5, 1, tones.metal[2]); }
  for (let px = x + 10; px < end; px++) {
    const r = rise(px);
    // playfield glass seen from above
    box(ctx, px, far - H - r, 1, 12, deep);
    box(ctx, px, far - H - r, 1, 1, chrome);
    // near side wall with a stripe and a chrome rail on top
    box(ctx, px, near - H - r, 1, 8 + r, tones.metal[1]);
    box(ctx, px, near - H - r, 1, 1, chrome);
    box(ctx, px, near - H - r + 3, 1, 2, hot);
    box(ctx, px, near - H + 7, 1, 1, tones.metal[2]);
  }
  // bumpers, lanes, flippers and the ball
  for (const [bx, by] of [[x + 18, 3], [x + 24, 7], [x + 30, 3]]) { box(ctx, bx, far - H - 4 + by, 4, 3, hot); box(ctx, bx + 1, far - H - 4 + by, 2, 1, light); }
  for (let i = 0; i < 3; i++) box(ctx, x + 38 + i * 3, far - H - 1 + i % 2, 2, 1, light);
  box(ctx, end - 8, far - H + 2, 4, 1, light); box(ctx, end - 8, far - H + 8, 4, 1, light);
  box(ctx, x + 16 + ((frame * 7) % 26), far - H + 1 + (frame % 3) * 3, 2, 2, '#ffffff');
  // player end: plunger and the button the hand rests on
  box(ctx, end, far - H, 1, 20, tones.metal[2]);
  box(ctx, end - 2, near - H + 1, 2, 2, '#f0c24a'); box(ctx, end, near - H - 7, 2, 1, chrome);
  // backglass, cheated to face the room like the painted machines
  box(ctx, x, far - H - 32, 14, 36, tones.metal[2]);
  box(ctx, x + 1, far - H - 31, 12, 22, hot);
  box(ctx, x + 2, far - H - 29, 10, 13, deep);
  box(ctx, x + 4, far - H - 27, 6, 6, light); box(ctx, x + 5, far - H - 26, 4, 4, hot);
  box(ctx, x + 2, far - H - 14, 10, 2, light); box(ctx, x + 3, far - H - 11, 8, 1, light);
  box(ctx, x, far - H - 33, 14, 1, chrome);
  box(ctx, x + 1, far - H - 8, 12, 12, tones.metal[1]); box(ctx, x + 1, far - H - 8, 12, 1, chrome);
  box(ctx, x + 1, near - H - 4, 9, 12, tones.metal[1]);
}

function chairSide(ctx, x, y, facing = 1) {
  const r = (dx, dy, w, h, c) => box(ctx, facing > 0 ? x + dx : x - dx - w, y + dy, w, h, c);
  r(-9, -30, 3, 30, tones.trim[1]); r(-9, -30, 1, 30, tones.trim[0]);          // back post
  r(-9, -26, 3, 10, tones.trim[2]);
  r(-8, -8, 14, 2, tones.wood[0]); r(-8, -6, 14, 1, tones.wood[2]);              // seat
  r(-7, -5, 2, 5, tones.trim[2]); r(3, -5, 2, 5, tones.trim[2]);                 // legs
}

function pokerSurface(ctx, o, frame) {
  const top = o.y - o.d / 2 - o.height, left = o.x - o.w / 2;
  // rounded rim
  for (let row = 0; row < o.d; row++) {
    const inset = row < 2 ? 3 - row : row > o.d - 3 ? row - (o.d - 4) : 0;
    box(ctx, left + inset, top + row, o.w - inset * 2, 1, tones.gold[row < 2 ? 0 : 1]);
  }
  for (let row = 2; row < o.d - 2; row++) {
    const inset = row < 4 ? 5 - row : row > o.d - 5 ? row - (o.d - 6) : 2;
    box(ctx, left + inset, top + row, o.w - inset * 2, 1, row < 5 ? tones.felt[0] : tones.felt[1]);
  }
  for (const [i, suit] of [[0, '#c8453d'], [1, '#c8453d'], [2, '#c8453d']]) {
    box(ctx, o.x - 7 + i * 6, top + 7, 5, 6, tones.cream[1]); box(ctx, o.x - 5 + i * 6, top + 9, 1, 2, suit);
  }
  for (const [dx, dy, c] of [[-20, 6, '#f2f0e6'], [-17, 12, '#c8453d'], [18, 7, '#f2f0e6'], [21, 12, '#e3ac4f'], [14, 13, '#c8453d']]) {
    box(ctx, o.x + dx, top + dy, 3, 2, c); box(ctx, o.x + dx, top + dy + 2, 3, 1, tones.felt[2]);
  }
  if (frame % 4 === 0) box(ctx, o.x - 22, top + 9, 4, 1, '#f2f0e6');
}
function pokerSkirt(ctx, o) {
  const bottom = o.y + o.d / 2 - o.height, left = o.x - o.w / 2;
  box(ctx, left + 3, bottom, o.w - 6, 5, tones.wood[1]); box(ctx, left + 3, bottom + 4, o.w - 6, 1, tones.wood[2]);
  box(ctx, left + 1, bottom - 8, 3, 10, tones.wood[1]); box(ctx, left + o.w - 4, bottom - 8, 3, 10, tones.wood[2]);
  box(ctx, left + 3, bottom + 5, o.w - 6, 2, tones.wood[1]); box(ctx, o.x - 12, bottom, 24, 7, tones.gold[2]); box(ctx, o.x - 11, bottom, 22, 6, tones.gold[1]); pixelText(ctx, 'POKER', o.x, bottom + 1, tones.metal[2]);
  box(ctx, o.x - 4, bottom + 7, 8, o.height - 9, tones.wood[2]);
  box(ctx, o.x - 10, o.y + o.d / 2 - 2, 20, 2, tones.wood[2]);
}

// Static background: wall, floor and decoration that nobody walks behind.
export function paintRoom(ctx) {
  const { width: W, height: H, floor } = room;
  box(ctx, 0, 0, W, floor, tones.brick[1]);
  for (let y = 8; y < floor - 4; y += 6) {
    box(ctx, 0, y, W, 1, tones.mortar);
    for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 12) { box(ctx, x, y + 1, 1, 5, tones.mortar); box(ctx, x + 1, y + 1, 10, 1, tones.brick[0]); }
  }
  for (let i = 0; i < 70; i++) box(ctx, (i * 97) % W, 9 + ((i * 41) % 18) * 6 + 2, 4, 2, tones.brick[2]);
  rect(ctx, 0, 0, W, 8, tones.trim); box(ctx, 0, 8, W, 1, tones.gold[2]);
  for (const x of [0, 44, 336, 378]) { rect(ctx, x, 0, 6, floor, tones.trim, false); box(ctx, x, 0, 1, floor, tones.trim[0]); }
  rect(ctx, 0, floor - 6, W, 6, tones.trim);
  // floor
  box(ctx, 0, floor, W, H - floor, tones.floor[1]);
  box(ctx, 0, floor, W, 2, tones.floor[2]);
  for (let i = 0; i < 260; i++) { const x = (i * 131 + 17) % W, y = floor + 3 + (i * 53) % (H - floor - 3); box(ctx, x, y, i % 5 ? 2 : 3, 1, i % 3 ? tones.floor[2] : tones.floor[0]); }
  // sign
  rect(ctx, 106, 22, 172, 26, tones.gold); box(ctx, 109, 25, 166, 20, tones.trim[2]); box(ctx, 110, 26, 164, 18, tones.trim[1]);
  pixelText(ctx, 'LAST BEST ARCADE', 192, 30, tones.cream[1], 2);
  for (const px of [119, 265]) { for (let i = 0; i < 6; i++) box(ctx, px - i, 30 + i * 2, i * 2 + 1, 2, tones.cream[2]); box(ctx, px, 42, 1, 2, tones.cream[2]); }
  // hanging lamps
  for (const lx of [148, 192, 236]) { box(ctx, lx, 9, 1, 4, tones.metal[2]); box(ctx, lx - 4, 13, 9, 3, tones.trim[1]); box(ctx, lx - 5, 16, 11, 1, tones.trim[2]); box(ctx, lx - 1, 17, 3, 1, tones.gold[0]); }
  // windows with pines outside
  for (const wx of [62, 300]) {
    rect(ctx, wx, 30, 24, 40, tones.trim); box(ctx, wx + 2, 34, 20, 34, '#2d5d4a'); box(ctx, wx + 4, 31, 16, 3, tones.trim[1]);
    for (let t = 0; t < 3; t++) for (let i = 0; i < 5; i++) box(ctx, wx + 5 + t * 6 - i, 44 + i * 3, i * 2 + 1, 3, t % 2 ? '#3e7a5a' : '#24503c');
    box(ctx, wx + 11, 34, 2, 34, tones.trim[1]); box(ctx, wx + 2, 50, 20, 2, tones.trim[1]);
    rect(ctx, wx - 3, 70, 30, 3, tones.wood);
  }
  // sconces
  for (const sx of [94, 290]) { box(ctx, sx, 52, 4, 8, tones.trim[2]); box(ctx, sx + 1, 53, 2, 5, tones.gold[0]); }
  // frames on the side walls
  for (const fx of [14, 352]) { rect(ctx, fx, 46, 18, 22, tones.gold); box(ctx, fx + 2, 48, 14, 18, '#3e6f6a'); box(ctx, fx + 4, 58, 10, 6, '#c9b27a'); }
  // rug under the poker table
  rect(ctx, 222, 152, 110, 52, tones.rug); box(ctx, 225, 155, 104, 46, tones.rug[1]); box(ctx, 225, 155, 104, 1, tones.gold[2]); box(ctx, 225, 200, 104, 1, tones.gold[2]);
  // door mat
  rect(ctx, 188, 248, 40, 8, tones.trim);
}

function plant(ctx, x, y) {
  // leaves fan out from the pot, darkest at the back
  for (const [dx, dy, w, h, t] of [
    [-12, -22, 7, 4, 2], [6, -23, 7, 4, 2], [-9, -29, 5, 12, 2], [5, -30, 5, 13, 2],
    [-6, -34, 4, 18, 1], [2, -35, 4, 19, 1], [-2, -39, 4, 24, 0],
    [-14, -18, 6, 3, 1], [9, -19, 6, 3, 1], [-11, -26, 3, 3, 0], [9, -27, 3, 3, 0],
  ]) box(ctx, x + dx, y + dy, w, h, tones.leaf[t]);
  box(ctx, x - 7, y - 13, 14, 2, tones.cream[0]);
  box(ctx, x - 6, y - 11, 12, 11, tones.cream[1]); box(ctx, x + 3, y - 11, 3, 11, tones.cream[2]);
}

function bar(ctx) {
  // long counter: top surface then front face
  box(ctx, 72, 182, 114, 12, tones.wood[0]); box(ctx, 72, 182, 114, 1, tones.gold[0]); box(ctx, 72, 193, 100, 1, tones.gold[2]);
  rect(ctx, 72, 194, 100, 22, tones.trim);
  for (let px = 76; px < 168; px += 23) { box(ctx, px, 198, 19, 14, tones.trim[2]); box(ctx, px + 1, 199, 17, 12, tones.trim[1]); }
  box(ctx, 72, 194, 100, 1, tones.gold[1]);
  // register, taps and glasses on top
  box(ctx, 80, 174, 14, 10, tones.trim[2]); box(ctx, 82, 176, 10, 3, '#b6cf9e'); for (let i = 0; i < 6; i++) box(ctx, 82 + (i % 3) * 3, 180 + Math.floor(i / 3) * 2, 2, 1, tones.cream[1]);
  for (const tx of [138, 146]) { box(ctx, tx, 172, 2, 10, tones.gold[1]); box(ctx, tx - 2, 170, 6, 3, tones.gold[0]); }
  for (const gx of [156, 162]) { box(ctx, gx, 178, 4, 6, tones.gold[0]); box(ctx, gx, 178, 4, 2, tones.cream[0]); }
  for (let i = 0; i < 3; i++) { box(ctx, 104 + i * 8, 182, 6, 4, tones.metal[2]); box(ctx, 105 + i * 8, 183, 4, 2, ['#c8453d', '#e3ac4f', '#5fb3a6'][i]); }
}
function barSide(ctx) {
  box(ctx, 172, 194, 14, 32, tones.wood[0]); box(ctx, 185, 194, 1, 32, tones.wood[2]);
  rect(ctx, 172, 226, 14, 22, tones.trim); box(ctx, 174, 230, 10, 14, tones.trim[2]); box(ctx, 172, 226, 14, 1, tones.gold[1]);
}

// A spiral: each tread turns a little further round the pole. Treads on the far side
// are drawn before the pole and darker, near treads after it, and the rail follows the outer ends.
function stairs(ctx) {
  const cx = 358, steps = 22, top = 14, bottom = 234, radius = 22;
  const tread = i => { const a = i * .62 + .4; return { y: Math.round(bottom - i * (bottom - top) / steps), dx: Math.cos(a), near: Math.sin(a) > 0 }; };
  const draw = i => {
    const { y, dx, near } = tread(i), reach = Math.round(dx * radius), left = Math.min(cx, cx + reach), w = Math.max(6, Math.abs(reach));
    const t = near ? tones.wood : [tones.wood[1], tones.wood[2], '#4c2a17'];
    box(ctx, left, y, w, 3, t[0]); box(ctx, left, y + 3, w, 2, t[2]);
    box(ctx, cx + reach - (reach < 0 ? 0 : 1), y - 10, 1, 10, near ? tones.trim[1] : tones.trim[2]);
  };
  rect(ctx, cx - 24, bottom + 2, 48, 6, tones.wood);
  for (let i = 0; i < steps; i++) if (!tread(i).near) draw(i);
  box(ctx, cx - 2, top - 6, 4, bottom - top + 10, tones.trim[2]); box(ctx, cx - 2, top - 6, 1, bottom - top + 10, tones.trim[0]);
  for (let i = 0; i < steps; i++) if (tread(i).near) draw(i);
  for (let i = 0; i < steps - 1; i++) {
    const a = tread(i), b = tread(i + 1);
    for (let s = 0; s < 8; s++) {
      const t = s / 8, x = cx + Math.round((a.dx + (b.dx - a.dx) * t) * radius), y = Math.round(a.y - 10 + (b.y - a.y) * t);
      box(ctx, x - 1, y, 2, 2, a.near ? tones.trim[1] : tones.trim[2]);
    }
  }
  box(ctx, cx - 2, top - 8, 4, 2, tones.gold[1]);
  rect(ctx, cx - 26, top - 6, 30, 4, tones.trim);
}

// Sortable layers for the room. Actors are merged in by their feet.
export function roomLayers(frame) {
  const layers = [];
  for (const o of objects) {
    if (o.kind === 'cabinet') {
      layers.push({ y: o.y - 0.5, draw: ctx => cabinet(ctx, o, frame) });
      layers.push({ y: o.station.anchor.y - 0.1, draw: ctx => stoolTop(ctx, o.station) });
      layers.push({ y: o.station.anchor.y + 0.1, draw: ctx => stoolFront(ctx, o.station) });
    } else if (o.kind === 'pinball') {
      // People touch its top, so it sorts by its back edge.
      layers.push({ y: o.y - o.depth, draw: ctx => pinball(ctx, o, frame) });
    } else if (o.kind === 'poker') {
      layers.push({ y: o.station.anchor.y - 0.2, draw: ctx => chairSide(ctx, o.station.anchor.x, o.station.anchor.y, 1) });
      layers.push({ y: o.y - o.d / 2, draw: ctx => pokerSurface(ctx, o, frame) });
      layers.push({ y: o.y + o.d / 2, draw: ctx => pokerSkirt(ctx, o) });
    }
  }
  layers.push({ y: 121, draw: ctx => { plant(ctx, 72, 121); plant(ctx, 312, 121); } });
  layers.push({ y: 216, draw: bar });
  layers.push({ y: 248, draw: barSide });
  layers.push({ y: 136, draw: stairs });
  return layers;
}
