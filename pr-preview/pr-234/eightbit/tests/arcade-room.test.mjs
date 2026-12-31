import test from 'node:test';
import assert from 'node:assert/strict';
import { person } from '../art.js';
import { looks, standing } from '../proof/people.js';
import { objects, stations } from '../proof/room.js';
import { ArcadeLife } from '../arcade-room.js';
import { scenes, isWalkable, findPath } from '../scenes.js';

function recorder() {
  const pixels = new Map(), stack = [];
  let t = { x: 0, y: 0, s: 1 };
  return {
    pixels, fillStyle: '#000', globalAlpha: 1,
    save() { stack.push({ ...t }); }, restore() { t = stack.pop(); },
    translate(x, y) { t.x += x * t.s; t.y += y * t.s; }, scale(s) { t.s *= s; },
    fillRect(x, y, w, h) { for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) pixels.set(`${t.x + (x + xx) * t.s},${t.y + (y + yy) * t.s}`, this.fillStyle); },
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, fillText() {},
  };
}

test('carrying the pizza matches the ac1533b drawing, with the P on the pixel grid', () => {
  for (const direction of ['down', 'left', 'right', 'up']) for (const time of [0, 110, 220, 330]) {
    const ref = recorder(), proof = recorder();
    person(ref, 0, 0, direction, true, time, true, 1);
    standing(proof, looks.taylor, direction, Math.floor(time / 110) % 4, true);
    const body = [...ref.pixels].filter(([, color]) => color !== '#192f3655');
    const letter = [...proof.pixels].filter(([, color]) => color === '#9b5f4b');
    for (const [key, color] of body) {
      if (proof.pixels.get(key) === '#9b5f4b') continue;
      assert.equal(proof.pixels.get(key), color, `${direction} ${time} ${key}`);
    }
    assert.equal(proof.pixels.size, body.length, `${direction} ${time}`);
    assert.equal(letter.length, direction === 'up' ? 0 : 8, 'the P is drawn on the box');
  }
});

test('every arcade point that seats the player sits on its station approach', () => {
  const scene = scenes.arcade;
  for (const point of scene.points.filter(p => p.station)) {
    const s = stations.find(item => item.id === point.station);
    assert.deepEqual({ x: point.x, y: point.y }, { x: s.approach.x * 2, y: s.approach.y * 2 }, point.id);
    assert.ok(isWalkable(scene, point.x, point.y), point.id);
    assert.ok(findPath(scene, scene.spawn, point).length, `${point.id} route`);
  }
  assert.equal(scene.points.filter(p => p.action.startsWith('project:')).length, 8);
});

test('a regular in the seat wraps up, the player waits a turn, sits, and gets up after the project closes', () => {
  const life = new ArcadeLife();
  let jo;
  for (let t = 0; t < 120 && !(jo = life.regulars.find(r => r.state === 'using' && r.station.id.startsWith('stool-'))); t += 1 / 60) life.step(1 / 60);
  assert.ok(jo, 'someone sits down at a cabinet');
  const id = jo.station.id.slice(6), point = scenes.arcade.points.find(p => p.id === id);
  let opened = 0;
  life.use({ x: point.x + 60, y: point.y + 12 }, point, () => opened++);
  const states = new Set();
  for (let t = 0; t < 20 && !opened; t += 1 / 60) { life.step(1 / 60); states.add(life.player.state); }
  assert.ok(states.has('waiting'), 'the player waits beside the stool');
  assert.equal(opened, 1);
  assert.equal(life.player.state, 'using');
  assert.equal(life.stations.get(`stool-${id}`).occupant, 'player');
  for (let t = 0; t < 5; t += 1 / 60) life.step(1 / 60);
  assert.equal(life.player.state, 'using', 'the player stays seated while the project is open');
  assert.equal(opened, 1);
  life.release();
  for (let t = 0; t < 2 && life.player; t += 1 / 60) life.step(1 / 60);
  assert.equal(life.player, null);
  assert.deepEqual({ x: life.finished.x * 2, y: life.finished.y * 2 }, { x: point.x, y: point.y });
});

test('regulars never walk through each other or a player standing still, never get stuck, and Sam stays behind the bar', () => {
  const bar = objects.find(o => o.id === 'bar');
  // Standing in the walkway by the cabinets, by the bar, by the stairs, and out of the room.
  for (const you of [{ x: 300, y: 400 }, { x: 420, y: 300 }, { x: 230, y: 330 }, { x: 560, y: 440 }, { x: -500, y: -500 }]) {
    const life = new ArcadeLife(), still = new Map();
    for (let t = 0; t < 120; t += 1 / 60) {
      life.step(1 / 60, true, { ...you, walking: false });
      const people = [...life.regulars, { id: 'you', x: you.x / 2, y: you.y / 2, state: 'idle' }];
      for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) {
        const a = people[i], b = people[j];
        if ([a, b].some(p => ['upstairs', 'climbing'].includes(p.state))) continue;
        assert.ok(!(Math.abs(a.x - b.x) < 12 && Math.abs(a.y - b.y) < 5), `${a.id} and ${b.id} overlap at ${t.toFixed(2)}s with the player at ${you.x},${you.y}`);
      }
      for (const r of life.regulars) {
        const key = `${r.state}|${r.x.toFixed(1)},${r.y.toFixed(1)}`, s = still.get(r.id);
        if (!s || s.key !== key) still.set(r.id, { key, since: t });
        else assert.ok(['using', 'waiting', 'idle'].includes(r.state) || t - s.since < 8, `${r.id} stuck ${key}`);
      }
      const sam = life.regulars.find(r => r.id === 'sam');
      assert.ok(sam.x < bar.side.x && sam.y > bar.counter.front, 'Sam stays in the lower part of the L');
    }
  }
});