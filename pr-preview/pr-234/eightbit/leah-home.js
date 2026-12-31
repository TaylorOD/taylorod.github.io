import { homeSpell } from './week.js';
import { castById, dressed } from './cast.js';
import { drawPose } from './proof/people.js';
import { clock } from './clock.js';

// Leah at home in the cabin. Whenever her week has her in through the cabin door she's in the
// house: in the door, then a while in each of her places, by the fire with a coffee, in the
// green armchair with a book, on the sofa, and out the door again in time to be where the week
// has her next. She's upstairs asleep from midnight until half past five. All in the house's
// own pixels, the same grid as its furniture.
const door = { x: 192, y: 222 }, hall = { x: 198, y: 198 };
export const leahSpots = [
  { id: 'fire', x: 258, y: 170, pose: { kind: 'stand', direction: 'up', hold: 'cup' }, via: [] },
  { id: 'armchair', x: 102, y: 160, pose: { kind: 'seatFront', hold: 'book' }, sortY: 162.5, via: [{ x: 152, y: 168 }] },
  { id: 'sofa', x: 120, y: 204, pose: { kind: 'seatBack' }, sortY: 221.5, via: [{ x: 162, y: 198 }] },
];
export const homeSpeed = 30 / 1000, stay = 24000;
const pathLength = pts => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);
const toSpot = (from, spot) => [from, hall, ...spot.via, spot];
const between = (a, b) => [a, ...a.via.slice().reverse(), hall, ...b.via, b];
const outOf = spot => [spot, ...spot.via.slice().reverse(), hall, door];
function along(pts, d) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y);
    if (d <= l || i === pts.length - 1) { const k = l ? Math.min(1, d / l) : 1; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: b.x - a.x, dy: b.y - a.y }; }
    d -= l;
  }
  return { ...pts.at(-1), dx: 0, dy: 1 };
}
// Her time home laid out: walking in, staying in each place in turn, walking out. Where she
// starts depends on when she came home, so it isn't the same every time.
export function homePlan(arrived, length) {
  const legs = [], n0 = Math.floor(arrived / 7919), first = leahSpots[((n0 % leahSpots.length) + leahSpots.length) % leahSpots.length];
  let t = 0, spot = first, path = toSpot(door, first), walk = pathLength(path) / homeSpeed;
  const out = s => pathLength(outOf(s)) / homeSpeed;
  if (length < walk + out(first) + 2000) return [];
  legs.push({ kind: 'walk', from: t, to: t + walk, path }); t += walk;
  for (let n = 1; ; n++) {
    const next = leahSpots[(leahSpots.indexOf(first) + n) % leahSpots.length], hop = between(spot, next), hopTime = pathLength(hop) / homeSpeed;
    if (t + stay + hopTime + out(next) + 2000 > length) break;
    legs.push({ kind: 'stay', from: t, to: t + stay, spot }); t += stay;
    legs.push({ kind: 'walk', from: t, to: t + hopTime, path: hop }); t += hopTime;
    spot = next;
  }
  const leave = length - out(spot);
  legs.push({ kind: 'stay', from: t, to: leave, spot });
  legs.push({ kind: 'walk', from: leave, to: length, path: outOf(spot) });
  return legs;
}
export function leahAtHome(time) {
  const spell = homeSpell('leah', 'cabin', time), h = clock(time).hour;
  if (!spell || h < 5.5) return null;
  const legs = homePlan(time - spell.since, spell.since + spell.until), leg = legs.find(l => spell.since >= l.from && spell.since < l.to);
  if (!leg) return null;
  if (leg.kind === 'stay') return { x: leg.spot.x, y: leg.spot.y, sortY: leg.spot.sortY ?? leg.spot.y, pose: leg.spot.pose, spot: leg.spot.id };
  const p = along(leg.path, (spell.since - leg.from) * homeSpeed);
  const direction = Math.abs(p.dx) > Math.abs(p.dy) ? (p.dx > 0 ? 'right' : 'left') : p.dy > 0 ? 'down' : 'up';
  return { x: p.x, y: p.y, sortY: p.y, pose: { kind: 'walk', direction }, walking: true };
}
export function leahLayers(life, time, still) {
  const leah = leahAtHome(life?.lifeTime ?? 0);
  if (!leah) return [];
  const frame = still ? 0 : Math.floor(time / 110) % 4, look = dressed(castById.leah, null, life?.lifeTime ?? 0);
  return [{ y: leah.sortY, actor: true, draw: ctx => drawPose(ctx, look, { ...leah.pose, frame: leah.walking ? frame : Math.floor(time / 700) % 2 }, Math.round(leah.x), Math.round(leah.y)) }];
}
