import test from 'node:test';
import assert from 'node:assert/strict';
import { paintTown, townProps, hillPines, carouselFront, carouselHorse, drawTree } from '../proof/town.js';
import { looks, drawPose } from '../proof/people.js';
import { neighborLooks, studentLooks, fisherLook, surferLook, rafterLooks, riderLooks, dogWalk, bike } from '../proof/townsfolk.js';
import { woodlandTrees } from '../woodland.js';
import { dogLooks } from '../trail-visitors.js';

// A canvas stand in that keeps every fill, and notes anything that would blur the grid.
function recorder() {
  const pixels = new Map(), problems = [], stack = [];
  let t = { x: 0, y: 0 };
  return {
    pixels, problems, fillStyle: '#000', _alpha: 1,
    get globalAlpha() { return this._alpha; }, set globalAlpha(v) { this._alpha = v; if (v !== 1) problems.push('alpha'); },
    save() { stack.push({ ...t }); }, restore() { t = stack.pop(); },
    translate(x, y) { t.x += x; t.y += y; }, scale() { problems.push('scale'); },
    fillRect(x, y, w, h) {
      if (![x, y, w, h].every(Number.isInteger)) problems.push(`fraction ${x},${y},${w},${h}`);
      if (!/^#[0-9a-f]{6}$/i.test(this.fillStyle)) problems.push(`color ${this.fillStyle}`);
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) pixels.set(`${t.x + x + xx},${t.y + y + yy}`, this.fillStyle);
    },
    fill() { problems.push('path fill'); }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {}, rect() {},
  };
}

test('the town is drawn on whole pixels in flat, solid colors', () => {
  const ctx = recorder();
  paintTown(ctx); carouselFront(ctx, 0); carouselHorse(ctx, 283, 930, 1, '#e8d7ad', '#ac5e58');
  for (const prop of townProps) prop.draw(ctx);
  assert.deepEqual([...new Set(ctx.problems)], []);
  // every pixel below the sky is covered, so nothing behind the scenery ever shows through
  for (let y = 300; y < 1024; y += 7) for (let x = 0; x < 1536; x += 7) assert.ok(ctx.pixels.has(`${x},${y}`), `${x},${y}`);
});

const townPeople = [looks.taylor, ...neighborLooks, ...studentLooks, fisherLook, surferLook, ...rafterLooks, ...riderLooks];
function height(look, pose) {
  const ctx = recorder(); drawPose(ctx, look, pose, 0, 0);
  assert.deepEqual([...new Set(ctx.problems)], [], look.name);
  const ys = [...ctx.pixels.keys()].map(k => +k.split(',')[1]);
  return Math.max(...ys) - Math.min(...ys) + 1;
}

test('everyone in town is Taylor\'s size on the same grid, the kids child sized, nobody with a shadow bar', () => {
  // measured from the shoes to the top of the head, leaving hats and hairdos aside
  const taylor = height(looks.taylor, { kind: 'walk', direction: 'down', frame: 0 });
  // Pip, who's eight, comes to two thirds of a grown up, and Theo, who's six, a little under her
  const kids = { Pip: taylor - 15, Theo: taylor - 18 };
  assert.deepEqual(townPeople.filter(look => look.kid).map(look => look.name), Object.keys(kids));
  for (const look of townPeople) for (const direction of ['down', 'up', 'left', 'right']) {
    const tall = height({ ...look, hat: false, helmet: false, hair: null }, { kind: 'walk', direction, frame: 0 });
    assert.equal(tall, kids[look.name] ?? taylor, `${look.name} ${direction}`);
  }
  for (const look of townPeople) for (const kind of ['seatFront', 'ride', 'surf', 'paddle']) height(look, { kind, direction: 'right', frame: 1 });
  // a child isn't a grown up made shorter: the head is a little smaller than a grown up's and
  // nearly as wide as the shoulders under it, where a grown up's shoulders are far wider
  const widths = look => {
    const ctx = recorder(); drawPose(ctx, { ...look, hair: null, pigtails: false }, { kind: 'stand', direction: 'down' }, 0, 0);
    const spots = [...ctx.pixels.keys()].map(k => k.split(',').map(Number)), top = Math.min(...spots.map(p => p[1]));
    const across = rows => { const xs = spots.filter(p => rows(p[1])).map(p => p[0]); return Math.max(...xs) - Math.min(...xs) + 1; };
    return { head: across(y => y < top + 8), body: across(() => true) };
  };
  const grown = widths(looks.taylor);
  for (const look of townPeople.filter(look => look.kid)) {
    const child = widths(look);
    assert.ok(child.head < grown.head && child.head >= grown.head - 3, `${look.name}'s head is ${child.head} wide`);
    assert.ok(child.body - child.head <= 6 && grown.body - grown.head >= 12, `${look.name} is ${child.body} wide at the shoulders`);
  }
  // and a child's walk moves each foot one whole pixel, never stretching a shoe
  for (const look of townPeople.filter(look => look.kid)) for (const direction of ['down', 'left']) {
    const shoes = frame => { const ctx = recorder(); drawPose(ctx, { ...look, shoes: '#ff00ff' }, { kind: 'walk', direction, frame }, 0, 0); return [...ctx.pixels].filter(([, color]) => color === '#ff00ff').length; };
    assert.deepEqual([1, 2, 3].map(shoes), [shoes(0), shoes(0), shoes(0)], `${look.name} walking ${direction}`);
  }
});

