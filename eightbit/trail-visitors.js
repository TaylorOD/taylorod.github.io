import { drawResident } from './residents.js';
import { visitorLook, dogWalk, drawTownsperson } from './proof/townsfolk.js';
import { lowPathTop } from './proof/river-shape.js';
import { box as px } from './proof/people.js';

export const dogLooks = [
  { coat: '#c69a62', muzzle: '#e5cf9d', size: 1, ears: 'floppy' },
  { coat: '#373d41', muzzle: '#e4e2d4', size: .85, ears: 'pointed', patches: true },
  { coat: '#c98548', muzzle: '#f1dfbd', size: .7, ears: 'pointed', long: true },
  { coat: '#e3d8bd', muzzle: '#b8ab8f', size: .95, ears: 'floppy', curly: true },
  { coat: '#594238', muzzle: '#bfaa8c', size: 1.2, ears: 'floppy' },
  { coat: '#ddd9ca', muzzle: '#eeeadb', size: 1.05, ears: 'floppy', spots: true },
];

const visitors = [
  { kind: 'jogger', y: 576, direction: 1, speed: 82, period: 67, offset: 6, skin: '#c58f68', hair: '#302d32', shirt: '#d77b65' },
  { kind: 'jogger', y: 704, direction: -1, speed: 76, period: 89, offset: 12, skin: '#80523d', hair: '#28252c', shirt: '#91b9b0' },
  { kind: 'dog', y: 576, direction: -1, speed: 26, period: 79, offset: 18, skin: '#e3b99a', hair: '#695248', shirt: '#8c93b6', coat: '#b48b5b', muzzle: '#ddc6a1' },
  { kind: 'dog', y: 704, direction: 1, speed: 24, period: 97, offset: 35, skin: '#b77f60', hair: '#292f32', shirt: '#b7aa70', coat: '#343a3b', muzzle: '#e0ded0' },
];

// Each visitor enters and leaves beyond the edge. Longer gaps keep runners occasional.
export function trailVisitors(time, reduced = false, layout = null) {
  return visitors.flatMap((visitor, index) => {
    const period = visitor.period + ((layout?.width || 1024) - 1024) / visitor.speed;
    const phase = ((reduced ? 0 : time / 1000) + visitor.offset) % period;
    const started = ((time / 1000 - phase) % 360 + 360) % 360;
    if (!reduced && started > 90 && started < 215) return [];
    let moving = phase, activity = 'walk', pauseProgress = 0;
    if (visitor.kind === 'dog') {
      const stops = [[visitor.direction < 0 ? 414 : 390, 6, 'sniff'], [800, 5, 'wait']];
      let delay = 0;
      for (const [distance, duration, name] of stops) {
        const start = distance / visitor.speed + delay;
        if (phase >= start && phase < start + duration) { activity = name; pauseProgress = (phase-start)/duration; }
        moving -= Math.max(0, Math.min(duration, phase-start));
        delay += duration;
      }
    }
    const distance = moving * visitor.speed;
    const width = layout?.width || 1024;
    if (distance > width + 140) return [];
    const x = visitor.direction === 1 ? -70 + distance : width + 70 - distance;
    const sniff = activity === 'sniff' ? Math.sin(pauseProgress * Math.PI) : 0;
    const lead = 24 + Math.sin(moving * 1.4) * 5;
    // the south line follows the lower path along the river's bends
    const y = layout ? (visitor.y === 576 ? layout.north : Math.round(lowPathTop(x) + 16)) : visitor.y;
    const trip = Math.floor(((reduced ? 0 : time / 1000) + visitor.offset) / period);
    const look = dogLooks[(trip + index) % dogLooks.length];
    return [{ ...visitor, ...look, y, id: index, x, activity, sniff, dogX: x + visitor.direction * lead, dogY: (layout && visitor.y !== 576 ? Math.round(lowPathTop(x + visitor.direction * lead) + 16) : y) + 3 + sniff * (layout ? 4 : 10) }];
  });
}

// Joggers run the river walk with quick strides, drawn with the same blocks as everyone else.
function jogger(ctx, visitor, time) {
  const frame = Math.floor(time / 70) % 4, bounce = frame % 2;
  drawTownsperson(ctx, visitorLook(visitor), { kind: 'walk', direction: visitor.direction === 1 ? 'right' : 'left', frame }, visitor.x, visitor.y - bounce);
}

// The leash runs from the walker's hand to the collar in whole pixel steps.
function leash(ctx, x0, y0, x1, y1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) {
    const k = s / steps, sag = Math.sin(k * Math.PI) * 4;
    px(ctx, Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k + sag), 1, 1, '#d7c4a2');
  }
}

export function trailActors(ctx, time, reduced = false, layout = null) {
  const poseTime = reduced ? 0 : time;
  return trailVisitors(time, reduced, layout).map(visitor => ({ y: visitor.dogY, draw: () => {
    if (visitor.kind === 'jogger') { jogger(ctx, visitor, poseTime); return; }
    const f = visitor.direction, walking = !reduced && visitor.activity === 'walk';
    const waiting = visitor.activity === 'wait';
    drawResident(ctx, { ...visitor, walking, chatting: waiting, hold: waiting ? null : 'leash', direction: waiting ? 'up' : f === 1 ? 'right' : 'left', townLook: visitorLook(visitor), look: { ...visitor } }, poseTime, reduced);
    const frame = walking ? Math.floor(poseTime / 140) % 4 : 0;
    const dogTop = visitor.dogY - (visitor.size >= 1.1 ? 26 : visitor.size <= .8 ? 18 : 22) + Math.round(visitor.sniff * 4);
    if (!waiting) leash(ctx, Math.round(visitor.x + f * 15), visitor.y - 18, Math.round(visitor.dogX + f * 8), dogTop + 6);
    dogWalk(ctx, Math.round(visitor.dogX), Math.round(visitor.dogY), f, frame, visitor);
  } }));
}
