import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cocoMoment, cocoStops, cocoHome, rounds, lap, stalk, catSpeed, drawCoco, preyMoments, preyTimes, birdMoments, drawBirdMoment, birdTime, birdDay,
  ospreyMoments, ospreyNestSpot, ospreyTrip, heronMoment, heronSpot, mallardMoments, robinMoments, robinSpots, robinScare, chickadeeMoments,
  chickadeePerches, magpieMoments, roofs, geeseMoments, eagleMoment, swallowMoments,
} from '../birds.js';
import { birdModels, birdPalettes, drawBird, cocoWalk, cocoSit, cocoStalk, cocoPounce, cocoSleep } from '../proof/birds-art.js';
import { townTrees, townThings, townBuildings } from '../proof/town.js';
import { riverTop, riverBottom } from '../proof/river-shape.js';
import { weekLength, clock } from '../clock.js';
import { places } from '../week.js';
const destinations = Object.values(places).filter(p => !p.door && !p.edge && !p.seat);
import { bearMoment, tubers, wave } from '../river-life.js';

// A canvas stand in that keeps every fill, and notes anything that would blur the grid.
function recorder() {
  const pixels = new Map(), problems = [];
  return {
    pixels, problems, fillStyle: '#000',
    fillRect(x, y, w, h) {
      if (![x, y, w, h].every(Number.isInteger)) problems.push(`fraction ${x},${y},${w},${h}`);
      if (!/^#[0-9a-f]{6}$/i.test(this.fillStyle)) problems.push(`color ${this.fillStyle}`);
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) pixels.set(`${x + xx},${y + yy}`, this.fillStyle);
    },
  };
}
const week = (step, fn) => { for (let time = 0; time < weekLength; time += step) fn(time); };
const inside = ([x, y, w, h], px, py) => px >= x && px < x + w && py >= y && py < y + h;
const overlaps = ([ax, ay, aw, ah], [bx, by, bw, bh]) => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
const nose = m => m.x + m.f * 15;

test('Hot Coco and every bird are drawn on whole pixels in flat colors', () => {
  const ctx = recorder();
  for (const [i, draw] of [cocoWalk, cocoSit, cocoStalk, cocoPounce, cocoSleep].entries()) draw(ctx, 100 + i * 40, 100, i % 2 ? 1 : -1, 1);
  for (const mode of ['sit', 'groom', 'watch']) cocoSit(ctx, 400, 100, 1, mode);
  for (const [species, poses] of Object.entries(birdModels)) for (const [pose, model] of Object.entries(poses)) {
    const frames = Array.isArray(model[0]) ? model.length : 1;
    for (let frame = 0; frame < frames; frame++) for (const f of [1, -1]) drawBird(ctx, species, pose, 200.4 + frame * 30, 300.6, f, frame);
  }
  week(997, time => { for (const b of birdMoments(time)) drawBirdMoment(ctx, b, time); drawCoco(ctx, cocoMoment(time), time); });
  assert.deepEqual([...new Set(ctx.problems)], []);
  // every letter in a bird map has a color in that bird's palette
  for (const [species, poses] of Object.entries(birdModels)) for (const model of Object.values(poses)) for (const row of (Array.isArray(model[0]) ? model.flat() : model))
    for (const ch of row) assert.ok(ch === '.' || birdPalettes[species][ch], `${species} has no color for ${ch}`);
});

test('every lap fits the waking day, at her own pace, and never runs a stop down to nothing', () => {
  for (const order of rounds) {
    const { parts, length, stretch } = lap(order);
    assert.ok(Math.abs(length - parts.at(-1).start - (parts.at(-1).length ?? 0)) < 1);
    assert.ok(stretch > .5 && stretch < 1.7, `stops stretched by ${stretch}`);
    for (const p of parts) assert.ok(p.length > 0);
    // every lap starts and ends on the arcade step, where she sleeps
    assert.equal(order[0], 'arcade');
    assert.deepEqual(parts.at(-1).to, cocoStops.arcade.at);
  }
  assert.deepEqual(cocoStops.arcade.at, [cocoHome.x, cocoHome.y]);
  // the days aren't all the same
  assert.equal(new Set(rounds.map(r => r.join())).size, rounds.length);
});

