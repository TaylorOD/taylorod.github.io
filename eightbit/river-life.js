import { drawPose, box as px, tubeFeet } from './proof/people.js';
import { fill } from './proof/room.js';
import { fisherLook, makeLook, surferLook, rafterLooks, tuberLooks, tubeColors, mix } from './proof/townsfolk.js';
import { wearing } from './wardrobe.js';
import { bearWalk, bearFront, bearBack, bearWade } from './proof/critters.js';
import { riverCenter, riverTop, riverBottom, lowPathTop } from './proof/river-shape.js';
import { clock, between } from './clock.js';
import { momentOf } from './weather.js';
import { onTheRiver } from './weather-habits.js';

// Everything on and beside the Clark Fork: the bear now and then, the fly fishers, Brennan's
// Wave east of the bridge with its surfers and the odd kayaker, the raft, and the tubers.
const water = '#106266', ripple = '#3f8c88';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * clamp(k, 0, 1);

// ---------- the bear ----------
// Once in a while a black bear comes along the far bank from the woods to the west, wades in
// right where the fisherman's fly lands, swats at the water until it catches a fish, then wades
// out and goes back the way it came. The fisherman stops casting and watches while it's there.
export const bearVisit = { every: 150000, start: 30000, length: 39000 };
const bankY = x => riverTop(x) - 4;
const spot = { x: 200, y: Math.round(riverCenter(200) + 4) };
export function bearMoment(time) {
  if (!Number.isFinite(time)) return null;
  const t = ((time - bearVisit.start) % bearVisit.every + bearVisit.every) % bearVisit.every;
  if (time < bearVisit.start || t >= bearVisit.length) return null;
  if (t < 7000) { const x = lerp(-34, 192, t / 7000); return { x, y: bankY(x), pose: 'walk', f: 1, t }; }
  if (t < 9000) return { x: lerp(192, spot.x, (t - 7000) / 2000), y: lerp(bankY(192), spot.y, (t - 7000) / 2000), pose: 'front', t };
  if (t < 29000) {
    const w = t - 9000, cycle = w % 4000, catchAt = 10600;
    if (w >= catchAt + 800) return { ...spot, pose: 'wade', mode: 'fish', f: 1, t, inWater: true };
    const mode = cycle < 2400 ? 'stand' : cycle < 3100 ? 'raise' : cycle < 3700 ? 'slam' : 'stand';
    return { ...spot, pose: 'wade', mode, f: 1, t, inWater: true };
  }
  if (t < 31000) return { x: lerp(spot.x, 192, (t - 29000) / 2000), y: lerp(spot.y, bankY(192), (t - 29000) / 2000), pose: 'back', t };
  const x = lerp(192, -40, (t - 31000) / 8000); return { x, y: bankY(x), pose: 'walk', f: -1, t };
}
export function drawBear(ctx, b, time) {
  const x = Math.round(b.x), y = Math.round(b.y), k = Math.floor(time / 150);
  if (b.pose === 'walk') bearWalk(ctx, x, y, b.f, k);
  else if (b.pose === 'front' || b.pose === 'back') {
    (b.pose === 'front' ? bearFront : bearBack)(ctx, x, y, k);
    // the water comes up its legs as it wades in, and drops away as it climbs out
    const depth = clamp(Math.round((y - riverTop(x)) / 4), 0, 9);
    if (depth) { px(ctx, x - 16, y - depth, 32, depth, water); px(ctx, x - 18 - (k % 2), y - depth, 6, 1, ripple); px(ctx, x + 12 + (k % 2), y - depth, 6, 1, ripple); }
  }
  else bearWade(ctx, x, y, b.f, b.mode, Math.floor(time / 220));
}

