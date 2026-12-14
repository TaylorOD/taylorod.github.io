import { cocoWalk, cocoSit, cocoStalk, cocoPounce, cocoSleep, drawBird, ospreyPole, ospreyNest } from './proof/birds-art.js';
import { riverCenter, riverTop } from './proof/river-shape.js';
import { townTrees, townBuildings } from './proof/town.js';
import { clock, between, timeAt } from './clock.js';
import { dayLength } from './daylight.js';
import { bearMoment, tubers } from './river-life.js';

// Hot Coco and the birds. Everything here is worked out from the time alone, so the same moment
// always looks the same, and the tests can check a whole week.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * clamp(k, 0, 1);
const tree = x => townTrees.find(t => t.x === x);
// where a bird sits in a tree's crown: a little in from the top, a little to one side
const crownPerch = (x, side = 0) => { const t = tree(x); return { x: t.x + side * Math.round(t.w * .22), y: t.base - Math.round(t.h * .62), sortY: t.base + 1 }; };

// ---------- Hot Coco ----------
// An orange tabby who goes round the whole town once a day: washes on the arcade step, sits
// outside the shops, stalks a magpie on the sidewalk, sits at the end of the bridge, goes down to
// the park after a robin, naps by the carousel or on the lawn, sits up on the Wilma bench, and
// comes back. The birds always get away. Each day she goes round in her own order, and at night
// she sleeps on the arcade step, the same step she starts and ends her rounds on, so she never
// jumps from one place to another.
export const cocoHome = { x: 1264, y: 594 };
const treeTop = x => { const t = tree(x); return { x: t.x, y: t.base - t.h + 4, sortY: t.base + 1 }; };
export const cocoStops = {
  arcade: { at: [cocoHome.x, cocoHome.y], act: 'groom', dur: 7 },
  shops: { at: [1000, 592], act: 'sit', dur: 5 },
  magpie: { at: [1166, 594], act: 'stalk', prey: { species: 'magpie', x: 1222, y: 594, to: { x: 1330, y: 381, sortY: 557 } } },
  bridge: { at: [950, 648], act: 'sit', dur: 6 },
  park: { at: [724, 888], act: 'stalk', prey: { species: 'robin', x: 668, y: 888, to: crownPerch(640, -1) } },
  plaza: { at: [520, 958], act: 'sleep', dur: 20 },
  lawn: { at: [1140, 896], act: 'sleep', dur: 20 },
  meadow: { at: [868, 900], act: 'stalk', prey: { species: 'magpie', x: 924, y: 900, to: treeTop(982) } },
  // up on the seat of the Wilma bench, watching the street
  bench: { at: [204, 638], act: 'watch', dur: 8, sortY: 650 },
  wilma: { at: [96, 594], act: 'groom', dur: 6 },
  robin2: { at: [1296, 640], act: 'stalk', prey: { species: 'robin', x: 1352, y: 638, to: { x: 1441, y: 548, sortY: 649 } } },
};
// how she gets from one stop to the next: along the bottom of the sidewalk, down the east side of
// the bridge, along the grass edge of the lower path, and round the trees, benches, bins and the
// spots where people stop and stand
const via = {
  'magpie>bridge': [[1000, 596]], 'bridge>park': [[944, 818], [760, 818]], 'bridge>meadow': [[944, 818], [870, 818]],
  'park>plaza': [[620, 930]], 'park>lawn': [[760, 818], [1120, 818]], 'meadow>park': [[870, 818], [760, 818]],
  'plaza>meadow': [[620, 930], [760, 818], [870, 818]], 'lawn>meadow': [[1120, 818], [870, 818]],
  'plaza>bench': [[620, 930], [760, 818], [944, 818], [944, 596], [240, 594]], 'lawn>bench': [[1120, 818], [944, 818], [944, 596], [240, 594]],
  'meadow>bench': [[944, 818], [944, 596], [240, 594]],
  'bench>wilma': [[240, 594]], 'wilma>arcade': [[260, 594], [1250, 594]], 'bench>arcade': [[240, 594], [1250, 594]],
  'wilma>magpie': [[260, 594], [1150, 594]], 'bench>magpie': [[240, 594], [1150, 594]], 'wilma>robin2': [[260, 594], [1300, 604]],
  'arcade>robin2': [[1290, 612]], 'robin2>shops': [[1300, 604], [1200, 596]],
};
// a different round each day of the week, so the chases come at different times
export const rounds = [
  ['arcade', 'shops', 'magpie', 'bridge', 'park', 'plaza', 'meadow', 'bench', 'wilma'],
  ['arcade', 'robin2', 'shops', 'bridge', 'park', 'lawn', 'meadow', 'bench', 'magpie'],
  ['arcade', 'shops', 'magpie', 'bridge', 'park', 'lawn', 'bench'],
  ['arcade', 'robin2', 'shops', 'magpie', 'bridge', 'meadow', 'park', 'plaza', 'bench'],
  ['arcade', 'shops', 'bridge', 'park', 'plaza', 'meadow', 'bench', 'magpie'],
  ['arcade', 'robin2', 'shops', 'magpie', 'bridge', 'park', 'meadow', 'bench'],
  ['arcade', 'shops', 'magpie', 'bridge', 'park', 'plaza', 'bench', 'wilma', 'robin2'],
];
export const catSpeed = 30 / 1000;
// a stalk is three seconds creeping, the pounce, and a while sitting up watching the bird
export const stalk = { creep: 3000, pounce: 600, length: 6000, reach: .9 };
// she's up from six in the morning to half past nine at night, one lap of the town, so her
// chases all happen while the birds are about
const wakeAt = timeAt(1, 6), awake = dayLength + timeAt(0, 21.5) - wakeAt, lapLength = awake;
const watchSpot = s => s.prey ? [s.at[0] + (s.prey.x - s.at[0]) * stalk.reach, s.at[1]] : s.at;
const legs = new Map();
// one lap: walking legs and stops, each with its start and length in milliseconds. The walking
// is at her own pace and the stops share out whatever time is left, so every lap fits exactly.
export function lap(order) {
  const key = order.join(); if (legs.has(key)) return legs.get(key);
  const walks = [], stopsIn = [];
  for (let i = 0; i < order.length; i++) {
    const name = order[i], next = order[(i + 1) % order.length], a = cocoStops[name], b = cocoStops[next];
    const mid = via[`${name}>${next}`] || via[`${next}>${name}`]?.slice().reverse() || [];
    const points = [watchSpot(a), ...mid, b.at];
    stopsIn.push(name);
    walks.push(points.slice(1).map((p, k) => ({ from: points[k], to: p, length: Math.hypot(p[0] - points[k][0], p[1] - points[k][1]) / catSpeed })).filter(w => w.length));
  }
  const walking = walks.flat().reduce((sum, w) => sum + w.length, 0), fixed = stopsIn.filter(n => cocoStops[n].prey).length * stalk.length;
  const loose = stopsIn.filter(n => !cocoStops[n].prey).reduce((sum, n) => sum + cocoStops[n].dur * 1000, 0), stretch = (lapLength - walking - fixed) / loose;
  const parts = []; let t = 0;
  stopsIn.forEach((name, i) => {
    const s = cocoStops[name], length = s.prey ? stalk.length : s.dur * 1000 * stretch;
    parts.push({ kind: 'stop', stop: name, ...s, start: t, length }); t += length;
    for (const w of walks[i]) { parts.push({ kind: 'walk', ...w, start: t }); t += w.length; }
  });
  const result = { parts, length: t, walking, stretch }; legs.set(key, result); return result;
}
// the waking day that starts at this moment's last six o'clock, and that day's rounds
function cocoDay(time) {
  const cycle = Math.floor((time - wakeAt) / dayLength), wake = cycle * dayLength + wakeAt, day = clock(Math.max(0, wake + 1)).day;
  return { wake, into: time - wake, day, order: rounds[day] };
}
export function cocoMoment(time) {
  const d = cocoDay(time);
  if (d.into >= awake) return { x: cocoHome.x, y: cocoHome.y, mode: 'sleep', f: 1 };
  const { parts } = lap(d.order), t = d.into;
  const part = parts.find(p => t >= p.start && t < p.start + p.length) || parts.at(-1), ms = t - part.start;
  if (part.kind === 'walk') {
    const [x0, y0] = part.from, [x1, y1] = part.to, k = ms / part.length;
    return { x: lerp(x0, x1, k), y: lerp(y0, y1, k), mode: 'walk', f: x1 >= x0 ? 1 : -1 };
  }
  const [x, y] = part.at;
  if (part.prey) {
    // creeping up, then the pounce, landing a body length on, the bird already gone
    const reach = part.prey.x - x, f = Math.sign(reach) || 1;
    if (ms < stalk.creep) return { x: x + reach * .45 * ms / stalk.creep, y, mode: 'stalk', f };
    if (ms < stalk.creep + stalk.pounce) return { x: x + reach * .45 + reach * .45 * (ms - stalk.creep) / stalk.pounce, y, mode: 'pounce', f };
    return { x: x + reach * stalk.reach, y, mode: 'watch', f };
  }
  return { x, y, mode: part.act, f: part.stop === 'bench' ? 1 : x > 768 ? -1 : 1, sortY: part.sortY };
}
export function drawCoco(ctx, m, time) {
  const x = Math.round(m.x), y = Math.round(m.y), frame = Math.floor(time / 120);
  if (m.mode === 'walk') cocoWalk(ctx, x, y, m.f, frame);
  else if (m.mode === 'stalk') cocoStalk(ctx, x, y, m.f, Math.floor(time / 300));
  else if (m.mode === 'pounce') cocoPounce(ctx, x, y, m.f);
  else if (m.mode === 'sleep') cocoSleep(ctx, x, y, m.f, Math.floor(time / 900) % 2);
  else cocoSit(ctx, x, y, m.f, m.mode === 'groom' && Math.floor(time / 700) % 3 ? 'groom' : m.mode === 'watch' ? 'watch' : 'sit');
}
// Every chase in the days around this moment, at the moment she starts creeping.
const chaseCache = new Map();
function chasesNear(time) {
  const cycle = Math.floor((time - wakeAt) / dayLength);
  if (!chaseCache.has(cycle)) {
    const out = [];
    for (const c of [cycle - 1, cycle, cycle + 1]) {
      const wake = c * dayLength + wakeAt, d = cocoDay(wake);
      lap(d.order).parts.filter(p => p.prey).forEach(p => out.push({ at: wake + p.start, cat: p.at, prey: p.prey }));
    }
    chaseCache.clear(); chaseCache.set(cycle, out);
  }
  return chaseCache.get(cycle);
}
// The birds she goes after. Each one flies down as she comes along and feeds on the ground, takes off half a second before she springs, flutters up to a roof, a lamp or a tree,
// sits there looking down at her a while, then flies off over the town.
export const preyTimes = { arrive: -6000, land: -3000, flee: 2500, perch: 4500, leave: 22000, gone: 25000 };
export function preyMoments(time) {
  const out = [];
  for (const chase of chasesNear(time)) {
    const ms = time - chase.at, p = chase.prey, away = Math.sign(p.x - chase.cat[0]) || 1;
    if (ms < preyTimes.arrive || ms >= preyTimes.gone) continue;
    const high = { x: p.x + away * 180, y: p.y - 240 }, off = { x: p.to.x + away * 220, y: p.to.y - 260 }, flap = Math.floor(time / 90);
    const fly = (a, b, k, lift) => ({ species: p.species, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) - Math.sin(k * Math.PI) * lift, pose: 'fly', f: Math.sign(b.x - a.x) || 1, frame: flap, layer: 'sky', chase: chase.at });
    if (ms < preyTimes.land) out.push(fly(high, p, (ms - preyTimes.arrive) / (preyTimes.land - preyTimes.arrive), 0));
    else if (ms < preyTimes.flee) out.push({ species: p.species, x: p.x, y: p.y, pose: Math.floor(time / 600) % 3 ? 'perch' : p.species === 'robin' ? 'peck' : 'hop', f: -away, layer: 'ground', sortY: p.y, chase: chase.at });
    else if (ms < preyTimes.perch) out.push(fly(p, p.to, (ms - preyTimes.flee) / (preyTimes.perch - preyTimes.flee), 30));
    else if (ms < preyTimes.leave) out.push({ species: p.species, x: p.to.x, y: p.to.y, pose: 'perch', f: Math.sign(chase.cat[0] - p.to.x) || 1, layer: 'perch', sortY: p.to.sortY, chase: chase.at });
    else out.push(fly(p.to, off, (ms - preyTimes.leave) / (preyTimes.gone - preyTimes.leave), 0));
  }
  return out;
}

