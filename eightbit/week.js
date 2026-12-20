import { lowPathTop } from './proof/river-shape.js';
import { parkPathKnots } from './proof/park-shape.js';
import { timeAt, weekLength, clock } from './clock.js';
import { cast, castById, dressed } from './cast.js';
import { scoutWalksIn } from './scout-walks.js';
import { weeks } from './week-plan.js';
import { weatherKey } from './weather.js';
import { calledOffAt } from './weather-habits.js';

// The town's week. Everyone in cast.js has a set week: where they go, when, and what they do
// there, a little different every day. This works out where each of them is at any moment from
// the time alone, so the same moment always looks the same and the tests can walk the whole week.
//
// A day of someone's week is a list of steps, [hour, activity, place, options]. At that hour they
// set off from wherever they are and walk to the place, then do the activity there until their
// next step. A step with no hour starts as soon as they get there from the one before, after an
// optional wait. Doors take them inside, the edges of the map take them out of town.

// ---------- places ----------
const low = x => Math.round(lowPathTop(x) + 14);
// Doors, the ways out of town, and the spots people stop at. Each one says which walkway it
// hangs off and where: the sidewalk, the river path and the lower path by x, anything else by
// the point on its line. A seat is sat on at the bench's foot, facing out.
const door = (x, y, on) => ({ x, y, door: true, on: on || ['street', x] });
const edge = (x, y, on) => ({ x, y, edge: true, on });
const spot = (x, y, face, on) => ({ x, y, face, on });
const seat = (x, base, on) => ({ x, y: base, face: 'down', seat: true, sortY: base + 1, on });
export const places = {
  wilma: door(150, 574), runners: door(607, 574), basal: door(795, 574), books: door(907, 574), sbg: door(1072, 574),
  arcade: door(1304, 576), cabin: door(1416, 264, ['trail', [1416, 264]]), campus: door(434, 304, ['campus', [434, 304]]),
  // the stadium's main gate, along the walk from the top of the avenue past the front of Main Hall
  stadium: door(567, 289, ['gate', [567, 289]]),
  west: edge(-40, 579, ['street', -40]), east: edge(1576, 579, ['street', 1576]), westRiver: edge(-40, 656, ['river', -40]), eastRiver: edge(1576, 656, ['river', 1576]),
  westLow: edge(-40, low(-40), ['lower', -40]), eastLow: edge(1576, low(1576), ['lower', 1576]),
  // on the sidewalk, close to the shop windows or out front, clear of the walking lanes
  corner: spot(360, 562, 'down', ['street', 360]), wilmaFront: spot(96, 567, 'down', ['street', 96]), wilmaFront2: spot(206, 567, 'down', ['street', 206]),
  winRunners: spot(572, 567, 'up', ['street', 572]), winRunners2: spot(650, 567, 'up', ['street', 650]), winBasal: spot(720, 567, 'up', ['street', 720]),
  basalFront: spot(770, 567, 'down', ['street', 770]), basalSweep: spot(826, 568, 'down', ['street', 826]), winBooks: spot(858, 567, 'up', ['street', 858]),
  winBooks2: spot(956, 567, 'up', ['street', 956]), winBooks3: spot(984, 567, 'up', ['street', 984]), winSbg: spot(1030, 567, 'up', ['street', 1030]), winSbg2: spot(1116, 567, 'up', ['street', 1116]),
  winArcade: spot(1230, 567, 'up', ['street', 1230]), winArcade2: spot(1380, 567, 'up', ['street', 1380]), wilmaFront3: spot(240, 567, 'down', ['street', 240]),
  // the river benches, Walt's included, and the two in the park by the carousel
  bench0a: seat(180, 648, ['river', 180]), bench0b: seat(212, 648, ['river', 212]), bench1a: seat(552, 648, ['river', 552]),
  bench1b: seat(584, 648, ['river', 584]), bench2a: seat(1214, 648, ['river', 1214]), bench2b: seat(1250, 648, ['river', 1250]),
  bench3a: seat(415, 906, ['park', [430, 960]]), bench3b: seat(441, 906, ['park', [430, 960]]),
  // on the grass bank below the river path, looking at the water and the wave
  bank250: spot(250, 678, 'down', ['river', 250]), bank1020: spot(1020, 678, 'down', ['river', 1020]),
  bank1150: spot(1150, 678, 'down', ['river', 1150]), bank1180: spot(1180, 678, 'down', ['river', 1180]), bank1390: spot(1390, 678, 'down', ['river', 1390]), bank1416: spot(1416, 678, 'down', ['river', 1416]),
  // beside Walt's bench, to talk to him
  waltSide: spot(506, 650, 'right', ['river', 506]),
  // at the west rail of the bridge, and on the far bank watching the surfers from the south side
  bridge1: spot(856, 690, 'left', ['bridge', [912, 690]]), bridge2: spot(856, 744, 'left', ['bridge', [912, 744]]),
  low1346: spot(1346, 818, 'up', ['lower', 1346]), low1374: spot(1374, 818, 'up', ['lower', 1374]), low1402: spot(1402, 818, 'up', ['lower', 1402]), low640: spot(640, 820, 'up', ['lower', 640]),
  // the plaza by the carousel
  plaza1: spot(470, 935, 'up', ['park', [470, 940]]), plaza2: spot(416, 940, 'right', ['park', [430, 960]]), plaza3: spot(452, 966, 'left', ['park', [430, 960]]), plaza4: spot(396, 964, 'right', ['park', [430, 960]]),
  // the Saturday market on the lawn by the carousel: behind each of the three stalls, where
  // whoever runs it stands and sorts just in front of the tree, and the places in front of them
  marketBread: { ...spot(527, 872, 'down', ['market', [527, 892]]), sortY: 885 }, marketPrints: { ...spot(569, 872, 'down', ['market', [569, 892]]), sortY: 885 },
  marketFarm: { ...spot(611, 872, 'down', ['market', [611, 892]]), sortY: 885 },
  marketA: spot(516, 894, 'up', ['market', [527, 892]]), marketB: spot(540, 901, 'up', ['market', [548, 906]]), marketC: spot(564, 894, 'up', ['market', [569, 892]]),
  marketD: spot(588, 901, 'up', ['market', [590, 906]]), marketE: spot(612, 894, 'up', ['market', [611, 892]]), marketF: spot(576, 908, 'up', ['market', [590, 906]]),
  // by the cabin door, watching Scout
  porch: spot(1446, 274, 'left', ['trail', [1416, 264]]),
  // the far ends of the paths, where joggers turn round
  turnEast: spot(1500, 656, 'left', ['river', 1500]), turnEast2: spot(1472, 662, 'left', ['river', 1472]), turnEast3: spot(1444, 662, 'left', ['river', 1444]), turnWest: spot(30, 656, 'right', ['river', 30]), turnEastLow: spot(1500, low(1500), 'left', ['lower', 1500]),
};