test('Pip has pigtails and her brother has none, from every side', () => {
  const [pip, theo] = townPeople.filter(look => look.kid);
  for (const direction of ['down', 'up', 'left', 'right']) {
    const count = look => { const ctx = recorder(); drawPose(ctx, look, { kind: 'stand', direction }, 0, 0); return [...ctx.pixels.values()].filter(color => color === look.hair).length; };
    assert.ok(count(pip) > count({ ...pip, pigtails: false }) + 8, `Pip's pigtails ${direction}`);
    assert.equal(count(theo), count({ ...theo, pigtails: false }), `Theo ${direction}`);
    // each is tied where it leaves the head
    const ctx = recorder(); drawPose(ctx, { ...pip, tie: '#ff00ff' }, { kind: 'stand', direction }, 0, 0);
    assert.ok([...ctx.pixels.values()].includes('#ff00ff'), `the ties ${direction}`);
  }
});

test('a surfer rides in a stance: feet wide, low, leaning into the wave, one arm ahead and one behind', () => {
  const marked = { ...surferLook, hand: '#ff00ff', shoes: '#00ff00' };
  const find = (ctx, color) => [...ctx.pixels].filter(([, c]) => c === color).map(([k]) => k.split(',').map(Number));
  const standing = recorder(); drawPose(standing, marked, { kind: 'stand', direction: 'right' }, 0, 0);
  const top = ctx => Math.min(...[...ctx.pixels.keys()].map(k => +k.split(',')[1]));
  const stances = new Set();
  for (const frame of [0, 1, 2, 3]) {
    const ctx = recorder(); drawPose(ctx, marked, { kind: 'surf', direction: 'right', frame }, 0, 0);
    assert.deepEqual([...new Set(ctx.problems)], []);
    const hands = find(ctx, '#ff00ff'), shoes = find(ctx, '#00ff00');
    const behind = hands.filter(p => p[0] < 0), ahead = hands.filter(p => p[0] > 0);
    assert.ok(behind.length && ahead.length, 'a hand each side of the body');
    // the back hand is up and the front hand lower: never the two level, as they were in a T
    assert.ok(Math.max(...behind.map(p => p[1])) < Math.min(...ahead.map(p => p[1])), `the arms at different heights in frame ${frame}`);
    // feet wide apart on the board, with a gap between them wider than a foot
    const xs = shoes.map(p => p[0]).sort((a, b) => a - b), gap = Math.max(...xs.slice(1).map((x, i) => x - xs[i]));
    assert.ok(gap >= 9 && xs.at(-1) - xs[0] >= 22, `the feet in frame ${frame}`);
    // lower than standing, the head out ahead of the middle of the feet
    assert.ok(top(ctx) >= top(standing) + 3, 'crouched');
    const headXs = [...ctx.pixels.keys()].map(k => k.split(',').map(Number)).filter(p => p[1] < top(ctx) + 6).map(p => p[0]);
    assert.ok((Math.min(...headXs) + Math.max(...headXs)) / 2 > (xs[0] + xs.at(-1)) / 2 + 1, 'leaning forward');
    stances.add([...ctx.pixels.keys()].sort().join());
    // and it's the same stance turned round facing the other way: the back hand up, the front one lower
    const other = recorder(); drawPose(other, marked, { kind: 'surf', direction: 'left', frame }, 0, 0);
    const turned = find(other, '#ff00ff');
    assert.ok(Math.max(...turned.filter(p => p[0] > 0).map(p => p[1])) < Math.min(...turned.filter(p => p[0] < 0).map(p => p[1])), `turned round in frame ${frame}`);
  }
  assert.equal(stances.size, 3, 'three stances over the four frames');
  // it holds for everyone who can be drawn on a board, long hair and all
  for (const look of townPeople) for (const frame of [0, 1, 2, 3]) height(look, { kind: 'surf', direction: 'left', frame });
});