// ---------- the birds' day ----------
// The birds keep daylight hours, six in the morning to nine at night. Their own clock only runs
// in those hours, so at nightfall each one stays just where it is, and in the morning it carries
// on from there. Their rounds are whole fractions of the day, so where a bird is at nightfall is
// where it was at dawn, and that's always sitting still on a perch, never in the air.
const mod = (a, n) => ((a % n) + n) % n;
const dawn = timeAt(1, 6), dusk = dayLength + timeAt(0, 21);
export const birdDay = dusk - dawn;
export function birdTime(time) {
  const cycle = Math.floor((time - dawn) / dayLength), into = time - (cycle * dayLength + dawn);
  return { t: cycle * birdDay + Math.min(into, birdDay), night: into >= birdDay, cycle };
}

// ---------- the ospreys ----------
// A pair nest on a pole on the north bank west of the bridge, like the pair by the ballpark. One
// sits the nest. The other goes out east over the river, hovers past the bridge, dives, comes up
// with a fish and brings it home, then sits beside its mate a while before going again.
export const ospreyNestSpot = { x: 452, base: 708, top: 608 };
export const ospreyTrip = { cycle: birdDay / 3, start: 12000, leave: 19000, hover: 31000, dive: 34000, splash: 35500, home: 48000, eaten: 53000 };
export function ospreyMoments(time) {
  const { x, top } = ospreyNestSpot, nestY = top - 1, sortY = ospreyNestSpot.base + 1, trip = ospreyTrip, bt = birdTime(time).t;
  const out = [{ species: 'osprey', x: x - 4, y: nestY, pose: 'perch', f: mod(Math.floor(bt / 9000), 2) ? 1 : -1, layer: 'perch', sortY, mate: 'sitting' }];
  const t = mod(bt + trip.start, trip.cycle), home = { x: x + 7, y: nestY };
  if (t < trip.leave) { out.push({ species: 'osprey', ...home, pose: 'perch', f: -1, layer: 'perch', sortY, mate: 'fishing' }); return out; }
  if (t >= trip.home) { out.push({ species: 'osprey', ...home, pose: 'perch', f: -1, layer: 'perch', sortY, fish: t < trip.eaten, mate: 'fishing' }); return out; }
  // out over the water and back: east past the bridge, a hover, the dive, then home with the fish
  const path = [[home.x, home.y], [640, 640], [880, 618], [1040, 650], [1040, 650], [1040, riverTop(1040) + 4], [990, 640], [700, 626], [home.x, home.y]];
  const times = [trip.leave, 23000, 28000, trip.hover, trip.dive, trip.splash, 39000, 44000, trip.home];
  let i = 0; while (i < times.length - 2 && t >= times[i + 1]) i++;
  const k = (t - times[i]) / (times[i + 1] - times[i]), [x0, y0] = path[i], [x1, y1] = path[i + 1], wet = i === 4 || i === 5;
  out.push({ species: 'osprey', x: lerp(x0, x1, k), y: lerp(y0, y1, k), pose: i === 4 ? 'dive' : 'fly', f: i === 3 || i === 4 ? 1 : x1 >= x0 ? 1 : -1, frame: Math.floor(time / 160),
    layer: wet ? 'river' : 'sky', sortY: riverCenter(1040), fish: t >= trip.splash, splash: i === 5 && k < .3 ? { x: 1040, y: riverTop(1040) + 4 } : null, mate: 'fishing' });
  return out;
}

