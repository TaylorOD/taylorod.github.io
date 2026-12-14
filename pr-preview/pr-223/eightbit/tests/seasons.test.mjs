import test from 'node:test';
import assert from 'node:assert/strict';
import { seasons, seasonStarts, seasonOf, seasonOn, seasonFor, season, seasonAir, airLight, seasonLight } from '../seasons.js';
import { snow, fallLeaves, seasonTones, seasonColors, seasonTree, seasonDressing, dressTownFor } from '../proof/seasons-art.js';
import { t, paintTown, dressTown, dressed, townProps, townTrees, townBuildings, townThings, townOccluders, carouselFront, drawTree } from '../proof/town.js';
import { daylight, dayLength } from '../daylight.js';

// A canvas stand in that keeps every fill, and notes anything that would blur the grid.
function recorder() {
  const pixels = new Map(), problems = [], stack = [];
  let at = { x: 0, y: 0 };
  return {
    pixels, problems, fillStyle: '#000', _alpha: 1,
    get globalAlpha() { return this._alpha; }, set globalAlpha(v) { this._alpha = v; if (v !== 1) problems.push('alpha'); },
    save() { stack.push({ ...at }); }, restore() { at = stack.pop(); },
    translate(x, y) { at.x += x; at.y += y; }, scale() { problems.push('scale'); },
    fillRect(x, y, w, h) {
      if (![x, y, w, h].every(Number.isInteger)) problems.push(`fraction ${x},${y},${w},${h}`);
      if (!/^#[0-9a-f]{6}$/i.test(this.fillStyle)) problems.push(`color ${this.fillStyle}`);
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) pixels.set(`${at.x + x + xx},${at.y + y + yy}`, this.fillStyle);
    },
    fill() { problems.push('path fill'); }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {}, rect() {},
  };
}
// The whole town in a season the way the game draws it: the backdrop, the carousel, then every prop.
const kept = new Map();
function townIn(name) {
  if (!kept.has(name)) {
    const ctx = recorder();
    dressTownFor(name);
    paintTown(ctx); dressed(ctx, 'carousel', c => carouselFront(c, 0));
    for (const prop of townProps) prop.draw(ctx);
    dressTownFor('spring');
    kept.set(name, ctx);
  }
  return kept.get(name);
}
// one thing drawn alone in a season
function alone(name, draw) { const ctx = recorder(); dressTownFor(name); draw(ctx); dressTownFor('spring'); return ctx; }
const colorsOf = ctx => new Set(ctx.pixels.values());
const leafy = townTrees.filter(tree => tree.shape !== 'pine');

test('the seasons turn on their dates, and winter runs over the new year', () => {
  assert.deepEqual(seasons, ['spring', 'summer', 'fall', 'winter']);
  for (const name of seasons) {
    const [month, day] = seasonStarts[name], before = seasons[(seasons.indexOf(name) + 3) % 4];
    assert.equal(seasonOf(month, day), name);
    assert.equal(seasonOf(month, day - 1), before, `the day before ${name}`);
  }
  assert.equal(seasonOf(1, 1), 'winter'); assert.equal(seasonOf(12, 31), 'winter'); assert.equal(seasonOf(3, 14), 'winter');
  assert.equal(seasonOf(5, 1), 'spring'); assert.equal(seasonOf(7, 4), 'summer'); assert.equal(seasonOf(10, 31), 'fall');
});

test('the town turns at midnight in Missoula, wherever the visitor is', () => {
  // mountain standard time is seven hours behind, daylight time six
  assert.equal(seasonOn(new Date('2026-11-15T06:59:00Z')), 'fall');
  assert.equal(seasonOn(new Date('2026-11-15T07:00:00Z')), 'winter');
  assert.equal(seasonOn(new Date('2026-03-15T05:59:00Z')), 'winter');
  assert.equal(seasonOn(new Date('2026-03-15T06:00:00Z')), 'spring');
  assert.equal(seasonOn(new Date('2026-06-21T06:00:00Z')), 'summer');
  assert.equal(seasonOn(new Date('2026-09-15T05:59:00Z')), 'summer');
  assert.equal(seasonOn(new Date('2026-09-15T06:00:00Z')), 'fall');
});