// ---------- activities ----------
// Every activity anyone does, what it looks like and what they wear for it. Inside ones hide
// the person behind a door or off the edge of town. `move` is how they get there: walking,
// jogging, on a bike, or with a dog on the leash. `hold` is what's in their hand there, and
// `carry` what's in their hand on the way.
export const activities = {
  home: { label: 'at home', inside: true },
  work: { label: 'at work', inside: true, outfit: 'work' },
  shop: { label: 'in a shop', inside: true },
  coffee: { label: 'coffee at Basal', inside: true },
  class: { label: 'in class at the university', inside: true },
  show: { label: 'a show or a movie at the Wilma', inside: true },
  games: { label: 'playing at the arcade', inside: true },
  game: { label: 'at the Griz game', inside: true, outfit: 'game' },
  away: { label: 'out of town', inside: true },
  stand: { label: 'standing about', pose: 'stand' },
  talk: { label: 'talking with a friend', pose: 'stand' },
  window: { label: 'looking in a shop window', pose: 'stand' },
  sit: { label: 'sitting on a bench', pose: 'sit' },
  read: { label: 'reading on a bench', pose: 'sit', hold: 'book' },
  sketch: { label: 'drawing in a sketchbook', pose: 'sit', hold: 'book' },
  cup: { label: 'a coffee out', pose: 'stand', hold: 'cup', carry: 'cup' },
  benchCup: { label: 'a coffee on a bench', pose: 'sit', hold: 'cup', carry: 'cup' },
  eat: { label: 'eating Basal takeout', pose: 'sit', hold: 'food', carry: 'bag' },
  eatStand: { label: 'eating Basal takeout standing up', pose: 'stand', hold: 'food', carry: 'bag' },
  deliver: { label: 'taking someone their order', pose: 'stand', hold: 'bag', carry: 'bag', outfit: 'work' },
  watchSurf: { label: 'watching the surfers', pose: 'stand' },
  watchRiver: { label: 'watching the river from the bridge', pose: 'stand' },
  sweep: { label: 'sweeping the sidewalk', pose: 'stand', hold: 'broom', outfit: 'work' },
  break: { label: 'a break out front', pose: 'stand', hold: 'cup', outfit: 'work' },
  play: { label: 'playing at the plaza', pose: 'play' },
  vend: { label: 'running a stall at the Saturday market', pose: 'stand', outfit: 'work' },
  browse: { label: 'looking round the Saturday market', pose: 'stand' },
  porch: { label: 'by the door with Scout', pose: 'stand' },
  jog: { label: 'jogging', pose: 'stand', move: 'jog', outfit: 'jog' },
  bike: { label: 'riding a bike', move: 'bike', inside: true },
  dog: { label: 'walking the dog', pose: 'stand', move: 'dog', outfit: 'dog' },
  scout: { label: 'walking Scout', pose: 'stand', move: 'scout', outfit: 'dog' },
};

