import test from 'node:test';
import assert from 'node:assert/strict';
import { wilmaBands, bandOn, townDay } from '../wilma-bands.js';
import { marquee, marqueeLines, wilmaMarquee } from '../proof/town.js';
import { signWidth } from '../proof/font.js';
import { clock, timeAt, weekLength } from '../clock.js';

test('every band is on the list once and fits the marquee in letters the sign font has', () => {
  assert.ok(wilmaBands.length >= 60);
  assert.equal(new Set(wilmaBands.map(band => band.toUpperCase())).size, wilmaBands.length);
  for (const band of wilmaBands) {
    assert.match(band.toUpperCase(), /^[A-Z0-9 '.&!-]+$/, band);
    const fit = marqueeLines(band);
    assert.ok(fit, `${band} doesn't fit`);
    assert.ok(fit.lines.length <= 2 && fit.gap >= 1, band);
    for (const line of fit.lines) assert.ok(signWidth(line, { gap: fit.gap }) <= marquee.room, line);
    assert.equal(fit.lines.join(' '), band.toUpperCase());
  }
});

test('a new band goes up each day in town, down the whole list and round again', () => {
  const seen = [];
  for (let day = 0; day < wilmaBands.length + 3; day++) {
    const week = Math.floor(day / 7), at = week * weekLength + timeAt(day % 7, 21);
    assert.equal(townDay(at), day);
    seen.push(bandOn(at));
  }
  assert.deepEqual(seen.slice(0, wilmaBands.length), wilmaBands);
  assert.deepEqual(seen.slice(wilmaBands.length), wilmaBands.slice(0, 3));
  // and it changes at midnight and only then, so a band stays up the whole day
  let last = clock(0), band = bandOn(0), changes = 0;
  for (let t = 5000; t < 3 * weekLength; t += 5000) {
    const now = clock(t), next = bandOn(t);
    assert.equal(next !== band, now.day !== last.day, `${now.dayName} ${now.hour.toFixed(2)}`);
    if (next !== band) changes++;
    last = now; band = next;
  }
  assert.equal(changes, 21);
});

test('repainting the marquee only touches the marquee', () => {
  const ctx = { fillStyle: '', boxes: [], fillRect(x, y, w, h) { this.boxes.push([x, y, w, h]); } };
  for (const band of wilmaBands) wilmaMarquee(ctx, band);
  for (const [x, y, w, h] of ctx.boxes) assert.ok(x >= 60 && y >= 480 && x + w <= 238 && y + h <= 514, `${x},${y},${w},${h}`);
});