// ---------- the river birds ----------
// A great blue heron stands on the near bank at the water's edge, still as a post, striking now
// and then. When the bear comes down to the river it flies off over the town, and it comes back
// a while after the bear has gone. A pair of mallards paddles along the calm near edge, easing in
// toward the bank as tubers float by. Swallows come down to skim the water in the evening.
export const heronSpot = { x: 336, y: riverTop(336) - 12 };
const heronAway = { x: heronSpot.x + 300, y: heronSpot.y - 260 }, heronFlight = 2400;
const spellCache = new Map();
// Stretches of time when something is bothering a bird, checked every half second and padded so
// it stays away a while once it's gone. Worked out a minute at a time and kept.
export function spells(key, time, near, pad = 8000) {
  const win = Math.floor(time / 60000), id = `${key}:${win}`;
  if (!spellCache.has(id)) {
    const out = []; let open = null; const end = (win + 1) * 60000 + 30000;
    for (let t = win * 60000 - 30000; t < end; t += 500) {
      const n = near(t);
      if (n && !open) open = t;
      if (!n && open !== null) { out.push({ go: open, back: t + pad }); open = null; }
    }
    if (open !== null) out.push({ go: open, back: end + pad });
    const merged = [];
    for (const s of out) { const last = merged.at(-1); if (last && s.go <= last.back + heronFlight * 2) last.back = Math.max(last.back, s.back); else merged.push({ ...s }); }
    if (spellCache.size > 16) spellCache.clear();
    spellCache.set(id, merged);
  }
  return spellCache.get(id);
}
export function heronMoment(time) {
  const bt = birdTime(time).t, spell = spells('heron', time, t => !!bearMoment(t)).find(s => time >= s.go && time < s.back + heronFlight);
  const air = (a, b, k) => ({ species: 'heron', x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), pose: 'fly', f: Math.sign(b.x - a.x) || 1, frame: Math.floor(time / 260), layer: 'sky' });
  if (spell && time < spell.go + heronFlight) return air(heronSpot, heronAway, (time - spell.go) / heronFlight);
  if (spell && time < spell.back) return null;
  if (spell) return air(heronAway, heronSpot, (time - spell.back) / heronFlight);
  const strike = mod(Math.floor(bt / 700), 23) === 0;
  return { species: 'heron', ...heronSpot, pose: strike ? 'strike' : 'stand', f: 1, layer: 'river', sortY: heronSpot.y };
}
// the drake leads and the hen follows a couple of seconds behind along the same line, turning
// where he turned
export function mallardMoments(time) {
  const bt = birdTime(time).t, lap = birdDay / 2, floating = tubers(time);
  return [0, 2300].map((behind, i) => {
    const k = mod(bt - behind, lap) / lap, x = 390 + 300 * (k < .5 ? k * 2 : 2 - k * 2), f = k < .5 ? 1 : -1;
    const close = floating.reduce((m, tb) => Math.max(m, clamp(1 - Math.abs(tb.x - x) / 70, 0, 1)), 0), y = Math.round(riverTop(x) + 5 - 4 * close);
    return { species: 'mallard', x, y, pose: i ? 'hen' : 'drake', f, layer: 'river', sortY: y };
  });
}
export function swallowMoments(time) {
  const c = clock(time);
  if (!between(c, 17.5, 21.5)) return [];
  // they drop down out of the sky as the evening starts and climb away again at dark
  const lift = (1 - clamp(Math.min(c.hour - 17.5, 21.5 - c.hour) / .4, 0, 1)) * 330;
  return [0, 1, 2, 3].map(i => {
    const a = time / (900 + i * 130) + i * 2, x = 500 + i * 220 + Math.sin(a) * 160, y = riverCenter(x) - 14 + Math.sin(a * 2.3) * 10 - lift;
    return { species: 'swallow', x, y, pose: 'fly', f: Math.cos(a) >= 0 ? 1 : -1, frame: Math.floor(time / 90 + i), layer: lift ? 'sky' : 'river', sortY: riverCenter(x) };
  });
}

