import test from 'node:test';
import assert from 'node:assert/strict';
import { wardrobes, dress } from '../wardrobe.js';
import { cast, castById, dressed } from '../cast.js';
import { townsfolk, personMoment } from '../week.js';
import { outfitFor } from '../week-view.js';
import { clock, weekLength } from '../clock.js';
import { looks } from '../proof/people.js';
import * as river from '../river-life.js';
import * as arcade from '../arcade-room.js';

// the raft and the arcade regulars out every day unless their weeks say otherwise
const { fishers, waveSessions } = river, raftDays = river.raftDays || Array(7).fill([9, 19]);
const regulars = arcade.arcadeRoom.cast.map(([id]) => id).filter(id => id !== 'sam');
const regularWeeks = arcade.regularWeeks || Object.fromEntries(regulars.map(id => [id, Array(7).fill([0, 24])]));

// Everyone wears two or three outfits a week, everyone's clothes are their own, and hardly anyone
// wears blue, since that's Taylor's color (scene rule 16).
const people = [...cast.map(p => p.id), ...regulars];
const clothes = o => JSON.stringify([o.style || 'hoodie', o.shirt, o.legs, o.shoes, o.vest, o.jacket, o.stripe, o.check, o.shorts]);
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
// blue is a hue between cyan and violet with real color in it, light or dark
function blue(c) {
  const [r, g, b] = rgb(c), max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max - min < 30 || max !== b && !(b > r && g > r && Math.abs(g - b) < 12)) return false;
  const h = max === b ? 60 * ((r - g) / (max - min)) + 240 : 60 * ((b - r) / (max - min)) + 120;
  return h >= 190 && h <= 255;
}
const tops = o => [o.jacket || o.vest || o.shirt, ...(o.stripe ? [o.stripe] : [])];

test('everyone has two or three outfits of their own', () => {
  for (const id of people) {
    const w = wardrobes[id];
    assert.ok(w, `${id} has no wardrobe`);
    assert.ok(w.clothes.length >= 2 && w.clothes.length <= 3, id);
    assert.equal(w.days.length, 7, id);
    assert.equal(new Set(w.clothes.map(clothes)).size, w.clothes.length, `${id} has the same outfit twice`);
    assert.equal(new Set(w.clothes.map(o => o.shirt)).size, w.clothes.length, `${id} wears the same top twice`);
  }
});

test('everyone in town is seen in two or three outfits over the week', () => {
  for (const p of townsfolk) {
    const seen = new Set();
    for (let t = 0; t < weekLength; t += 1500) {
      const m = personMoment(p.id, t);
      if (!m.inside) seen.add(clothes(dressed(castById[p.id], outfitFor(m), t)));
    }
    assert.ok(seen.size >= 2 && seen.size <= 3, `${p.id} wears ${seen.size} outfits`);
  }
});

test('the river folk and the arcade regulars change too', () => {
  const surfers = { kai: 0, mia: 1, leo: 2, jess: 'k' };
  const out = {
    ...Object.fromEntries(fishers.map(f => [f.id, f.hours.map(Boolean)])),
    ...Object.fromEntries(Object.entries(surfers).map(([id, slot]) => [id, waveSessions.map(day => day.some(([, , crew]) => crew.includes(slot)))])),
    bo: raftDays.map(Boolean), cy: raftDays.map(Boolean),
    ...Object.fromEntries(Object.entries(regularWeeks).map(([id, days]) => [id, days.map(Boolean)])),
  };
  for (const [id, days] of Object.entries(out)) {
    const worn = new Set(days.flatMap((here, day) => here ? [wardrobes[id].days[day]] : []));
    assert.ok(worn.size >= 2 && worn.size <= 3, `${id} wears ${worn.size} outfits on the days they're out`);
  }
});

test('lots of different clothes, and hardly any blue', () => {
  const all = people.flatMap(id => wardrobes[id].clothes);
  assert.ok(new Set(all.map(o => o.shirt)).size >= 50, 'tops');
  assert.ok(new Set(all.map(o => o.style || 'plain')).size >= 6, 'styles');
  assert.ok(new Set(all.map(o => o.legs)).size >= 12, 'legs');
  const inBlue = people.filter(id => wardrobes[id].clothes.some(o => tops(o).some(blue)));
  assert.ok(inBlue.length <= 3, `in blue: ${inBlue.join(', ')}`);
  // and nobody looks like Taylor in his light blue hoodie
  const [tr, tg, tb] = rgb(looks.taylor.shirt);
  for (const o of all) for (const c of tops(o)) { const [r, g, b] = rgb(c); assert.ok(Math.hypot(r - tr, g - tg, b - tb) > 80, c); }
  assert.ok(blue(looks.taylor.shirt) && !blue('#2f7a72') && !blue('#8a5fb0'));
});

test('a vest or a jacket comes with its own color, and shorts are shorts', () => {
  for (const id of people) for (const o of wardrobes[id].clothes) {
    if (o.style === 'vest') assert.ok(o.vest && o.vest !== o.shirt, id);
    if (o.style === 'jacket') { assert.ok(o.jacket && o.jacket !== o.shirt, id); assert.equal(dress(looks.taylor, o).sleeve.length, 7); }
    if (o.legs === 'skin') assert.ok(o.shorts, `${id} needs a color for their shorts`);
  }
});
