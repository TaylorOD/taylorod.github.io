import test from 'node:test';
import assert from 'node:assert/strict';
import { looks, drawPose } from '../proof/people.js';
import { roofStations } from '../proof/roof.js';
import { RoofLife } from '../roof-room.js';
import { scenes, isWalkable, findPath } from '../scenes.js';

function recorder() {
  const pixels = new Map(), stack = [];
  let t = { x: 0, y: 0 };
  return {
    pixels, fillStyle: '#000',
    save() { stack.push({ ...t }); }, restore() { t = stack.pop(); },
    translate(x, y) { t.x += x; t.y += y; }, scale() {},
    fillRect(x, y, w, h) { for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) pixels.set(`${t.x + x + xx},${t.y + y + yy}`, this.fillStyle); },
  };
}

test('every roof point is reachable and the seated ones stand on their station approach', () => {
  const scene = scenes.rooftop;
  assert.ok(isWalkable(scene, scene.spawn.x, scene.spawn.y));
  for (const point of scene.points) {
    assert.ok(isWalkable(scene, point.x, point.y), point.id);
    assert.ok(findPath(scene, scene.spawn, point).length, `${point.id} route`);
    if (!point.station) continue;
    const s = roofStations.find(item => item.id === point.station);
    assert.deepEqual({ x: point.x, y: point.y }, { x: s.approach.x * 2, y: s.approach.y * 2 }, point.id);
  }
  assert.deepEqual(scene.points.map(p => p.action).sort(), ['photo', 'room:arcade', 'view']);
});

test('at the view both hands rest on the parapet', () => {
  const s = roofStations.find(item => item.id === 'view'), marker = '#ff00ff';
  for (const frame of [0, 1, 2, 3]) {
    const ctx = recorder();
    drawPose(ctx, { ...looks.taylor, hand: marker }, { kind: s.pose, direction: s.facing, frame }, s.anchor.x, s.anchor.y);
    const hands = [...ctx.pixels].filter(([, c]) => c === marker).map(([k]) => k.split(',').map(Number));
    for (const target of s.hands) assert.ok(hands.some(([x, y]) => Math.abs(x - target.x) <= 4 && Math.abs(y - target.y) <= 3), `frame ${frame} misses ${target.x},${target.y}`);
  }
});

test('stepping down the hatch leaves once, and coming up out of it lands on the deck', () => {
  const life = new RoofLife(), point = scenes.rooftop.points.find(p => p.id === 'exit');
  let left = 0;
  life.use({ x: point.x - 60, y: point.y }, point, () => left++);
  const states = new Set();
  for (let t = 0; t < 10 && !left; t += 1 / 60) { life.step(1 / 60); states.add(life.player.state); }
  assert.equal(left, 1);
  assert.ok(states.has('lowering'), 'Taylor steps down into the opening first');
  const up = new RoofLife();
  up.arriveFromStairs();
  for (let t = 0; t < 3 && up.player; t += 1 / 60) up.step(1 / 60);
  assert.equal(up.player, null);
  assert.deepEqual({ x: up.finished.x * 2, y: up.finished.y * 2 }, { x: point.x, y: point.y });
});
