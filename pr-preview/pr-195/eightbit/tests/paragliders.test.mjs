import test from 'node:test';
import assert from 'node:assert/strict';
import { paragliders, drawParaglider, sessions, launch, flyingDays } from '../paragliders.js';
import { clock, weekLength } from '../clock.js';

const week = (step, fn) => { for (let t = 0; t < weekLength; t += step) fn(t); };

test('paragliders fly off the L hill two evenings a week, around sunset', () => {
  assert.equal(flyingDays.length, 2);
  const days = new Set();
  week(500, t => { if (paragliders(t).length) { const c = clock(t); days.add(c.day); assert.ok(c.hour >= 18.5 && c.hour < 22.5, `flying at ${c.hour}`); } });
  assert.deepEqual([...days].sort(), [2, 5]);
});

test('each pilot launches from above the L, works the ridge and glides away west', () => {
  for (const start of sessions) {
    const seen = new Map();
    for (let k = 0; k < 120000; k += 100) for (const g of paragliders(start + k)) {
      if (!seen.has(g.i)) { assert.ok(g.standing); assert.ok(Math.hypot(g.x - launch.x, g.y - launch.y) < 16); }
      seen.set(g.i, g);
    }
    assert.equal(seen.size, 3);
    for (const last of seen.values()) assert.ok(last.x < 0, 'off the west edge');
  }
});

test('the gliders never fly through each other, stay over the rooftops and never jump', () => {
  let last = [];
  week(100, t => {
    const now = paragliders(t);
    for (let i = 0; i < now.length; i++) {
      const g = now[i];
      assert.ok(g.y <= 130, 'above the buildings and the forest');
      if (g.x > 1340 && g.x < 1490) assert.ok(g.y < 90, 'above the cabin roof');
      for (let j = i + 1; j < now.length; j++) assert.ok(Math.abs(g.x - now[j].x) >= 22 || Math.abs(g.y - now[j].y) >= 14, 'wings apart');
      const before = last.find(o => o.i === g.i);
      if (before) assert.ok(Math.hypot(g.x - before.x, g.y - before.y) < 10);
    }
    last = now;
  });
});

test('the gliders are drawn on whole pixels in flat colors', () => {
  const problems = [];
  const ctx = { fillStyle: '#000', fillRect(x, y, w, h) { if (![x, y, w, h].every(Number.isInteger)) problems.push('fraction'); if (!/^#[0-9a-f]{6}$/i.test(this.fillStyle)) problems.push(this.fillStyle); } };
  for (const start of sessions) for (let k = 0; k < 120000; k += 333) for (const g of paragliders(start + k)) drawParaglider(ctx, g);
  assert.deepEqual([...new Set(problems)], []);
});