test('Coco never jumps from one place to another, day or night, all week', () => {
  let last = cocoMoment(0);
  for (let time = 50; time < weekLength + 50; time += 50) {
    const m = cocoMoment(time), step = Math.hypot(m.x - last.x, m.y - last.y);
    // walking is 1.5 px a step, the pounce about 4
    assert.ok(step <= 5, `jumped ${step.toFixed(1)} at ${time} from ${last.mode} to ${m.mode}`);
    last = m;
  }
  // she's asleep on the arcade step at night
  week(5000, time => { const c = clock(time); if (c.hour >= 22 || c.hour < 5.9) assert.equal(cocoMoment(time).mode, 'sleep'); });
});

test('Coco keeps to the ground: never in the river, a building, a trunk or a prop', () => {
  const props = townThings.filter(t => t.id !== 'bench-0'), trunks = townTrees.map(t => [t.x - 5, t.base - 8, 10, 10]);
  week(250, time => {
    const m = cocoMoment(time);
    assert.ok(m.x > 20 && m.x < 1516 && m.y > 580 && m.y < 1000, `off the map at ${m.x},${m.y}`);
    if (m.y > riverTop(m.x) - 3 && m.y < riverBottom(m.x) + 3) assert.ok(m.x > 836 && m.x < 964, `in the river at ${m.x},${m.y}`);
    for (const b of townBuildings) assert.ok(!inside(b.box, m.x, m.y - 1), `inside ${b.id}`);
    // she can pass behind a lamp or the nest pole, but never stand in one
    for (const t of props) assert.ok(!inside([t.box[0], t.base - 8, t.box[2], 9], m.x, m.y), `standing in ${t.id} at ${m.x},${m.y}`);
    for (const t of trunks) assert.ok(!inside(t, m.x, m.y), `in a trunk at ${m.x},${m.y}`);
  });
  // the only prop she gets on is the Wilma bench, sitting on its seat
  const bench = townThings.find(t => t.id === 'bench-0'), seat = cocoStops.bench.at;
  assert.ok(inside(bench.box, ...seat) && cocoStops.bench.sortY > bench.base);
});

// how tall she is in each pose, ears included
const tall = { walk: 17, sit: 23, groom: 23, watch: 25, stalk: 13, pounce: 27, sleep: 9 };
const cocoBox = m => [m.x - 17, m.y - tall[m.mode], 34, tall[m.mode]];
test('wherever Coco stops, no tree in front of her covers her, and she never stands in anyone', () => {
  week(250, time => {
    const m = cocoMoment(time), body = cocoBox(m);
    // anyone standing at one of the town's stopping spots
    for (const d of destinations) assert.ok(!overlaps([d.x - 12, d.y - 46, 24, 46], body), `${m.mode} at ${Math.round(m.x)},${Math.round(m.y)} in someone at ${d.x},${d.y}`);
    if (m.mode === 'walk') return;
    const depth = m.sortY ?? m.y;
    for (const t of townTrees.filter(t => t.base > depth)) assert.ok(!overlaps(t.box, body), `${m.mode} at ${Math.round(m.x)},${m.y} under the tree at ${t.x}`);
  });
});