// ---------- birds in the trees and on the roofs ----------
// Two chickadees work along the trees on the river walk. Magpies sit on the rooftops, moving
// from one to another now and then. Robins feed on the grass strip and fly up into a tree now and
// then, and straight away whenever Hot Coco comes close. They roost in that tree at night.
export const roofs = [[149, 172], [600, 297], [748, 292], [906, 280], [1073, 299], [1230, 378], [430, 158]].map(([x, y]) => ({ x, y, sortY: 557 }));
export const chickadeePerches = [[336, -1], [720, 1], [1101, -1], [720, -1]].map(([x, side]) => crownPerch(x, side));
export function chickadeeMoments(time) {
  const bt = birdTime(time).t, cycle = birdDay / 5, leg = cycle / 4, hop = 3000, sit = leg - hop;
  return [0, 1].map(i => {
    const t = mod(bt + i * 4100, cycle), n = Math.floor(t / leg), into = t % leg, a = chickadeePerches[(n + i) % 4], b = chickadeePerches[(n + i + 1) % 4];
    if (into < sit) return { species: 'chickadee', x: a.x + i * 4, y: a.y, pose: 'perch', f: b.x >= a.x ? 1 : -1, layer: 'perch', sortY: a.sortY };
    const k = (into - sit) / hop; return { species: 'chickadee', x: lerp(a.x + i * 4, b.x + i * 4, k), y: lerp(a.y, b.y, k) - Math.sin(k * Math.PI) * 14, pose: 'fly', f: b.x >= a.x ? 1 : -1, frame: Math.floor(time / 80), layer: 'sky' };
  });
}
// each magpie goes round its own end of town, one roof to the next, and back to where it started
// by nightfall: one along the Wilma, Main Hall, Runner's Edge and Basal, one along the shops
export const magpieRounds = [[0, 6, 1, 2, 1, 6], [3, 4, 5, 4, 3, 2]];
export function magpieMoments(time) {
  const { t: bt, night } = birdTime(time), leg = birdDay / 6, hop = 3200, sit = leg - hop;
  return magpieRounds.map((round, i) => {
    const t = mod(bt + i * 17000, birdDay), n = Math.floor(t / leg), into = t % leg, a = roofs[round[n]], b = roofs[round[(n + 1) % round.length]];
    if (into < sit) return { species: 'magpie', x: a.x, y: a.y, pose: !night && mod(Math.floor(bt / 1500) + i, 4) === 0 ? 'hop' : 'perch', f: mod(Math.floor(bt / 6000) + i, 2) ? 1 : -1, layer: 'perch', sortY: a.sortY };
    const k = (into - sit) / hop; return { species: 'magpie', x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) - Math.sin(k * Math.PI) * 26, pose: 'fly', f: b.x >= a.x ? 1 : -1, frame: Math.floor(time / 110), layer: 'sky' };
  });
}
const robinTree = x => { const p = tree(x); return { x: p.x, y: p.base - Math.round(p.h * .6), sortY: p.base + 1 }; };
export const robinSpots = [{ x: 290, y: 632, perch: crownPerch(336, 1) }, { x: 1380, y: 630, perch: robinTree(1490) }];
export const robinScare = 70;
const robinCache = new Map();
// When each robin goes up into its tree and comes down again, in the birds' own time, for one
// day: a few times of its own accord, whenever Coco comes within reach, and at nightfall.
export function robinTrips(cycle, i) {
  const key = `${cycle}:${i}`; if (robinCache.has(key)) return robinCache.get(key);
  const spot = robinSpots[i], base = cycle * birdDay, start = cycle * dayLength + dawn, trips = [{ go: base - 3000, back: base + 3000 }, { go: base + birdDay - 3000, back: base + birdDay + 3000 }];
  for (let k = 0; k < 4; k++) { const go = base + k * birdDay / 4 + 20000 + i * 9000; trips.push({ go, back: go + 12000 }); }
  let near = null;
  for (let into = 0; into < birdDay; into += 250) {
    const c = cocoMoment(start + into), close = Math.hypot(c.x - spot.x, (c.y - spot.y) * 1.5) < robinScare;
    if (close && !near) near = { go: base + into };
    if (!close && near) { trips.push({ go: near.go, back: Math.max(base + into + 6000, near.go + 8000) }); near = null; }
  }
  if (near) trips.push({ go: near.go, back: base + birdDay + 3000 });
  trips.sort((a, b) => a.go - b.go);
  const merged = [];
  for (const trip of trips) { const last = merged.at(-1); if (last && trip.go <= last.back + 2500) last.back = Math.max(last.back, trip.back); else merged.push({ ...trip }); }
  if (robinCache.size > 8) robinCache.clear();
  robinCache.set(key, merged); return merged;
}
export function robinMoments(time) {
  const { t, cycle } = birdTime(time), fly = 2000;
  return robinSpots.map((spot, i) => {
    const hop = at => spot.x + Math.round(Math.sin(at / 3000 + i) * 10);
    const trip = [cycle - 1, cycle, cycle + 1].flatMap(c => robinTrips(c, i)).find(tr => t >= tr.go && t < tr.back + fly);
    const air = (a, b, k) => ({ species: 'robin', x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) - Math.sin(k * Math.PI) * 16, pose: 'fly', f: b.x >= a.x ? 1 : -1, frame: Math.floor(time / 90), layer: 'sky' });
    if (!trip) return { species: 'robin', x: hop(t), y: spot.y, pose: mod(Math.floor(t / 500), 3) === 0 ? 'peck' : 'perch', f: Math.cos(t / 3000 + i) >= 0 ? 1 : -1, layer: 'ground', sortY: spot.y };
    if (t < trip.go + fly) return air({ x: hop(trip.go), y: spot.y }, spot.perch, (t - trip.go) / fly);
    if (t < trip.back) return { species: 'robin', ...spot.perch, pose: 'perch', f: -1, layer: 'perch' };
    return air(spot.perch, { x: hop(trip.back + fly), y: spot.y }, (t - trip.back) / fly);
  });
}

