import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heldEvening, carouselHours, carouselOpen, bedtimes, asleep, windDown, homeLit, floorLit, neighborLit, doorOf, rooms, townLights, hush } from '../night.js';
import { nightTones, townWindows, townGlows, glowShape, nightNow, nightGround, nightStage, nightFront, nightOver, lampsOnWater, nightStars, nightSky, shutCarousel } from '../proof/night-art.js';
import { t, paintTown, parts, townBuildings, townThings, carouselFront } from '../proof/town.js';
import { riverTop } from '../proof/river-shape.js';
import { clock, timeAt } from '../clock.js';
import { daylight } from '../daylight.js';
import { townWeek, homeSpell } from '../week.js';
import { doors } from '../wilma-tonight.js';
import { carouselStory, carouselShut } from '../places.js';
import { Sound } from '../sound.js';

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
    drawImage() { problems.push('drawImage'); },
  };
}
const colorsOf = ctx => new Set(ctx.pixels.values());

// The town painted once, so every building has said where its windows are.
paintTown(recorder());
const windows = townWindows();
// every quarter of an hour of a week, a few minutes off the stroke so no test sits on a boundary
const week = [];
for (let day = 0; day < 7; day++) for (let q = 0; q < 96; q++) week.push({ day, hour: q / 4 + .1, time: timeAt(day, q / 4 + .1) });
const lightsAt = new Map();
const lights = time => { if (!lightsAt.has(time)) lightsAt.set(time, townLights(time, windows)); return lightsAt.get(time); };
const where = (owner, ground) => windows.map((w, i) => [w, i]).filter(([w]) => w.owner === owner && (ground === undefined || w.ground === ground)).map(([, i]) => i);
const inside = (time, id) => townWeek(time).find(m => m.id === id);

test('the carousel runs from nine in the morning until half past ten at night, every day', () => {
  assert.deepEqual(carouselHours, { open: 9, shut: 22.5 });
  for (let day = 0; day < 7; day++) {
    for (const hour of [9.1, 12, 17.5, 21, 22.4]) assert.equal(carouselOpen(timeAt(day, hour)), true, `day ${day} at ${hour}`);
    for (const hour of [22.6, 23.5, 0, 3, 6, 8.9]) assert.equal(carouselOpen(timeAt(day, hour)), false, `day ${day} at ${hour}`);
  }
  for (const { time } of week) assert.equal(lights(time).carousel, carouselOpen(time));
});

test('the carousel is open at the sunset that less motion holds the town at', () => {
  assert.deepEqual(daylight(123456, true), daylight(heldEvening, false));
  assert.equal(carouselOpen(heldEvening), true);
  assert.ok(daylight(heldEvening).lights > 0, 'and the lights are coming on');
});

test('every window in town is counted once, however often its building is drawn', () => {
  assert.ok(windows.length > 100);
  const owners = new Set(townBuildings.map(b => b.id)), seen = new Set();
  for (const w of windows) {
    assert.ok(owners.has(w.owner), w.owner);
    assert.ok(w.kind === 'window' || w.kind === 'door');
    const key = `${w.owner}|${w.ground}|${w.n}`;
    assert.ok(!seen.has(key), `${key} twice`); seen.add(key);
  }
  // the model sheets draw buildings alone, and each one says where its windows are all over again
  const before = parts.length;
  for (const b of townBuildings) b.draw(recorder());
  assert.ok(parts.length > before, 'the buildings recorded their windows again');
  assert.deepEqual(townWindows(), windows);
});

test('each window has a light of its own, and the same moment always lights the same ones', () => {
  for (const { time } of week.filter((_, i) => i % 7 === 0)) {
    const now = townLights(time, windows);
    assert.equal(now.lit.length, windows.length);
    assert.ok(now.lit.every(v => v === true || v === false));
    assert.deepEqual(now, townLights(time, windows));
  }
  assert.deepEqual(townLights(timeAt(2, 21), []).lit, []);
});

test('the whole town is dark at half past four, and most of it is lit at nine', () => {
  for (let day = 0; day < 7; day++) {
    const small = lights(timeAt(day, 4.5)), nine = lights(timeAt(day, 21.1));
    assert.equal(small.lit.filter(Boolean).length, 0, `day ${day} at half past four`);
    assert.equal(small.marquee || small.arcade || small.carousel, false);
    assert.ok(nine.lit.filter(Boolean).length > windows.length / 2, `day ${day} at nine`);
  }
});

