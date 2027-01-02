import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadProgress } from '../content.js';
import { townWeek } from '../week.js';
import { clock, timeAt, weekLength } from '../clock.js';
import { bandOn, wilmaBands } from '../wilma-bands.js';
import { wilmaTonight, wilmaLines, catchShow, doors } from '../wilma-tonight.js';

test('the card names the band on the marquee, and the show runs from doors to midnight', () => {
  for (let time = 0; time < weekLength * 2; time += 4000) {
    const night = wilmaTonight(time), hour = clock(time).hour;
    assert.equal(night.band, bandOn(time), 'the same band the marquee shows');
    assert.equal(night.on, hour >= doors);
    if (!night.on) assert.deepEqual(night.crowd, []);
  }
  const afternoon = wilmaTonight(timeAt(1, 15)), evening = wilmaTonight(timeAt(1, 21.5));
  assert.equal(afternoon.band, evening.band, 'the band on the marquee by day plays that night');
  assert.deepEqual(wilmaLines(afternoon), [`on the marquee: <strong>${afternoon.band}</strong>. doors at 8 tonight.`, 'come back while the show is on to catch it.']);
  assert.equal(wilmaLines(evening)[0], `on stage right now: <strong>${evening.band}</strong>.`);
  assert.equal(wilmaTonight(0).on, true, 'a first visit opens as the doors do');
});

test('the crowd is the people whose week has them at the show', () => {
  const friday = wilmaTonight(timeAt(4, 22));
  const inside = townWeek(timeAt(4, 22)).filter(m => m.inside && m.act === 'show').map(m => m.person.name);
  assert.ok(inside.length > 3, 'friday is a big night');
  assert.deepEqual(friday.crowd, inside);
  assert.ok(friday.crowd.includes('Shirley'));
  assert.equal(wilmaLines(friday)[1], `in the crowd: ${inside.slice(0, -1).join(', ')} and ${inside.at(-1)}.`);
  assert.equal(wilmaLines({ band: 'x', on: true, crowd: ['Leah'] })[1], 'in the crowd: Leah.');
  assert.equal(wilmaLines({ band: 'x', on: true, crowd: [] }).length, 1, 'no line for an empty room');
});

test('band names are written safely into the card', () => {
  assert.ok(wilmaBands.includes('Michael Franti & Spearhead'));
  assert.equal(wilmaLines({ band: 'Michael Franti & Spearhead', on: true, crowd: [] })[0], 'on stage right now: <strong>Michael Franti &amp; Spearhead</strong>.');
  assert.doesNotMatch(wilmaLines({ band: '<b>', on: false, crowd: [] })[0], /<b>/);
});

test('stopping by while the show is on catches it, once for each band, and it is saved', () => {
  const progress = {}, monday = wilmaTonight(timeAt(0, 21)), tuesdayDay = wilmaTonight(timeAt(1, 10)), tuesday = wilmaTonight(timeAt(1, 21));
  assert.equal(catchShow(progress, monday), true);
  assert.equal(catchShow(progress, monday), false, 'the same show only counts once');
  assert.equal(catchShow(progress, tuesdayDay), false, 'nothing to catch before the doors open');
  assert.equal(catchShow(progress, tuesday), true);
  assert.deepEqual(progress.shows, [monday.band, tuesday.band]);
  assert.equal(wilmaLines(tuesday, progress.shows).at(-1), "shows you've caught: 2.");
  const load = saved => loadProgress({ getItem: () => JSON.stringify(saved) });
  assert.deepEqual(load({}).shows, []);
  assert.deepEqual(load({ shows: ['Osees', 'Osees', 'a band that never played', 4] }).shows, ['Osees']);
  const page = readFileSync(new URL('../portfolio.js', import.meta.url), 'utf8');
  assert.match(page, /wilma: \(\) => \{ const night = wilmaTonight\(/);
  assert.match(page, /catchShow\(progress, night\)/);
});
