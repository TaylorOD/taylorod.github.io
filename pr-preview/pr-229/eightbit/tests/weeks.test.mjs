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

test('Walt is on his bench all day and all evening, for everyone who stops by and for the pizza, and walks home for a few hours late at night', async () => {
  const { personMoment, townsfolk, places } = await import('../week.js');
  const { weekLength, clock } = await import('../clock.js');
  const { waltOnBench, waltIsHere, neighborNear } = await import('../neighbors.js');
  const bench = places.bench1a, step = 500;
  const there = walt => walt.place === 'bench1a' && !walt.moving && !walt.inside && walt.x === bench.x && walt.y === bench.y;
  // each night counts from the evening he leaves to the morning he's back
  const nights = Array.from({ length: 14 }, () => ({ away: 0, home: 0 }));
  let visits = 0, met = 0;
  for (let t = 0; t < weekLength * 2; t += step) {
    const walt = personMoment('walt', t), c = clock(t);
    assert.equal(waltOnBench(t), there(walt));
    for (const p of townsfolk) {
      const m = personMoment(p.id, t);
      if (p.id === 'walt' || m.moving || !['waltSide', 'bench1b'].includes(m.place)) continue;
      visits++;
      assert.ok(there(walt), `${p.id} came by and Walt wasn't there at ${t}`);
    }
    // from seven in the morning until eleven at night he's on his bench, every day and in any weather
    if (c.hour >= 7 && c.hour < 23) assert.ok(there(walt), `Walt left his bench on ${c.dayName} at ${c.hour.toFixed(2)}`);
    if (there(walt)) continue;
    const night = nights[c.week * 7 + c.day - (c.hour < 12 ? 1 : 0)];
    if (!night) continue;
    night.away += step;
    if (walt.inside) { night.home += step; assert.ok(walt.place === 'wilma' && walt.act === 'home', 'the only door he goes in is his own'); continue; }
    // out on the path he can be talked to where he is, and it's his own conversation, not a hello
    const near = neighborNear({ x: walt.x, y: walt.y }, t);
    assert.deepEqual([near.id, near.label, near.action], ['walt', 'talk to Walt', 'delivery']);
    assert.ok(waltIsHere({ x: walt.x + 20, y: walt.y }, t) && !waltIsHere({ x: bench.x, y: bench.y + 200 }, t));
    met++;
  }
  assert.ok(visits > 400 && met > 1000);
  // every night he walks home to the Wilma, is in for a while and walks back: off the bench for
  // under two minutes of the six a day lasts
  for (const [n, night] of nights.slice(0, 13).entries()) {
    assert.ok(night.home >= 8000 && night.home <= 20000, `night ${n}: home for ${night.home / 1000}s`);
    assert.ok(night.away > 100000 && night.away < 118000, `night ${n}: off the bench for ${night.away / 1000}s`);
  }
  // with the town held still for reduced motion it's Monday at eleven at night, and he's there
  assert.ok(there(personMoment('walt', 108000)) && waltIsHere({ x: 0, y: 0 }, 108000));
});

test('Fern teaches up at the university Tuesday to Friday, and the bike stays at Basal', async () => {
  const { timeline, places } = await import('../week.js');
  const { clock } = await import('../clock.js');
  const line = timeline('fern', 0, true), on = day => line.filter(s => s.day === day);
  for (const day of [1, 2, 3, 4]) {
    const steps = on(day), [coffee, lecture] = steps, ride = steps.at(-1), pickUp = steps.at(-2);
    // in by bike to Basal's door, then up the avenue on foot to the campus door
    assert.deepEqual([coffee.act, coffee.place, coffee.move], ['coffee', 'basal', 'bike'], `day ${day}`);
    assert.deepEqual([lecture.act, lecture.place, lecture.move], ['class', 'campus', undefined], `day ${day}`);
    assert.ok(places.campus.door && lecture.route.points.some(p => p.x === 434 && p.y < 500), 'up University Avenue');
    // she's up there for the middle of the day, then walks down, picks the bike up and rides home
    const down = steps[2];
    assert.ok(clock(lecture.arrive).hour < 13 && clock(down.start).hour >= 13, `day ${day}: in class from ${clock(lecture.arrive).hour.toFixed(1)} to ${clock(down.start).hour.toFixed(1)}`);
    assert.deepEqual([pickUp.act, pickUp.place, pickUp.move], ['coffee', 'basal', undefined]);
    assert.deepEqual([ride.act, ride.place], ['bike', 'eastLow']);
  }
  // nothing of hers ever rides up the avenue: the bike isn't drawn at that distance
  for (const s of line) if (s.act === 'bike' || s.move === 'bike') assert.ok(s.route.points.every(p => p.y > 560), `${s.act} to ${s.place} on day ${s.day}`);
  // Monday there's no class, and no day of the week is empty any more
  assert.ok(!on(0).some(s => s.act === 'class'));
  for (let day = 0; day < 7; day++) assert.ok(on(day).length >= 2, `Fern has nothing on day ${day}`);
});

