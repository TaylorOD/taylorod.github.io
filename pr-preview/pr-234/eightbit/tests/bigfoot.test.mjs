import test from 'node:test';
import assert from 'node:assert/strict';
import { bigfootMoment, bigfootStart, bigfootLength, bigfootPath } from '../bigfoot.js';
import { bigfoot } from '../proof/bigfoot-art.js';
import { townTrees } from '../proof/town.js';
import { clock, weekLength } from '../clock.js';
import { dayLength } from '../daylight.js';

test('Bigfoot is out once a day in town, in the daylight, for about twenty seconds', () => {
  for (let cycle = 0; cycle < 21; cycle++) {
    const start = bigfootStart(cycle), end = start + bigfootLength;
    assert.equal(Math.floor(start / dayLength), cycle);
    assert.ok(clock(start).hour >= 7 && clock(end).hour < 19, `day ${cycle} ${clock(start).hour} to ${clock(end).hour}`);
  }
  assert.ok(bigfootLength > 15000 && bigfootLength < 25000);
  let outings = 0, was = false;
  for (let t = 0; t < weekLength; t += 250) { const now = !!bigfootMoment(t); if (now && !was) outings++; was = now; }
  assert.equal(outings, 7);
});

test('he stops once to look at you, and goes the other way every other day', () => {
  for (const cycle of [4, 5]) {
    const start = bigfootStart(cycle), seen = [];
    for (let t = start; t < start + bigfootLength; t += 100) seen.push(bigfootMoment(t));
    const looks = seen.filter(m => m.look);
    assert.ok(looks.length >= 24 && looks.length <= 27, `${looks.length}`);
    assert.ok(looks.every(m => m.x === bigfootPath.stop));
    assert.ok(seen.every(m => m.f === (cycle % 2 ? 1 : -1)));
  }
});

// every rectangle his drawing fills at a moment
const drawn = m => { const ctx = { boxes: [], fillRect(x, y, w, h) { this.boxes.push([x, y, w, h]); } }; bigfoot(ctx, Math.round(m.x), m.y, m.f, m.frame, m.look); return ctx.boxes; };
test('the pines hide him coming and going, so he never pops in or out in the open', () => {
  const front = townTrees.filter(tree => tree.area === 'hill' && tree.base > bigfootPath.y);
  const covered = x => front.some(tree => { const [bx, by, bw] = tree.box; return x >= bx && x < bx + bw && by <= bigfootPath.y - 64; });
  for (const cycle of [4, 5]) {
    const start = bigfootStart(cycle);
    for (const t of [start, start + bigfootLength - 1]) {
      const m = bigfootMoment(t);
      assert.ok(m.alpha < .01 || m.x - 10 >= 1536, `${m.x} ${m.alpha}`);
    }
    for (let t = start; t < start + bigfootLength; t += 50) {
      const m = bigfootMoment(t);
      if (m.alpha < 1) for (const [x0, , w] of drawn(m)) for (let x = x0; x < x0 + w; x++) assert.ok(covered(x), `${x} shows at ${m.alpha}`);
    }
  }
});

test('his drawing fits the little canvas he fades on', () => {
  const ctx = { fillStyle: '', boxes: [], fillRect(x, y, w, h) { this.boxes.push([x, y, w, h]); } };
  for (const f of [-1, 1]) for (let frame = 0; frame < 4; frame++) for (const look of [false, true]) bigfoot(ctx, 24, 70, f, frame, look);
  for (const [x, y, w, h] of ctx.boxes) assert.ok(x >= 0 && y >= 0 && x + w <= 48 && y + h <= 72, `${x},${y},${w},${h}`);
});
