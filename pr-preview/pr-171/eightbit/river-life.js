import { box } from './art.js';
import { drawPose, box as px } from './proof/people.js';
import { fill } from './proof/room.js';
import { fisherLook, surferLook, rafterLooks, tuberLooks, tubeColors, mix } from './proof/townsfolk.js';
import { tubeFeet } from './proof/people.js';
import { disc } from './proof/town.js';
import { bearWalk, bearFront, bearBack, bearWade } from './proof/critters.js';

// Once in a while a black bear comes along the far bank from the woods to the west, wades in
// right where the fisherman's fly lands, swats at the water until it catches a fish, then wades
// out and goes back the way it came. The fisherman stops casting and watches while it's there.
export const bearVisit = { every: 150000, start: 30000, length: 39000 };
const bank = { y: 702 }, spot = { x: 200, y: 742 }, gate = { x: 192, y: 702 };
export function bearMoment(time) {
  if (!Number.isFinite(time)) return null;
  const t = ((time - bearVisit.start) % bearVisit.every + bearVisit.every) % bearVisit.every;
  if (time < bearVisit.start || t >= bearVisit.length) return null;
  const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  if (t < 7000) return { x: lerp(-34, gate.x, t / 7000), y: bank.y, pose: 'walk', f: 1, t };
  if (t < 9000) return { x: lerp(gate.x, spot.x, (t - 7000) / 2000), y: lerp(bank.y, spot.y, (t - 7000) / 2000), pose: 'front', t };
  if (t < 29000) {
    const w = t - 9000, cycle = w % 4000, catchAt = 10600;
    if (w >= catchAt + 800) return { ...spot, pose: 'wade', mode: 'fish', f: 1, t, inWater: true };
    const mode = cycle < 2400 ? 'stand' : cycle < 3100 ? 'raise' : cycle < 3700 ? 'slam' : 'stand';
    return { ...spot, pose: 'wade', mode, f: 1, t, inWater: true };
  }
  if (t < 31000) return { x: lerp(spot.x, gate.x, (t - 29000) / 2000), y: lerp(spot.y, bank.y, (t - 29000) / 2000), pose: 'back', t };
  return { x: lerp(gate.x, -40, (t - 31000) / 8000), y: bank.y, pose: 'walk', f: -1, t };
}

export function drawBear(ctx, b, time) {
  const x = Math.round(b.x), y = Math.round(b.y), k = Math.floor(time / 150);
  if (b.pose === 'walk') bearWalk(ctx, x, y, b.f, k);
  else if (b.pose === 'front' || b.pose === 'back') {
    (b.pose === 'front' ? bearFront : bearBack)(ctx, x, y, k);
    // the water comes up its legs as it wades in, and drops away as it climbs out
    const depth = Math.max(0, Math.min(9, Math.round((y - 706) / 4)));
    if (depth) { box(ctx, x - 16, y - depth, 32, depth, '#106363'); box(ctx, x - 18 - (k % 2), y - depth, 6, 1, '#3f8c88'); box(ctx, x + 12 + (k % 2), y - depth, 6, 1, '#3f8c88'); }
  }
  else bearWade(ctx, x, y, b.f, b.mode, Math.floor(time / 220));
}

export function castMoment(time) {
  const phase = (time % 12000) / 12000;
  const casting = phase < .4;
  const swing = casting ? Math.sin(phase / .4 * Math.PI * 4) : 1;
  return { phase, casting, angle: -.9 + swing * .85, drift: casting ? 0 : (phase - .4) / .6 };
}

// The rafters are drawn at full size like everyone else. Sitting in the raft they reach this
// far above its middle, which keeps them below the surfer on the wave.
export const raftScale = 1;

export function raftPosition(time) {
  return { x: 1630 - (time / 36 % 1750), y: 767 + Math.sin(time / 2700) };
}

// Rod and line are plotted pixel by pixel along their curves, so they stay on the grid.
function plot(ctx, curve, color, w = 1, steps = 90) {
  let last = '';
  for (let i = 0; i <= steps; i++) {
    const [x, y] = curve(i / steps).map(Math.round), key = x + ',' + y;
    if (key !== last) { px(ctx, x, y, w, w, color); last = key; }
  }
}
const bezier = (p0, p1, p2, p3) => k => [0, 1].map(i => (1 - k) ** 3 * p0[i] + 3 * (1 - k) ** 2 * k * p1[i] + 3 * (1 - k) * k * k * p2[i] + k ** 3 * p3[i]);
const quad = (p0, p1, p2) => k => [0, 1].map(i => (1 - k) ** 2 * p0[i] + 2 * (1 - k) * k * p1[i] + k * k * p2[i]);

