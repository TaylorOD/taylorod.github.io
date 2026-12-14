import test from 'node:test';
import assert from 'node:assert/strict';
import { cast, castById, dressed } from '../cast.js';
import { weeks, places, activities, timeline, personMoment, townWeek, townsfolk, fixed, route, barKeeper } from '../week.js';
import { scoutWalksIn, scoutWalk } from '../scout-walks.js';
import { scoutMoment } from '../scout.js';
import { clock, weekLength, timeAt } from '../clock.js';
import { waveMoment } from '../river-life.js';
import { scenes, isWalkable } from '../scenes.js';
import { looks } from '../proof/people.js';

const week = (step, fn) => { for (let t = 0; t < weekLength; t += step) fn(t); };
const walkers = townsfolk.filter(p => !fixed[p.id]);

test('thirty one people, each with a name, a job or a place in life, and a look', () => {
  assert.equal(cast.length, 31);
  assert.equal(new Set(cast.map(p => p.name)).size, 31);
  for (const p of cast) assert.ok(p.job && p.job.length > 10, p.id);
  for (const p of townsfolk) assert.ok(p.look && p.look.skin && p.look.shirt, p.id);
  // the people asked for by name
  for (const id of ['steve', 'shirley', 'salad', 'julie', 'raven', 'dex', 'sam', 'lou', 'leah', 'gus']) assert.ok(castById[id], id);
  assert.equal(castById.steve.look.build, 'big'); assert.ok(castById.steve.look.glasses && castById.steve.look.long && !castById.steve.look.helmet);
  assert.equal(castById.shirley.look.build, 'slim');
  assert.ok(castById.leah.look.curls && /^#b/.test(castById.leah.look.hair));
  for (const k of ['flowing', 'eyes', 'brows', 'lips', 'blush', 'fitted']) assert.ok(castById.leah.look[k], `Leah ${k}`);
});

test('everyone in town has a full week that isn\'t the same day over and over', () => {
  for (const p of walkers) {
    assert.equal(weeks[p.id].length, 7, p.id);
    const distinct = new Set(weeks[p.id].map(day => JSON.stringify(day)));
    assert.ok(distinct.size >= 3, `${p.id} has only ${distinct.size} different days`);
  }
  // and no two days of the town are alike
  const days = Array.from({ length: 7 }, (_, d) => JSON.stringify(walkers.map(p => weeks[p.id][d])));
  assert.equal(new Set(days).size, 7);
  // every activity and place in the week is one the town knows
  for (const p of walkers) for (const day of weeks[p.id]) for (const outing of day) for (const [act, place] of outing.chain) {
    assert.ok(activities[act], `${p.id} does ${act}`); assert.ok(places[place], `${p.id} goes to ${place}`);
  }
});

test('every walk is over before the next thing starts, every week', () => {
  for (const p of walkers) for (const w of [0, 1, 2, 3]) {
    const line = timeline(p.id, w);
    line.forEach((s, i) => {
      const next = line[i + 1]?.start ?? line[0].start + weekLength;
      assert.ok(s.arrive <= next + 1, `${p.id} ${s.act} at ${s.place} on day ${s.day}`);
    });
  }
});

test('nobody stands where someone else is, and nobody walks on top of anyone for more than a moment', () => {
  const runs = new Map();
  week(250, t => {
    const out = townWeek(t).filter(m => !m.inside), seen = new Set();
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const a = out[i], b = out[j];
      if (!a.moving && !b.moving) assert.notEqual(a.place, b.place, `${a.id} and ${b.id} both at ${a.place}`);
      // close enough in depth that one doesn't read as in front of the other: only ever for a
      // moment, and a little longer for two people walking the same way side by side
      // on the walk to the stadium gate everyone is a quarter the size, so a quarter the room does
      const far = [a, b].every(m => m.x > 440 && m.x < 600 && m.y < 296) ? .25 : 1;
      const wide = (a.moving === 'bike' || b.moving === 'bike' ? 40 : 24) * far, key = `${a.id}+${b.id}`, dx = Math.abs(a.x - b.x);
      if (dx < wide && Math.abs((a.sortY ?? a.y) - (b.sortY ?? b.y)) < 6 * far) {
        seen.add(key); runs.set(key, (runs.get(key) || 0) + 1);
        const together = a.moving && b.moving && a.direction === b.direction && dx >= 8 * far;
        assert.ok(runs.get(key) <= (together ? 16 : 7), `${key} on top of each other at ${t}`);
      }
    }
    for (const key of runs.keys()) if (!seen.has(key)) runs.delete(key);
  });
});

test('people keep to the walkways and only vanish at a door or off the edge of town', () => {
  const doors = Object.values(places).filter(p => p.door);
  let last = new Map();
  week(100, t => {
    const now = new Map(townWeek(t).map(m => [m.id, m]));
    for (const [id, m] of now) {
      const before = last.get(id);
      if (m.moving && m.x > 8 && m.x < 1528 && m.step) {
        const d = (t - m.step.start) * m.step.speed;
        if (d > 24 && d < m.step.route.length - 24) assert.ok(isWalkable(scenes.town, m.x, m.y, 0) || Math.abs(m.y - 579) < 14, `${id} off the walkway at ${Math.round(m.x)},${Math.round(m.y)}`);
      }
      if (before && !before.inside && m.inside) assert.ok(before.x < 4 || before.x > 1532 || doors.some(dr => Math.hypot(dr.x - before.x, dr.y - before.y) < 14), `${id} vanished at ${Math.round(before.x)},${Math.round(before.y)}`);
      if (before && !before.inside && !m.inside) assert.ok(Math.hypot(m.x - before.x, m.y - before.y) < 20, `${id} jumped at ${t}`);
    }
    last = now;
  });
});

