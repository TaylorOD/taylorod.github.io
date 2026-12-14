import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { castById } from '../cast.js';
import { wardrobes } from '../wardrobe.js';
import { weeks, places, activities, timeline, townWeek, townsfolk } from '../week.js';
import { clock, timeAt, weekLength } from '../clock.js';
import { waveMoment } from '../river-life.js';
import { marketDay, marketHours, marketDays, stalls, marketSpots, board, marketOpen, marketMoment, marketActors } from '../market.js';
import { marketStall, marketBoard, stallKinds, stallSize } from '../proof/market-art.js';

const week = (step, fn) => { for (let time = 0; time < weekLength; time += step) fn(time); };
const open = timeAt(marketDay, marketHours[0]), close = timeAt(marketDay, marketHours[1]);
const standing = (m, place) => !m.moving && !m.inside && m.place === place;
// the timeline's times run on past the first week, so bring them back to the week's own clock
const inWeek = t => ((t % weekLength) + weekLength) % weekLength;
const steps = id => timeline(id).map((s, i, line) => ({ ...s, start: inWeek(s.start), arrive: inWeek(s.arrive), until: inWeek(line[i + 1]?.start ?? line[0].start) }));
const visits = id => steps(id).filter(s => s.act === 'browse');

// A canvas stand in that keeps every fill, and notes anything that would blur the grid.
function recorder() {
  const pixels = new Map(), problems = [];
  return {
    pixels, problems, fillStyle: '#000',
    fillRect(x, y, w, h) {
      if (![x, y, w, h].every(Number.isInteger)) problems.push(`fraction ${x},${y},${w},${h}`);
      if (!/^#[0-9a-f]{6}$/i.test(this.fillStyle)) problems.push(`color ${this.fillStyle}`);
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) pixels.set(`${x + xx},${y + yy}`, this.fillStyle);
    },
  };
}

test('the market is Saturday morning only, eight to one', () => {
  assert.equal(marketDay, 5);
  assert.deepEqual(marketDays.map(Boolean), [false, false, false, false, false, true, false]);
  assert.ok(marketOpen(timeAt(5, 8)) && marketOpen(timeAt(5, 12.9)) && !marketOpen(timeAt(5, 7.9)) && !marketOpen(timeAt(5, 13)));
  week(250, time => {
    const c = clock(time), m = marketMoment(time);
    if (c.day !== marketDay || c.hour < 6.5 || c.hour > 13.6) {
      assert.equal(m.stalls.length, 0, `a stall is up on day ${c.day} at ${c.hour.toFixed(1)}`);
      assert.equal(m.board, null);
    }
    // while it's open all three stalls are there and laid out, with the board
    if (m.open) { assert.equal(m.stalls.length, 3); assert.ok(m.stalls.every(s => s.open) && m.board); }
    else assert.ok(m.stalls.every(s => !s.open), 'a stall is only laid out while the market is open');
    assert.equal(marketActors(recorder(), time).length, m.stalls.length + (m.board ? 1 : 0));
  });
});

test('a stall stands only while whoever runs it is behind it, set up before eight and packed away after one', () => {
  assert.deepEqual(stalls.map(s => s.who), ['julie', 'wren', 'hazel']);
  assert.deepEqual(stalls.map(s => s.kind), Object.keys(stallKinds));
  const seen = Object.fromEntries(stalls.map(s => [s.who, { early: 0, late: 0 }]));
  week(250, time => {
    const here = new Map(townWeek(time).map(m => [m.id, m])), up = marketMoment(time).stalls.map(s => s.who);
    for (const s of stalls) {
      assert.equal(up.includes(s.who), standing(here.get(s.who), s.place), `${s.who}'s stall at ${time}`);
      if (up.includes(s.who)) {
        assert.equal(here.get(s.who).act, 'vend');
        if (time < open) seen[s.who].early++; if (time >= close) seen[s.who].late++;
      }
    }
  });
  // everyone has a while to set up and a while to pack away, a second or more of each
  for (const [who, { early, late }] of Object.entries(seen)) assert.ok(early >= 4 && late >= 4, `${who} sets up for ${early} and packs up for ${late}`);
  // behind the table and in front of the tree, and the stall draws over their legs
  for (const s of stalls) {
    const p = places[s.place];
    assert.equal(p.x, s.x); assert.ok(p.y < s.y - 8 && p.sortY < s.y, `${s.place} is behind the table`);
    assert.equal(weeks[s.who][marketDay][0].chain[0][1], s.place);
  }
});

test('everyone who comes to the market has it in their own Saturday, and comes while it is open', () => {
  const shoppers = townsfolk.filter(p => visits(p.id).length).map(p => p.id);
  assert.deepEqual(shoppers.sort(), ['dev', 'dex', 'ivy', 'lou', 'mina', 'nora', 'pip', 'raven', 'ray', 'theo']);
  for (const id of shoppers) for (const v of visits(id)) {
    assert.equal(v.day, marketDay, `${id} browses on day ${v.day}`);
    assert.ok(marketSpots.includes(v.place), `${id} browses at ${v.place}`);
    assert.ok(v.arrive >= open && v.until <= close + 1, `${id} is at the market from ${clock(v.arrive).hour.toFixed(2)} to ${clock(v.until).hour.toFixed(2)}`);
    assert.ok(v.until - v.arrive >= 5000, `${id} only stops for ${v.until - v.arrive}`);
  }
  // nobody stands at the market any other time, and never two in one place
  let busy = 0, samples = 0, most = 0;
  week(250, time => {
    const at = townWeek(time).filter(m => !m.moving && !m.inside && marketSpots.includes(m.place));
    for (const m of at) { assert.equal(m.act, 'browse'); assert.ok(marketOpen(time), `${m.id} is at ${m.place} with no market on`); }
    assert.equal(new Set(at.map(m => m.place)).size, at.length);
    if (marketOpen(time)) { samples++; if (at.length) busy++; most = Math.max(most, at.length); }
  });
  assert.ok(busy / samples > .6, `someone is looking round for ${Math.round(100 * busy / samples)}% of the morning`);
  assert.ok(most >= 4, `the most at once is ${most}`);
});