// ---------- high overhead ----------
// A skein of Canada geese crosses the sky a couple of times a day, honking west. Once a day a
// bald eagle turns slow circles high over the river and drifts off.
export function geeseMoments(time) {
  const bt = birdTime(time).t, cycle = birdDay / 2, t = mod(bt + 40000, cycle), n = Math.floor((bt + 40000) / cycle);
  if (t > 30000) return [];
  const lead = 1620 - t * .056, base = 150 + mod(n * 37, 60), count = 5 + mod(n, 3);
  return Array.from({ length: count }, (_, i) => { const side = i % 2 ? 1 : -1, rank = Math.ceil(i / 2); return { species: 'goose', x: lead + rank * 18, y: base + side * rank * 7, pose: 'fly', f: -1, frame: Math.floor(time / 260 + i), layer: 'high' }; });
}
export function eagleMoment(time) {
  const t = mod(birdTime(time).t + 90000, birdDay);
  if (t > 40000) return [];
  const a = t / 5000, drift = t * .012;
  return [{ species: 'eagle', x: 700 + drift + Math.cos(a) * 90, y: 470 + Math.sin(a) * 26, pose: 'soar', f: Math.sin(a) >= 0 ? 1 : -1, layer: 'high' }];
}

// Everything with wings, worked out for this moment. Each has the layer it's drawn in: on the
// ground and in the river they sort with people by their feet, perched birds sort just after
// what they sit on, and flying birds go over the top of the town.
export function birdMoments(time) {
  return [
    ...preyMoments(time), ...ospreyMoments(time), ...(heronMoment(time) ? [heronMoment(time)] : []), ...mallardMoments(time), ...swallowMoments(time),
    ...chickadeeMoments(time), ...magpieMoments(time), ...robinMoments(time), ...geeseMoments(time), ...eagleMoment(time),
  ];
}
export function drawBirdMoment(ctx, b, time) {
  const frame = b.frame ?? Math.floor(time / 140);
  if (b.splash) { ctx.fillStyle = '#e6f2ee'; for (const [dx, dy] of [[-6, -3], [5, -5], [-2, -8], [8, -2], [-9, -1]]) ctx.fillRect(b.splash.x + dx, b.splash.y + dy, 2, 2); }
  drawBird(ctx, b.species, b.pose, b.x, b.y, b.f, frame);
  if (b.fish) drawBird(ctx, 'osprey', 'fish', b.x + (b.pose === 'perch' ? 4 * b.f : 0), b.y + (b.pose === 'perch' ? -3 : 3), b.f);
}
export { ospreyPole, ospreyNest };