test('dogs and bikes in town are on the grid too', () => {
  for (const coat of dogLooks) for (const f of [1, -1]) { const ctx = recorder(); dogWalk(ctx, 100, 100, f, 1, coat); assert.deepEqual(ctx.problems, []); }
  const ctx = recorder(); bike(ctx, 100, 100, -1, 1, '#d39364'); assert.deepEqual(ctx.problems, []);
});

test('the trees Scout chases squirrels up are the pines drawn on the hill', () => {
  assert.equal(woodlandTrees, hillPines);
  assert.ok(hillPines.filter(tree => tree.chase).length >= 5);
});


import { parts, townTrees, townBuildings, townThings, occluderIds } from '../proof/town.js';
import { scenes, isWalkable } from '../scenes.js';
import { campusScale } from '../campus-life.js';
import { scoutMoment, elkMoment } from '../scout.js';
import { bearMoment, bearVisit } from '../river-life.js';

const overlap = ([ax, ay, aw, ah], [bx, by, bw, bh]) => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
const boxOf = p => [p.x, p.y, p.w, p.h];
function paintedParts() { paintTown(recorder()); return [...parts]; }

test('every window, door, sign and awning stays inside its own building', () => {
  const drawnParts = paintedParts();
  assert.ok(drawnParts.length > 80);
  for (const p of drawnParts) {
    const [x, y, w, h] = townBuildings.find(b => b.id === p.owner).box;
    assert.ok(p.x >= x && p.y >= y && p.x + p.w <= x + w && p.y + p.h <= y + h, `${p.owner} ${p.kind} at ${p.x},${p.y} ${p.w}x${p.h} sticks out of ${x},${y} ${w}x${h}`);
  }
});

test('nothing on a facade overlaps anything else, and nothing stands in a doorway', () => {
  const drawnParts = paintedParts();
  const wall = new Set(['window', 'door', 'sign', 'awning', 'lamp']), ground = new Set(['planter', 'furniture']);
  for (const [i, a] of drawnParts.entries()) for (const b of drawnParts.slice(i + 1)) {
    if (a.owner !== b.owner || !overlap(boxOf(a), boxOf(b))) continue;
    const bothWall = wall.has(a.kind) && wall.has(b.kind), bothGround = ground.has(a.kind) && ground.has(b.kind);
    const blocksDoor = (a.kind === 'door' && ground.has(b.kind)) || (b.kind === 'door' && ground.has(a.kind));
    assert.ok(!bothWall && !bothGround && !blocksDoor, `${a.owner}: ${a.kind} at ${a.x},${a.y} overlaps ${b.kind} at ${b.x},${b.y}`);
  }
});

