import { box } from './art.js';
import { drawPose, box as px } from './proof/people.js';
import { fill } from './proof/room.js';
import { fisherLook, surferLook, rafterLooks } from './proof/townsfolk.js';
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

// The surfer on Brennan's Wave, crouched on the board.
export function drawSurfer(ctx, surfX, surfY, t) {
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
  drawSurfer(ctx,Math.round(579+Math.sin(t/1400)*23),Math.round(735+Math.sin(t/750)*3),t);
  const raft=raftPosition(t); drawRaft(ctx,Math.round(raft.x),Math.round(raft.y),t);
  ctx.restore();

  const b = reduced ? null : bearMoment(time);
  if (b) drawBear(ctx, b, t);
  fisher(ctx, t, !!b && b.t > 6000);
}