// ---------- the fly fishers ----------
// Gus is retired and fishes nearly every day, most of the day, at his spot on the near bank west of
// the bridge with his cooler beside him. Dale comes a few afternoons a week and on Sunday morning,
// and fishes further along. They walk in along the lower path from the west and back out again.
export const fishers = [
  { id: 'gus', look: fisherLook, spot: 83, faces: 1, from: -24, cooler: true,
    hours: [[7, 18.5], [6.5, 19], [7.5, 17.5], [6.5, 18], [7, 19.5], [6, 19], [9, 15]] },
  { id: 'dale', look: makeLook('Dale', { skin: '#d9a582', hair: '#7a6a5a', shirt: '#5f7a5a', legs: '#4a4a3a', shoes: '#4a3a2e', hat: '#5f6f4a', hatBand: '#3f4a32', beard: '#7a6a5a' }), spot: 540, faces: 1, from: -24,
    hours: [null, [15, 19.5], null, [15, 19.5], null, [14, 19.5], [7, 11]] },
];
export const castMoment = time => {
  const phase = (time % 12000) / 12000, casting = phase < .4, swing = casting ? Math.sin(phase / .4 * Math.PI * 4) : 1;
  return { phase, casting, angle: -.9 + swing * .85, drift: casting ? 0 : (phase - .4) / .6 };
};
const walkSpeed = 30 / 1000;
// where a fisher is and what they're doing: walking in or out, casting, or landing a fish
export function fisherMoment(f, time) {
  const c = clock(time), hours = f.hours[c.day];
  if (!hours) return null;
  const [from, to] = hours, standY = Math.min(lowPathTop(f.spot) - 4, riverBottom(f.spot) + 19), walkY = x => lowPathTop(x) + 12;
  const walkHours = (f.spot - f.from) / walkSpeed / 15000;
  if (!between(c, from - walkHours, to + walkHours)) return null;
  // each looks at the sky for the whole of their day at the river before they come (weather-habits.js)
  if (!onTheRiver(f.id, momentOf(c.week, c.day, from), momentOf(c.week, c.day, to))) return null;
  if (c.hour < from) { const x = lerp(f.from, f.spot, 1 - (from - c.hour) / walkHours); return { x, y: walkY(x), mode: 'walk', dir: 'right' }; }
  if (c.hour >= to) { const x = lerp(f.spot, f.from, (c.hour - to) / walkHours); return { x, y: walkY(x), mode: 'walk', dir: 'left' }; }
  // A fish now and then. Gus gets a strike every half minute or so of real time, Dale less often,
  // and not every strike lands. Each one plays out in seconds: hooked and fighting, lifted out on
  // the line, then kneeling to put it in the cooler.
  const period = f.id === 'gus' ? 31000 + c.day * 2300 : 53000, n = Math.floor((time + f.spot * 97) / period), into = (time + f.spot * 97) % period;
  const lands = f.id === 'gus' ? (n * 7 + c.day) % 3 !== 0 : (n * 5) % 4 === 1;
  if (lands && into < 7000) return { x: f.spot, y: standY, mode: into < 3000 ? 'hooked' : into < 4800 ? 'landing' : f.cooler ? 'cooler' : 'release', k: into / 1000 };
  return { x: f.spot, y: standY, mode: 'cast' };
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
// a blue and white cooler, its lid up while a fish goes in
export function cooler(ctx, x, y, open = false) {
  px(ctx, x - 7, y - 9, 14, 9, '#3f7fb5'); px(ctx, x - 7, y - 9, 14, 1, '#6fa0cf'); px(ctx, x - 7, y - 1, 14, 1, '#2a5f8a');
  px(ctx, x - 3, y - 6, 6, 2, '#e8ecef');
  if (open) { px(ctx, x - 7, y - 16, 14, 2, '#f2f4f5'); px(ctx, x - 7, y - 16, 1, 7, '#d8dde0'); px(ctx, x - 6, y - 10, 12, 2, '#1f3d55'); px(ctx, x - 4, y - 11, 8, 2, '#c9d6d8'); }
  else { px(ctx, x - 8, y - 11, 16, 3, '#f2f4f5'); px(ctx, x - 8, y - 9, 16, 1, '#c8ced2'); }
}
function trout(ctx, x, y) { px(ctx, x - 1, y, 3, 9, '#c9d6d8'); px(ctx, x, y + 2, 1, 5, '#e0a0a0'); px(ctx, x - 2, y + 9, 5, 2, '#7d9296'); px(ctx, x - 1, y, 3, 1, '#7d9296'); }
export function drawFisher(ctx, f, m, time, watching = false) {
  const x = Math.round(m.x), y = Math.round(m.y);
  if (m.mode === 'walk') {
    drawPose(ctx, wearing(f.id, f.look, time), { kind: 'walk', direction: m.dir, frame: Math.floor(time / 110) % 4 }, x, y);
    if (f.cooler) cooler(ctx, x + (m.dir === 'right' ? -12 : 12), y - 4);
    plot(ctx, k => [x + (m.dir === 'right' ? -6 : 6) + (m.dir === 'right' ? 30 : -30) * k, y - 30 - 18 * k], '#54573c', 1, 30);
    return;
  }
  if (f.cooler) cooler(ctx, x - 22, y + 1, m.mode === 'cooler');
  if (m.mode === 'cooler' || m.mode === 'release') {
    // kneels to lay it in the cooler, or for Dale, to let it go back in the river
    drawPose(ctx, wearing(f.id, f.look, time), { kind: 'kneel', direction: m.mode === 'cooler' ? 'left' : 'right', frame: 0 }, x - (m.mode === 'cooler' ? 6 : -6), y);
    trout(ctx, m.mode === 'cooler' ? x - 20 : x + 20, y - 18);
    return;
  }
  drawPose(ctx, wearing(f.id, f.look, time), { kind: 'stand', direction: 'right', hold: 'rod' }, x, y);
  const hand = [x + 14, y - 24], c = watching ? { casting: false, angle: -.5, drift: .9, phase: .9 } : castMoment(time + f.spot * 37);
  const angle = m.mode === 'hooked' ? -1.25 + Math.sin(time / 120) * .08 : m.mode === 'landing' ? -1.45 : c.angle;
  const tip = [hand[0] + Math.cos(angle) * 54, hand[1] + Math.sin(angle) * 54 - 27];
  const bend = m.mode === 'hooked' ? 10 : 4;
  plot(ctx, quad(hand, [hand[0] + (tip[0] - hand[0]) * .6 + (m.mode === 'hooked' ? 6 : 0), hand[1] + (tip[1] - hand[1]) * .6 - bend], tip), '#54573c', 2, 60);
  const flyBase = [x + 105, riverCenter(x + 90) - 4];
  if (m.mode === 'hooked') {
    // the line taut to the fish fighting under the surface, a splash where it pulls
    const fx = flyBase[0] - m.k * 14, fy = flyBase[1] + Math.sin(time / 90) * 2;
    plot(ctx, k => [tip[0] + (fx - tip[0]) * k, tip[1] + (fy - tip[1]) * k], '#e4dcc0');
    px(ctx, Math.round(fx) - 3, Math.round(fy) - 1, 2, 1, '#d6ece6'); px(ctx, Math.round(fx) + 2, Math.round(fy) - 2, 2, 1, '#d6ece6');
  } else if (m.mode === 'landing') {
    plot(ctx, k => [tip[0], tip[1] + 14 * k], '#e4dcc0'); trout(ctx, Math.round(tip[0]), Math.round(tip[1]) + 14);
  } else if (c.casting) {
    const reach = Math.sin(c.phase / .4 * Math.PI * 4) * 62;
    plot(ctx, bezier(tip, [tip[0] + reach, tip[1] - 28], [tip[0] + reach + 22, tip[1] - 20], [tip[0] + reach - 12, tip[1] + 10]), '#e4dcc0');
  } else if (watching) {
    plot(ctx, quad(tip, [tip[0] + 4, tip[1] + 30], [tip[0] - 6, y - 20]), '#e4dcc0');
  } else {
    const flyX = flyBase[0] - c.drift * 31, flyY = flyBase[1] + c.drift * 10;
    plot(ctx, quad(tip, [tip[0] + 22, tip[1] - 20], [flyX, flyY]), '#e4dcc0');
    px(ctx, Math.round(flyX), Math.round(flyY), 2, 1, '#f0dab2');
  }
}

// ---------- Brennan's Wave ----------
// East of the bridge the river piles up into a standing wave: smooth water rising to a curling
// white lip, a churning pile of foam just below it, and whitewater trailing off downstream to
// the west. It stands across the near two thirds of the river, the far third runs calm.
export const wave = { crest: 1196, west: 1086, east: 1240, farGap: 16, above: 12, below: 14 };
// the wave sits in the middle of the channel with calm water between it and both banks
const waveTop = x => Math.round(riverCenter(x) - wave.above), waveBottom = x => Math.round(riverCenter(x) + wave.below);
const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Brennan's Wave drawn a pixel at a time: smooth water rising to a white lip with a shadow under
// the curl, foam piled up and spilling downstream, a dark trough and streaks running off, and the
// far end standing up out of the calm water. Across the channel it's a rounded hump, longest in
// the middle and tapering to nothing at both ends, so calm water shows all round it.
export function drawWave(ctx, time) {
  const frame = Math.floor(time / 140), crest = wave.crest + Math.round(Math.sin(time / 900));
  const crestAt = y => crest + Math.round((y - riverCenter(crest)) * .18);
  for (let x = wave.west; x <= wave.east + 4; x++) {
    const top = waveTop(x), bottom = waveBottom(x), mid = (top + bottom) / 2, half = (bottom - top) / 2;
    for (let y = top; y <= bottom; y++) {
      const u = (y - mid) / half, w = Math.sqrt(Math.max(0, 1 - u * u));
      if (w < .15) continue;
      const d = x - crestAt(y), face = Math.round(44 * w), foamEnd = Math.round((-16 - hash(y, frame >> 2, 7) * 12) * w);
      let color = null;
      // the smooth face rising to the lip, lit lines running along it, easing back into the river at its foot
      if (d > 2 && d <= face) {
        const k = d / face;
        if (k > .8 && (x + y) % 2) color = null;
        else color = d === 12 || d === 24 ? '#7cc4b8' : k < .18 ? '#69b8ad' : k < .4 ? '#4ea39a' : k < .68 ? '#378f88' : '#257d7a';
      }
      else if (d > 0 && d <= 2) color = '#1d6668';                       // the shadow under the curl
      else if (d <= 0 && d >= -3 && w > .3) color = d === -3 ? '#d4e8e0' : '#ffffff';  // the lip
      else if (d < -3 && d >= foamEnd) { const r = hash(x, y, frame); color = r < .55 ? '#e3efe9' : r < .82 ? '#b9d8d2' : '#7fb8b2'; }
      else if (d < foamEnd && d > foamEnd - 6 && w > .5) color = '#185f62';           // the trough just below the foam
      else if (d <= foamEnd - 6 && w > .4) { const run = hash((x + frame * 2) >> 2, y, 3); if (run < .16 * (1 + d / 120) && y % 2 === 0) color = run < .06 ? '#d6ece6' : '#9cc7c2'; }
      if (color) px(ctx, x, y, 1, 1, color);
    }
    // the far end of the wave stands up out of the calm water, so it reads as a hump: the face
    // swelling up toward the lip and the foam piled on top of it
    const d = x - crestAt(top + 2), foamEnd = -14;
    const rise = d > 0 && d <= 30 ? Math.round(5 * Math.pow(1 - d / 30, 1.3)) : d <= 0 && d >= foamEnd ? Math.round(6 * Math.sqrt(1 + d / -foamEnd)) : 0;
    for (let k = 1; k <= rise; k++) {
      const c = d > 2 ? (k === rise ? '#7cc4b8' : '#4ea39a') : d > 0 ? '#1d6668' : (hash(x, k, frame) < .7 ? '#eef6f2' : '#b9d8d2');
      px(ctx, x, top + 2 - k, 1, 1, c);
    }
  }
  // spray off the lip
  for (let i = 0; i < 6; i++) { const y = waveTop(crest) - 2 - Math.round(hash(i, frame, 9) * 6), x = crest - 2 - Math.round(hash(frame, i, 4) * 10); px(ctx, x, y, 1, 1, '#ffffff'); }
}

// Turns on the wave. On a session a few surfers take turns: one rides, the others wait on the
// near bank with their boards, and when a ride ends the rider paddles back in and the next one
// paddles out. Some mornings a kayaker plays on the wave instead. Late at night nobody's there.
export const crewLooks = [surferLook,
  makeLook('Mia', { skin: '#e7bd99', hair: '#2a2430', shirt: '#2f6f8f', legs: '#2a2d3a', long: true }),
  makeLook('Leo', { skin: '#bd8d68', hair: '#d9a648', shirt: '#4a4a52', legs: '#2a2d3a' })];
export const kayakerLook = makeLook('Jess', { skin: '#efc3a0', hair: '#8c4738', shirt: '#e2483d', legs: '#2a2d3a', helmet: '#f2c230' });
const boards = ['#e1ad56', '#7fc0d8', '#e88a98'];
// sessions per day, Monday first: [from, to, who]. 0 Kai, 1 Mia, 2 Leo, 'k' Jess in the kayak
export const waveSessions = [
  [[7.5, 9, ['k']], [16, 20.5, [0, 1]]],
  [[6.5, 8.5, [0]], [17, 21, [0, 2]]],
  [[7, 9.5, ['k']], [12, 13, [1]], [16.5, 21, [0, 1, 2]]],
  [[6.5, 9, [0]], [17.5, 20.5, [0]]],
  [[16, 21.5, [0, 1, 2]]],
  [[7, 9, ['k']], [9.5, 13, [0, 1, 2]], [15, 21, [0, 2]]],
  [[8, 12, [0, 1]], [14, 18, ['k']], [18, 20.5, [0]]],
];
export const turnLength = 15000;
export const waitSpots = [1258, 1286, 1314];
const spotY = x => Math.round(riverBottom(x) + 11);
const surferIds = ['kai', 'mia', 'leo'];
export function waveMoment(time) {
  const c = clock(time), session = waveSessions[c.day].find(([from, to]) => between(c, from, to));
  const surfers = surferIds.map((id, i) => wearing(id, crewLooks[i], time)), kayaker = wearing('jess', kayakerLook, time);
  if (!session) return { rider: null, waiting: [], paddlers: [] };
  // whoever won't go out in what the sky has for this session stays home (weather-habits.js)
  const from = momentOf(c.week, c.day, session[0]), to = momentOf(c.week, c.day, session[1]);
  const crew = session[2].filter(i => onTheRiver(i === 'k' ? 'jess' : surferIds[i], from, to));
  if (!crew.length) return { rider: null, waiting: [], paddlers: [] };
  if (crew[0] === 'k') return { rider: { who: kayaker.name, look: kayaker, kayak: true, ...rideSpot(time) }, waiting: [], paddlers: [] };
  const turn = Math.floor(time / turnLength), into = (time % turnLength) / turnLength, n = crew.length;
  const riderIndex = crew[turn % n], next = crew[(turn + 1) % n];
  // the others wait in a line on the bank, in turn order
  const waiting = crew.filter(i => i !== riderIndex).map((i, k) => ({ who: surfers[i].name, look: surfers[i], board: boards[i], x: waitSpots[k], y: spotY(waitSpots[k]) }));
  const paddlers = [];
  // the last two seconds of a turn: the rider paddles in to the end of the line and the next paddles out
  if (n > 1 && into > .86) {
    const k = (into - .86) / .14, ride = rideSpot(time), home = waitSpots[n - 2];
    paddlers.push({ look: surfers[riderIndex], board: boards[riderIndex], x: lerp(ride.x, home, k), y: lerp(ride.y, riverBottom(home) - 6, k) });
    const out = waiting.findIndex(w => w.who === surfers[next].name);
    if (out >= 0) { const w = waiting.splice(out, 1)[0]; paddlers.push({ look: w.look, board: w.board, x: lerp(waitSpots[0], ride.x, k), y: lerp(riverBottom(waitSpots[0]) - 6, ride.y, k) }); }
    return { rider: null, waiting, paddlers };
  }
  return { rider: { who: surfers[riderIndex].name, look: surfers[riderIndex], board: boards[riderIndex], ...rideSpot(time) }, waiting, paddlers };
}
// on the face just upstream of the lip, carving across it
function rideSpot(time) {
  const cy = riverCenter(wave.crest);
  return { x: Math.round(wave.crest + 14 + Math.sin(time / 700) * 3), y: Math.round(cy + 3 + Math.sin(time / 1300) * 7) };
}
export function drawRider(ctx, r, time) {
  const x = r.x, y = r.y;
  if (r.kayak) {
    // the kayak, the paddler sitting in its cockpit, then the near side of the deck over their hips
    fill(ctx, [[x - 20, y], [x - 13, y - 3], [x + 13, y - 3], [x + 21, y], [x + 13, y + 2], [x - 13, y + 2]], '#d9a21f');
    drawPose(ctx, r.look, { kind: 'paddle', frame: Math.floor(time / 380) }, x, y - 6);
    fill(ctx, [[x - 20, y], [x - 13, y - 2], [x + 13, y - 2], [x + 21, y], [x + 13, y + 2], [x - 13, y + 2]], '#f2c230');
    px(ctx, x - 13, y - 2, 26, 1, '#f8dc78'); px(ctx, x - 12, y + 2, 24, 1, '#a87a12');
    return;
  }
  fill(ctx, [[x - 18, y], [x - 12, y - 3], [x + 16, y - 3], [x + 20, y], [x + 14, y + 2], [x - 14, y + 2]], r.board);
  px(ctx, x - 12, y - 3, 28, 1, mix(r.board, '#ffffff', .35)); px(ctx, x - 14, y + 1, 28, 1, mix(r.board, '#000000', .2));
  drawPose(ctx, r.look, { kind: 'surf', direction: 'right', frame: Math.floor(time / 600) }, x, y - 2);
}
// lying on the board, paddling with both arms
export function drawPaddler(ctx, p, time) {
  const x = Math.round(p.x), y = Math.round(p.y), stroke = Math.floor(time / 200) % 2, look = p.look;
  fill(ctx, [[x - 16, y], [x - 11, y - 2], [x + 14, y - 2], [x + 18, y], [x + 13, y + 2], [x - 12, y + 2]], p.board);
  px(ctx, x - 10, y - 5, 16, 4, look.shirt); px(ctx, x - 14, y - 4, 5, 3, look.shorts); px(ctx, x + 6, y - 8, 7, 6, look.skin); px(ctx, x + 6, y - 9, 7, 3, look.hair);
  px(ctx, x + 4 + stroke * 3, y - 1, 3, 3, look.skin); px(ctx, x - 2 - stroke * 3, y - 1, 3, 3, look.skin);
}
// waiting on the bank, the board upright beside them
export function drawWaiting(ctx, w) {
  drawPose(ctx, w.look, { kind: 'stand', direction: 'up' }, w.x, w.y);
  const bx = w.x + 15, light = mix(w.board, '#ffffff', .35), dark = mix(w.board, '#000000', .2);
  px(ctx, bx, w.y - 44, 8, 44, w.board); px(ctx, bx + 1, w.y - 46, 6, 2, w.board); px(ctx, bx, w.y - 44, 2, 44, light); px(ctx, bx + 6, w.y - 44, 2, 44, dark);
}

// ---------- the raft ----------
export const raftScale = 1;
// Bo and Cy guide trips down through town, with their own hours each day and Wednesday off,
// Monday first. A trip that would start outside those hours just doesn't go, so the raft waits
// upstream out of sight. The same goes for a trip that would run into snow or fog.
export const raftTrip = 1750 * 36;
export const raftDays = [[9, 19], [10, 17], null, [9, 19], [9, 19.5], [8, 20], [9, 18]];
export const raftRuns = time => { const c = clock(time), hours = raftDays[c.day]; return !!hours && between(c, hours[0], hours[1]); };
// The raft keeps to the near side with a few pixels of water between it and the bank, bends included.
export const raftLane = 22;
export function raftPosition(time) {
  const start = Math.floor(time / raftTrip) * raftTrip;
  const x = raftRuns(start) && onTheRiver('raft', start, start + raftTrip) ? 1630 - (time / 36 % 1750) : 1700;
  return { x, y: riverCenter(x) + raftLane + Math.sin(time / 2700) };
}
export function drawRaft(ctx, rx, ry, t) {
  fill(ctx, [[rx - 31, ry], [rx - 26, ry - 6], [rx + 22, ry - 6], [rx + 28, ry], [rx + 22, ry + 5], [rx - 26, ry + 5]], '#ba6749');
  fill(ctx, [[rx - 26, ry - 3], [rx + 21, ry - 3], [rx + 24, ry + 1], [rx - 28, ry + 1]], '#344e4d');
  // the crew sit inside the raft, so nothing of them shows below its near side
  ctx.save(); ctx.beginPath(); ctx.rect(rx - 40, ry - 60, 80, 65); ctx.clip();
  for (const [offset, look] of [[-12, wearing('bo', rafterLooks[0], t)], [10, wearing('cy', rafterLooks[1], t)]]) drawPose(ctx, look, { kind: 'paddle', frame: Math.floor(t / 420 + offset) }, rx + offset, ry + 1);
  ctx.restore();
  px(ctx, rx - 29, ry + 1, 55, 4, '#ba6749'); px(ctx, rx - 29, ry + 1, 55, 1, '#d0805e'); px(ctx, rx - 27, ry + 4, 51, 1, '#8f4a34');
}

// ---------- tubers ----------
// Now and then a group of one to five floats down in inner tubes, a tube width and their arms
// apart. They float through the wave when nobody is riding it, rising over the lip, and go round
// its calm far side when someone is. The trips are timed so they never pass the fisherman's
// stretch while the bear is in. They only put in on their days and hours, Monday first, more of them
// at the weekend, none on Tuesday and never in the middle of the night. They only float a fair
// day: a trip that would meet any weather on the way down doesn't put in.
export const tubeTrips = { start: 20000, every: 75000, speed: 24 / 1000, spacing: 50 };
export const tubeDays = [[11, 21], null, [12, 21.5], [14, 20], [11, 22], [9, 22], [9, 21.5]];
export const tubesPutIn = time => { const c = clock(time), hours = tubeDays[c.day]; return !!hours && between(c, hours[0], hours[1]); };
const groupSizes = [3, 1, 5, 2, 4, 2, 5, 1, 3, 4];
export function tubers(time) {
  const { start, every, speed, spacing } = tubeTrips;
  if (!Number.isFinite(time) || time < start) return [];
  const trip = Math.floor((time - start) / every), t = (time - start) % every;
  if (trip % 4 === 3 || !tubesPutIn(start + trip * every) || !onTheRiver('tubers', start + trip * every, start + (trip + 1) * every)) return [];
  const size = groupSizes[trip * 3 % groupSizes.length], lead = 1580 - t * speed, w = waveMoment(time), busy = !!w.rider || w.paddlers.length > 0, raft = raftPosition(time);
  return Array.from({ length: size }, (_, i) => {
    // fully over to the far side well before reaching whoever is riding, easing back after
    const x = lead + i * spacing, near = clamp(1 - (Math.abs(x - (wave.crest + 14)) - 60) / 100, 0, 1);
    // beside the raft they draw into single file a little further over, so it has the near side to itself
    const beside = clamp(1 - (Math.abs(x - raft.x) - 70) / 50, 0, 1), file = Math.max(near, beside);
    // round the far side when the wave is taken, over the lip when it isn't
    const lane = -14 - Math.max(busy ? 7 * near : 0, 2 * beside), lift = busy ? 0 : Math.round(3 * clamp(1 - Math.abs(x - wave.crest) / 14, 0, 1));
    return { x, y: Math.round(riverCenter(x) + lane + [0, 3, -2, 4, 1][i] * (1 - file) + Math.sin(time / 650 + i * 1.7)) - lift, look: tuberLooks[(trip * 3 + i) % tuberLooks.length], color: tubeColors[(trip + i * 2) % tubeColors.length], i, trip, around: busy && near > 0 };
  }).filter(tuber => tuber.x > -40 && tuber.x < 1580);
}
// In winter everyone in a tube wears a beanie, each their own color, and any sun hat stays home.
// Taylor's is Griz maroon with a silver cuff.
const beanieColors = ['#3f8fd0', '#f2c230', '#c8453d', '#4fb072', '#e8802f', '#8a5fb0', '#e77fb0', '#34507a'];
const bundled = new Map();
export function winterLook(look) {
  if (!bundled.has(look)) {
    const i = tuberLooks.indexOf(look);
    bundled.set(look, { ...look, hat: null, ...(i < 0 ? { beanie: '#8a2638', beanieCuff: '#c9ccd2', beaniePom: '#c9ccd2' } : { beanie: beanieColors[i % beanieColors.length] }) });
  }
  return bundled.get(look);
}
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
  for (let row = cy - ry; row <= cy + ry; row++) ringRow(row, false);
  drawPose(ctx, look, { kind: 'tube', frame }, x, y);
  for (let row = hy; row <= cy + ry; row++) ringRow(row, true);
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); tubeFeet(ctx, look, frame); ctx.restore();
  px(ctx, x - 26 - frame % 2, y + 3, 5, 1, '#4d8f8c'); px(ctx, x + 22 + frame % 2, y + 3, 5, 1, '#4d8f8c');
}

