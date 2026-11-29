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
    hood: '#f0c873', hoodDark: '#c08f32', shorts: '#2e3b52', legs: '#2e3b52', shoes: '#f1ead6', bison: false, hair: '#261f2c', curls: true,
  },
};

// Body landmarks in native pixels, measured up from the feet. Shared by every pose and by every prop.
export const body = {
  height: 46, head: [-46, -27], torso: [-29, -11], hips: -12, knee: -7, shoulder: -27,
  handReach: { standing: -11, raised: -30 },
};

const legColor = look => look.legs === 'skin' ? look.skin : look.legs;
// Hands share the skin tone. Tests swap in a marker color to find them.
const handColor = look => look.hand || look.skin;

function hair(ctx, look, direction) {
  if (!look.hair) return;
  const c = look.hair;
  if (direction === 'up') { box(ctx, -8, -47, 17, 17, c); box(ctx, -5, -49, 11, 3, c); }
  else if (direction === 'left') { box(ctx, -6, -48, 15, 6, c); box(ctx, 2, -43, 7, 10, c); }
  else if (direction === 'right') { box(ctx, -8, -48, 15, 6, c); box(ctx, -8, -43, 7, 10, c); }
  else { box(ctx, -9, -48, 19, 6, c); box(ctx, -9, -43, 3, 8, c); box(ctx, 7, -43, 3, 8, c); }
  if (look.curls) for (let i = 0; i < 4; i++) box(ctx, -10 + i * 5, -50 + (i % 2) * 2, 5, 4, c);
}

function head(ctx, look, direction, side, facing) {
  box(ctx, -8, -43, 17, 16, look.skin); box(ctx, -5, -46, 11, 4, look.skin);
  box(ctx, -5, -43, 7, 2, look.skinLight);
  if (direction !== 'up') {
    if (look.beard) {
      box(ctx, side ? facing < 0 ? -8 : 1 : -7, -33, side ? 8 : 15, 7, look.beard);
      box(ctx, side ? facing < 0 ? -6 : 2 : -4, -27, side ? 5 : 9, 3, look.beard);
    }
    box(ctx, direction === 'left' ? -7 : direction === 'right' ? 5 : -4, -36, 2, 2, look.eye);
    if (direction === 'down') {
      box(ctx, 4, -36, 2, 2, look.eye);
      box(ctx, -3, -31, 7, 2, look.beard ? look.skin : '#6b3f35');
    } else if (!look.beard) box(ctx, facing < 0 ? -6 : 4, -31, 3, 1, '#6b3f35');
    if (side) box(ctx, facing < 0 ? -11 : 8, -35, 3, 4, look.skin);
  }
  hair(ctx, look, direction);
}

function hoodie(ctx, look, direction, side) {
  const left = side ? -7 : -10, width = side ? 15 : 21;
  box(ctx, left, -29, width, 18, look.shirt);
  box(ctx, left, -27, 8, 5, look.shirtLight); box(ctx, 1, -22, side ? 6 : 9, 7, look.shirtMid);
  box(ctx, -6, -17, 8, 4, look.shirtHem); box(ctx, -2, -28, 5, 4, look.shirtDark);
  if (direction === 'down' && look.bison) {
    box(ctx, -4, -23, 8, 4, '#edf0e8'); box(ctx, 3, -24, 3, 4, '#edf0e8');
    box(ctx, -4, -19, 2, 2, '#edf0e8'); box(ctx, 2, -19, 2, 2, '#edf0e8');
  }
}

// The hood sits over the back of the neck, so it draws after the head.
function hood(ctx, look) { box(ctx, -9, -29, 19, 6, look.hood); box(ctx, -6, -24, 13, 3, look.hoodDark); }

// ac1533b standing and walking frames.
export function standing(ctx, look, direction = 'down', frame = 0) {
  const step = [0, 2, 0, -2][frame % 4];
  const side = direction === 'left' || direction === 'right';
  const facing = direction === 'left' ? -1 : 1;
  box(ctx, -7, -14, 6, 13 - step, legColor(look)); box(ctx, 2, -14, 6, 11 + step, legColor(look));
  box(ctx, -8, -16, 8, 8, look.shorts); box(ctx, 1, -16, 8, 8, look.shorts);
  box(ctx, -9, -3 - step, 9, 4, look.shoes); box(ctx, 2, -3 + step, 9, 4, look.shoes);
  hoodie(ctx, look, direction, side);
  if (!side) {
    box(ctx, -14, -27 + step, 5, 15, look.sleeve); box(ctx, 11, -27 - step, 5, 15, look.sleeve);
    box(ctx, -14, -13 + step, 5, 4, handColor(look)); box(ctx, 11, -13 - step, 5, 4, handColor(look));
  } else {
    const arm = facing < 0 ? -9 : 6;
    box(ctx, arm, -27 + step, 5, 15, look.sleeveSide); box(ctx, arm, -13 + step, 5, 4, handColor(look));
  }
  head(ctx, look, direction, side, facing);
  if (direction === 'up') hood(ctx, look);
}

