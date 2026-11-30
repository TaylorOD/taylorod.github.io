import test from 'node:test';
import assert from 'node:assert/strict';
import { looks, drawPose } from '../proof/people.js';
import { house, houseStations, houseObstacles, scoutAt, scoutBed } from '../proof/house.js';
import { scoutMoment } from '../scout.js';
import { discoveries } from '../hunt.js';
import { HouseLife } from '../house-room.js';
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

test('every house point stands on its station approach and can be reached from the door', () => {
  const scene = scenes.cabin;
  for (const point of scene.points) {
    assert.ok(isWalkable(scene, point.x, point.y), point.id);
    assert.ok(findPath(scene, scene.spawn, point).length, `${point.id} route`);
    if (!point.station) continue;
    const s = houseStations.find(item => item.id === point.station);
    assert.deepEqual({ x: point.x, y: point.y }, { x: s.approach.x * 2, y: s.approach.y * 2 }, point.id);
  }
  assert.deepEqual(scene.points.map(p => p.action).sort(), ['about', 'books', 'pets', 'room:town']);
});

test('hands land on the keyboard, the shelf and Scout', () => {
  const marker = '#ff00ff';
  for (const s of houseStations) {
    for (const frame of [0, 1, 2, 3]) {
      const ctx = recorder();
      drawPose(ctx, { ...looks.taylor, hand: marker }, { kind: s.pose, direction: s.facing, frame }, s.anchor.x, s.anchor.y);
      const hands = [...ctx.pixels].filter(([, c]) => c === marker).map(([k]) => k.split(',').map(Number));
      for (const target of s.hands) assert.ok(hands.some(([x, y]) => Math.abs(x - target.x) <= 4 && Math.abs(y - target.y) <= 3), `${s.id} frame ${frame} misses ${target.x},${target.y}`);
    }
  }
});

test('the desk chair seat sits inside its own collision', () => {
  const s = houseStations.find(item => item.id === 'desk-chair'), [x, y, w, h] = s.collision;
  assert.ok(s.anchor.x >= x && s.anchor.x <= x + w && s.anchor.y >= y && s.anchor.y <= y + h);
});

test('the hidden friend on the bookshelf sits in the gap left for it', () => {
  const friend = discoveries.find(d => d.room === 'cabin');
  assert.ok(friend.x / 2 >= 199 && friend.x / 2 <= 212 && Math.abs(friend.y / 2 - 129) < 2);
});

test('Scout is on the bed exactly when the town says Scout is home', () => {
  for (let time = 0; time < 200000; time += 250) {
    const town = scoutMoment(time), home = scoutAt(time);
    assert.equal(home.home, town.indoors, `at ${time}`);
    if (home.home && !home.walking) assert.deepEqual({ x: home.x, y: home.y }, scoutBed);
  }
});

test('sitting at the desk opens about once, and getting up comes back to the approach', () => {
  const life = new HouseLife(), point = scenes.cabin.points.find(p => p.id === 'about');
  let opened = 0;
  life.use({ x: point.x - 40, y: point.y }, point, () => opened++);
  for (let t = 0; t < 10 && !opened; t += 1 / 60) life.step(1 / 60);
  assert.equal(opened, 1);
  assert.equal(life.player.state, 'using');
  life.release();
  for (let t = 0; t < 2 && life.player; t += 1 / 60) life.step(1 / 60);
  assert.equal(life.player, null);
  assert.deepEqual({ x: life.finished.x * 2, y: life.finished.y * 2 }, { x: point.x, y: point.y });
  assert.ok(houseObstacles().length > 8 && house.bounds.length === 4);
});

test('Scout naps on her bed, naps on the green chair, or plays with her ball, and comes to her bed to be petted', async () => {
  const { scoutPlan, spots } = await import('../house-room.js');
  const kinds = new Set();
  for (let t = 0; t < 600000; t += 500) { const p = scoutPlan(t); if (p.activity !== 'away') kinds.add(p.activity); }
  assert.deepEqual([...kinds].sort(), ['leave', 'napBed', 'napChair', 'play']);
  // the start of a chair visit with Leah out the whole time
  const chairAt = (() => { for (let t = 50; t < 2520000; t += 50) if (scoutPlan(t).activity === 'napChair' && scoutPlan(t - 50).activity !== 'napChair' && scoutPlan(t + 9000).activity === 'napChair') return t; })();
  const sim = (start, seconds, each) => { const life = new HouseLife(); life.lifeTime = start; for (let t = 0; t < seconds; t += 1 / 60) { life.lifeTime += 1000 / 60; life.step(1 / 60); each?.(life); } return life; };
  // a chair visit ends up asleep on the seat
  const chair = sim(chairAt - 400, 8);
  assert.equal(chair.scout.where, 'seat'); assert.equal(chair.scout.mode, 'nap');
  // a ball visit: the ball rolls to several spots, she bows, and it ends back by her bed
  const seen = new Set(), modes = new Set();
  const play = sim(100645 - 400, 14, l => { seen.add(`${Math.round(l.ball.x)},${Math.round(l.ball.y)}`); modes.add(l.scout.mode); });
  assert.ok(seen.size > 20, 'the ball moves around');
  for (const m of ['bow', 'run', 'carry']) assert.ok(modes.has(m), m);
  assert.equal(play.scout.where, 'bed'); assert.ok(!play.ball.held);
  assert.ok(Math.hypot(play.ball.x - spots.ballRest.x, play.ball.y - spots.ballRest.y) < 14);
  // petting while she naps on the chair brings her over to the bed, awake
  const pet = sim(chairAt - 400, 8);
  const point = scenes.cabin.points.find(p => p.id === 'pets');
  pet.use({ x: point.x, y: point.y }, point, () => {});
  for (let t = 0; t < 6; t += 1 / 60) { pet.lifeTime += 1000 / 60; pet.step(1 / 60); }
  assert.equal(pet.scout.where, 'bed'); assert.equal(pet.scout.mode, 'awake');
});

test('when Leah is home the green chair is hers and the ball stays clear of her', async () => {
  const { scoutPlan, playSpotsFor } = await import('../house-room.js');
  const { leahAtHome, leahSpots } = await import('../leah-home.js');
  let together = 0;
  for (let t = 0; t < 2520000; t += 1000) {
    if (!leahAtHome(t)) continue;
    const plan = scoutPlan(t);
    assert.notEqual(plan.activity, 'napChair', `Scout on Leah's chair at ${t}`);
    if (plan.activity !== 'away') together++;
    for (const s of playSpotsFor(t)) for (const l of leahSpots) assert.ok(Math.hypot(s.x - l.x, s.y - l.y) > 30, `ball spot ${s.x},${s.y} by Leah`);
  }
  assert.ok(together > 0, 'they are home together sometimes');
});