// ---------- the week ----------
// Everyone's outings are in week-plan.js.
export { weeks };
// Nobody's pinned to one spot by the engine any more. Walt, the neighbor who ordered the pizza,
// is on his bench all day and all evening because his week keeps him there, and the same week
// walks him home to the Wilma for a few hours late at night.
export const fixed = {};

// ---------- the walkways ----------
// People keep to the town's walkways: the sidewalk along the shops, the river path, the lower
// path along the far bank, the bridge that joins all three, the street up to campus, the walk
// from the top of it along the front of Main Hall to the stadium gate, the trail
// up to the cabin and the path down through the park to the carousel. Each is a line through
// the middle of the walkway, and places hang off the nearest point. Routes are the shortest way
// along them. Two short ways step off the park path to the Saturday market and meet along
// the front of the stalls.
const xsOn = (y, extra) => [...new Set([-40, 1576, ...extra])].sort((a, b) => a - b).map(x => [x, typeof y === 'function' ? y(x) : y]);
const stops = kind => Object.values(places).filter(p => p.on?.[0] === kind).map(p => p.on[1]);
let network = null;
function walkways() {
  if (network) return network;
  const lines = [
    xsOn(579, [434, 912, 1468, ...stops('street')]),
    xsOn(656, [912, ...stops('river')]),
    xsOn(low, [766, 912, ...Array.from({ length: 41 }, (_, i) => i * 40), ...stops('lower')]),
    [[912, 579], [912, 656], [912, 690], [912, 744], [912, low(912)]],
    [[434, 579], [434, 304]],
    [[434, 304], [434, 289], [567, 289]],
    [[1468, 579], [1468, 550], [1470, 500], [1458, 450], [1436, 420], [1416, 400], [1398, 380], [1374, 352], [1370, 336], [1376, 320], [1390, 300], [1406, 280], [1416, 264]],
    // down the middle of the park path, then out across the plaza
    [...parkPathKnots, [470, 940], [430, 960]],
    [[560, 927], [548, 906], [548, 892]], [[622, 925], [590, 906], [590, 892]], [[527, 892], [548, 892], [569, 892], [590, 892], [611, 892]],
  ];
  const key = ([x, y]) => `${x},${y}`, nodes = new Map();
  const node = p => { if (!nodes.has(key(p))) nodes.set(key(p), { x: p[0], y: p[1], next: [] }); return nodes.get(key(p)); };
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    const a = node(line[i - 1]), b = node(line[i]), d = Math.hypot(a.x - b.x, a.y - b.y);
    a.next.push([b, d]); b.next.push([a, d]);
  }
  network = { nodes, find: (x, y) => nodes.get(`${x},${y}`) };
  return network;
}
function shortest(from, to) {
  const { nodes } = walkways(), dist = new Map([[from, 0]]), prev = new Map(), open = new Set([from]);
  while (open.size) {
    let u = null; for (const n of open) if (u === null || dist.get(n) < dist.get(u)) u = n;
    open.delete(u);
    if (u === to) break;
    for (const [v, d] of u.next) { const nd = dist.get(u) + d; if (nd < (dist.get(v) ?? Infinity)) { dist.set(v, nd); prev.set(v, u); open.add(v); } }
  }
  const path = []; for (let n = to; n; n = prev.get(n)) path.unshift(n);
  return path;
}
// where a place joins its walkway
function anchor(p) {
  const { find } = walkways(), [kind, at] = p.on;
  const y = kind === 'street' ? 579 : kind === 'river' ? 656 : kind === 'lower' ? low(at) : null;
  return y === null ? find(...at) : find(at, y);
}
const routes = new Map();
export function route(a, b) {
  const key = `${a}>${b}`;
  if (routes.has(key)) return routes.get(key);
  // staying put, like Walt going from his coffee to his book, is no walk at all
  if (a === b) { const p = { x: places[a].x, y: places[a].y }, still = { points: [p], lengths: [], length: 0 }; routes.set(key, still); return still; }
  const A = places[a], B = places[b], path = shortest(anchor(A), anchor(B));
  const points = [{ x: A.x, y: A.y }, ...path.map(n => ({ x: n.x, y: n.y })), { x: B.x, y: B.y }]
    .filter((p, i, all) => i === 0 || Math.hypot(p.x - all[i - 1].x, p.y - all[i - 1].y) > .5);
  const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y));
  const result = { points, lengths, length: lengths.reduce((s, l) => s + l, 0) };
  routes.set(key, result);
  return result;
}
function along(r, distance) {
  let d = Math.max(0, Math.min(r.length, distance));
  for (let i = 0; i < r.lengths.length; i++) {
    if (d <= r.lengths[i] || i === r.lengths.length - 1) {
      const a = r.points[i], b = r.points[i + 1], k = r.lengths[i] ? Math.min(1, d / r.lengths[i]) : 1;
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: b.x - a.x, dy: b.y - a.y };
    }
    d -= r.lengths[i];
  }
  const p = r.points.at(-1); return { x: p.x, y: p.y, dx: 0, dy: 0 };
}