test('the shops, Basal, the bookshop, the arcade and the Wilma all get visitors who don\'t work there', () => {
  const staff = { basal: ['salad', 'julie'], books: ['mina'], sbg: ['lena'], arcade: ['sam', 'lou'], wilma: ['raven', 'dex', 'shirley', 'walt', 'wren', 'lena'], runners: ['june'] };
  const visitors = Object.fromEntries(Object.keys(staff).map(k => [k, new Set()]));
  for (const p of walkers) for (const s of timeline(p.id)) if (visitors[s.place] && !staff[s.place].includes(p.id) && activities[s.act].inside) visitors[s.place].add(p.id);
  for (const [place, who] of Object.entries(visitors)) assert.ok(who.size >= 1, `nobody visits ${place}`);
  assert.ok(visitors.wilma.size >= 5 && visitors.arcade.size >= 5 && visitors.basal.size >= 4);
});

test('Basal takeout gets eaten around town, and people watch the surfers when someone is riding', () => {
  const eaten = new Set();
  let riding = 0, empty = 0;
  week(500, t => {
    for (const m of townWeek(t)) {
      if (m.act === 'eat' || m.act === 'eatStand') eaten.add(m.place);
      if (m.act === 'watchSurf' && !m.moving && !m.inside) waveMoment(t).rider ? riding++ : empty++;
    }
  });
  assert.ok(eaten.size >= 5, `takeout eaten at ${[...eaten]}`);
  assert.ok(riding > 600 && empty < riding / 8, `watching ${riding} riding, ${empty} empty`);
  // from both sides of the river
  const spots = new Set(walkers.flatMap(p => timeline(p.id).filter(s => s.act === 'watchSurf').map(s => places[s.place].y > 700 ? 'south' : 'north')));
  assert.deepEqual([...spots].sort(), ['north', 'south']);
});

test('Steve rides out of town and back every day, Shirley jogs every day, and the run club goes at her pace', () => {
  for (let day = 0; day < 7; day++) {
    const steve = weeks.steve[day].flatMap(o => o.chain.map(c => c[1]));
    assert.ok(steve.includes('east') && steve.includes('west'), `Steve on day ${day}`);
    assert.ok(weeks.shirley[day].some(o => o.chain.some(c => c[0] === 'jog')), `Shirley on day ${day}`);
  }
  const club = timeline('shirley').find(s => s.day === 3 && s.outing === 17.6);
  for (const id of ['june', 'ivy']) {
    const theirs = timeline(id).find(s => s.day === 3 && s.outing === 17.6);
    assert.equal(theirs.speed, club.speed); assert.ok(theirs.start > club.start);
  }
});

test('Leah walks Scout most evenings, and Scout is with her and nowhere else', () => {
  for (const w of [0, 1, 5]) {
    const walks = scoutWalksIn(w);
    assert.equal(walks.length, 5);
    for (const walk of walks) {
      for (let t = walk.out + 500; t < walk.back - 500; t += 500) {
        const leah = personMoment('leah', t), scout = scoutMoment(t);
        assert.ok(scout.withLeah && !scout.indoors, 'Scout is off the hill');
        assert.ok(leah.inside ? leah.place === 'east' : leah.act === 'scout', `Leah is walking Scout at ${t}`);
      }
      assert.ok(!scoutMoment(walk.end + 1000).withLeah);
    }
  }
  assert.equal(scoutWalk(1000), null);
});

test('Sam opens the arcade and Lou takes the late shift', () => {
  const at = timeAt;
  assert.equal(barKeeper(at(0, 14)).name, 'Sam');
  assert.equal(barKeeper(at(0, 23)).name, 'Lou');
  assert.equal(barKeeper(at(2, 14)).name, 'Lou');
  assert.ok(dressed(castById.lou, 'work').apron);
});

test('everyone dresses for what they\'re doing', async () => {
  const { wardrobes } = await import('../wardrobe.js');
  const june = dressed(castById.june, 'jog');
  assert.equal(june.legs, 'skin');
  assert.notEqual(june.shirt, dressed(castById.june, null).shirt);
  assert.ok(dressed(castById.salad, 'work').apron);
  assert.deepEqual(dressed(castById.walt, 'work'), dressed(castById.walt, null));
  // Sam's apron is for behind the bar
  assert.ok(!dressed(castById.sam, null).apron && dressed(castById.sam, 'work').apron === looks.sam.apron);
  // every activity with an outfit has someone who changes for it
  for (const [id, a] of Object.entries(activities)) if (a.outfit) assert.ok(cast.some(p => p.outfits?.[a.outfit] || wardrobes[p.id]?.[a.outfit] !== undefined), id);
});

test('the walkways join up: everywhere can be reached from everywhere', () => {
  const ids = Object.keys(places);
  for (const a of ids) for (const b of ['wilma', 'arcade', 'cabin', 'campus', 'bench3a', 'eastLow']) {
    const r = route(a, b);
    assert.ok(r.length > 0 || a === b, `${a} to ${b}`);
    assert.ok(Number.isFinite(r.length));
  }
});