test('Fern and Rob live together, and are out together on Thursday, Saturday and Sunday around his shifts', async () => {
  const { timeline, personMoment } = await import('../week.js');
  const { castById } = await import('../cast.js');
  const { clock, timeAt } = await import('../clock.js');
  assert.equal(castById.fern.home, 'eastLow'); assert.equal(castById.rob.home, castById.fern.home);
  const fern = timeline('fern', 0, true), rob = timeline('rob', 0, true), hour = t => clock(t).hour;
  const step = (line, day, act, place) => line.find(s => s.day === day && s.act === act && s.place === place);
  // nights on Tuesday and Wednesday: out east in the evening and home at dawn
  for (const day of [1, 2]) {
    const out = step(rob, day, 'bike', 'east'), home = rob[rob.indexOf(out) + 1];
    assert.ok(hour(out.arrive) > 19 && hour(out.arrive) < 20 && home.place === 'eastLow' && Math.abs(hour(home.start) - 6) < .01, `night shift on day ${day}`);
    for (const h of [21, 23, 2, 5]) { const m = personMoment('rob', timeAt(h < 12 ? day + 1 : day, h)); assert.ok(m.inside && m.place === 'east', `at the hospital at ${h}`); }
  }
  // Thursday he's home asleep all morning, then at Basal before she comes down from class, and
  // they leave it one behind the other
  assert.ok(!rob.some(s => s.day === 3 && hour(s.start) > 7 && hour(s.start) < 15));
  const hers = fern.filter(s => s.day === 3 && s.act === 'coffee').at(-1), his = step(rob, 3, 'coffee', 'basal');
  assert.ok(his.arrive < hers.arrive, 'he is there first');
  const rideHers = fern[fern.indexOf(hers) + 1], rideHis = rob[rob.indexOf(his) + 1];
  assert.deepEqual([rideHers.place, rideHis.place], ['eastLow', 'eastLow']);
  assert.ok(rideHis.start - rideHers.start > 500 && rideHis.start - rideHers.start < 1200, `he sets off ${Math.round(rideHis.start - rideHers.start)}ms after her`);
  assert.equal(rideHis.speed, rideHers.speed);
  // Saturday they walk up to the game together, and Sunday is brunch and the wave, the two of them
  for (const [day, act, place] of [[5, 'game', 'stadium'], [6, 'coffee', 'basal'], [6, 'watchSurf', null]]) {
    const a = fern.find(s => s.day === day && s.act === act), b = rob.find(s => s.day === day && s.act === act);
    assert.equal(b.with, 'fern', `${act} on day ${day}`);
    assert.ok(Math.abs(a.arrive - b.arrive) < 1500 && (!place || (a.place === place && b.place === place)), `${act} on day ${day}`);
  }
  // and no day of his week is empty or only a ride through town
  for (let day = 0; day < 7; day++) assert.ok(rob.some(s => s.day === day), `Rob has nothing on day ${day}`);
  assert.ok(rob.some(s => s.act === 'games' && s.place === 'arcade') && rob.filter(s => s.act === 'coffee').length >= 3);
});

test('Theo has things of his own: the bridge on Friday and Sunday with his dad', async () => {
  const { timeline } = await import('../week.js');
  const theo = timeline('theo', 0, true), pip = timeline('pip', 0, true), ray = timeline('ray', 0, true);
  const friday = theo.find(s => s.day === 4 && s.act === 'watchRiver');
  assert.ok(friday && friday.place === 'bridge1' && pip.some(s => s.day === 4 && s.place === 'bridge2'), 'Pip waits at the rail with him');
  const sunday = theo.filter(s => s.day === 6);
  assert.ok(sunday.length >= 4 && sunday.every(s => s.with === 'ray'), 'Sunday he goes with his dad');
  assert.deepEqual(sunday.filter(s => s.act !== 'home').map(s => s.act), ['watchRiver', 'watchSurf']);
  assert.ok(!sunday.some(s => s.place === 'books') && pip.some(s => s.day === 6 && s.place === 'books'), 'and Pip goes to the shop with their mom');
  for (const s of sunday.filter(s => s.act !== 'home')) assert.ok(ray.some(r => r.day === 6 && r.act !== 'home' && Math.abs(r.arrive - s.arrive) < 4000), 'Ray is right there');
  // the rest of the week he's a step behind Pip or his mom, never out alone
  for (const s of theo) assert.ok(['pip', 'mina', 'ray'].includes(s.with), `Theo is out alone on day ${s.day}`);
});

test('the stories of the river folk agree with their sessions', () => {
  const sessionsOf = slot => waveSessions.map(day => day.filter(([, , crew]) => crew.includes(slot)));
  // Kai surfs every evening and works weekdays at Runner's Edge in between: nothing of his
  // on a weekday from half past nine to four
  const kai = sessionsOf(0);
  for (const [day, sessions] of kai.entries()) {
    assert.ok(sessions.some(([, to]) => to >= 20), `Kai has no evening session on day ${day}`);
    if (day < 5) for (const [from, to] of sessions) assert.ok(to <= 9.5 || from >= 16, `Kai is on the wave from ${from} to ${to} on day ${day}, when he's at the shop`);
  }
  assert.match(cast.find(p => p.id === 'kai').job, /every day.*weekdays at Runner's Edge/);
  // Mia is at the hospital Tuesday and Thursday, and Leo's bar has him early Sunday, Monday and Thursday
  assert.deepEqual(sessionsOf(1).map(day => day.length > 0), [true, false, true, false, true, true, true]);
  assert.deepEqual(sessionsOf(2).map(day => day.length > 0), [false, true, true, false, true, true, false]);
  for (const day of sessionsOf(2)) for (const [, to] of day) assert.ok(to <= 21.5, 'Leo is out of the water in time for the late shift');
  // Jess always has the wave to herself
  for (const day of waveSessions) for (const [, , crew] of day) if (crew.includes('k')) assert.deepEqual(crew, ['k']);
  // Bo and Cy run six days a week, Wednesday off, and say so
  assert.deepEqual(raftDays.map(Boolean), [true, true, false, true, true, true, true]);
  assert.match(cast.find(p => p.id === 'bo').job, /six days a week/);
  assert.doesNotMatch(cast.map(p => p.job).join(' '), /every day in summer|works mornings/);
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