// ---------- each person's timeline ----------
// Every step of a week laid out in order with the moment it starts and the moment they arrive.
// The week of the town loops, so the timeline runs from the first step of Monday round to the
// same step a week later. Someone walking with someone else sets off a moment behind them at
// their pace.
// The ones who ride everywhere have a walking pace of their own for the times they go on foot.
function speedFor(person, act, how) {
  const move = how || activities[act].move;
  return move === 'jog' ? person.jog : move === 'bike' ? person.speed : (person.walk || person.speed) * (move === 'dog' ? .9 : 1);
}
const at = (day, hour) => hour >= 24 ? timeAt((day + 1) % 7, hour - 24) : timeAt(day, hour);
const lines = new Map();
export function timeline(id, week = 0, clear = false) {
  // under a clear sky every week is the same week. Under the forecast each has its own weather.
  const sky = clear ? '' : weatherKey(week), key = (id === 'leah' ? `${id}:${week}` : id) + (sky ? `/${sky}` : '');
  if (lines.has(key)) return lines.get(key);
  if (lines.size > 160) lines.clear();
  const person = castById[id], steps = [];
  for (let day = 0; day < 7; day++) for (const outing of weeks[id][day]) outing.chain.forEach(([act, place, stay, move], link) => steps.push({
    day, hour: link ? null : outing.hour, outing: outing.hour, link, act, place, move, wait: link ? (outing.chain[link - 1][2] || 0) * 1000 : 0, with: outing.with, behind: outing.behind,
    // an outing to the game is a fan's from the door to home again: game day clothes all the way
    fan: outing.chain.some(([what]) => what === 'game') }));
  for (const s of steps) s.start0 = s.hour !== null && s.hour !== undefined ? at(s.day, s.hour) : null;
  // the clock puts Monday morning at the end of its loop: anything before the first step is next week
  const first = steps.find(s => s.start0 !== null).start0;
  for (const s of steps) if (s.start0 !== null && s.start0 < first) s.start0 += weekLength;
  // Leah's walks with Scout follow Scout's own cycles: out the cabin door as Scout would go out,
  // off along the road east toward the trailhead, and home in time for Scout to go back to bed.
  // The ones that fall early in the loop belong to the next week's cycles.
  if (id === 'leah') for (const w of [...scoutWalksIn(week), ...scoutWalksIn(week + 1)]) {
    const out = w.out - week * weekLength;
    if (out < first || out >= first + weekLength) continue;
    steps.push({ day: w.day, hour: null, start0: out, act: 'scout', place: 'east' }, { day: w.day, hour: null, start0: null, act: 'scout', place: 'cabin', arriveBy: w.back - week * weekLength });
  }
  // fixed steps in time order, each followed by the steps chained on to it
  const order = [];
  steps.map((s, i) => ({ s, i })).filter(({ s }) => s.start0 !== null).sort((a, b) => a.s.start0 - b.s.start0).forEach(({ s, i }) => {
    order.push({ ...s });
    for (let j = i + 1; j < steps.length && steps[j].start0 === null; j++) order.push({ ...steps[j] });
  });
  // The weather can call a stop off (weather-habits.js). They skip it and go on to the next stop
  // of the outing, setting off when they would have for the one they skipped. The last stop of
  // an outing is never called off: that's where they end up. Someone walking with someone else
  // skips what the one they follow skips, so they stay together.
  // The Griz game is never called off and nobody gets there early for the rain: whatever a fan
  // skipped on the way, they stay where they were and set off in time to be through the gate
  // when they would have been under a clear sky.
  const dry = sky ? timeline(id, week, true) : null;
  let from = order.at(-1).place, prev = null, skipped = null;
  const kept = [], gone = [];
  for (const [i, s] of order.entries()) {
    let leader = null;
    if (s.with) {
      const line = timeline(s.with, week, clear), theirs = [...line, ...line.gone].filter(o => o.day === s.day && o.link === s.link && o.outing !== undefined);
      leader = theirs.sort((x, y) => Math.abs(x.outing - s.outing) - Math.abs(y.outing - s.outing))[0];
    }
    if (skipped) { s.start0 = skipped.start0; s.wait = skipped.wait; skipped = null; }
    const next = order[i + 1], more = sky && s.link !== undefined && next?.link === s.link + 1 && next.day === s.day && next.outing === s.outing;
    if (leader?.off && !more) leader = null;
    s.from = from;
    s.route = route(s.from, s.place);
    s.speed = leader ? leader.speed : speedFor(person, s.act, s.move);
    s.start = leader ? leader.start + s.behind : s.start0 !== null ? s.start0 : s.arriveBy !== undefined ? s.arriveBy - s.route.length / s.speed : prev.arrive + (s.wait || 0);
    const kickoff = dry && !leader && s.act === 'game' ? dry.find(o => o.act === 'game' && o.day === s.day && o.outing === s.outing) : null;
    if (kickoff) s.start = kickoff.arrive - s.route.length / s.speed;
    s.arrive = s.start + s.route.length / s.speed;
    if (more && (leader ? leader.off : calledOffAt(id, s.act, week * weekLength + s.arrive, next.wait))) { s.off = true; skipped = s; gone.push(s); continue; }
    from = s.place; prev = s; kept.push(s);
  }
  kept.gone = gone;
  lines.set(key, kept);
  return kept;
}