test("the cabin is lit while Leah is home and up, and for a little while when she gets in late", () => {
  const cabin = where('cabin');
  assert.equal(cabin.length, 4);
  let lit = 0, late = 0;
  for (const { time, hour } of week) {
    const on = cabin.map(i => lights(time).lit[i]);
    assert.ok(on.every(v => v === on[0]), 'the cabin is lit or dark as one');
    const leah = inside(time, 'leah'), home = leah.inside && leah.place === 'cabin';
    assert.equal(on[0], homeLit('leah', time));
    if (!on[0]) continue;
    lit++;
    assert.ok(home, `lit with Leah out at ${hour} on day ${clock(time).day}`);
    if (asleep('leah', hour)) { late++; assert.ok(homeSpell('leah', 'cabin', time).since < windDown, 'she has only just come in'); }
  }
  assert.ok(lit > 50, 'the cabin is lit a good part of the week');
  assert.ok(late > 0, 'and at least once after a late night');
  assert.equal(homeLit('leah', timeAt(2, 1)), false, 'dark at one on Wednesday morning, with Leah asleep in it');
});

test('a shop is lit while someone is in it for work or a visit, and dark when it is empty', () => {
  const business = new Set(['work', 'shop', 'coffee', 'class', 'games', 'show']);
  for (const owner of ['runners-edge', 'basal', 'shakespeare', 'sbg', 'arcade', 'wilma']) {
    const place = doorOf[owner], ground = where(owner, true);
    assert.ok(ground.length >= 3, owner);
    let lit = 0, dark = 0;
    for (const { time } of week) {
      const on = ground.map(i => lights(time).lit[i]);
      assert.ok(on.every(v => v === on[0]), `${owner}'s ground floor is lit or dark as one`);
      assert.equal(on[0], floorLit(place, time));
      if (on[0]) { lit++; assert.ok(townWeek(time).some(m => m.inside && m.place === place && business.has(m.act)), `${owner} lit with nobody in`); }
      else dark++;
    }
    assert.ok(lit > 0, `${owner} is open sometime`);
    assert.ok(dark > 0, `${owner} shuts sometime`);
  }
  for (const { time } of week) assert.equal(lights(time).arcade, floorLit('arcade', time));
});

test('the people who live over a shop go up when it shuts, and to bed at their own hours', () => {
  const over = where('basal', false);
  assert.equal(over.length, 3);
  let up = 0;
  for (const { time } of week) {
    const on = over.map(i => lights(time).lit[i]);
    assert.ok(on.every(v => v === on[0]));
    assert.equal(on[0], homeLit('salad', time) || homeLit('julie', time));
    if (on[0]) { up++; assert.ok(['salad', 'julie'].some(id => inside(time, id).place === 'basal' && inside(time, id).inside)); }
  }
  assert.ok(up > 20);
  for (const id of Object.keys(bedtimes)) {
    const [bed, rise] = bedtimes[id];
    assert.equal(asleep(id, (bed + .25) % 24), true, `${id} just after bedtime`);
    assert.equal(asleep(id, rise - .25), true, `${id} just before getting up`);
    assert.equal(asleep(id, rise + .25), false, `${id} just up`);
    assert.equal(asleep(id, 19), false, `${id} at seven in the evening`);
  }
});

test("in the Wilma, Wren's, Raven's, Shirley's and Walt's windows follow them, and Walt's is dark until he gets in late at night", () => {
  const upstairs = where('wilma', false), whose = n => rooms.wilma(n);
  assert.deepEqual([3, 5, 19, 21].map(whose), [['wren'], ['raven'], ['walt'], ['shirley']]);
  assert.ok(upstairs.length > 21);
  const count = { wren: 0, raven: 0, walt: 0, shirley: 0 };
  for (const { time } of week) {
    for (const n of [3, 5, 19, 21]) {
      const [id] = whose(n), on = lights(time).lit[upstairs.find(i => windows[i].n === n)];
      if (!on) continue;
      count[id]++;
      const m = inside(time, id);
      assert.ok(m.inside && m.place === 'wilma', `${id}'s window lit with ${id} out`);
    }
  }
  for (const id of ['wren', 'raven', 'shirley']) assert.ok(count[id] > 10, `${id}'s window is lit sometime`);
  // Walt is out on his bench all evening, so his window is dark until he walks in after midnight
  assert.ok(count.walt > 0, "Walt's window lights when he gets home");
  for (const { time, hour } of week) if (hour >= 7 && hour < 24) assert.ok(!lights(time).lit[upstairs.find(i => windows[i].n === 19)], `Walt's window is lit at ${hour}`);
});

