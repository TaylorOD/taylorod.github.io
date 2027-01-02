import { townWeek, activities } from './week.js';
import { dressed } from './cast.js';
import { clock } from './clock.js';
import { drawTownsperson, dogWalk, bike as bikeFrame } from './proof/townsfolk.js';
import { drawPose, box as px, fitPoint } from './proof/people.js';
import { scoutWalking } from './proof/dog.js';
import { campusScale } from './campus-life.js';
import { weatherAt, fair } from './weather.js';
import { wearing, wearOn } from './weather-view.js';
import { pennant } from './proof/game-day-art.js';

// Draws everyone in town where the week puts them, in the clothes and the pose for what they're
// doing: walking, jogging, riding, with a dog on the leash, sitting on a bench, eating, reading,
// sweeping, watching the river. Anyone inside a door or out of town isn't drawn.
const bikePaint = { steve: '#8a6a4a', fern: '#ddaf64', rob: '#9b6584' };
// what they're wearing for what they're doing: running clothes on a run, the dog walking jacket on
// a walk, work clothes at work, or the day's outfit. On the way to the game, at whatever they stop
// for first and all the way home again it's their Griz colors.
export function outfitFor(m) {
  if (m.step?.fan) return 'game';
  const a = activities[m.act];
  const how = m.moving === 'jog' ? 'jog' : m.moving === 'dog' || m.moving === 'scout' ? 'dog' : null;
  return how || a.outfit || null;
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
// How someone's getting about, for what they can have up or on in the weather: nothing on a bike
// or a run, no umbrella with a leash or a coffee in their hand.
export function gettingAbout(m) {
  if (m.moving === 'bike' || m.moving === 'jog') return m.moving;
  if (m.moving === 'dog' || m.moving === 'scout' || m.act === 'dog') return 'dog';
  if (m.pose === 'sit') return 'sit';
  if (m.act === 'vend' && !m.moving) return 'cover';
  return (m.moving ? m.carry === 'cup' || m.carry === 'bag' : m.hold) ? 'carry' : 'walk';
}
// A pennant in the hand of anyone whose game day clothes come with one: held up in the hand
// away from the way they're walking so it flies behind them, and out to the side of the avenue
// they're on going up to the game and down again. Under an umbrella it stays down. The hand is
// where a grown up's is, fitted for a child, whose arms are shorter and closer in.
function wavePennant(ctx, look, m, x, y, scale, frame) {
  const k = scale >= .999 ? 1 : Math.max(.25, Math.round(scale * 16) / 16), d = m.direction;
  const f = d === 'left' ? 1 : d === 'right' ? -1 : d === 'up' ? 1 : -1, [hand, grip] = fitPoint(look, d === 'left' ? -7 : d === 'right' ? 8 : 13 * f, -14);
  pennant(ctx, x + Math.round(hand * k), y - Math.round(-grip * k), f, k, frame >> 1);
}
const tuckedIn = new WeakMap();
function tucked(look) {
  if (!tuckedIn.has(look)) tuckedIn.set(look, { ...look, pigtails: false });
  return tuckedIn.get(look);
}
// sky is the weather they're out in: under rain and snow they have their umbrella, hood or wool
// hat, each their own (weather-habits.js).
export function drawPerson(ctx, m, time, hour, sky = fair) {
  const x = Math.round(m.x), y = Math.round(m.y), frame = Math.floor(time / 110) % 4;
  const scale = m.scale ?? campusScale(x, y);
  const wear = wearing(m.id, sky, gettingAbout(m)), up = wear?.gear === 'umbrella' ? 'umbrella' : null;
  // pigtails go inside a hood when it's up
  const worn = dressed(m.person, outfitFor(m), time), look = wear?.gear === 'hood' && worn.pigtails ? tucked(worn) : worn;
  if (m.moving === 'bike') {
    const f = side(m.direction), k = Math.floor(time / 120) % 4;
    bikeFrame(ctx, x, y, f, k, bikePaint[m.id] || '#8a8a8a');
    drawPose(ctx, look, { kind: 'ride', direction: f > 0 ? 'right' : 'left', frame: k }, x - f * 2, y);
    return;
  }
  if (m.moving === 'jog') {
    const k = Math.floor(time / (m.id === 'shirley' ? 95 : 75)) % 4, dir = m.direction === 'up' || m.direction === 'down' ? 'right' : m.direction;
    drawTownsperson(ctx, look, { kind: 'jog', direction: dir, frame: k, gait: m.id === 'shirley' ? 'shuffle' : 'jog' }, x, y, scale);
    wearOn(ctx, wear, look, x, y - (k % 2) * (m.id === 'shirley' ? 2 : 1), dir, scale);
    return;
  }
  if (m.moving === 'dog' || m.moving === 'scout' || (m.act === 'dog' && !m.moving)) {
    const walking = !!m.moving, f = walking ? side(m.direction) : 1, k = walking ? Math.floor(time / 140) % 4 : 0;
    const lead = walking ? 24 + Math.sin(time / 700) * 4 : 18, dx = Math.round(x + f * lead), dy = y + 3;
    drawTownsperson(ctx, look, walking ? { kind: 'walk', direction: f > 0 ? 'right' : 'left', frame, hold: 'leash' } : { kind: 'stand', direction: 'down' }, x, y, scale);
    wearOn(ctx, wear, look, x, y, walking ? (f > 0 ? 'right' : 'left') : 'down', scale);
    if (m.moving === 'scout') { leash(ctx, x + f * 15, y - 18, dx + f * 6, dy - 22); scoutWalking(ctx, dx, dy, f, k); }
    else { if (walking) leash(ctx, x + f * 15, y - 18, dx + f * 8, dy - 16); dogWalk(ctx, dx, dy, f, k, m.person.dog); }
    return;
  }
  if (m.moving) {
    const hold = m.carry === 'cup' || m.carry === 'bag' ? m.carry : null, flag = look.pennant && !up, sideOn = m.direction === 'left' || m.direction === 'right';
    // side on, the pennant is in the far hand: it goes on first, so its stick comes up from behind
    // the head and never crosses the face
    if (flag && sideOn) wavePennant(ctx, look, m, x, y, scale, frame);
    // the hand that would carry a coffee holds the umbrella up
    drawTownsperson(ctx, look, { kind: 'walk', direction: m.direction, frame, hold: m.direction === 'left' || m.direction === 'right' || m.direction === 'down' ? hold || up : null }, x, y, scale);
    wearOn(ctx, wear, look, x, y, m.direction, scale);
    if (flag && !sideOn) wavePennant(ctx, look, m, x, y, scale, frame);
    return;
  }
  if (m.pose === 'sit') { drawPose(ctx, look, { kind: 'seatFront', frame: m.hold === 'food' ? Math.floor(time / 600) % 2 : 0, hold: m.hold }, x, y); wearOn(ctx, wear, look, x, y, 'down', 1, true); return; }
  if (m.pose === 'play') {
    const hop = Math.floor(time / 260) % 3 === 0 ? 3 : 0, facing = Math.floor(time / 1800) % 2 ? 'down' : m.direction;
    drawTownsperson(ctx, look, { kind: 'stand', direction: facing }, x, y - hop, scale); wearOn(ctx, wear, look, x, y - hop, facing, scale);
    return;
  }
  const sweep = m.act === 'sweep' ? Math.floor(time / 300) % 2 : 0;
  drawTownsperson(ctx, look, { kind: 'stand', direction: m.direction || 'down', hold: m.hold || up, frame: Math.floor(time / 600) % 2 }, x + sweep, y, scale);
  wearOn(ctx, wear, look, x + sweep, y, m.direction || 'down', scale);
  if (look.pennant && !m.hold && !up) wavePennant(ctx, look, { direction: 'down' }, x, y, scale, Math.floor(time / 600) % 2 * 2);
}

// Everyone outside right now as things to sort and draw with the rest of the town, and where
// they stand, for the trees to fade behind.
export function weekActors(ctx, time, reduced = false) {
  const moment = reduced ? 108000 : time, hour = clock(moment).hour, sky = weatherAt(moment);
  return townWeek(moment).filter(m => !m.inside).map(m => ({ y: m.sortY ?? m.y, draw: () => drawPerson(ctx, reduced ? { ...m, moving: m.moving && 'walk' } : m, reduced ? 0 : time, hour, sky) }));
}
export function weekVisible(time, reduced = false) {
  return townWeek(reduced ? 108000 : time).filter(m => !m.inside).flatMap(m => {
    const me = { x: m.x, y: m.sortY ?? m.y, h: 50, w: m.moving === 'bike' ? 60 : undefined };
    return m.moving === 'dog' || m.moving === 'scout' ? [me, { x: m.x + side(m.direction) * 24, y: m.y + 3, h: 24 }] : [me];
  });
}
