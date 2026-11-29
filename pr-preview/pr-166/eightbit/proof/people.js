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
const b = (ctx, x, y, w, h, c) => { if (only !== 'hands') box(ctx, x, y, w, h, c); };
const hb = (ctx, x, y, w, h, look) => { if (only !== 'body') box(ctx, x, y, w, h, handColor(look)); };

function hair(ctx, look, direction) {
  if (!look.hair) return;
  const c = look.hair;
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

function head(ctx, look, direction, side, facing) {
  b(ctx, -8, -43, 17, 16, look.skin); b(ctx, -5, -46, 11, 4, look.skin);
  b(ctx, -5, -43, 7, 2, look.skinLight);
  if (direction !== 'up') {
    if (look.beard) {
      b(ctx, side ? facing < 0 ? -8 : 1 : -7, -33, side ? 8 : 15, 7, look.beard);
      b(ctx, side ? facing < 0 ? -6 : 2 : -4, -27, side ? 5 : 9, 3, look.beard);
    }
    b(ctx, direction === 'left' ? -7 : direction === 'right' ? 5 : -4, -36, 2, 2, look.eye);
    if (direction === 'down') {
      b(ctx, 4, -36, 2, 2, look.eye);
      b(ctx, -3, -31, 7, 2, look.beard ? look.skin : '#6b3f35');
    } else if (!look.beard) b(ctx, facing < 0 ? -6 : 4, -31, 3, 1, '#6b3f35');
    if (side) b(ctx, facing < 0 ? -11 : 8, -35, 3, 4, look.skin);
  }
  hair(ctx, look, direction);
}

function hoodie(ctx, look, direction, side) {
  const left = side ? -7 : -10, width = side ? 15 : 21;
  b(ctx, left, -29, width, 18, look.shirt);
  b(ctx, left, -27, 8, 5, look.shirtLight); b(ctx, 1, -22, side ? 6 : 9, 7, look.shirtMid);
  b(ctx, -6, -17, 8, 4, look.shirtHem); b(ctx, -2, -28, 5, 4, look.shirtDark);
  if (direction === 'down' && look.bison) {
    b(ctx, -4, -23, 8, 4, '#edf0e8'); b(ctx, 3, -24, 3, 4, '#edf0e8');
    b(ctx, -4, -19, 2, 2, '#edf0e8'); b(ctx, 2, -19, 2, 2, '#edf0e8');
  }
  if (direction === 'down' && look.apron) { b(ctx, -6, -22, 13, 11, look.apron); b(ctx, -6, -22, 13, 1, '#fbf0d0'); }
}

// The hood sits over the back of the neck, so it draws after the head.
function hood(ctx, look) { b(ctx, -9, -29, 19, 6, look.hood); b(ctx, -6, -24, 13, 3, look.hoodDark); }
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
export function standing(ctx, look, direction = 'down', frame = 0, carry = false) {
  const step = [0, 2, 0, -2][frame % 4];
  const side = direction === 'left' || direction === 'right';
  const facing = direction === 'left' ? -1 : 1;
  b(ctx, -7, -14, 6, 13 - step, legColor(look)); b(ctx, 2, -14, 6, 11 + step, legColor(look));
  b(ctx, -8, -16, 8, 8, look.shorts); b(ctx, 1, -16, 8, 8, look.shorts);
  b(ctx, -9, -3 - step, 9, 4, look.shoes); b(ctx, 2, -3 + step, 9, 4, look.shoes);
  if (carry && direction === 'up') pizzaBox(ctx, 7, -30);
  hoodie(ctx, look, direction, side);
  if (!side) {
    b(ctx, -14, -27 + step, 5, 15, look.sleeve); b(ctx, 11, carry ? -22 : -27 - step, 5, carry ? 8 : 15, look.sleeve);
    hb(ctx, -14, -13 + step, 5, 4, look); hb(ctx, 11, carry ? -15 : -13 - step, 5, 4, look);
  } else {
    const arm = facing < 0 ? -9 : 6;
    b(ctx, arm, carry ? -23 : -27 + step, 5, carry ? 9 : 15, look.sleeveSide); hb(ctx, arm, carry ? -15 : -13 + step, 5, 4, look);
  }
  head(ctx, look, direction, side, facing);
  if (direction === 'up') { hood(ctx, look); apronTies(ctx, look); }
  if (carry && direction !== 'up') pizzaFront(ctx, direction === 'left' ? -29 : direction === 'down' ? -10 : 7);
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
  r(-6, top + 2, 7, 5, look.shirtLight); r(1, top + 7, 6, 6, look.shirtMid); r(-3, top + 1, 5, 4, look.shirtDark);
  // the arm reaches forward and down from the shoulder to the dog's head
  r(1, top + 2, 5, 6, look.sleeveSide);
  r(4, top + 7, 6, 4, look.sleeveSide);
  hb(ctx, x(9, 5), top + 9 + stroke, 5, 3, look);
  ctx.save(); ctx.translate(0, 6); head(ctx, look, direction, true, f); ctx.restore();
}

export const poseKinds = ['stand', 'walk', 'lower', 'seatBack', 'seatSide', 'pinballBack', 'counterBack', 'counterFront', 'reachUp', 'kneel', 'stepDown'];

export function drawPose(ctx, look, pose, x, y, part = null) {
  only = part;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  const { kind, direction = 'down', frame = 0 } = pose;
  if (kind === 'stand' || kind === 'walk') standing(ctx, look, direction, kind === 'walk' ? frame : 0, pose.carry);
  else if (kind === 'seatBack') seatedBack(ctx, look, frame);
  else if (kind === 'lower') lowering(ctx, look, direction);
  else if (kind === 'seatSide') seatedSide(ctx, look, direction, frame, pose.seat, pose.surface);
  else if (kind === 'pinballBack') pinballBack(ctx, look, frame);
  else if (kind === 'counterBack') counterBack(ctx, look, frame);
  else if (kind === 'counterFront') counterFront(ctx, look, frame);
  else if (kind === 'reachUp') reachUp(ctx, look, frame);
  else if (kind === 'kneel') kneel(ctx, look, direction, frame);
  // a step down into a stair opening: the standing frame, lower, so the opening's wall hides the legs
  else if (kind === 'stepDown') { ctx.translate(0, 16); standing(ctx, look, direction, 0); }
  ctx.restore();
  only = null;
}
