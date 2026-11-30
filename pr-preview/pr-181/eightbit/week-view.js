import { townWeek, activities } from './week.js';
import { dressed } from './cast.js';
import { clock } from './clock.js';
import { drawTownsperson, dogWalk, bike as bikeFrame } from './proof/townsfolk.js';
import { drawPose, box as px } from './proof/people.js';
import { scoutWalking } from './proof/dog.js';
import { campusScale } from './campus-life.js';

// Draws everyone in town where the week puts them, in the clothes and the pose for what they're
// doing: walking, jogging, riding, with a dog on the leash, sitting on a bench, eating, reading,
// sweeping, watching the river. Anyone inside a door or out of town isn't drawn.
const bikePaint = { steve: '#8a6a4a', fern: '#ddaf64', rob: '#9b6584' };
// what they're wearing: the activity's outfit, a jog or dog walking outfit on the way, or a
// jacket in the evening if they have one
function outfitFor(m, hour) {
  const a = activities[m.act];
  const how = m.moving === 'jog' ? 'jog' : m.moving === 'dog' || m.moving === 'scout' ? 'dog' : null;
  return how || a.outfit || (hour >= 20 || hour < 5 ? 'night' : null);
}
// The leash runs from the walker's hand to the collar in whole pixel steps.
export function leash(ctx, x0, y0, x1, y1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) {
    const k = s / steps, sag = Math.sin(k * Math.PI) * 4;
    px(ctx, Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k + sag), 1, 1, '#d7c4a2');
  }
}
const side = d => d === 'left' ? -1 : 1;
export function drawPerson(ctx, m, time, hour) {
  const look = dressed(m.person, outfitFor(m, hour)), x = Math.round(m.x), y = Math.round(m.y), frame = Math.floor(time / 110) % 4;
  const scale = m.scale ?? campusScale(x, y);
  if (m.moving === 'bike') {
    const f = side(m.direction), k = Math.floor(time / 120) % 4;
    bikeFrame(ctx, x, y, f, k, bikePaint[m.id] || '#8a8a8a');
    drawPose(ctx, look, { kind: 'ride', direction: f > 0 ? 'right' : 'left', frame: k }, x - f * 2, y);
    return;
  }
  if (m.moving === 'jog') {
    const k = Math.floor(time / (m.id === 'shirley' ? 95 : 75)) % 4, dir = m.direction === 'up' || m.direction === 'down' ? 'right' : m.direction;
    drawTownsperson(ctx, look, { kind: 'jog', direction: dir, frame: k, gait: m.id === 'shirley' ? 'shuffle' : 'jog' }, x, y, scale);
    return;
  }
  if (m.moving === 'dog' || m.moving === 'scout' || (m.act === 'dog' && !m.moving)) {
    const walking = !!m.moving, f = walking ? side(m.direction) : 1, k = walking ? Math.floor(time / 140) % 4 : 0;
    const lead = walking ? 24 + Math.sin(time / 700) * 4 : 18, dx = Math.round(x + f * lead), dy = y + 3;
    drawTownsperson(ctx, look, walking ? { kind: 'walk', direction: f > 0 ? 'right' : 'left', frame, hold: 'leash' } : { kind: 'stand', direction: 'down' }, x, y, scale);
    if (m.moving === 'scout') { leash(ctx, x + f * 15, y - 18, dx + f * 6, dy - 22); scoutWalking(ctx, dx, dy, f, k); }
    else { if (walking) leash(ctx, x + f * 15, y - 18, dx + f * 8, dy - 16); dogWalk(ctx, dx, dy, f, k, m.person.dog); }
    return;
  }
  if (m.moving) {
    const hold = m.carry === 'cup' || m.carry === 'bag' ? m.carry : null;
    drawTownsperson(ctx, look, { kind: 'walk', direction: m.direction, frame, hold: m.direction === 'left' || m.direction === 'right' || m.direction === 'down' ? hold : null }, x, y, scale);
    return;
  }
  if (m.pose === 'sit') { drawPose(ctx, look, { kind: 'seatFront', frame: m.hold === 'food' ? Math.floor(time / 600) % 2 : 0, hold: m.hold }, x, y); return; }
  if (m.pose === 'play') { const hop = Math.floor(time / 260) % 3 === 0 ? 3 : 0; drawTownsperson(ctx, look, { kind: 'stand', direction: Math.floor(time / 1800) % 2 ? 'down' : m.direction }, x, y - hop, scale); return; }
  const sweep = m.act === 'sweep' ? Math.floor(time / 300) % 2 : 0;
  drawTownsperson(ctx, look, { kind: 'stand', direction: m.direction || 'down', hold: m.hold, frame: Math.floor(time / 600) % 2 }, x + sweep, y, scale);
}

// Everyone outside right now as things to sort and draw with the rest of the town, and where
// they stand, for the trees to fade behind.
export function weekActors(ctx, time, reduced = false) {
  const moment = reduced ? 108000 : time, hour = clock(moment).hour;
  return townWeek(moment).filter(m => !m.inside).map(m => ({ y: m.sortY ?? m.y, draw: () => drawPerson(ctx, reduced ? { ...m, moving: m.moving && 'walk' } : m, reduced ? 0 : time, hour) }));
}
export function weekVisible(time, reduced = false) {
  return townWeek(reduced ? 108000 : time).filter(m => !m.inside).flatMap(m => {
    const me = { x: m.x, y: m.sortY ?? m.y, h: 50, w: m.moving === 'bike' ? 60 : undefined };
    return m.moving === 'dog' || m.moving === 'scout' ? [me, { x: m.x + side(m.direction) * 24, y: m.y + 3, h: 24 }] : [me];
  });
}
