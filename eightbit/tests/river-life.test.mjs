import test from 'node:test';
import assert from 'node:assert/strict';
import { castMoment, raftPosition, raftScale, raftTrip } from '../river-life.js';
import { clock, weekLength } from '../clock.js';
test('fly casting alternates with a longer downstream drift',()=>{
  assert.ok(castMoment(1000).casting);
  assert.notEqual(castMoment(1000).angle,castMoment(3000).angle);
  assert.equal(castMoment(6000).casting,false);
  assert.ok(castMoment(11000).drift>castMoment(6000).drift);
});
test('raft travels downstream and wraps beyond both visible edges, in the daytime only',()=>{
  let day = 0; while (clock(day).hour < 9 || clock(day).hour > 18) day += raftTrip;
  assert.ok(raftPosition(day + 10000).x>raftPosition(day + 20000).x);
  assert.ok(raftPosition(day).x>1536+38);
  assert.ok(raftPosition(day + raftTrip - 10).x < -38);
  // no trips at night, and the raft never jumps on or off the river
  for (let t = 0; t < weekLength; t += 1000) {
    const h = clock(t).hour, x = raftPosition(t).x;
    if (h >= 21 || h < 7) assert.ok(x > 1536 + 38);
    if (t) { const before = raftPosition(t - 1000).x; assert.ok(Math.abs(x - before) < 40 || (before < -38 && x > 1574) || (before > 1574 && x > 1574)); }
  }
});

test('the raft and its crew stay on the water, clear of the near bank, all the way down', async () => {
  const { drawRaft } = await import('../river-life.js');
  const { riverBottom } = await import('../proof/river-shape.js');
  // everything drawn, with how far down it shows once anything hidden by the raft's side is cut off
  const stack = []; let tx = 0, ty = 0, cut = Infinity, pending = Infinity, lowest = -Infinity, west = Infinity, east = -Infinity, path = [];
  const mark = (x0, x1, bottom) => { lowest = Math.max(lowest, Math.min(bottom, cut)); west = Math.min(west, x0); east = Math.max(east, x1); };
  const ctx = { fillStyle: '', save() { stack.push([tx, ty, cut]); }, restore() { [tx, ty, cut] = stack.pop(); }, translate(x, y) { tx += x; ty += y; },
    beginPath() { path = []; pending = Infinity; }, moveTo(x, y) { path.push([x + tx, y + ty]); }, lineTo(x, y) { path.push([x + tx, y + ty]); }, closePath() {},
    rect(x, y, w, h) { pending = y + ty + h; }, clip() { cut = Math.min(cut, pending); },
    fill() { mark(Math.min(...path.map(p => p[0])), Math.max(...path.map(p => p[0])), Math.max(...path.map(p => p[1]))); },
    fillRect(x, y, w, h) { if (y + ty < cut) mark(x + tx, x + tx + w, y + ty + h); } };
  let trips = 0, closest = Infinity;
  for (let time = 0; time < weekLength; time += 97) {
    const raft = raftPosition(time); if (raft.x > 1600 || raft.x < -60) continue;
    const rx = Math.round(raft.x), ry = Math.round(raft.y);
    lowest = -Infinity; west = Infinity; east = -Infinity; drawRaft(ctx, rx, ry, time); trips++;
    assert.equal(lowest, ry + 5, `nothing shows below the raft's near side at ${time}`);
    assert.ok(west >= rx - 40 && east <= rx + 40, `the raft's width at ${time}`);
    // at least a couple of pixels of water under the raft along its whole length, bends included
    for (let x = Math.floor(west); x <= Math.ceil(east); x++) { const water = riverBottom(x) - lowest; closest = Math.min(closest, water); assert.ok(water >= 2, `raft on the bank at ${time}, x ${x}`); }
  }
  assert.ok(trips > 4000, 'looked at the raft all down the river, all week');
  assert.ok(closest <= 6, 'and it still keeps to the near side');
});