test('the address can ask for a season, and anything else gets the calendar', () => {
  const july = new Date('2026-07-10T18:00:00Z');
  for (const name of seasons) assert.equal(seasonFor(`?season=${name}`, july), name);
  assert.equal(seasonFor('?week=3&season=winter', july), 'winter');
  assert.equal(seasonFor('', july), 'summer'); assert.equal(seasonFor('?season=monsoon', july), 'summer'); assert.equal(seasonFor('?season=', july), 'summer');
  // away from a page it's always spring, so nothing drawn in a test changes with the date
  assert.equal(season, 'spring');
});

test('spring is the town exactly as painted, and a season comes off again cleanly', () => {
  const plain = recorder(); paintTown(plain); carouselFront(plain, 0); for (const prop of townProps) prop.draw(plain);
  assert.deepEqual(seasonDressing('spring'), {});
  townIn('winter');
  kept.delete('spring');
  const spring = townIn('spring');
  assert.equal(spring.pixels.size, plain.pixels.size);
  for (const [where, color] of plain.pixels) if (spring.pixels.get(where) !== color) assert.fail(`${where} is ${spring.pixels.get(where)}, painted ${color}`);
  // dressTown with nothing takes everything off too
  dressTownFor('fall'); dressTown();
  const tree = recorder(), same = recorder(); drawTree(tree, leafy[0]); dressTownFor('spring'); drawTree(same, leafy[0]);
  assert.deepEqual([...tree.pixels], [...same.pixels]);
});

for (const name of ['summer', 'fall', 'winter']) test(`${name} is drawn on whole pixels in flat, solid colors, with nothing left bare`, () => {
  const ctx = townIn(name);
  assert.deepEqual([...new Set(ctx.problems)], []);
  for (let y = 300; y < 1024; y += 7) for (let x = 0; x < 1536; x += 7) assert.ok(ctx.pixels.has(`${x},${y}`), `${x},${y}`);
  // and it's a different town from spring's
  const spring = townIn('spring'); let changed = 0;
  for (const [where, color] of ctx.pixels) if (spring.pixels.get(where) !== color) changed++;
  assert.ok(changed > 100000, `${changed} pixels changed`);
});

