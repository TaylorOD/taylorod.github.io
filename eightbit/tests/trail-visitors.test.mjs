import test from 'node:test';
import assert from 'node:assert/strict';
import { townLayout } from '../town-layout.js';
import { trailVisitors } from '../trail-visitors.js';
import { isWalkable, scenes } from '../scenes.js';
import { lowPathTop } from '../proof/river-shape.js';

test('visitors and their dogs stay on both river paths through full cycles', () => {
  const banks = new Set(), kinds = new Set();
  for (let time = 0; time < 200000; time += 100) {
    for (const visitor of trailVisitors(time, false, townLayout)) {
      // the north line is straight, the south one follows the lower path round the river's bends
      banks.add(visitor.y === 656 ? 'north' : Math.round(lowPathTop(visitor.x) + 16) === visitor.y ? 'south' : visitor.y); kinds.add(visitor.kind);
      for (const [x, y] of [[visitor.x, visitor.y], [visitor.dogX, visitor.dogY]]) {
        if (x >= 40 && x <= 1496) assert.ok(isWalkable(scenes.town, x, y), `${x},${y}`);
      }
      assert.ok(Math.hypot(visitor.dogX - visitor.x, visitor.dogY - visitor.y) < 36);
    }
  }
  assert.deepEqual([...banks].sort(), ['north', 'south']);
  assert.equal(kinds.size, 2);
});

test('runners have quiet gaps and nobody wraps while visible', () => {
  let quiet = 0;
  for (let time = 0; time < 200000; time += 100) {
    const now = trailVisitors(time), next = trailVisitors(time + 100);
    if (!now.some(visitor => visitor.kind === 'jogger')) quiet++;
    for (const visitor of now) {
      const following = next.find(item => item.id === visitor.id);
      if (following) assert.ok(Math.abs(following.x - visitor.x) <= 8.3);
      else assert.ok(visitor.x < -50 || visitor.x > 1074);
    }
    for (const visitor of next.filter(item => !now.some(old => old.id === item.id))) assert.ok(visitor.x < -50 || visitor.x > 1074);
  }
  assert.ok(quiet > 800);
});

test('reduced motion keeps all trail visitors in a fixed pose', () => {
  assert.deepEqual(trailVisitors(0, true), trailVisitors(170000, true));
});


test('dogs sniff and wait without dragging their owner or jumping on the path', () => {
  const seen = new Set();
  for (let time=0;time<90000;time+=100) {
    for(const dog of trailVisitors(time).filter(v=>v.kind==='dog')) {
      seen.add(dog.activity);
      const next = trailVisitors(time+100).find(v=>v.id===dog.id);
      if (dog.activity !== 'walk' && next?.activity === dog.activity) assert.ok(Math.abs(next.x-dog.x)<.01);
      if (next) assert.ok(Math.abs(next.dogX-dog.dogX)<4);
    }
  }
  assert.deepEqual([...seen].sort(), ['sniff','wait','walk']);
  assert.equal(trailVisitors(200000).length,0);
});

test('the wider town lets visitors finish their trip before starting another', () => {
  for (let time = 0; time < 400000; time += 100) {
    const now = trailVisitors(time, false, townLayout);
    const next = trailVisitors(time + 100, false, townLayout);
    for (const visitor of now) {
      const following = next.find(item => item.id === visitor.id);
      if (following) assert.ok(Math.abs(following.x - visitor.x) <= 8.3);
      else assert.ok(visitor.x < -50 || visitor.x > townLayout.width + 50);
    }
    for (const visitor of next.filter(item => !now.some(old => old.id === item.id))) {
      assert.ok(visitor.x < -50 || visitor.x > townLayout.width + 50);
    }
  }
});