test('the market fits round the rest of everyone\'s Saturday', () => {
  const sat = id => steps(id).filter(s => s.day === marketDay), then = (id, act, place) => sat(id).find(s => s.act === act && s.place === place);
  const hour = t => clock(t).hour;
  // Julie is back at Basal for the afternoon, and the shop still opens: Salad Taylor is there all morning
  assert.ok(hour(then('julie', 'work', 'basal').arrive) < 17);
  assert.ok(sat('salad').some(s => s.act === 'work' && s.place === 'basal' && s.arrive < open));
  // the Wilma's two are at work before the evening, the arcade's shift changes while Sam's still there
  for (const id of ['raven', 'dex']) assert.ok(hour(then(id, 'work', 'wilma').arrive) < 17, `${id} gets to the Wilma at ${hour(then(id, 'work', 'wilma').arrive)}`);
  const samLeaves = sat('sam').filter(s => s.act !== 'work').at(-1).start;
  assert.ok(then('lou', 'work', 'arcade').arrive <= samLeaves, 'Lou is behind the bar before Sam goes');
  // the students still get up the hill, and the family still gets its afternoon at the park
  for (const id of ['ivy', 'nora', 'dev']) assert.ok(then(id, 'class', 'campus'), `${id} goes up to campus`);
  for (const [id, place] of [['mina', 'plaza2'], ['ray', 'plaza1'], ['pip', 'plaza3'], ['theo', 'plaza4']]) assert.ok(sat(id).some(s => s.place === place), `${id} gets to the plaza`);
  // Wren and Nora watch the surfers afterwards, while someone is riding
  for (const id of ['wren', 'nora']) {
    const w = sat(id).find(s => s.act === 'watchSurf');
    let riding = 0, all = 0;
    for (let t = w.arrive; t < w.until; t += 500) { all++; if (waveMoment(t).rider) riding++; }
    assert.ok(riding > all * .6, `${id} watches the wave from ${hour(w.arrive).toFixed(1)} and someone is riding ${riding} of ${all}`);
  }
});

test('Hazel is a whole person: a job, a home, a look, three outfits and a week of her own', () => {
  const hazel = castById.hazel;
  assert.ok(hazel && hazel.name === 'Hazel' && hazel.job.length > 20 && places[hazel.home].edge);
  for (const k of ['skin', 'hair', 'shirt', 'legs', 'shoes', 'hat']) assert.ok(hazel.look[k], `Hazel's ${k}`);
  assert.ok(hazel.outfits.work.apron, 'an apron at her stall');
  assert.equal(wardrobes.hazel.clothes.length, 3); assert.equal(wardrobes.hazel.days.length, 7);
  assert.equal(weeks.hazel.length, 7);
  const out = weeks.hazel.map((day, d) => day.length ? d : null).filter(d => d !== null);
  assert.deepEqual(out, [1, 3, 4, 5, 6], 'in town five days, on the farm Monday and Wednesday');
  assert.equal(new Set(weeks.hazel.map(day => JSON.stringify(day))).size, 6);
  // her story is told with everyone else's
  const story = readFileSync(new URL('../town-life.md', import.meta.url), 'utf8');
  assert.match(story, /### Hazel\n.+\nSees /);
  assert.match(story, /### The Saturday market\n/);
  for (const act of ['vend', 'browse']) { assert.ok(activities[act].label.includes('Saturday market')); assert.match(story, new RegExp(`\\| ${act} \\|`)); }
});

test('the stalls and the board are drawn on whole pixels in flat colors, inside their own space', () => {
  for (const kind of Object.keys(stallKinds)) for (const laid of [true, false]) {
    const ctx = recorder(); marketStall(ctx, 100, 100, kind, laid);
    assert.deepEqual(ctx.problems, []);
    const xs = [...ctx.pixels.keys()].map(k => +k.split(',')[0]), ys = [...ctx.pixels.keys()].map(k => +k.split(',')[1]);
    assert.ok(Math.min(...xs) >= 100 - stallSize.w / 2 - 1 && Math.max(...xs) <= 100 + stallSize.w / 2, `${kind} is ${Math.min(...xs)} to ${Math.max(...xs)} wide`);
    assert.ok(Math.min(...ys) >= 100 - stallSize.h && Math.max(...ys) < 100 + 2, `${kind} is ${Math.min(...ys)} to ${Math.max(...ys)} tall`);
  }
  const ctx = recorder(); marketBoard(ctx, 100, 100); assert.deepEqual(ctx.problems, []);
  // the stalls stand side by side without overlapping, and the board is clear of them
  stalls.forEach((s, i) => { if (i) assert.ok(s.x - stalls[i - 1].x >= stallSize.w); });
  assert.ok(board.x + 15 <= stalls[0].x - stallSize.w / 2);
  // nobody looking round stands inside a stall: they're in front of the tables
  for (const name of marketSpots) assert.ok(places[name].y > stalls[0].y + 6, `${name} is in front of the stalls`);
});
