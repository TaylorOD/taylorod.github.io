import test from 'node:test';
import assert from 'node:assert/strict';
import { castMoment, raftPosition, raftScale } from '../river-life.js';
test('fly casting alternates with a longer downstream drift',()=>{
  assert.ok(castMoment(1000).casting);
  assert.notEqual(castMoment(1000).angle,castMoment(3000).angle);
  assert.equal(castMoment(6000).casting,false);
  assert.ok(castMoment(11000).drift>castMoment(6000).drift);
});
test('raft travels downstream and wraps beyond both visible edges',()=>{
  assert.ok(raftPosition(10000).x>raftPosition(20000).x);
  assert.ok(raftPosition(0).x>1536+38);
  assert.ok(raftPosition(62990).x < -38);
});

test('raft clears the surfboard throughout its crossing',()=>{
  for(let time=0;time<63000;time+=100) {
    const raft=raftPosition(time);
    const surfBottom=735+Math.sin(time/750)*3+3;
    assert.ok(raft.y-24*raftScale>surfBottom);
  }
});

test('a bear now and then wades in by the fisherman, fishes, and leaves the way it came', async () => {
  const { bearMoment, bearVisit } = await import('../river-life.js');
  assert.equal(bearMoment(0), null);
  const poses = new Set(), modes = new Set();
  let first = null, last = null;
  for (let t = bearVisit.start; t < bearVisit.start + bearVisit.length; t += 100) {
    const b = bearMoment(t); poses.add(b.pose); if (b.mode) modes.add(b.mode);
    first ??= b; last = b;
  }
  assert.deepEqual([...poses].sort(), ['back', 'front', 'wade', 'walk']);
  assert.deepEqual([...modes].sort(), ['fish', 'raise', 'slam', 'stand']);
  assert.ok(first.x < 0 && last.x < 0, 'comes and goes off the west edge');
  assert.equal(bearMoment(bearVisit.start + bearVisit.length + 1000), null);
  assert.ok(bearMoment(bearVisit.start + bearVisit.every + 15000), 'comes back again later');
});

test('tubers float by now and then in groups of one to five, and some trips nobody comes', async () => {
  const { tubers, tubeTrips } = await import('../river-life.js');
  assert.deepEqual(tubers(0), []);
  const sizes = new Set();
  for (let trip = 0; trip < 12; trip++) {
    let most = 0;
    for (let t = 0; t < tubeTrips.every; t += 500) most = Math.max(most, tubers(tubeTrips.start + trip * tubeTrips.every + t).length);
    sizes.add(most);
    assert.ok(most <= 5);
  }
  assert.ok(sizes.has(0) && sizes.has(1) && sizes.has(5), [...sizes].join());
});

test('tubers never touch each other, the raft, the surfer or the bear', async () => {
  const { tubers, raftPosition, bearMoment, surferMoment } = await import('../river-life.js');
  const overlap = ([ax, ay, aw, ah], [bx, by, bw, bh]) => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
  const tubeBox = tb => [tb.x - 24, tb.y - 41, 48, 48];
  for (let time = 0; time < 1200000; time += 250) {
    const group = tubers(time);
    for (const [i, a] of group.entries()) for (const b of group.slice(i + 1)) assert.ok(!overlap(tubeBox(a), tubeBox(b)), `tubers at ${time}`);
    const raft = raftPosition(time), raftBox = [raft.x - 31, raft.y - 24, 60, 30];
    const bear = bearMoment(time), bearBox = bear && [bear.x - 34, bear.y - 60, 70, 62];
    const surfer = surferMoment(time), surferBox = surfer.waiting ? [surfer.x - 14, surfer.y - 48, 38, 48] : [surfer.x - 20, surfer.y - 46, 40, 50];
    // waiting on the near bank the surfer stands in front of the river, never out in it
    if (surfer.waiting) assert.ok(surfer.y > 772, `surfer at ${time}`);
    for (const tb of group) {
      assert.ok(!overlap(tubeBox(tb), raftBox), `raft at ${time}`);
      assert.ok(!overlap(tubeBox(tb), surferBox), `surfer at ${time}`);
      if (bearBox) assert.ok(!overlap(tubeBox(tb), bearBox), `bear at ${time}`);
      assert.ok(tb.y < 735 - 3 && tb.y > 704 + 12, `lane at ${time}`);
    }
  }
});

test('a tuber is drawn on the grid in flat colors', async () => {
  const { drawTuber } = await import('../river-life.js');
  const { tuberLooks, tubeColors } = await import('../proof/townsfolk.js');
  const problems = [], stack = []; let tx = 0, ty = 0;
  const ctx = { fillStyle: '', save() { stack.push([tx, ty]); }, restore() { [tx, ty] = stack.pop(); }, translate(x, y) { tx += x; ty += y; },
    fillRect(x, y, w, h) { if (![x, y, w, h].every(Number.isInteger) || !/^#[0-9a-f]{6}$/i.test(this.fillStyle)) problems.push(this.fillStyle); }, scale() { problems.push('scale'); } };
  for (const look of tuberLooks) for (const color of tubeColors) drawTuber(ctx, 100, 100, look, color, 500);
  assert.deepEqual(problems, []);
});