test('the marquee burns from doors until midnight and at no other hour', () => {
  for (const { time, hour } of week) assert.equal(lights(time).marquee, hour >= doors, `at ${hour}`);
  assert.equal(doors, 20);
});

test("the neighbors nobody's met keep their own hours: most lit at nine, a few at three, none at five", () => {
  const strangers = windows.map((w, i) => [w, i]).filter(([w]) => w.owner.startsWith('house-') || w.owner === 'avenue-corner' || w.owner === 'main-hall').map(([, i]) => i);
  assert.ok(strangers.length > 60);
  const share = (day, hour) => strangers.filter(i => lights(timeAt(day, hour)).lit[i]).length / strangers.length;
  for (let day = 0; day < 7; day++) {
    assert.ok(share(day, 21.1) > .55, `day ${day} at nine: ${share(day, 21.1)}`);
    assert.ok(share(day, 3.1) < .1, `day ${day} at three: ${share(day, 3.1)}`);
    assert.equal(share(day, 5), 0, `day ${day} at five`);
    assert.equal(share(day, 12), 0, `day ${day} at noon`);
    assert.ok(share(day, 7.1) > .05 && share(day, 7.1) < .4, `day ${day} at seven in the morning: ${share(day, 7.1)}`);
  }
  // the same window on the same night is the same, and the nights differ a little
  const nights = [0, 1, 2, 3, 4, 5, 6].map(day => strangers.map(i => lights(timeAt(day, 22.6)).lit[i]).join(''));
  assert.ok(new Set(nights).size > 3, 'not every night alike');
  assert.equal(neighborLit('house-l1', 2, timeAt(3, 21.1)), neighborLit('house-l1', 2, timeAt(3, 21.1)));
  // half past midnight belongs to the evening before: nobody who was out all evening comes on then
  for (let day = 1; day < 7; day++) for (const i of strangers) {
    const w = windows[i], n = w.ground ? `door${w.n}` : w.n;
    if (neighborLit(w.owner, n, timeAt(day, .6))) assert.ok(neighborLit(w.owner, n, timeAt(day - 1, 21.6)) || neighborLit(w.owner, n, timeAt(day - 1, 20.1)), `${w.owner} ${n} lit after midnight but not that evening`);
  }
});

test('the music is quieter through the night and back by morning', () => {
  for (const hour of [7.1, 9, 12, 17, 21.9]) assert.equal(hush(timeAt(2, hour)), 1, `at ${hour}`);
  for (const hour of [23.6, 0, 2, 4, 5.4]) assert.equal(hush(timeAt(2, hour)), .45, `at ${hour}`);
  let last = 1;
  for (let hour = 22; hour <= 23.5; hour += .125) { const now = hush(timeAt(2, hour)); assert.ok(now <= last + 1e-9 && now >= .45 - 1e-9, `falling at ${hour}`); last = now; }
  last = .45;
  for (let hour = 5.5; hour <= 7; hour += .125) { const now = hush(timeAt(2, hour)); assert.ok(now >= last - 1e-9 && now <= 1 + 1e-9, `rising at ${hour}`); last = now; }
  for (const { time } of week) { const now = hush(time); assert.ok(now >= .45 - 1e-9 && now <= 1); }
});

test('the hush turns the music down and leaves the tune alone', () => {
  const sound = quiet => {
    const value = Object.create(Sound.prototype);
    value.context = { state: 'running', currentTime: 1 }; value.enabled = true;
    value.notes = []; value.note = (...args) => value.notes.push(args);
    if (quiet !== undefined) value.hush = quiet;
    value.playMusic();
    return value.notes;
  };
  const plain = sound(), full = sound(1), low = sound(.45);
  assert.ok(plain.length > 0);
  assert.deepEqual(full, plain);
  assert.equal(low.length, plain.length);
  low.forEach((note, i) => {
    assert.equal(note[0], plain[i][0]); assert.equal(note[1], plain[i][1]);
    assert.ok(Math.abs(note[2] - plain[i][2] * .45) < 1e-12);
    assert.deepEqual(note.slice(3), plain[i].slice(3));
  });
});

test('a shut carousel offers no ride, and the game asks the clock before giving one', () => {
  assert.match(carouselStory, /data-ui="ride"/);
  assert.doesNotMatch(carouselShut, /data-ui="ride"/);
  assert.match(carouselShut, /9 in the morning until half past 10 at night/);
  const source = readFileSync(new URL('../portfolio.js', import.meta.url), 'utf8');
  assert.match(source, /if \(action === 'ride' && !carouselRuns\(\)\) action = 'carousel';/);
  assert.match(source, /carouselRuns = \(\) => carouselOpen\(world\.reduced\.matches \? heldEvening : world\.lifeTime\)/);
  assert.match(source, /world\.reduced\.matches \? 1 : hush\(time\)/);
});