// Seated with the back to the camera. Only the hips and back show above the stool seat.
// The lower legs hang on the far side of the seat, so the stool front layer hides them.
export function seatedBack(ctx, look, frame = 0, seat = 8) {
  const tap = frame % 2;
  const lift = 8 - seat; // seats lower than the shorts line drop the whole upper body
  ctx.save(); ctx.translate(0, -lift);
  box(ctx, -8, -16, 17, 7, look.shorts);
  box(ctx, -8, -4 - seat + 8, 4, 3, look.shoes); box(ctx, 5, -4 - seat + 8, 4, 3, look.shoes);
  hoodie(ctx, look, 'up', false);
  // Upper arms come forward from the shoulders, hands rest on the panel just past the head.
  box(ctx, -15, -27, 5, 8, look.sleeve); box(ctx, 11, -27, 5, 8, look.sleeve);
  box(ctx, -14, -32, 4, 6, look.sleeve); box(ctx, 11, -32, 4, 6, look.sleeve);
  box(ctx, -14, -35, 4, 3, handColor(look)); box(ctx, 11, -35 - tap, 4, 3, handColor(look));
  head(ctx, look, 'up', false, 1); hood(ctx, look);
  ctx.restore();
}

// Halfway between standing and sitting, used for one beat in each direction.
export function lowering(ctx, look, direction = 'up') {
  const side = direction === 'left' || direction === 'right';
  const facing = direction === 'left' ? -1 : 1;
  ctx.save(); ctx.translate(0, 1);
  if (side) {
    box(ctx, -5, -15, 10, 7, look.shorts); box(ctx, 3 * facing - 3, -9, 6, 8, legColor(look));
    box(ctx, facing < 0 ? -9 : 0, -2, 9, 3, look.shoes);
  } else {
    box(ctx, -7, -9, 6, 8, legColor(look)); box(ctx, 2, -9, 6, 8, legColor(look));
    box(ctx, -8, -16, 17, 8, look.shorts);
    box(ctx, -9, -2, 9, 3, look.shoes); box(ctx, 2, -2, 9, 3, look.shoes);
  }
  hoodie(ctx, look, direction, side);
  if (side) { const arm = facing < 0 ? -9 : 6; box(ctx, arm, -27, 5, 12, look.sleeveSide); box(ctx, arm + facing * 2, -16, 5, 4, handColor(look)); }
  else { box(ctx, -14, -27, 5, 13, look.sleeve); box(ctx, 11, -27, 5, 13, look.sleeve); box(ctx, -14, -14, 5, 4, handColor(look)); box(ctx, 11, -14, 5, 4, handColor(look)); }
  head(ctx, look, direction, side, facing);
  if (direction === 'up') hood(ctx, look);
  ctx.restore();
}

// Seated in profile on a chair. Thigh runs level to the knee, shin drops to the floor.
// The arm bends at an elbow below the shoulder, and the hand lands on the table surface.
export function seatedSide(ctx, look, direction = 'right', frame = 0, seat = 7, surface = 20) {
  const f = direction === 'left' ? -1 : 1;
  const r = (vx, y, w, h, c) => box(ctx, f > 0 ? vx : -vx - w, y, w, h, c);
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
  r(10, -surface - 3 - lift, 5, 3, handColor(look));
  // The head rides on the torso, so a lower seat lowers it by the same amount.
  ctx.save(); ctx.translate(0, top + 29); head(ctx, look, direction, true, f); ctx.restore();
}

// Standing in profile at the pinball end, both hands forward on the flipper buttons.
export function pinballSide(ctx, look, direction = 'left', frame = 0, reach = 22) {
  const f = direction === 'left' ? -1 : 1;
  const r = (vx, y, w, h, c) => box(ctx, f > 0 ? vx : -vx - w, y, w, h, c);
  box(ctx, -7, -14, 6, 13, legColor(look)); box(ctx, 2, -14, 6, 13, legColor(look));
  box(ctx, -8, -16, 8, 8, look.shorts); box(ctx, 1, -16, 8, 8, look.shorts);
  box(ctx, -9, -3, 9, 4, look.shoes); box(ctx, 2, -3, 9, 4, look.shoes);
  hoodie(ctx, look, direction, true);
  const flip = frame % 2;
  r(3, -27, 5, 8, look.sleeveSide);           // upper arm down from the shoulder
  r(6, -21, 6, 4, look.sleeveSide);           // forearm out toward the machine
  r(11, -reach - 1 - flip, 4, 3, handColor(look));  // fingers on the button
  head(ctx, look, direction, true, f);
}

export function drawPose(ctx, look, pose, x, y, scale = 1) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (scale !== 1) ctx.scale(scale, scale);
  const { kind, direction = 'down', frame = 0 } = pose;
  if (kind === 'stand' || kind === 'walk') standing(ctx, look, direction, kind === 'walk' ? frame : 0);
  else if (kind === 'seatBack') seatedBack(ctx, look, frame, pose.seat);
  else if (kind === 'lower') lowering(ctx, look, direction);
  else if (kind === 'seatSide') seatedSide(ctx, look, direction, frame, pose.seat, pose.surface);
  else if (kind === 'pinball') pinballSide(ctx, look, direction, frame, pose.reach);
  ctx.restore();
}
