import test from 'node:test';
import assert from 'node:assert/strict';
import { campusScale } from '../campus-life.js';
import { scenes, findPath } from '../scenes.js';
import { route } from '../week.js';

test('the campus trail reaches the entrance from main street', () => {
  const path = findPath(scenes.town, scenes.town.spawn, { x: 432, y: 304 });
  assert.ok(path.length);
  assert.deepEqual(path.at(-1), { x: 432, y: 304 });
  assert.equal(findPath(scenes.town, scenes.town.spawn, { x: 432, y: 240 }).length, 0);
});

test('people walking up to campus get smaller toward the door and are full size on the street', () => {
  const up = route('basal', 'campus').points;
  assert.deepEqual([up.at(-1).x, up.at(-1).y], [436, 304]);
  assert.ok(campusScale(436, 304) < .3);
  assert.ok(campusScale(432, 304) < campusScale(412, 560));
  assert.equal(campusScale(432, 579), 1);
  assert.equal(campusScale(512, 488), 1);
});
