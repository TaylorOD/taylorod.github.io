import test from 'node:test';
import assert from 'node:assert/strict';
import { leahAtHome, leahSpots, homePlan } from '../leah-home.js';
import { personMoment } from '../week.js';
import { houseStations } from '../proof/house.js';
import { clock, weekLength } from '../clock.js';

test('Leah is in the house exactly when her week has her home, except asleep upstairs at night', () => {
  let home = 0;
  for (let t = 0; t < weekLength; t += 500) {
    const inside = leahAtHome(t), week = personMoment('leah', t), h = clock(t).hour;
    if (inside) { home++; assert.ok(week.inside && week.place === 'cabin', `in the house at ${t} but the week has her ${week.act}`); assert.ok(h >= 5.5); }
  }
  assert.ok(home > 1000, 'she spends a good part of the week at home');
});

test('she walks in the door, spends time in each of her places, and walks out, never jumping', () => {
  const seen = new Set();
  let last = null;
  for (let t = 0; t < weekLength; t += 100) {
    const m = leahAtHome(t);
    if (m?.spot) seen.add(m.spot);
    if (m && last) assert.ok(Math.hypot(m.x - last.x, m.y - last.y) < 6, `jumped at ${t}`);
    // she only appears and disappears at the front door, or going up to bed and coming down
    const h = clock(t).hour, bedtime = h < .1 || (h >= 5.5 && h < 5.6);
    if (t && m && !last && !bedtime) assert.ok(Math.hypot(m.x - 192, m.y - 222) < 8, `appeared at ${m.x},${m.y}`);
    if (!m && last && !bedtime) assert.ok(Math.hypot(last.x - 192, last.y - 222) < 8, `vanished at ${last.x},${last.y}`);
    last = m;
  }
  assert.deepEqual([...seen].sort(), leahSpots.map(s => s.id).sort());
  // a short stop home is a quick in and out, or nothing at all
  assert.deepEqual(homePlan(0, 1000), []);
});

test('her places leave Taylor room at the desk, the bookshelf and Scout\'s bed', () => {
  for (const spot of leahSpots) for (const s of houseStations) {
    assert.ok(Math.hypot(spot.x - s.approach.x, spot.y - s.approach.y) > 30, `${spot.id} is in the way of ${s.id}`);
    assert.ok(Math.hypot(spot.x - s.anchor.x, spot.y - s.anchor.y) > 30);
  }
});