// Every spot anyone can be: people anywhere they can walk, at their size up the street, Scout on
// every trip, the squirrel on the ground, the elk where they sort, the bear on its visit.
function reachable() {
  const spots = [];
  for (let y = 244; y < 1000; y += 4) for (let x = 0; x < 1536; x += 4) if (isWalkable(scenes.town, x, y)) {
    const h = 52 * campusScale(x, y), w = 30 * campusScale(x, y);
    spots.push({ who: 'person', y, box: [x - w / 2, y - h, w, h] });
  }
  for (let t = 0; t < 90000 / 1.55 * 6; t += 150) {
    const s = scoutMoment(t);
    if (!s.indoors) spots.push({ who: 'Scout', y: s.y, box: [s.x - 17, s.y - 30, 34, 30] });
    if (s.squirrel && !s.squirrel.climbing) spots.push({ who: 'squirrel', y: s.squirrel.y, box: [s.squirrel.x - 8, s.squirrel.y - 10, 16, 10] });
    const e = elkMoment(t);
    for (const [x, y] of [[1238, 376], [1308, 362]]) spots.push({ who: 'elk', y, box: [x - e.offset - 26, y - 46, 52, 46], grazing: !e.offset });
  }
  for (let t = bearVisit.start; t < bearVisit.start + bearVisit.length; t += 250) { const b = bearMoment(t), bh = b.pose === 'walk' ? 34 : b.pose === 'wade' ? 57 : 41; spots.push({ who: 'bear', y: b.y, box: [b.x - 32, b.y - bh, 64, bh], drawnFirst: true }); }
  return spots;
}
const backdrop = () => [
  ...townTrees.filter(t => !t.prop).map(t => ({ id: t.id, base: t.base, box: t.box })),
  ...townBuildings.filter(b => !occluderIds.includes(b.id)).map(b => ({ id: b.id, base: b.base, box: b.box })),
  ...townThings.filter(t => !t.prop).map(t => ({ id: t.id, base: t.base, box: t.box })),
];

test('nothing painted once into the town can stand in front of anyone, so they are never drawn over it', () => {
  const spots = reachable(), items = backdrop();
  for (const item of items) for (const s of spots) if (s.y < item.base && overlap(s.box, item.box)) {
    assert.fail(`${item.id} (foot ${item.base}) should cover the ${s.who} at ${Math.round(s.box[0])},${Math.round(s.y)} but is painted under them`);
  }
});

test('props never draw over something standing in front of them', () => {
  const props = [...townTrees.filter(t => t.prop), ...townThings.filter(t => t.prop)];
  for (const p of props) for (const item of backdrop()) if (item.base > p.base && overlap(p.box, item.box)) {
    assert.fail(`${p.id} (foot ${p.base}) would be drawn over ${item.id} (foot ${item.base}) standing in front of it`);
  }
  // the bear and the river folk are drawn before the props, so no prop may reach over them
  for (const s of reachable().filter(s => s.drawnFirst)) for (const p of props) if (p.base < s.y && overlap(p.box, s.box)) assert.fail(`${p.id} would be drawn over the ${s.who}`);
});

test('the elk graze in a clearing, with no pine standing in front of them', () => {
  const pines = townTrees.filter(t => t.area === 'hill');
  for (const [x, y] of [[1238, 376], [1308, 362]]) for (const p of pines) assert.ok(!(p.base > y && overlap([x - 26, y - 46, 52, 46], p.box)), `pine at ${p.x} in front of the elk at ${x}`);
});

test('trees never stand inside a building or on top of each other wrongly', () => {
  for (const tree of townTrees) for (const b of townBuildings) {
    const [x, y, w, h] = b.box, inside = tree.x > x + 4 && tree.x < x + w - 4 && tree.base > y + 4 && tree.base < y + h;
    // a tree whose foot is inside a building's outline must be behind it, so the building covers its trunk
    if (inside) assert.ok(tree.base < b.base, `${tree.id} grows out of ${b.id}`);
  }
});

test('the cabin windows sit inside the slope of the A frame', () => {
  // the triangle window up in the gable has its own sloped shape, the rest are boxes
  const drawnParts = paintedParts().filter(p => p.owner === 'cabin' && p.y > 180);
  // the wooden wall between the roof edges at any height
  const inside = (x, y) => Math.abs(x - 1413) <= (y - 105) * 107 / 2 / 138;
  for (const p of drawnParts) for (const [x, y] of [[p.x, p.y], [p.x + p.w, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h]]) assert.ok(inside(x, y), `cabin ${p.kind} corner ${x},${y}`);
});

