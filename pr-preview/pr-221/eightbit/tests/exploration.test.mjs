import test from 'node:test';
import assert from 'node:assert/strict';
import { canEnter, hitTest, nearbyPath } from '../navigation.js';
import { scenes, isWalkable } from '../scenes.js';

test('rooftop access requires the completed delivery', () => {
  for (const pizza of ['none', 'carrying', undefined]) assert.equal(canEnter('rooftop', { pizza }), false);
  assert.equal(canEnter('rooftop', { pizza: 'delivered' }), true);
  assert.equal(canEnter('arcade', {}), true);
});

test('the rooftop is reached through the arcade stairs, with no ladder outside', () => {
  assert.equal(scenes.town.points.find(point => point.id === 'roof'), undefined);
  assert.equal(hitTest(scenes.town, { x: 1420, y: 500 }).id, 'arcade');
  assert.equal(hitTest(scenes.town, { x: 1304, y: 500 }).id, 'arcade');
  assert.equal(hitTest(scenes.town, { x: 1416, y: 200 }).id, 'cabin');
});

test('a blocked ground tap finds a nearby reachable tile', () => {
  const path = nearbyPath(scenes.town, scenes.town.spawn, { x: 200, y: 640 });
  assert.ok(path.length);
  assert.ok(path.every(point => isWalkable(scenes.town, point.x, point.y)));
  assert.ok(Math.hypot(path.at(-1).x - 200, path.at(-1).y - 640) < 60);
});

test('the indoor stairs connect the arcade and roof with clear landings', () => {
  const stair = scenes.arcade.points.find(point => point.id === 'roof');
  assert.equal(stair.action, 'roof');
  assert.equal(hitTest(scenes.arcade, { x: 680, y: 420 }).id, 'roof');
  assert.ok(isWalkable(scenes.arcade, stair.x, stair.y));
  assert.equal(scenes.rooftop.points.find(point => point.id === 'exit').action, 'room:arcade');
});

test('the pizza directions send the player to the bench the neighbor is on', async () => {
  const { readFileSync } = await import('node:fs');
  const { bridge, townThings } = await import('../proof/town.js');
  const { stations } = await import('../proof/room.js');
  const copy = readFileSync(new URL('../portfolio.js', import.meta.url), 'utf8');
  const neighbor = scenes.town.points.find(point => point.action === 'delivery');
  const arcade = scenes.town.points.find(point => point.id === 'arcade');
  // The neighbor's bench is west of the bridge. Another river bench is much nearer the arcade.
  assert.ok(neighbor.x < bridge.x0);
  const riverBenches = townThings.filter(thing => thing.kind === 'bench' && thing.base < bridge.top + 10).map(thing => thing.box[0] + thing.box[2] / 2);
  const nearest = riverBenches.sort((a, b) => Math.abs(a - arcade.x) - Math.abs(b - arcade.x))[0];
  assert.ok(Math.abs(nearest - neighbor.x) > 300, 'the bench nearest the arcade is a different one');
  assert.doesNotMatch(copy, /left of the arcade|town bench/);
  assert.ok((copy.match(/river bench, west of the bridge/g) || []).length >= 3);
  // The order waits at the bar, which is what the room calls it.
  assert.ok(stations.some(station => station.id === 'bar-front'));
  assert.doesNotMatch(copy, /coin counter/);
});