test('Coco never catches a bird: each one is off the ground before she springs and out of reach after', () => {
  let chases = 0;
  week(100, time => {
    const m = cocoMoment(time);
    for (const b of preyMoments(time)) {
      if (b.layer === 'ground') {
        // feeding birds never let her nose get close
        assert.ok(Math.abs(nose(m) - b.x) > 6 || Math.abs(m.y - b.y) > 12, `nose at ${nose(m)} with the ${b.species} at ${b.x}`);
        assert.ok(m.mode !== 'pounce', 'a bird still on the ground when she pounced');
      }
    }
    if (m.mode === 'pounce') chases++;
  });
  assert.ok(chases > 30);
  // the bird takes off before the pounce starts, every time
  assert.ok(preyTimes.flee < stalk.creep && preyTimes.flee > stalk.creep - 1000);
  // she creeps a good way first, so the pounce lands about where the bird was
  for (const s of Object.values(cocoStops).filter(s => s.prey)) {
    const reach = Math.abs(s.prey.x - s.at[0]);
    assert.ok(reach >= 54 && reach <= 60, `reach ${reach}`);
  }
});

test('chased birds arrive, flee, sit up somewhere real and leave, never two in one spot', () => {
  const props = Object.fromEntries(townThings.map(t => [t.id, t]));
  for (const s of Object.values(cocoStops).filter(s => s.prey)) {
    const to = s.prey.to, onTree = townTrees.find(t => inside(t.box, to.x, to.y)), onLamp = inside(props['lamp-2'].box, to.x, to.y), onRoof = townBuildings.find(b => to.x > b.box[0] && to.x < b.box[0] + b.box[2] && Math.abs(to.y - b.box[1] - 5) <= 6);
    assert.ok(onTree || onLamp || onRoof, `${s.prey.species} flees to nothing at ${to.x},${to.y}`);
  }
  week(250, time => {
    const sitting = preyMoments(time).filter(b => b.layer !== 'sky');
    for (let i = 0; i < sitting.length; i++) for (let j = i + 1; j < sitting.length; j++) assert.ok(Math.hypot(sitting[i].x - sitting[j].x, sitting[i].y - sitting[j].y) > 10);
  });
  // every bird comes in from the sky and goes out to it, so none pops in or out
  week(100, time => {
    for (const b of preyMoments(time)) {
      const before = preyMoments(time - 100).find(o => o.chase === b.chase);
      if (before) assert.ok(Math.hypot(b.x - before.x, b.y - before.y) < 20);
      else assert.equal(b.layer, 'sky');
    }
  });
});

// Follows each bird of one kind from moment to moment and checks it never jumps.
function smooth(moments, limit, step = 100) {
  let last = moments(0);
  for (let time = step; time < weekLength; time += step) {
    const now = moments(time);
    if (now.length === last.length) now.forEach((b, i) => { const d = Math.hypot(b.x - last[i].x, b.y - last[i].y); assert.ok(d < limit, `${b.species} jumped ${d.toFixed(1)} at ${time}`); });
    last = now;
  }
}
test('the birds fly from place to place and never pop, at dawn, at dusk or in between', () => {
  smooth(robinMoments, 12);
  smooth(chickadeeMoments, 16);
  smooth(magpieMoments, 22);
  smooth(ospreyMoments, 22);
  smooth(mallardMoments, 4);
  smooth(time => [heronMoment(time)].filter(Boolean), 20);
});

test('the birds keep daylight hours and sit still all night', () => {
  week(1000, time => {
    const { night } = birdTime(time);
    if (!night) return;
    const flying = [...robinMoments(time), ...chickadeeMoments(time), ...magpieMoments(time), ...ospreyMoments(time), ...geeseMoments(time), ...eagleMoment(time)].filter(b => b.pose !== 'perch' && b.species !== 'mallard');
    assert.deepEqual(flying.map(b => b.species), []);
    if (birdTime(time + 2000).night) assert.equal(birdTime(time).t, birdTime(time + 2000).t);
  });
  assert.ok(birdDay > 150000 && birdDay < 200000);
});