test('no tree standing in front of a building covers its walls', () => {
  for (const tree of townTrees) for (const b of townBuildings) {
    if (tree.base <= b.base || !overlap(tree.box, b.box)) continue;
    const [x, y, w, h] = b.box, [tx, ty, tw, th] = tree.box;
    const dx = Math.min(x + w, tx + tw) - Math.max(x, tx), dy = Math.min(y + h, ty + th) - Math.max(y, ty);
    // the houses up the street sit back from the sidewalk trees, and the lawn trees stand out in front of Main Hall
    // the cabin is a triangle, so its box is mostly sky: a pine beside it is checked pixel by pixel
    // against the A frame itself
    let besideCabin = false;
    if (b.id === 'cabin') {
      const ctx = recorder(); drawTree(ctx, tree);
      besideCabin = ![...ctx.pixels.keys()].some(k => { const [px, py] = k.split(',').map(Number); return py > 95 && py < 247 && Math.abs(px - 1413) < (py - 95) * 123 / 2 / 152; });
    }
    // and the stadium rises behind the campus trees along its concourse
    const allowed = b.id.startsWith('house') || (['main-hall', 'stadium'].includes(b.id) && tree.area === 'campus') || besideCabin;
    assert.ok(dx <= 3 || dy <= 3 || allowed, `${tree.id} at ${tree.x} covers ${b.id} by ${dx}x${dy}`);
  }
});

test('University Avenue is symmetric: lamps, trees and houses come in mirrored pairs, none in the road', async () => {
  const { avenue, avenueScale, lotY, townThings: things, townTrees: trees, townBuildings: buildings } = await import('../proof/town.js');
  const mirror = x => 2 * avenue.vx - x;
  const roadEdge = y => avenue.road * avenueScale(y), walkEdge = y => avenue.walk * avenueScale(y);
  // the lamps stand at the curbs in pairs, the same height, mirror images across the street
  const lamps = things.filter(t => t.id.startsWith('street-lamp'));
  assert.ok(lamps.length >= 10 && lamps.length % 2 === 0);
  for (const l of lamps.filter(l => l.id.endsWith('l'))) {
    const r = lamps.find(o => o.id === l.id.slice(0, -1) + 'r');
    assert.equal(r.base, l.base); assert.equal(r.box[3], l.box[3]);
    assert.ok(Math.abs(mirror(l.box[0] + 8) - (r.box[0] + 8)) <= 1, `${l.id} pair is lopsided`);
    const off = Math.abs(l.box[0] + 8 - avenue.vx);
    assert.ok(off > roadEdge(l.base) && off < walkEdge(l.base), 'at the curb, not in the road');
  }
  // the street trees are in pairs in the sidewalk, trunks never in the road
  const street = trees.filter(t => t.area === 'street');
  assert.ok(street.length >= 8);
  for (const t of street) {
    const twin = street.find(o => o !== t && o.base === t.base);
    assert.ok(twin && Math.abs(mirror(t.x) - twin.x) <= 1 && twin.h === t.h);
    const off = Math.abs(t.x - avenue.vx);
    assert.ok(off > roadEdge(t.base) + 2 && off < walkEdge(t.base), `tree at ${t.x} is in the road`);
  }
  // the houses line both sides, one on each lot, mirror images, behind the sidewalk
  const houses = buildings.filter(b => /^house-[lr]\d/.test(b.id));
  assert.equal(houses.length, 10);
  for (const h of houses.filter(h => h.id.startsWith('house-l'))) {
    const r = houses.find(o => o.id === 'house-r' + h.id.slice(7));
    assert.equal(r.base, h.base);
    assert.ok(Math.abs(mirror(h.box[0] + h.box[2]) - r.box[0]) <= 2, `${h.id} and its partner sit differently`);
    assert.ok(avenue.vx - (h.box[0] + h.box[2]) > walkEdge(h.base) - 2, `${h.id} is on the sidewalk`);
  }
  // evenly spaced up the street by real distance
  const feet = [...new Set(houses.map(h => h.base))].sort((a, b) => b - a);
  feet.forEach((y, i) => assert.ok(Math.abs(y - Math.round(lotY(i + 1.3))) <= 1));
});