// ---------- drawing it all ----------
// cold is winter: the tubers wear their beanies.
export function drawRiverLife(ctx, time, reduced = false, others = [], cold = false) {
  const t = reduced ? 5200 : time;
  const b = reduced ? null : bearMoment(time);
  // the bear on the far bank is behind everything on the water
  if (b && !b.inWater && b.pose === 'walk') drawBear(ctx, b, t);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 660, 820, 160); ctx.rect(979, 660, 557, 160); ctx.clip();
  for (let i = 0; i < 42; i++) {
    const x = (1536 + i * 127 - t / 90 % 1536) % 1536, y = riverTop(x) + 6 + (i * 19) % 56;
    if (x > wave.west - 20 && x < wave.east && y > waveTop(x) - 2 && y < waveBottom(x) + 2) continue;
    px(ctx, x, y, 8 + i % 4 * 5, 1, i % 3 ? '#75aaa3' : '#b1d0bd');
  }
  drawWave(ctx, t);
  // everything on the water, back to front by how far out it is
  const w = reduced ? { rider: { look: surferLook, board: boards[0], ...rideSpot(5200) }, waiting: [], paddlers: [] } : waveMoment(time), raft = raftPosition(t);
  const afloat = [
    ...(w.rider ? [{ y: w.rider.y, draw: () => drawRider(ctx, w.rider, t) }] : []),
    ...w.paddlers.map(p => ({ y: p.y, draw: () => drawPaddler(ctx, p, t) })),
    { y: raft.y, draw: () => drawRaft(ctx, Math.round(raft.x), Math.round(raft.y), t) },
    ...(reduced ? [] : tubers(time)).map(tb => ({ y: tb.y, draw: () => drawTuber(ctx, Math.round(tb.x), tb.y, cold ? winterLook(tb.look) : tb.look, tb.color, t + tb.i * 230) })),
    ...(b && b.pose !== 'walk' ? [{ y: b.y, draw: () => drawBear(ctx, b, t) }] : []),
    // and whoever else is out there, which is Taylor when the float is on
    ...others,
  ];
  afloat.sort((a, c) => a.y - c.y).forEach(item => item.draw());
  ctx.restore();
  // on the near bank: the surfers waiting their turn and the fishers
  const bank = [...w.waiting.map(s => ({ y: s.y, draw: () => drawWaiting(ctx, s) })),
    ...fishers.map(f => ({ f, m: fisherMoment(f, reduced ? 21000 : time) })).filter(e => e.m).map(({ f, m }) => ({ y: m.y, draw: () => drawFisher(ctx, f, m, t, f.id === 'gus' && !!b && b.t > 6000) }))];
  bank.sort((a, c) => a.y - c.y).forEach(item => item.draw());
}