export function fisher(ctx, time, watching = false) {
  drawPose(ctx, fisherLook, { kind: 'stand', direction: 'right', hold: 'rod' }, 83, 779);
  // with the bear in his spot he stops casting and holds the rod still, line slack on the water
  const cast = watching ? { casting: false, angle: -.5, drift: .9, phase: .9 } : castMoment(time), hand = [97,755];
  const tip = [hand[0] + Math.cos(cast.angle) * 54, hand[1] + Math.sin(cast.angle) * 54 - 27];
  plot(ctx, quad(hand, [hand[0]+(tip[0]-hand[0])*.6, hand[1]+(tip[1]-hand[1])*.6-4], tip), '#54573c', 2, 60);
  if(cast.casting) {
    const reach = Math.sin(cast.phase/.4*Math.PI*4)*62;
    plot(ctx, bezier(tip, [tip[0]+reach,tip[1]-28], [tip[0]+reach+22,tip[1]-20], [tip[0]+reach-12,tip[1]+10]), '#e4dcc0');
  } else if (watching) {
    plot(ctx, quad(tip, [tip[0]+4,tip[1]+30], [tip[0]-6,758]), '#e4dcc0');
  } else {
    const flyX=188-cast.drift*31, flyY=734+cast.drift*14;
    plot(ctx, quad(tip, [169,712], [flyX,flyY]), '#e4dcc0');
    px(ctx,Math.round(flyX),Math.round(flyY),2,1,'#f0dab2');
  }
}

// Now and then a group of one to five floats down in inner tubes. They keep to the lane near the
// far bank, a tube width and their arms apart, behind the surfer on the wave and clear of the
// raft's lane. The trips are timed so they never pass the fisherman's stretch while the bear is in.
export const tubeTrips = { start: 20000, every: 75000, speed: 24 / 1000, lane: 724, spacing: 50 };
const groupSizes = [3, 1, 5, 2, 4, 2, 5, 1, 3, 4];
export function tubers(time) {
  const { start, every, speed, lane, spacing } = tubeTrips;
  if (!Number.isFinite(time) || time < start) return [];
  const trip = Math.floor((time - start) / every), t = (time - start) % every;
  if (trip % 4 === 3) return [];
  const size = groupSizes[trip % groupSizes.length], lead = 1580 - t * speed;
  return Array.from({ length: size }, (_, i) => ({
    x: lead + i * spacing, y: lane + [0, 3, -2, 4, 1][i] + Math.round(Math.sin(time / 650 + i * 1.7)),
    look: tuberLooks[(trip * 3 + i) % tuberLooks.length], color: tubeColors[(trip + i * 2) % tubeColors.length], i, trip,
  })).filter(tuber => tuber.x > -40 && tuber.x < 1580);
}
// One tuber: the far side of the tube, the person sunk in the hole, the near rim over their hips,
// their feet over the front, and a ripple each side.
export function drawTuber(ctx, x, y, look, color, time = 0) {
  const light = mix(color, '#ffffff', .35), dark = mix(color, '#000000', .3), frame = Math.floor(time / 500);
  const cy = y - 4, rx = 20, ry = 7, hy = y - 6, hx = 11, hry = 4;
  const ringRow = (row, front) => {
    const dy = row - cy, half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + .5)) ** 2)));
    const hd = row - hy, hole = Math.abs(hd) <= hry ? Math.round(hx * Math.sqrt(Math.max(0, 1 - (hd / (hry + .5)) ** 2))) : 0;
    const c = front ? (row <= cy - 2 ? light : row > cy + 3 ? dark : color) : dark;
    if (hole) { px(ctx, x - half, row, half - hole, 1, c); px(ctx, x + hole, row, half - hole, 1, c); if (!front) px(ctx, x - hole, row, hole * 2, 1, '#0b4a50'); }
    else px(ctx, x - half, row, half * 2, 1, c);
  };
  // the far side of the tube and the dark water in its hole
  for (let row = cy - ry; row <= cy + ry; row++) ringRow(row, false);
  // the person sits down in the hole, then the near half of the tube comes over their hips
  drawPose(ctx, look, { kind: 'tube', frame }, x, y);
  for (let row = hy; row <= cy + ry; row++) ringRow(row, true);
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); tubeFeet(ctx, look, frame); ctx.restore();
  px(ctx, x - 26 - frame % 2, y + 3, 5, 1, '#4d8f8c'); px(ctx, x + 22 + frame % 2, y + 3, 5, 1, '#4d8f8c');
}

