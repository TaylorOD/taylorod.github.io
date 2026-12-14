import test from 'node:test';
import assert from 'node:assert/strict';
import { scenes, isWalkable } from '../scenes.js';
import { bridgeWalk, marketLawn, insidePolygon } from '../town-layout.js';
import { stalls, marketSpots } from '../market.js';
import { places } from '../week.js';
import { bridge, bridgePosts, riverWalk, townThings, townProps, onPlaza, paintTown } from '../proof/town.js';
import { onParkPath } from '../proof/park-shape.js';
import { lowPathTop } from '../proof/river-shape.js';

// Where Taylor's feet can go in town, a pixel at a time.
const town = scenes.town;
const standable = (x0, y0, x1, y1) => {
  const spots = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (isWalkable(town, x, y)) spots.push([x, y]);
  return spots;
};
const person = 30;

test('nobody can stand over the rails of the bridge', () => {
  const { x0, x1, rail } = bridge;
  // between the two paths the only footing is the deck, and a whole person fits between the rails
  const onDeck = standable(x0 - 40, riverWalk.path[1] - 6, x1 + 40, lowPathTop(x0) + 2);
  assert.ok(onDeck.length > 5000);
  for (const [x, y] of onDeck) assert.ok(x - person / 2 >= x0 + rail && x + person / 2 <= x1 - rail, `${x},${y} overlaps a rail`);
  // and the deck is still wide enough for two people to pass
  assert.ok(bridgeWalk[1] - bridgeWalk[0] - 14 >= person * 3);
});

test('both ends of the bridge are built the same and meet their paths', () => {
  const { x0, x1, top, bottom, rail, landing, post } = bridge;
  // the deck starts where the river path ends and stops where the lower path starts
  assert.equal(top, riverWalk.path[1]);
  for (let x = x0; x <= x1; x++) assert.equal(lowPathTop(x), bottom, `the lower path bends under the bridge at ${x}`);
  // a post on each corner, the two at each end level with each other, all four the same size
  assert.deepEqual(bridgePosts.map(p => [p.x, p.foot]), [[x0, top + 6], [x1 - rail, top + 6], [x0, bottom], [x1 - rail, bottom]]);
  const posts = townThings.filter(thing => thing.kind === 'post');
  assert.equal(posts.length, 4);
  for (const p of posts) { assert.deepEqual(p.box.slice(2), [rail + 2, post + 2]); assert.ok(townProps.some(prop => prop.id === p.id), `${p.id} sorts with the people`); }
  assert.ok(landing * 2 < bottom - top - 40, 'steps between the two landings');
  // the same landing is painted at both ends: the rows of the deck mirror top to bottom
  const rows = new Map();
  const ctx = { fillStyle: '', fillRect(x, y, w, h) { if (x >= x0 + rail && x + w <= x1 - rail && y >= top && y + h <= bottom && w > 100) for (let r = y; r < y + h; r++) rows.set(r, this.fillStyle); }, save() {}, restore() {}, translate() {} };
  paintTown(ctx);
  for (let k = 1; k < landing - 1; k++) assert.equal(rows.get(top + k), rows.get(bottom - landing + k), `row ${k} of the landings`);
});

test('the walk down from the sidewalk, the bridge and its way out are one straight strip', () => {
  const { x0, x1 } = bridge, widths = new Set();
  for (const y of [riverWalk.strip[0] + 10, riverWalk.strip[1] - 8, bridge.top + 12, (bridge.top + bridge.bottom) / 2, bridge.bottom - 12]) {
    const xs = standable(x0 - 40, y, x1 + 40, y).map(([x]) => x);
    widths.add(`${Math.min(...xs)}-${Math.max(...xs)}`);
    assert.equal(Math.min(...xs) + Math.max(...xs), x0 + x1, `centred at ${y}`);
  }
  assert.equal(widths.size, 1, [...widths].join(' '));
});

test('nobody can stand inside a lamp, a bench, a bin, the planter, the mailbox or a post', () => {
  for (const thing of townThings) {
    const [x, , w] = thing.box, wide = ['bench', 'bin', 'planter', 'post'].includes(thing.kind);
    const [fx, fw] = wide ? [x + 1, w - 2] : [x + w / 2 - 3, 6];
    const inside = standable(Math.ceil(fx), thing.base - (wide ? 8 : 4), Math.floor(fx + fw), thing.base);
    assert.deepEqual(inside, [], `${thing.id} can be stood in at ${inside[0]}`);
  }
  // the river path still runs clear in front of everything along its back edge
  for (let x = 48; x <= 1488; x += 4) assert.ok(isWalkable(town, x, 656), `river path blocked at ${x}`);
});

test('round the carousel the footing is the paving, the park path and the market lawn, no other grass', () => {
  const spots = standable(40, 860, 700, 999);
  assert.ok(spots.length > 8000);
  for (const [x, y] of spots) assert.ok(onPlaza(x, y) || onParkPath(x, y) || insidePolygon(x, y, marketLawn), `${x},${y} is on the grass`);
  // and the paving can be walked from the low wall on the left to the path on the right
  for (const [x, y] of [[110, 940], [300, 975], [430, 940], [520, 925], [600, 926]]) assert.ok(isWalkable(town, x, y), `${x},${y}`);
});

test('the market lawn runs from the plaza and the park path up to the front of the stalls', () => {
  // everywhere people stand to look round the market, Taylor can stand too
  for (const id of marketSpots) assert.ok(isWalkable(town, places[id].x, places[id].y), `${id} can't be reached`);
  for (const stall of stalls) {
    // right up to the table, and never behind it or through it
    assert.ok(isWalkable(town, stall.x, stall.y + 10), `the front of the ${stall.kind} stall`);
    for (let y = stall.y - 40; y <= stall.y + 6; y++) assert.ok(!isWalkable(town, stall.x, y), `inside the ${stall.kind} stall at ${y}`);
  }
  // and it's one piece with the paving on its left and the path below it
  for (const [x, y] of [[506, 918], [520, 912], [580, 912], [628, 908]]) assert.ok(isWalkable(town, x, y), `${x},${y}`);
});
