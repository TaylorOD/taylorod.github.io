import test from 'node:test';
import assert from 'node:assert/strict';
import { looks, drawPose } from '../proof/people.js';
import { roof, roofStations, roofView, paintRoof, paintRoofView } from '../proof/roof.js';
import { paintTownWithProps, parts, t as townTones } from '../proof/town.js';
import { griz } from '../proof/game-day-art.js';
import { dressTownFor, snow } from '../proof/seasons-art.js';
import { RoofLife } from '../roof-room.js';
import { scenes, isWalkable, findPath } from '../scenes.js';

function recorder() {
  const pixels = new Map(), stack = [];
  let t = { x: 0, y: 0 };
  return {
    pixels, fillStyle: '#000',
    save() { stack.push({ ...t }); }, restore() { t = stack.pop(); },
    translate(x, y) { t.x += x; t.y += y; }, scale() {},
    fillRect(x, y, w, h) { for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) pixels.set(`${t.x + x + xx},${t.y + y + yy}`, this.fillStyle); },
  };
}

test('every roof point is reachable and the seated ones stand on their station approach', () => {
  const scene = scenes.rooftop;
  assert.ok(isWalkable(scene, scene.spawn.x, scene.spawn.y));
  for (const point of scene.points) {
    assert.ok(isWalkable(scene, point.x, point.y), point.id);
    assert.ok(findPath(scene, scene.spawn, point).length, `${point.id} route`);
    if (!point.station) continue;
    const s = roofStations.find(item => item.id === point.station);
    assert.deepEqual({ x: point.x, y: point.y }, { x: s.approach.x * 2, y: s.approach.y * 2 }, point.id);
  }
  assert.deepEqual(scene.points.map(p => p.action).sort(), ['photo', 'room:arcade', 'view']);
});

test('at the view both hands rest on the parapet', () => {
  const s = roofStations.find(item => item.id === 'view'), marker = '#ff00ff';
  for (const frame of [0, 1, 2, 3]) {
    const ctx = recorder();
    drawPose(ctx, { ...looks.taylor, hand: marker }, { kind: s.pose, direction: s.facing, frame }, s.anchor.x, s.anchor.y);
    const hands = [...ctx.pixels].filter(([, c]) => c === marker).map(([k]) => k.split(',').map(Number));
    for (const target of s.hands) assert.ok(hands.some(([x, y]) => Math.abs(x - target.x) <= 4 && Math.abs(y - target.y) <= 3), `frame ${frame} misses ${target.x},${target.y}`);
  }
});

test('stepping down the hatch leaves once, and coming up out of it lands on the deck', () => {
  const life = new RoofLife(), point = scenes.rooftop.points.find(p => p.id === 'exit');
  let left = 0;
  life.use({ x: point.x - 60, y: point.y }, point, () => left++);
  const states = new Set();
  for (let t = 0; t < 10 && !left; t += 1 / 60) { life.step(1 / 60); states.add(life.player.state); }
  assert.equal(left, 1);
  assert.ok(states.has('lowering'), 'Taylor steps down into the opening first');
  const up = new RoofLife();
  up.arriveFromStairs();
  for (let t = 0; t < 3 && up.player; t += 1 / 60) up.step(1 / 60);
  assert.equal(up.player, null);
  assert.deepEqual({ x: up.finished.x * 2, y: up.finished.y * 2 }, { x: point.x, y: point.y });
});

// The view behind the parapet is painted from the town's own drawings, see roof.js.
test('the view from the roof is the street\'s own town at half size, with the sky left clear', () => {
  const fills = [], ctx = { fillStyle: '', fillRect(x, y, w, h) { fills.push([x, y, w, h, this.fillStyle]); } };
  // painted for the first time in midwinter, it's still the town as painted, and the town keeps its list of parts
  const kept = parts.length;
  dressTownFor('winter'); paintRoofView(ctx); dressTownFor('spring');
  assert.equal(parts.length, kept);
  assert.ok(fills.length > 2000);
  const { w, h } = roofView, top = new Array(w).fill(h), seen = new Set(), colors = new Set();
  for (const [x, y, fw, fh, color] of fills) {
    assert.ok([x, y, fw, fh].every(Number.isInteger) && fw > 0 && fh === 1 && x >= 0 && x + fw <= w && y >= 0 && y < h, `${x},${y} ${fw}x${fh}`);
    assert.match(color, /^#[0-9a-f]{6}$/);
    colors.add(color);
    for (let c = x; c < x + fw; c++) { assert.ok(!seen.has(c + y * w), `${c},${y} painted twice`); seen.add(c + y * w); top[c] = Math.min(top[c], y); }
  }
  // every color is one the town itself paints, and none of it is snow
  const street = new Set(); paintTownWithProps({ set fillStyle(color) { street.add(color); }, fillRect() {} });
  for (const color of colors) assert.ok(street.has(color), `${color} isn't a color of the town's`);
  assert.ok(!colors.has(snow[0]));
  // the sky is clear above the skyline: nothing touches the top edge, so the postcard's sky runs
  // on above it, and no sky shows lower than the band of it the roof paints, down to the top of
  // the back wall. Below that the deck is in front, and the woods fill in beside it
  for (let x = 0; x < w; x++) {
    assert.ok(top[x] >= 4 && top[x] < roof.skyline + 30, `the skyline at ${x} is ${top[x]}`);
    for (let y = roof.skyline + 30; y < 112; y++) assert.ok(seen.has(x + y * w), `a hole at ${x},${y}`);
  }
  assert.ok(h > 136 && h < 189, 'the view runs down behind the deck and stops short of the front rail');
  // the landmarks are there: the M and its trail on Mount Sentinel's green, the stadium's maroon, Main Hall's brick and the Wilma's stone
  for (const [name, color] of [['the M', townTones.letter[0]], ['the trail', townTones.trail[0]], ['Mount Sentinel', townTones.sentinel[1]], ['the far range', townTones.far[1]], ['the stadium', griz.maroon], ['Main Hall', townTones.brick[1]], ['the Wilma', townTones.stone[1]], ['the forest', townTones.pineFar[1]]]) assert.ok(colors.has(color), name);
  // it's worked out once and kept: painted again it's the same, and the whole roof paints it too
  const again = []; paintRoofView({ fillStyle: '', fillRect(x, y, fw, fh) { again.push([x, y, fw, fh, this.fillStyle]); } });
  assert.deepEqual(again, fills);
  const whole = recorder(); paintRoof(whole);
  for (let x = 0; x < w; x += 5) assert.equal(whole.pixels.get(`${x},${top[x]}`), fills.find(([fx, fy, fw]) => fy === top[x] && fx <= x && x < fx + fw)[4]);
  assert.equal(whole.pixels.get('192,2'), undefined, 'the roof leaves the sky clear');
});
