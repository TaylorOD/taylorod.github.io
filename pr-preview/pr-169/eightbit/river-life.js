import { box, polygon } from './art.js';
import { drawResident } from './residents.js';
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

function drawBear(ctx, b, time) {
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

export const raftScale = .65;

export function raftPosition(time) {
  return { x: 1630 - (time / 36 % 1750), y: 758 + Math.sin(time / 2700) };
}

function stroke(ctx, points, color, width = 1) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y)); ctx.stroke();
}

function fisher(ctx, time, watching = false) {
  drawResident(ctx, { x:83, y:779, direction:'right', walking:false,
    look:{skin:'#b58261',hair:'#dad4bd',shirt:'#b46f44',width:23,hat:true} },0,true);
  // with the bear in his spot he stops casting and holds the rod still, line slack on the water
  const cast = watching ? { casting: false, angle: -.5, drift: .9, phase: .9 } : castMoment(time), hand = [95,752];
  const tip = [hand[0] + Math.cos(cast.angle) * 54, hand[1] + Math.sin(cast.angle) * 54 - 27];
  stroke(ctx, [hand, [hand[0]+(tip[0]-hand[0])*.6, hand[1]+(tip[1]-hand[1])*.6-4], tip], '#54573c', 2);
  stroke(ctx, [[91,757],[99,746]], '#bc9562', 3);
  box(ctx,90,756,5,5,'#c9c4a6');box(ctx,92,758,2,2,'#384c49');
  ctx.strokeStyle='#e4dcc0';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(...tip);
  if(cast.casting) {
    const reach = Math.sin(cast.phase/.4*Math.PI*4)*62;
    ctx.bezierCurveTo(tip[0]+reach,tip[1]-28,tip[0]+reach+22,tip[1]-20,tip[0]+reach-12,tip[1]+10);
  } else if (watching) {
    ctx.quadraticCurveTo(tip[0]+4,tip[1]+30,tip[0]-6,758);
  } else {
    const flyX=188-cast.drift*31, flyY=734+cast.drift*14;
    ctx.quadraticCurveTo(169,712,flyX,flyY);
    box(ctx,flyX,flyY,2,1,'#f0dab2');
  }
  ctx.stroke();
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
  const surfX=579+Math.sin(t/1400)*23, surfY=735+Math.sin(t/750)*3;
  polygon(ctx,[[surfX-17,surfY],[surfX-10,surfY-3],[surfX+18,surfY-2],[surfX+12,surfY+3]],'#e1ad56');
  stroke(ctx,[[surfX-9,surfY-2],[surfX-4,surfY-12],[surfX+4,surfY-16],[surfX+10,surfY-2]],'#344b53',3);
  polygon(ctx,[[surfX-5,surfY-24],[surfX+5,surfY-25],[surfX+6,surfY-14],[surfX-3,surfY-12]],'#b85e48');
  box(ctx,surfX-3,surfY-33,8,8,'#c89c76');box(ctx,surfX-3,surfY-35,9,4,'#38433a');
  stroke(ctx,[[surfX-14,surfY-20],[surfX-4,surfY-23],[surfX+4,surfY-22],[surfX+16,surfY-17]],'#c89c76',3);
  const raft=raftPosition(t), x=0, y=0;
  ctx.save();ctx.translate(raft.x,raft.y);ctx.scale(raftScale,raftScale);
  polygon(ctx,[[x-30,y-10],[x+25,y-10],[x+34,y],[x+25,y+10],[x-30,y+10],[x-38,y]],'#ba6749');
  polygon(ctx,[[x-25,y-5],[x+23,y-5],[x+26,y+4],[x-26,y+4]],'#344e4d');
  for(const offset of [-15,12]) {
    box(ctx,x+offset-5,y-13,10,12,'#d5a34a');box(ctx,x+offset-4,y-21,8,8,'#bb9270');box(ctx,x+offset-5,y-24,10,5,'#698d91');
    const paddle=Math.sin(t/420+offset)*5;
    stroke(ctx,[[x+offset,y-9],[x+offset-16,y+12+paddle]],'#d7c39a',2);
    stroke(ctx,[[x+offset-16,y+12+paddle],[x+offset-22,y+18+paddle]],'#dfb367',4);
  }
  ctx.restore();ctx.restore();
  const b = reduced ? null : bearMoment(time);
  if (b) drawBear(ctx, b, t);
  fisher(ctx, t, !!b && b.t > 6000);
}