test('every glow is flat shapes on whole pixels, and every lamp in town has one', () => {
  const all = { lit: windows.map(() => true), marquee: true, arcade: true, carousel: true };
  const none = { lit: windows.map(() => false), marquee: false, arcade: false, carousel: false };
  const lit = townGlows(all, windows), dark = townGlows(none, windows);
  for (const glow of lit) {
    for (const [key, value] of Object.entries(glow)) if (typeof value === 'number' && key !== 'cut') assert.ok(Number.isInteger(value), `${glow.kind} ${key} ${value}`);
    assert.ok(glow.cut > 0 && glow.cut <= 1);
    const ctx = recorder(); glowShape(ctx, glow, '#ffc070');
    assert.deepEqual(ctx.problems, [], glow.kind);
    assert.equal(ctx.pixels.size > 0, glow.kind !== 'window', glow.kind);
  }
  // each lamp post: its lantern cut clean out of the dark, and light on the ground at its foot
  const posts = townThings.filter(item => item.kind === 'lamp');
  assert.ok(posts.length >= 10);
  for (const post of posts) {
    const x = post.box[0] + 8;
    assert.ok(dark.some(g => g.kind === 'box' && g.cut === 1 && g.x <= x && g.x + g.w > x && g.y >= post.box[1] && g.y < post.box[1] + 12), `${post.id}'s lantern`);
    assert.ok(dark.some(g => g.kind === 'disc' && g.cx === x && g.cy === post.base + 1), `${post.id}'s pool`);
  }
  // one for each lit window and none for a dark one
  assert.equal(lit.filter(g => g.kind === 'window').length, windows.length);
  assert.equal(dark.filter(g => g.kind === 'window').length, 0);
  assert.equal(dark.filter(g => g.kind === 'spill').length, 0);
  assert.ok(lit.length > dark.length + windows.length, 'the signs and the carousel glow too');
  // lit fronts side by side share one pool of light on the sidewalk
  const spills = lit.filter(g => g.kind === 'spill' && g.depth === 40).sort((a, b) => a.x - b.x);
  assert.ok(spills.length >= 2);
  for (let i = 1; i < spills.length; i++) assert.ok(spills[i].x - (spills[i - 1].x + spills[i - 1].w) > 48, 'two pools with a sliver of dark between them');
  // the carousel's glow goes out with its bulbs
  const shut = townGlows({ ...all, carousel: false }, windows);
  assert.equal(lit.length - shut.length, 6);
});

test('the shut carousel is the same drawing with the bulbs and the cupola lamp switched off', () => {
  const open = recorder(), shut = recorder();
  carouselFront(open, 0); shutCarousel(shut);
  assert.deepEqual(shut.problems, []);
  assert.deepEqual([...shut.pixels.keys()].sort(), [...open.pixels.keys()].sort());
  const before = colorsOf(open), after = colorsOf(shut);
  for (const bulb of ['#fff0b8', '#f2b860', '#f6d38a']) { assert.ok(before.has(bulb), `${bulb} lit`); assert.ok(!after.has(bulb), `${bulb} still lit`); }
  assert.ok(after.has(nightTones.bulb) && after.has(nightTones.cupola));
  let changed = 0;
  for (const [key, color] of open.pixels) if (shut.pixels.get(key) !== color) { changed++; assert.ok(['#fff0b8', '#f2b860', '#f6d38a'].includes(color), `${color} changed`); }
  assert.ok(changed > 20);
});

