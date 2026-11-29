import test from 'node:test';
import assert from 'node:assert/strict';
import { createResidents, updateResidents } from '../residents.js';
import { scenes, isWalkable } from '../scenes.js';

test('a stationary player cannot block neighbors in town or the arcade', () => {
  for (const room of ['town', 'arcade']) {
    const y = room === 'town' ? 576 : 352;
    for (const direction of [-1, 1]) {
      const resident = { ...createResidents()[0], room, x: 384 - direction * 40, y,
        stop: 0, hidden: 0, route: [{ x: 384 + direction * 40, y }], speed: 40 };
      const player = { x: 384, y };
      for (let tick = 0; tick < 120; tick++) updateResidents([resident], scenes[room], 1 / 60, player, room);
      assert.ok(direction * (resident.x - player.x) > 35);
    }
  }
});

test('town residents keep to reachable routes for a full walk cycle', () => {
  const residents = createResidents(scenes.town, 'town');
  assert.equal(residents.length, 9);
  assert.ok(residents.some(person => person.look.cane));
  const visited = new Set();
  for (let tick = 0; tick < 18000; tick++) {
    updateResidents(residents, scenes.town, 1 / 60, { x: -100, y: -100 });
    residents.forEach(person => visited.add(person.room));
    for (const person of residents) assert.ok(person.seated || isWalkable(scenes[person.room], person.x, person.y));
  }
  assert.ok(visited.has('arcade'));
  assert.ok(!visited.has('workshop'));
  assert.equal(scenes.workshop, undefined);
  assert.ok(!visited.has('cabin'));
});


test('neighbors rest, chat, go home through the Wilma and return after dawn', () => {
  const residents = createResidents(), activities = new Set();
  for (let tick = 0; tick < 36000; tick++) {
    const time = tick * 1000 / 60;
    updateResidents(residents, scenes.town, 1 / 60, { x: -100, y: -100 }, 'town', time);
    for (const resident of residents) {
      if (resident.resting) activities.add(resident.resting);
      if (resident.home) { assert.equal(resident.x, 144); assert.equal(resident.y, 576); }
    }
    assert.ok(residents.filter(r=>r.resting==='sit').length <= 1);
    if (tick === 13000) assert.ok(residents.filter(r => r.home).length >= 5);
    if (tick === 17000) assert.equal(residents.filter(r => r.home).length, 0);
  }
  assert.ok(activities.has('sit'));
  assert.ok(activities.has('talk'));
});

test('arcade visitors play every cabinet and stop playing when they leave', () => {
  const residents = createResidents(), games = new Set(['snowcrust', 'sweat']);
  for (let tick = 0; tick < 36000; tick++) {
    updateResidents(residents, scenes.town, 1 / 60, { x: -100, y: -100 });
    for (const resident of residents) {
      if (resident.playing) {
        assert.equal(resident.room, 'arcade');
        assert.equal(resident.direction, 'up');
        assert.ok(resident.stop > 0);
        games.add(resident.game.id);
        assert.equal(residents.filter(other => other.playing && other.game.id === resident.game.id).length, 1);
      }
    }
  }
  assert.deepEqual([...games].sort(), ['lilgotchi', 'snowcrust', 'relay', 'fight', 'sweat', 'moonbean', 'reachoutt'].sort());
});

test('neighbors never stop on top of each other, and passers by keep a step apart in depth', () => {
  const residents = createResidents(), player = { x: 896, y: 576 };
  let close = 0, checks = 0;
  for (let tick = 0; tick < 30000; tick++) {
    updateResidents(residents, scenes.town, 1 / 60, player, 'town', 60000 + tick * 1000 / 60);
    if (tick % 20) continue;
    const here = residents.filter(r => r.room === 'town' && !r.home && !r.hidden).map(r => ({ ...r, y: r.seated || r.resting === 'sit' ? 648 : r.y }));
    for (const [i, a] of here.entries()) for (const b of here.slice(i + 1)) {
      const stacked = Math.abs(a.x - b.x) < 24 && Math.abs(a.y - b.y) < 3;
      if (!a.walking && !b.walking) assert.ok(!stacked, `${a.townLook?.name} and ${b.townLook?.name} at ${Math.round(a.x)},${Math.round(a.y)}`);
      checks++; if (stacked) close++;
    }
  }
  // only a brief brush now and then, like two neighbors going in the arcade door together
  assert.ok(close / checks < .001, `${close} of ${checks}`);
});