test('a season swaps whole materials, and no color it swaps belongs to anything else', () => {
  const owners = new Map();
  for (const [material, tones] of Object.entries(t)) for (const tone of [].concat(tones)) owners.set(tone, [...(owners.get(tone) || []), material]);
  for (const [name, materials] of Object.entries(seasonTones)) {
    const swaps = seasonColors(name);
    for (const [material, tones] of Object.entries(materials)) {
      assert.equal(tones.length, t[material].length, `${name} ${material}`);
      t[material].forEach((tone, i) => { assert.deepEqual(owners.get(tone), [material], `${tone} in ${name}`); assert.equal(swaps.get(tone), tones[i]); });
    }
    for (const [from, to] of swaps) { assert.match(from, /^#[0-9a-f]{6}$/); assert.match(to, /^#[0-9a-f]{6}$/); }
  }
  assert.equal(seasonColors('spring').size, 0);
});

test('summer hazes the far hills and cures the grass, and takes the snow off the peaks', () => {
  const colors = colorsOf(townIn('summer'));
  for (const material of ['far', 'ridge', 'snow', 'sentinel', 'meadow']) for (const tone of t[material]) assert.ok(!colors.has(tone), `${material} ${tone}`);
  for (const material of ['far', 'ridge', 'sentinel', 'meadow']) assert.ok(seasonTones.summer[material].some(tone => colors.has(tone)), material);
});

test('in fall every leaf tree has turned, and some of the far conifers are larch', () => {
  const green = new Set(t.leaf.slice(0, 3)), turned = new Set(Object.values(fallLeaves).flatMap(tones => tones.slice(0, 3)));
  const used = new Set();
  for (const tree of leafy) {
    const colors = colorsOf(alone('fall', ctx => drawTree(ctx, tree)));
    for (const color of colors) { assert.ok(!green.has(color), `${tree.id} is still green`); if (turned.has(color)) used.add(color); }
    assert.ok([...colors].some(color => turned.has(color)), tree.id);
  }
  // more than one fall color between them
  for (const kind of ['gold', 'amber', 'red']) assert.ok(fallLeaves[kind].some(tone => used.has(tone)), kind);
  const forest = townTrees.filter(tree => tree.area === 'forest'), larch = forest.filter(tree => seasonTree(recorder(), tree, 'fall'));
  assert.ok(larch.length > forest.length * .08 && larch.length < forest.length * .45, `${larch.length} larch of ${forest.length}`);
  // pines anywhere else stay as they are
  for (const tree of townTrees.filter(tree => tree.shape === 'pine' && tree.area !== 'forest')) assert.equal(seasonTree(recorder(), tree, 'fall'), false, tree.id);
});

test('in winter the leaf trees are bare inside their own crowns and the pines carry snow', () => {
  const leaves = new Set(t.leaf);
  for (const tree of leafy) {
    const ctx = alone('winter', c => drawTree(c, tree));
    assert.deepEqual([...new Set(ctx.problems)], [], tree.id);
    for (const color of colorsOf(ctx)) assert.ok(!leaves.has(color), `${tree.id} has leaves`);
    const [x, y, w, h] = tree.box;
    for (const where of ctx.pixels.keys()) { const [px, py] = where.split(',').map(Number); assert.ok(px >= x && px < x + w && py >= y && py < y + h, `${tree.id} reaches ${where}`); }
  }
  for (const tree of townTrees.filter(tree => tree.shape === 'pine' && !tree.tones)) assert.ok(colorsOf(alone('winter', c => drawTree(c, tree))).has(snow[0]), tree.id);
});

test('in winter snow lies along the top of every building and everything else that stands up', () => {
  const standing = [...townBuildings, ...townThings];
  for (const item of standing) {
    const ctx = alone('winter', c => item.draw(c)), tops = new Map();
    assert.deepEqual([...new Set(ctx.problems)], [], item.id);
    for (const [where, color] of ctx.pixels) { const [x, y] = where.split(',').map(Number); if (!(tops.get(x)?.y <= y)) tops.set(x, { y, color }); }
    for (const [x, top] of tops) assert.equal(top.color, snow[0], `${item.id} at ${x}`);
    // and it stays inside the thing's own outline, so nothing grows taller under snow
    const bare = alone('spring', c => item.draw(c)), edges = one => { const at = [...one.pixels.keys()].map(where => where.split(',').map(Number)), xs = at.map(p => p[0]), ys = at.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    assert.deepEqual(edges(ctx), edges(bare), item.id);
  }
  // the carousel, which the town view draws itself each frame
  const carousel = alone('winter', c => dressed(c, 'carousel', g => carouselFront(g, 0)));
  assert.ok(colorsOf(carousel).has(snow[0]));
  // drawn again the snow is the same, so a prop doesn't flicker
  const [bench] = townProps.filter(prop => prop.kind === 'bench');
  dressTownFor('winter');
  const first = recorder(), second = recorder(); bench.draw(first); bench.draw(second);
  dressTownFor('spring');
  assert.deepEqual([...first.pixels], [...second.pixels]);
});

test('the buildings people walk behind are made again when the season changes', () => {
  // there's no page here to make them on, so this checks the season is asked for before they're kept
  assert.deepEqual(townOccluders(), []);
  assert.equal(typeof seasonDressing('winter').stand, 'function');
  assert.equal(seasonDressing('fall').stand, undefined); assert.equal(seasonDressing('summer').stand, undefined);
});

test('the air leans the daytime sky toward the season and leaves the night dark', () => {
  const rgb = color => color.match(/\d+/g).map(Number), noon = daylight(dayLength * .8), night = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9].map(k => daylight(dayLength * k)).sort((a, b) => b.night - a.night)[0];
  assert.equal(seasonLight(noon, 'spring'), noon); assert.equal(seasonLight(noon, 'fall'), noon); assert.equal(airLight(noon, undefined), noon);
  for (const name of ['summer', 'winter']) {
    const air = seasonAir[name], day = seasonLight(noon, name);
    assert.equal(day.label, noon.label); assert.equal(day.colors.length, noon.colors.length);
    day.colors.forEach((color, i) => rgb(color).forEach((value, k) => {
      const from = rgb(noon.colors[i])[k];
      assert.ok(Math.abs(value - air.tint[k]) <= Math.abs(from - air.tint[k]), `${name} ${color}`);
      assert.ok(Number.isInteger(value) && value >= 0 && value <= 255);
    }));
    assert.notDeepEqual(day.colors, noon.colors);
    const dark = seasonLight(night, name);
    assert.ok(night.night >= .48, 'the darkest hour is fully night');
    assert.deepEqual(dark.colors.map(rgb), night.colors.map(rgb));
    assert.equal(dark.stars, night.stars * air.stars);
  }
  assert.ok(seasonAir.summer.stars < 1, 'smoke hides some of the stars');
});
