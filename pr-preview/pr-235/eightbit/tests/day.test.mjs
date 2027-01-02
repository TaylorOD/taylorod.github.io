import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { World } from '../world.js';
import { loadProgress } from '../content.js';
import { daylight, dayLength } from '../daylight.js';
import { timeAt, weekLength, days } from '../clock.js';
import { dayLine, stillMoment } from '../day-line.js';

const sky = time => daylight(time, false).label;
const line = time => dayLine(time, sky(time));

test('the place label names the day and the part of the day', () => {
  assert.equal(line(0), 'monday sunset', 'a first visit opens on Monday at sunset');
  assert.equal(line(timeAt(1, 9)), 'tuesday morning');
  assert.equal(line(timeAt(1, 14)), 'tuesday afternoon');
  assert.equal(line(timeAt(1, 18)), 'tuesday evening');
  assert.equal(line(timeAt(4, 23.5)), 'friday night');
  assert.equal(line(timeAt(5, 2)), 'friday night', 'the hours after midnight still belong to the night before');
  assert.equal(line(timeAt(5, 5.5)), 'saturday dawn');
  assert.equal(line(timeAt(0, 2) + weekLength), 'sunday night', 'the week comes round');
  assert.equal(dayLine(stillMoment, daylight(0, true).label), 'monday sunset', 'with reduced motion the label matches the still sky');
});

test('through a whole week the day only changes at dawn, one day at a time', () => {
  const names = days.map(day => day.toLowerCase()), words = /^(\w+) (sunset|blue hour|night|dawn|morning|afternoon|evening)$/;
  let before = line(0).match(words), changes = 0;
  for (let time = 1000; time <= weekLength; time += 1000) {
    const now = line(time).match(words);
    assert.ok(now && names.includes(now[1]), `${line(time)} at ${time}`);
    if (now[1] !== before[1]) {
      changes++;
      assert.equal(now[2], 'dawn', `${before[0]} became ${now[0]}`);
      assert.equal(names.indexOf(now[1]), (names.indexOf(before[1]) + 1) % 7);
    }
    before = now;
  }
  assert.equal(changes, 7);
});

test('the saved game keeps where the week had got to', () => {
  const load = saved => loadProgress({ getItem: () => JSON.stringify(saved) });
  assert.equal(load({}).clock, 0, 'a first visit starts the week');
  assert.equal(load({ clock: dayLength * 2.5 }).clock, dayLength * 2.5);
  for (const junk of [-5, 'soon', null, Infinity, {}]) assert.equal(load({ clock: junk }).clock, 0);
  assert.equal(loadProgress({ getItem: () => 'not json' }).clock, 0);
});

test('the town carries on from the saved moment, and the page saves it when a visit ends', () => {
  const previous = Object.fromEntries(['matchMedia', 'ResizeObserver', 'document', 'window', 'requestAnimationFrame'].map(key => [key, globalThis[key]]));
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.document = { hidden: false, addEventListener() {} };
  globalThis.window = { addEventListener() {} };
  globalThis.requestAnimationFrame = () => 1;
  try {
    const canvas = { width: 800, height: 600, dataset: {}, getContext: () => ({}), getBoundingClientRect: () => ({ width: 1200, height: 900 }), addEventListener() {} };
    class HeadlessWorld extends World { draw() {} }
    const seen = [], saved = timeAt(3, 15);
    const world = new HeadlessWorld(canvas, { progress: { pet: 'slice', stamps: [], clock: saved }, onPosition: (id, player, time) => seen.push(time) });
    assert.equal(world.lifeTime, saved);
    let time = world.last;
    for (let i = 0; i < 60; i++) { time += 16; world.tick(time); }
    assert.ok(world.lifeTime > saved && world.lifeTime < saved + 2000, 'the week moves on from there');
    assert.equal(seen.at(-1), world.lifeTime, 'the page hears the moment to save');
    assert.equal(line(world.lifeTime), 'thursday afternoon');
    assert.equal(new HeadlessWorld(canvas, { progress: { pet: 'slice', stamps: [] } }).lifeTime, 0);
  } finally { Object.assign(globalThis, previous); }
  const page = readFileSync(new URL('../portfolio.js', import.meta.url), 'utf8');
  assert.match(page, /addEventListener\('pagehide', keepClock\)/);
  assert.match(page, /visibilitychange[^\n]*keepClock\(\)/);
  assert.match(page, /progress\.clock = Math\.round\(time\)/);
  assert.match(page, /line\.replaceAll\(' ', '\\u00a0'\)/, 'the day stays on one line when the label wraps');
});