test('the stars are flat pixels in four tones, keep clear of the moon, and hold still for less motion', () => {
  const still = recorder(), later = recorder();
  nightStars(still, 0, true); nightStars(later, 98765, true);
  assert.deepEqual(still.problems, []);
  assert.deepEqual([...later.pixels], [...still.pixels]);
  for (const color of colorsOf(still)) assert.ok(nightTones.stars.includes(color), color);
  assert.equal(colorsOf(still).size, 4);
  assert.ok(still.pixels.size > 200, 'a full sky');
  for (const key of still.pixels.keys()) { const y = +key.split(',')[1]; assert.ok(y >= 0 && y < 160, `a star at ${key} is over the hills`); }
  // the Big Dipper: seven stars two pixels square
  for (const [x, y] of [[978, 22], [1003, 17], [1027, 24], [1049, 36], [1054, 57], [1085, 62], [1091, 39]])
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) assert.equal(still.pixels.get(`${x + dx},${y + dy}`), nightTones.stars[0]);
  // with motion they twinkle, and now and then one falls
  const frames = new Set();
  let most = 0;
  for (let time = 0; time < 60000; time += 40) {
    const ctx = recorder(); nightStars(ctx, time);
    assert.deepEqual(ctx.problems, []);
    frames.add([...ctx.pixels.keys()].join(' ')); most = Math.max(most, ctx.pixels.size);
  }
  assert.ok(frames.size > 10, 'the sky moves');
  assert.ok(most > still.pixels.size, 'a shooting star crossed');
  // nothing is drawn over the moon
  const moon = [500, 60], round = recorder();
  nightStars(round, 0, true, moon);
  for (const key of round.pixels.keys()) { const [x, y] = key.split(',').map(Number); assert.ok(Math.abs(x - moon[0]) > 14 || Math.abs(y - moon[1]) > 14, `a star at ${key} on the moon`); }
  assert.ok(round.pixels.size <= still.pixels.size);
});

test('the stars come out only as far as the hour lets them', () => {
  const day = recorder(), night = recorder();
  nightSky(day, daylight(timeAt(2, 13)), 0, true);
  assert.equal(day.pixels.size, 0);
  const deep = daylight(timeAt(2, 1));
  assert.equal(deep.stars, 1);
  nightSky(night, deep, 0, true);
  assert.ok(night.pixels.size > 200);
  assert.deepEqual(night.problems, []);
});

test('each lamp on the river walk shows in the water under it, and the current moves it', () => {
  const a = recorder(), b = recorder();
  lampsOnWater(a, 0); lampsOnWater(b, 520);
  assert.deepEqual(a.problems, []); assert.deepEqual(b.problems, []);
  const river = townThings.filter(item => item.kind === 'lamp' && item.base === 648);
  assert.ok(river.length >= 3);
  assert.equal(a.pixels.size, river.length * 30);
  assert.notDeepEqual([...a.pixels.keys()], [...b.pixels.keys()]);
  for (const color of colorsOf(a)) assert.ok([t.glass[0], t.glass[1]].includes(color), color);
  for (const key of a.pixels.keys()) { const [x, y] = key.split(',').map(Number); assert.ok(y > riverTop(x), `${key} is on the bank`); }
});

test('the night has three tones of dark glass and the same dark blue the game has always used', () => {
  assert.equal(nightTones.glass.length, 3);
  assert.equal(new Set(nightTones.glass).size, 3);
  assert.equal(nightTones.dark, '#07162f');
  assert.match(readFileSync(new URL('../world.js', import.meta.url), 'utf8'), /#07162f/);
  for (const color of [...nightTones.glass, nightTones.dark, nightTones.lamp, ...nightTones.stars, nightTones.bulb, nightTones.cupola]) assert.match(color, /^#[0-9a-f]{6}$/);
});

test('by day, and away from a page, the town is drawn exactly as it was', () => {
  const view = recorder(), noon = nightNow(timeAt(2, 13), daylight(timeAt(2, 13)), null), late = nightNow(timeAt(2, 23), daylight(timeAt(2, 23)), null);
  for (const night of [noon, late]) {
    assert.equal(night.ready, false);
    assert.equal(night.lit.length, windows.length);
    assert.equal(nightStage(view, night), view, 'everyone is drawn straight onto the town');
    nightGround(view, night); nightOver(view, night, view);
    assert.equal(view.pixels.size, 0);
    assert.deepEqual(view.problems, []);
  }
  assert.equal(noon.carousel, true); assert.equal(late.carousel, false);
  // a building people walk behind is drawn over them, once, the way it always was
  const calls = [], ctx = { drawImage: (...args) => calls.push(args) }, sprite = { canvas: {}, x: 12, top: 34 };
  nightFront(ctx, sprite);
  assert.deepEqual(calls, [[sprite.canvas, 12, 34]]);
});

test("nobody's week changes for the night", () => {
  const source = readFileSync(new URL('../night.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /from '\.\/(people|routines|weeks)[^']*'/, 'the night reads the week and writes nothing back');
  for (const time of [timeAt(4, 22.25), timeAt(2, 1), timeAt(5, 3.1)]) {
    const before = JSON.stringify(townWeek(time));
    townLights(time, windows); homeLit('leah', time); floorLit('arcade', time);
    assert.equal(JSON.stringify(townWeek(time)), before);
  }
});