// ---------- where someone is ----------
// The step they're on, and whether they're on their way or there. Walking uses a lane: on the
// long paths people heading right keep a few pixels further back than people heading left, and
// each person has their own place within that, so two people never walk in the same line.
export function personMoment(id, time) {
  const person = castById[id];
  if (fixed[id]) { const p = places[fixed[id]]; return { id, person, x: p.x, y: p.y, act: 'sit', pose: 'sit', place: fixed[id], sortY: p.sortY }; }
  const week = Math.floor(time / weekLength), base = week * weekLength;
  let line = timeline(id, week), t = time - base;
  if (t < line[0].start) { t += weekLength; line = timeline(id, week - 1); }
  let i = line.length - 1; while (i > 0 && line[i].start > t) i--;
  const s = line[i], a = activities[s.act];
  if (t < s.arrive) {
    const travelled = (t - s.start) * s.speed, p = along(s.route, travelled), dir = Math.abs(p.dx) >= Math.abs(p.dy) ? (p.dx >= 0 ? 'right' : 'left') : p.dy >= 0 ? 'down' : 'up';
    const [lx, ly] = laneAt(s.route, travelled, cast.indexOf(person), a.move === 'bike' || s.move === 'bike', s.fan);
    return { id, person, x: p.x + lx, y: p.y + ly, act: s.act, moving: s.move || a.move || 'walk', direction: dir, carry: a.carry, step: s, t };
  }
  const place = places[s.place];
  if (a.inside || place.door || place.edge) return { id, person, inside: true, act: s.act, place: s.place, step: s, t };
  return { id, person, x: place.x, y: place.y, act: s.act, pose: a.pose, direction: place.face, hold: a.hold, place: s.place, sortY: place.sortY, step: s, t };
}
// Each walkway has two lanes, one each way, and each person keeps to their own line within it.
// On the sidewalk they're either side of the middle. On the river path and the lower path both
// lanes are toward the front, clear of the benches at the back of the river path and the surfers
// waiting along the back of the lower one. Turning a corner eases from one lane to the next.
const lanes = y => Math.abs(y - 579) < 6 ? [-4, 4] : Math.abs(y - 656) < 6 ? [0, 7] : y > 760 && y < 820 ? [2, 7] : null;
// bikes keep to the front edge of the sidewalk and the lower path, out of everyone's way
const bikeLanes = y => Math.abs(y - 579) < 6 ? [11, 11] : y > 760 && y < 820 ? [9, 9] : lanes(y);
// A game day crowd takes the whole of University Avenue: four lanes up the right half of the road
// and four down the left, counted out from the middle and closing in toward Main Hall the way
// the avenue does.
export const crowdLanes = [9, 19, 29, 39];
function laneAt(r, d, index, bike = false, crowd = false) {
  const sub = bike ? 0 : (index % 3) - 1;
  // across the walkways the lanes are rows in front and behind, up and down the bridge and the
  // campus street they're side by side
  const raw = s => {
    const p = along(r, s), lane = (bike ? bikeLanes : lanes)(p.y);
    // the walk to the stadium gate is far off and a few pixels deep: three rows, both ways
    if (!bike && Math.abs(p.y - 289) < 2 && p.x > 440 && Math.abs(p.dx) > Math.abs(p.dy) * 2) return [0, sub * 2];
    if (lane && Math.abs(p.dx) > Math.abs(p.dy) * 2) return [0, (p.dx > 0 ? lane[0] : lane[1]) + sub];
    if (crowd && p.y < 586 && Math.abs(p.dy) > Math.abs(p.dx) * 2 && Math.abs(p.x - 434) < 3) return [(p.dy > 0 ? -1 : 1) * crowdLanes[index % crowdLanes.length] * (p.y - 222) / 338, 0];
    if (Math.abs(p.dy) > Math.abs(p.dx) * 2 && (Math.abs(p.x - 912) < 3 || Math.abs(p.x - 434) < 3)) return [(p.dy > 0 ? -4 : 4) + sub, 0];
    return [0, 0];
  };
  const fade = Math.max(0, Math.min(1, d / 14, (r.length - d) / 14)), samples = [0, 8, 16, 24, 32].map(k => raw(d - k));
  return samples.reduce((sum, [x, y]) => [sum[0] + x / 5, sum[1] + y / 5], [0, 0]).map(v => Math.round(v * fade));
}
// How long someone has been home, and how long until they head out again, when the week has
// them inside a given door. Rooms use it to show who's in.
export function homeSpell(id, place, time) {
  const week = Math.floor(time / weekLength), base = week * weekLength;
  let line = timeline(id, week), t = time - base, nextWeek = 0;
  if (t < line[0].start) { t += weekLength; line = timeline(id, week - 1); nextWeek = 1; }
  let i = line.length - 1; while (i > 0 && line[i].start > t) i--;
  const s = line[i];
  if (s.place !== place || t < s.arrive) return null;
  const next = line[i + 1] ? line[i + 1].start : timeline(id, week + 1 - nextWeek)[0].start + weekLength;
  return { since: t - s.arrive, until: next - t };
}
export const townsfolk = cast.filter(p => !p.river);
// Who's behind the arcade bar: Sam while he's on, Lou the rest of the time.
export function barKeeper(time) {
  const sam = personMoment('sam', time), on = sam.inside && sam.act === 'work' && sam.place === 'arcade';
  return dressed(on ? castById.sam : castById.lou, 'work', time);
}
// Two people walking the same way close together: the one further down the cast list eases a
// few pixels toward the front to pass or walk alongside, and back once they're apart. People
// going opposite ways are already in different lanes.
const onGateWalk = m => m.x > 440 && m.y < 296 && m.x < 600;
export function townWeek(time) {
  const all = townsfolk.map(p => personMoment(p.id, time)), moving = all.filter(m => m.moving && !m.inside);
  // in cast order, so everyone moves aside for people already placed, never more than once
  for (let j = 1; j < moving.length; j++) {
    const b = moving[j]; let shift = 0;
    // the walk to the stadium gate is a few pixels deep that far away: there they keep their rows
    if (onGateWalk(b)) continue;
    for (let i = 0; i < j; i++) {
      const a = moving[i], dx = Math.abs(a.x - b.x), gap = b.y - a.y, k = Math.max(0, Math.min(1, (46 - dx) / 20));
      if (a.direction !== b.direction || dx >= 46 || Math.abs(gap) >= 8) continue;
      // a step in front if they're level or ahead, a step back if they're already behind
      const want = gap >= -1 ? (8 - gap) * k : -(8 + gap) * k;
      if (Math.abs(want) > Math.abs(shift)) shift = want;
    }
    b.y += Math.round(Math.max(-8, Math.min(8, shift)));
  }
  return all;
}
export { clock };
