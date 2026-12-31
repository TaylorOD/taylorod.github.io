import test from 'node:test';
import assert from 'node:assert/strict';
import { person } from '../art.js';
import { looks, standing, drawPose } from '../proof/people.js';
import { stations, room, objects, projects, marqueeInner, textWidth } from '../proof/room.js';
import { scene, createStations, createActor, update, setCrowd } from '../proof/sim.js';
import { isWalkable, findSmoothPath } from '../scenes.js';

// A canvas stand in that records every filled pixel with its color.
function recorder() {
  const pixels = new Map(), stack = [];
  let t = { x: 0, y: 0, s: 1 };
  return {
    pixels, fillStyle: '#000', globalAlpha: 1,
    save() { stack.push({ ...t }); }, restore() { t = stack.pop(); },
    translate(x, y) { t.x += x * t.s; t.y += y * t.s; }, scale(s) { t.s *= s; },
    fillRect(x, y, w, h) {
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) pixels.set(`${t.x + (x + xx) * t.s},${t.y + (y + yy) * t.s}`, this.fillStyle);
    },
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, fillText() {},
  };
}

test('proof Taylor matches the ac1533b drawing in every direction, without the shadow bar', () => {
  for (const direction of ['down', 'left', 'right', 'up']) for (const walking of [false, true]) for (const time of [0, 110, 220, 330]) {
    const ref = recorder(), proof = recorder();
    person(ref, 0, 0, direction, walking, time, false, 1);
    standing(proof, looks.taylor, direction, walking ? Math.floor(time / 110) % 4 : 0);
    const body = [...ref.pixels].filter(([, color]) => color !== '#192f3655');
    assert.equal(proof.pixels.size, body.length, `${direction} ${walking} ${time}`);
    for (const [key, color] of body) assert.equal(proof.pixels.get(key), color, `${direction} ${time} ${key}`);
  }
});

test('hands land on each station hand target', () => {
  const marker = '#ff00ff';
  for (const s of stations.filter(s => s.hands.length)) {
    const ctx = recorder();
    drawPose(ctx, { ...looks.taylor, hand: marker }, { kind: s.pose, direction: s.facing, frame: 0, seat: s.seat, surface: s.surface }, s.anchor.x, s.anchor.y);
    const hands = [...ctx.pixels].filter(([, c]) => c === marker).map(([k]) => k.split(',').map(Number));
    assert.ok(hands.length, s.id);
    for (const target of s.hands) {
      const near = hands.some(([x, y]) => Math.abs(x - target.x) <= 2 && Math.abs(y - target.y) <= 2);
      assert.ok(near, `${s.id} hand misses ${target.x},${target.y}`);
    }
  }
});

test('approach and wait spots are reachable from the door', () => {
  for (const s of stations) for (const spot of [s.approach, s.wait]) {
    assert.ok(isWalkable(scene, spot.x, spot.y), `${s.id} ${spot.x},${spot.y}`);
    assert.ok(findSmoothPath(scene, room.door, spot).length, `${s.id} route to ${spot.x},${spot.y}`);
  }
});

test('seats sit inside their own collision, so only the scripted step reaches them', () => {
  for (const s of stations) {
    const c = s.collision;
    if (!c) continue;
    const { x, y } = s.anchor;
    assert.ok(x >= c[0] && x <= c[0] + c[2] && y >= c[1] && y <= c[1] + c[3], s.id);
  }
});

test('two people share a contested stool by waiting, never by overlapping or vanishing', () => {
  const byId = createStations();
  const actors = [
    createActor('taylor', looks.taylor, [{ station: 'stool-relay', time: 14 }, { station: 'poker-seat', time: 7 }, { do: 'exit' }], .2),
    createActor('rae', looks.rae, [{ station: 'pinball-1', time: 5 }, { station: 'stool-relay', time: 7 }, { do: 'exit' }], 1.4),
  ];
  const seen = new Set();
  for (let t = 0; t < 90 && actors.some(a => a.state !== 'gone'); t += 1 / 60) {
    for (const a of actors) { update(a, byId, 1 / 60, t); seen.add(`${a.id}:${a.state}`); }
    const seated = actors.filter(a => ['stepIn', 'lowering', 'using', 'rising'].includes(a.state));
    const ids = seated.map(a => a.station.id);
    assert.equal(new Set(ids).size, ids.length, `two people on one station at ${t.toFixed(2)}s`);
    for (const a of actors) assert.ok(!('hidden' in a));
  }
  assert.ok(seen.has('rae:waiting'), 'Rae should wait for the relay stool');
  assert.ok(actors.every(a => a.state === 'gone'), 'both people leave');
});

test('every cabinet shows its full name inside the marquee', () => {
  for (const p of projects) {
    assert.equal(p.lines.join('').replace(/ /g, ''), p.name.replace(/^mr /, '').replace(/ and /, '&').replace(/ coffee$/, '').replace(/ /g, '').toUpperCase(), p.id);
    for (const line of p.lines) assert.ok(textWidth(line) <= marqueeInner, `${line} is ${textWidth(line)} wide`);
  }
});

test('Sam stays inside the lower part of the L shaped bar, and Taylor comes back down the stairs', () => {
  const bar = objects.find(o => o.id === 'bar');
  const byId = createStations();
  const sam = createActor('sam', looks.taylor, [{ station: 'bar-taps', time: 2 }, { station: 'bar-register', time: 2 }], 0, { start: { x: 120, y: 226 }, loop: true });
  const taylor = createActor('taylor', looks.taylor, [{ station: 'stairs-up', time: 2 }, { do: 'exit' }], 0);
  const seen = new Set();
  for (let t = 0; t < 60; t += 1 / 60) {
    update(sam, byId, 1 / 60, t); update(taylor, byId, 1 / 60, t); seen.add(taylor.state);
    assert.ok(sam.x < bar.side.x && sam.y > bar.counter.front, `Sam left the bar at ${sam.x.toFixed(1)},${sam.y.toFixed(1)}`);
  }
  for (const state of ['climbing', 'upstairs', 'gone']) assert.ok(seen.has(state), state);
});
test('people walk around each other instead of through each other', () => {
  const byId = createStations();
  const actors = [
    createActor('taylor', looks.taylor, [{ station: 'stool-relay', time: 14 }, { station: 'poker-seat', time: 7 }, { station: 'pinball-1', time: 5 }, { station: 'stairs-up', time: 3 }, { do: 'exit' }], .2),
    createActor('rae', looks.rae, [{ station: 'pinball-1', time: 5 }, { station: 'stool-relay', time: 7 }, { station: 'bar-front', time: 6 }, { station: 'stool-moonbean', time: 4 }, { do: 'exit' }], 1.4),
  ];
  const hidden = new Set(['outside', 'gone', 'upstairs']);
  setCrowd(actors);
  for (let t = 0; t < 90; t += 1 / 60) {
    for (const a of actors) update(a, byId, 1 / 60, t);
    const [a, b] = actors;
    if (hidden.has(a.state) || hidden.has(b.state)) continue;
    assert.ok(!(Math.abs(a.x - b.x) < 14 && Math.abs(a.y - b.y) < 6), `Taylor and Rae overlap at ${t.toFixed(2)}s`);
  }
  setCrowd([]);
  assert.ok(actors.every(a => a.state === 'gone'));
});