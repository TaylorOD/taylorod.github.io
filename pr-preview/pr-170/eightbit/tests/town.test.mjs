import test from 'node:test';
import assert from 'node:assert/strict';
import { paintTown, townProps, hillPines, carouselFront, carouselHorse } from '../proof/town.js';
import { looks, drawPose } from '../proof/people.js';
import { neighborLooks, studentLooks, fisherLook, surferLook, rafterLooks, riderLooks, dogWalk, bike } from '../proof/townsfolk.js';
import { woodlandTrees } from '../woodland.js';
import { riverTrees } from '../depth.js';
import { dogLooks } from '../trail-visitors.js';

// A canvas stand in that keeps every fill, and notes anything that would blur the grid.
function recorder() {
  const pixels = new Map(), problems = [], stack = [];
  let t = { x: 0, y: 0 };
  return {
    pixels, problems, fillStyle: '#000', _alpha: 1,
    get globalAlpha() { return this._alpha; }, set globalAlpha(v) { this._alpha = v; if (v !== 1) problems.push('alpha'); },
    save() { stack.push({ ...t }); }, restore() { t = stack.pop(); },
    translate(x, y) { t.x += x; t.y += y; }, scale() { problems.push('scale'); },
    fillRect(x, y, w, h) {
      if (![x, y, w, h].every(Number.isInteger)) problems.push(`fraction ${x},${y},${w},${h}`);
      if (!/^#[0-9a-f]{6}$/i.test(this.fillStyle)) problems.push(`color ${this.fillStyle}`);
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) pixels.set(`${t.x + x + xx},${t.y + y + yy}`, this.fillStyle);
    },
    fill() { problems.push('path fill'); }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {}, rect() {},
  };
}

test('the town is drawn on whole pixels in flat, solid colors', () => {
  const ctx = recorder();
  paintTown(ctx); carouselFront(ctx, 0); carouselHorse(ctx, 283, 930, 1, '#e8d7ad', '#ac5e58');
  for (const prop of townProps) prop.draw(ctx);
  assert.deepEqual([...new Set(ctx.problems)], []);
  // every pixel below the sky is covered, so nothing behind the scenery ever shows through
  for (let y = 300; y < 1024; y += 7) for (let x = 0; x < 1536; x += 7) assert.ok(ctx.pixels.has(`${x},${y}`), `${x},${y}`);
});

const townPeople = [looks.taylor, ...neighborLooks, ...studentLooks, fisherLook, surferLook, ...rafterLooks, ...riderLooks];
function height(look, pose) {
  const ctx = recorder(); drawPose(ctx, look, pose, 0, 0);
  assert.deepEqual([...new Set(ctx.problems)], [], look.name);
  const ys = [...ctx.pixels.keys()].map(k => +k.split(',')[1]);
  return Math.max(...ys) - Math.min(...ys) + 1;
}

test('everyone in town is Taylor\'s size on the same grid, kids a little shorter, nobody with a shadow bar', () => {
  // measured from the shoes to the top of the head, leaving hats and hairdos aside
  const taylor = height(looks.taylor, { kind: 'walk', direction: 'down', frame: 0 });
  for (const look of townPeople) for (const direction of ['down', 'up', 'left', 'right']) {
    const tall = height({ ...look, hat: false, helmet: false, hair: null }, { kind: 'walk', direction, frame: 0 });
    assert.equal(tall, look.kid ? taylor - 5 : taylor, `${look.name} ${direction}`);
  }
  for (const look of townPeople) for (const kind of ['seatFront', 'ride', 'surf', 'paddle']) height(look, { kind, direction: 'right', frame: 1 });
});

test('dogs and bikes in town are on the grid too', () => {
  for (const coat of dogLooks) for (const f of [1, -1]) { const ctx = recorder(); dogWalk(ctx, 100, 100, f, 1, coat); assert.deepEqual(ctx.problems, []); }
  const ctx = recorder(); bike(ctx, 100, 100, -1, 1, '#d39364'); assert.deepEqual(ctx.problems, []);
});

test('the trees Scout chases squirrels up are the pines drawn on the hill', () => {
  assert.equal(woodlandTrees, hillPines);
  assert.ok(hillPines.filter(tree => tree.chase).length >= 5);
});

test('each river tree drawn in town is one that fades when someone walks behind it', () => {
  const drawn = townProps.filter(prop => prop.id === 'river-tree');
  assert.equal(drawn.length, riverTrees.length);
  for (const prop of drawn) assert.ok(riverTrees.some(([x, y]) => x === prop.x && y === prop.y));
});