// The surfer rides the wave, but climbs out onto the near bank while tubers float through and
// stands there with the board, then goes back out once they've passed. The river only has room
// for the tubers, the wave and the raft, so the bank is the one place clear of all of them.
export const surfBank = { x: 604, y: 785 };
export function surferMoment(time, reduced = false) {
  const t = reduced ? 5200 : time;
  const near = reduced ? Infinity : Math.min(Infinity, ...tubers(time).map(tb => Math.abs(tb.x - 579)));
  if (near < 230) return { ...surfBank, waiting: true };
  return { x: Math.round(579 + Math.sin(t / 1400) * 23), y: Math.round(735 + Math.sin(t / 750) * 3), waiting: false };
}

// The surfer on Brennan's Wave, crouched on the board.
export function drawSurfer(ctx, surfX, surfY, t, waiting = false) {
  if (waiting) {
    // standing on the bank, the board upright beside them
    drawPose(ctx,surferLook,{kind:'stand',direction:'down'},surfX,surfY);
    px(ctx,surfX+15,surfY-44,8,44,'#e1ad56'); px(ctx,surfX+16,surfY-46,6,2,'#e1ad56'); px(ctx,surfX+15,surfY-44,2,44,'#f2cf86'); px(ctx,surfX+21,surfY-44,2,44,'#b8843a');
    return;
  }
  fill(ctx,[[surfX-18,surfY],[surfX-12,surfY-3],[surfX+16,surfY-3],[surfX+20,surfY],[surfX+14,surfY+2],[surfX-14,surfY+2]],'#e1ad56');
  px(ctx,surfX-12,surfY-3,28,1,'#f2cf86'); px(ctx,surfX-14,surfY+1,28,1,'#b8843a');
  drawPose(ctx,surferLook,{kind:'surf',direction:'right',frame:Math.floor(t/600)},surfX,surfY-2);
}
// The raft with its two paddlers, low in the water, the near side of the hull in front of them.
export function drawRaft(ctx, rx, ry, t) {
  fill(ctx,[[rx-31,ry],[rx-26,ry-6],[rx+22,ry-6],[rx+28,ry],[rx+22,ry+5],[rx-26,ry+5]],'#ba6749');
  fill(ctx,[[rx-26,ry-3],[rx+21,ry-3],[rx+24,ry+1],[rx-28,ry+1]],'#344e4d');
  for(const [offset,look] of [[-12,rafterLooks[0]],[10,rafterLooks[1]]]) drawPose(ctx,look,{kind:'paddle',frame:Math.floor(t/420+offset)},rx+offset,ry+1);
  px(ctx,rx-29,ry+1,55,4,'#ba6749'); px(ctx,rx-29,ry+1,55,1,'#d0805e'); px(ctx,rx-27,ry+4,51,1,'#8f4a34');
}

export function drawRiverLife(ctx,time,reduced=false) {
  const t=reduced?5200:time;
  ctx.save();ctx.beginPath();ctx.rect(0,680,820,92);ctx.rect(979,680,557,92);ctx.clip();
  for(let i=0;i<42;i++) {
    const x=(1536+i*127-t/90%1536)%1536,y=710+(i*19)%59;
    box(ctx,x,y,8+i%4*5,1,i%3?'#75aaa3':'#b1d0bd');
  }
  // The fixed wave holds its crest while foam washes downstream.
  for(let row=0;row<4;row++) for(let i=0;i<13;i++) {
    const x=526+i*9-row*5, y=721+row*6+Math.sin(i*.8+t/450)*2;
    box(ctx,x,y,7,2,row%2?'#cbdcd0':'#8fbdb4');
    box(ctx,x-9-(t/100%9),y+3,4,1,'#b0cec1');
  }
  // everything on the water, back to front by how far out it is
  const surfer=surferMoment(time,reduced), raft=raftPosition(t);
  const afloat=[...(surfer.waiting?[]:[{y:surfer.y,draw:()=>drawSurfer(ctx,surfer.x,surfer.y,t)}]), {y:raft.y,draw:()=>drawRaft(ctx,Math.round(raft.x),Math.round(raft.y),t)},
    ...(reduced?[]:tubers(time)).map(tb=>({y:tb.y,draw:()=>drawTuber(ctx,Math.round(tb.x),tb.y,tb.look,tb.color,t+tb.i*230)}))];
  afloat.sort((a,b)=>a.y-b.y).forEach(item=>item.draw());
  ctx.restore();
  // out of the water on the near bank, in front of everything on the river
  if (surfer.waiting) drawSurfer(ctx,surfer.x,surfer.y,t,true);

  const b = reduced ? null : bearMoment(time);
  if (b) drawBear(ctx, b, t);
  fisher(ctx, t, !!b && b.t > 6000);
}