test('perched birds sit on real crowns, roofs, the lamp and the nest', () => {
  for (const p of chickadeePerches) assert.ok(townTrees.some(t => t.prop && inside(t.box, p.x, p.y)));
  for (const s of robinSpots) assert.ok(townTrees.some(t => inside(t.box, s.perch.x, s.perch.y)));
  for (const r of roofs) assert.ok(townBuildings.some(b => r.x > b.box[0] && r.x < b.box[0] + b.box[2] && Math.abs(r.y - b.box[1] - 2) <= 2), `no roof at ${r.x},${r.y}`);
  const pole = townThings.find(t => t.id === 'osprey-pole');
  assert.ok(inside(pole.box, ospreyNestSpot.x, ospreyNestSpot.top));
  assert.ok(pole.base <= riverTop(ospreyNestSpot.x) && pole.base > riverTop(ospreyNestSpot.x) - 10, 'the pole stands on the bank');
  // no two perched birds share a spot
  week(500, time => {
    const sat = birdMoments(time).filter(b => b.layer === 'perch');
    for (let i = 0; i < sat.length; i++) for (let j = i + 1; j < sat.length; j++) assert.ok(Math.hypot(sat[i].x - sat[j].x, sat[i].y - sat[j].y) > 6, `${sat[i].species} on ${sat[j].species}`);
  });
});

test('the robins on the grass fly up before Coco gets close', () => {
  week(250, time => {
    const m = cocoMoment(time);
    robinMoments(time).forEach((r, i) => {
      if (r.layer !== 'ground') return;
      const spot = robinSpots[i];
      assert.ok(Math.hypot(m.x - spot.x, (m.y - spot.y) * 1.5) > robinScare - 10, `robin still feeding with Coco at ${m.x},${m.y}`);
    });
  });
});

test('the ospreys fish over open water and always bring the fish home', () => {
  let dives = 0, fish = 0;
  week(250, time => {
    const [mate, fisher] = ospreyMoments(time);
    assert.equal(mate.pose, 'perch');
    if (fisher.pose === 'dive') {
      dives++;
      assert.ok(fisher.x > 990 && fisher.x < wave.west - 30, 'dives clear of the bridge and the wave');
    }
    if (fisher.splash) assert.ok(fisher.splash.y > riverTop(fisher.splash.x) && fisher.splash.y < riverBottom(fisher.splash.x));
    if (fisher.fish && fisher.pose === 'perch') { fish++; assert.ok(Math.abs(fisher.x - ospreyNestSpot.x) < 10); }
  });
  assert.ok(dives > 50 && fish > 50);
  assert.ok(Number.isInteger(birdDay / ospreyTrip.cycle));
});

test('the heron leaves for the bear and comes back, and the ducks ease aside for tubers', () => {
  let left = 0;
  week(250, time => {
    const h = heronMoment(time);
    if (bearMoment(time) && bearMoment(time - 1000)) { assert.ok(!h || h.pose === 'fly'); left++; }
    if (h && h.pose !== 'fly') assert.ok(h.y < riverTop(h.x) && h.y > riverTop(h.x) - 20, 'the heron stands on the bank');
    for (const d of mallardMoments(time)) {
      assert.ok(d.y >= riverTop(d.x) && d.y < riverTop(d.x) + 8, 'the ducks keep to the near edge');
      // a tuber passing right by puts them up against the bank
      if (tubers(time).some(tb => Math.abs(tb.x - d.x) < 8)) assert.ok(d.y <= riverTop(d.x) + 2);
    }
  });
  assert.ok(left > 100);
});

test('the swallows come down in the evening and the geese and eagle stay high', () => {
  let skimming = 0;
  week(1000, time => {
    const c = clock(time), s = swallowMoments(time);
    if (s.length) assert.ok(c.hour >= 17.5 && c.hour < 21.5);
    if (s.some(b => b.layer === 'river')) skimming++;
    for (const b of [...geeseMoments(time), ...eagleMoment(time)]) assert.ok(b.y < 520);
  });
  assert.ok(skimming > 100);
  assert.ok(heronSpot.x > 300);
});