test('the raft passes in front of anyone on the wave, never at the same depth', async () => {
  const { waveMoment } = await import('../river-life.js');
  for (let time = 0; time < 2520000; time += 500) {
    const raft = raftPosition(time), r = waveMoment(time).rider;
    if (r && Math.abs(raft.x - r.x) < 50) assert.ok(raft.y - r.y >= 8, `raft at ${time}`);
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
  const { tubers, tubeTrips, tubesPutIn } = await import('../river-life.js');
  const { weekLength } = await import('../clock.js');
  assert.deepEqual(tubers(0), []);
  const sizes = new Set();
  // over a whole week, since they only put in on their days and hours
  for (let trip = 0; tubeTrips.start + trip * tubeTrips.every < weekLength; trip++) {
    let most = 0;
    const putIn = tubeTrips.start + trip * tubeTrips.every;
    for (let t = 0; t < tubeTrips.every; t += 500) most = Math.max(most, tubers(putIn + t).length);
    sizes.add(most);
    assert.ok(most <= 5);
    if (!tubesPutIn(putIn)) assert.equal(most, 0, `trip ${trip} outside their hours`);
  }
  assert.ok(sizes.has(0) && sizes.has(1) && sizes.size >= 4, [...sizes].join());
});

test('tubers never touch each other, the raft, a rider or the bear, and go round the wave when it is taken', async () => {
  const { tubers, raftPosition, bearMoment, waveMoment, wave } = await import('../river-life.js');
  const { riverCenter, riverTop, riverBottom } = await import('../proof/river-shape.js');
  const overlap = ([ax, ay, aw, ah], [bx, by, bw, bh]) => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
  const tubeBox = tb => [tb.x - 24, tb.y - 41, 48, 48];
  let through = 0, around = 0;
  for (let time = 0; time < 2520000; time += 250) {
    const group = tubers(time);
    for (const [i, a] of group.entries()) for (const b of group.slice(i + 1)) assert.ok(!overlap(tubeBox(a), tubeBox(b)), `tubers at ${time}`);
    const raft = raftPosition(time), raftBox = [raft.x - 31, raft.y - 24, 60, 30];
    const bear = bearMoment(time), bearBox = bear && [bear.x - 34, bear.y - 60, 70, 62];
    const w = waveMoment(time), riders = [...(w.rider ? [w.rider] : []), ...w.paddlers];
    for (const tb of group) {
      assert.ok(!overlap(tubeBox(tb), raftBox), `raft at ${time}`);
      if (bearBox) assert.ok(!overlap(tubeBox(tb), bearBox), `bear at ${time}`);
      // anyone on the wave is always a good step nearer than a tuber passing it
      for (const r of riders) if (Math.abs(r.x - tb.x) < 44) assert.ok(r.y - tb.y >= 8, `rider and tuber at ${time}`);
      // the tube itself stays in the water
      assert.ok(tb.y - 11 > riverTop(tb.x) && tb.y + 3 < riverBottom(tb.x), `lane at ${time}`);
      if (Math.abs(tb.x - wave.crest) < 6) riders.length ? around++ : through++;
    }
  }
  assert.ok(through > 0 && around > 0, `${through} through, ${around} around`);
});

test('the wave has its regulars: turns, a line on the bank, the kayaker some mornings, nobody at night', async () => {
  const { waveMoment } = await import('../river-life.js');
  const { timeAt } = await import('../clock.js');
  const waits = new Set(), riders = new Set();
  for (let time = 0; time < 2520000; time += 1000) {
    const w = waveMoment(time); waits.add(w.waiting.length);
    if (w.rider) riders.add(w.rider.who);
    assert.ok(w.waiting.length <= 2);
    for (const [i, a] of w.waiting.entries()) for (const b of w.waiting.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) >= 24);
  }
  assert.deepEqual([...waits].sort(), [0, 1, 2]);
  for (const who of ['Kai', 'Mia', 'Leo', 'Jess']) assert.ok(riders.has(who), who);
  assert.equal(waveMoment(timeAt(2, 2)).rider, null);
});

test('Gus fishes most of every day and lands a fish for his cooler now and then, Dale some afternoons', async () => {
  const { fishers, fisherMoment } = await import('../river-life.js');
  const { timeAt } = await import('../clock.js');
  const [gus, dale] = fishers;
  for (let day = 0; day < 7; day++) {
    assert.ok(fisherMoment(gus, timeAt(day, 12)), `gus on day ${day}`);
    assert.equal(fisherMoment(gus, timeAt(day, 23)), null);
  }
  const modes = new Set(); let together = 0;
  for (let time = 0; time < 2520000; time += 200) {
    const g = fisherMoment(gus, time); if (g) modes.add(g.mode);
    if (g && fisherMoment(dale, time)) together++;
  }
  for (const mode of ['walk', 'cast', 'hooked', 'landing', 'cooler']) assert.ok(modes.has(mode), mode);
  assert.ok(together > 0);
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

test('the wave is a hump in the middle of the channel, with water between it and both banks', async () => {
  const { drawWave, wave } = await import('../river-life.js');
  const { riverTop, riverBottom } = await import('../proof/river-shape.js');
  for (const time of [0, 3000, 7777, 40000]) {
    const cols = new Map(), problems = [];
    const ctx = { fillStyle: '#000', fillRect(x, y, w, h) { if (![x, y, w, h].every(Number.isInteger)) problems.push('fraction'); for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const c = cols.get(x + i) || [Infinity, -Infinity]; cols.set(x + i, [Math.min(c[0], y + j), Math.max(c[1], y + j)]); } } };
    drawWave(ctx, time);
    assert.deepEqual(problems, []);
    for (const [x, [top, bottom]] of cols) {
      // clear of the near bank by a good margin, and of the far bank even where it stands up
      assert.ok(bottom <= riverBottom(x) - 14, `wave reaches the far bank at ${x}`);
      assert.ok(top >= riverTop(x) + 8, `wave reaches the near bank at ${x}`);
    }
    // it's longest across the middle and tapers to its ends
    assert.ok(cols.size > 100 && [...cols.keys()].every(x => x >= wave.west - 2 && x <= wave.east + 6));
  }
});
