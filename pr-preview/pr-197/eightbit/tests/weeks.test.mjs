import test from 'node:test';
import assert from 'node:assert/strict';
import { cast } from '../cast.js';
import { weeks } from '../week-plan.js';
import { fishers, waveSessions, raftDays, tubeDays } from '../river-life.js';
import { ArcadeLife, arcadeRoom, regularWeeks, regularIn } from '../arcade-room.js';
import { hiddenStates } from '../proof/sim.js';

// Every person in town has a week mapped out day by day, Monday to Sunday, and it isn't the same
// every day (scene rule 15). Whoever gets added, to the cast, the river or the arcade, needs one.
const surferSlots = { kai: 0, mia: 1, leo: 2, jess: 'k' };
const riverWeeks = {
  ...Object.fromEntries(fishers.map(f => [f.id, f.hours])),
  ...Object.fromEntries(Object.entries(surferSlots).map(([id, slot]) => [id, waveSessions.map(day => day.filter(([, , crew]) => crew.includes(slot)).map(([from, to]) => [from, to]))])),
  bo: raftDays, cy: raftDays,
};
const weekOf = id => weeks[id] || riverWeeks[id] || regularWeeks[id];
function mapped(who, week) {
  assert.ok(Array.isArray(week) && week.length === 7, `${who} has no week`);
  assert.ok(new Set(week.map(day => JSON.stringify(day))).size >= 2, `${who} does the same thing every day`);
}

test('everyone in the cast has a week mapped day by day', () => {
  for (const person of cast) mapped(person.id, weekOf(person.id));
});

test('the arcade regulars, the raft and the tubers have weeks too, with days off', () => {
  for (const [id] of arcadeRoom.cast) mapped(id, weekOf(id));
  for (const [id, week] of Object.entries(regularWeeks)) assert.ok(week.includes(null), `${id} never has a day off`);
  mapped('the raft', raftDays); assert.ok(raftDays.includes(null));
  mapped('the tubers', tubeDays); assert.ok(tubeDays.includes(null));
});

test('Walt is always on his bench, for everyone who stops by and for the pizza, doing something different each day', async () => {
  const { personMoment, townsfolk, places } = await import('../week.js');
  const { weekLength } = await import('../clock.js');
  const bench = places.bench1a;
  let visits = 0;
  for (let t = 0; t < weekLength * 2; t += 2000) {
    const walt = personMoment('walt', t);
    for (const p of townsfolk) {
      const m = personMoment(p.id, t);
      if (p.id === 'walt' || m.moving || !['waltSide', 'bench1b'].includes(m.place)) continue;
      visits++;
      assert.ok(walt.place === 'bench1a' && !walt.moving, `${p.id} came by and Walt wasn't there at ${t}`);
    }
    assert.ok(walt.place === 'bench1a' && !walt.moving && walt.x === bench.x && walt.y === bench.y, `Walt left his bench at ${t}`);
  }
  assert.ok(visits > 100);
});

test('the regulars walk out the door when their hours are up and come back in it when they start', () => {
  const life = new ArcadeLife(), seen = new Map(Object.keys(regularWeeks).map(id => [id, []]));
  // Monday 8 pm to Tuesday afternoon: Jo heads home at half past nine and is back at three
  for (let ms = 0; ms < 320000; ms += 1000 / 30) {
    life.lifeTime = ms; life.step(1 / 30);
    for (const r of life.regulars) {
      if (!seen.has(r.id)) continue;
      const states = seen.get(r.id);
      if (states.at(-1) !== r.state) states.push(r.state);
      // nobody is in the room outside their hours unless they're on their way out
      if (!regularIn(r.id, ms) && !hiddenStates.has(r.state)) assert.ok(!r.loop, `${r.id} still playing at ${ms}`);
    }
  }
  const jo = seen.get('jo').join(' ');
  assert.match(jo, /toExit gone outside idle/, jo);
  assert.equal(life.regulars.find(r => r.id === 'jo').state === 'gone', false);
});
