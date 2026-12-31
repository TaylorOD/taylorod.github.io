import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { World } from '../world.js';
import { loadProgress } from '../content.js';
import { townWeek } from '../week.js';
import { weekLength, timeAt } from '../clock.js';
import { scenes } from '../scenes.js';
import { neighbors, neighborNear, neighborStory, helloWords, helloReach } from '../neighbors.js';

const outside = time => townWeek(time).filter(m => !m.inside);

test('everyone in town but Walt can be met somewhere in the week', () => {
  assert.equal(neighbors.length, 22);
  assert.ok(!neighbors.some(person => person.id === 'walt'), 'Walt has his own conversation at the bench');
  const met = new Set();
  for (let time = 0; time < weekLength; time += 3000) for (const m of outside(time)) {
    if (met.has(m.id) || m.id === 'walt') continue;
    const near = neighborNear({ x: m.x, y: m.y }, time);
    if (near?.action === `hello:${m.id}`) { met.add(m.id); assert.equal(near.label, `say hello to ${m.person.name}`); }
  }
  assert.deepEqual([...met].sort(), neighbors.map(person => person.id).sort());
});

test('only someone outside and within reach is offered, and Walt never for a hello', () => {
  let onBench = 0, walking = 0;
  for (let time = 0; time < weekLength; time += 3000) {
    const out = outside(time), walt = out.find(m => m.id === 'walt');
    // on his bench he's the bench's own point in the scene, and on his walk home or back it's
    // his own conversation that's offered, the one about the pizza
    if (walt && !walt.moving) { onBench++; assert.ok(!['walt', 'hello:walt'].includes(neighborNear({ x: walt.x, y: walt.y }, time)?.id)); }
    else if (walt) { walking++; assert.deepEqual(neighborNear({ x: walt.x, y: walt.y }, time), { id: 'walt', label: 'talk to Walt', x: walt.x, y: walt.y, action: 'delivery' }); }
    const near = neighborNear({ x: 700, y: 620 }, time), others = out.filter(m => m !== walt || walt.moving);
    if (near) {
      const who = others.find(m => (m.id === 'walt' ? 'walt' : `hello:${m.id}`) === near.id);
      assert.ok(who && Math.hypot(who.x - 700, who.y - 620) < helloReach, 'the one offered is outside and close');
      assert.ok(others.every(m => Math.hypot(m.x - 700, m.y - 620) >= Math.hypot(who.x - 700, who.y - 620)), 'and nobody is closer');
    } else assert.ok(others.every(m => Math.hypot(m.x - 700, m.y - 620) >= helloReach));
  }
  assert.ok(onBench > 500 && walking > 150);
});

test('every hello says who they are, what they are doing and something different next', () => {
  const moving = ['out for a run', 'riding by', 'walking the dog', 'walking Scout', 'walking'];
  let count = 0;
  for (let time = 0; time < weekLength; time += 5000) for (const m of outside(time)) {
    if (m.id === 'walt') continue;
    const story = neighborStory(m.id, time), words = helloWords(m.id, time, ['shirley', 'walt', 'nobody']);
    count++;
    assert.equal(story.name, m.person.name);
    assert.equal(story.about, m.person.job);
    assert.ok(story.now && story.next && story.now !== story.next, `${m.id} at ${time}: ${story.now} then ${story.next}`);
    assert.ok(!moving.includes(story.next), 'what comes next is a thing to do, not the walk there');
    if (m.moving) assert.ok(moving.includes(story.now), `${m.id} at ${time}: ${story.now}`);
    else assert.ok(story.now !== 'walking' && story.now !== 'riding by', `${m.id} at ${time}: ${story.now}`);
    assert.doesNotMatch(words.line + words.tally, /undefined|null/);
    assert.equal(words.tally, 'neighbors met: 1 of 22.', 'only real neighbors count');
  }
  assert.ok(count > 1000);
  const shirley = helloWords('shirley', timeAt(0, 6.7));
  assert.equal(shirley.line, 'right now: out for a run. next: talking with a friend.');
  assert.equal(shirley.tally, 'neighbors met: 0 of 22.');
  assert.equal(neighborStory('nobody', 0), null);
});

test('walking up to a neighbor offers a hello, and things in the scene still come first', () => {
  const previous = Object.fromEntries(['matchMedia', 'ResizeObserver', 'document', 'window', 'requestAnimationFrame'].map(key => [key, globalThis[key]]));
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.document = { hidden: false, addEventListener() {} };
  globalThis.window = { addEventListener() {} };
  globalThis.requestAnimationFrame = () => 1;
  try {
    const canvas = { width: 800, height: 600, dataset: {}, getContext: () => ({}), getBoundingClientRect: () => ({ width: 1200, height: 900 }), addEventListener() {} };
    class HeadlessWorld extends World { draw() {} }
    const actions = [], labels = [];
    const world = new HeadlessWorld(canvas, { progress: { pet: 'slice', stamps: [] }, onAction: action => actions.push(action), onNearby: point => labels.push(point?.label) });
    // someone standing still on the street, well away from anything else to walk up to
    let time = 0, who;
    for (; time < weekLength && !who; time += 2000) who = outside(time).find(m => m.id !== 'walt' && !m.moving && scenes.town.points.every(point => Math.hypot(point.x - m.x, point.y - m.y) > 80));
    assert.ok(who, 'someone is standing about');
    time -= 2000;
    world.lifeTime = time; world.player = { x: who.x + 12, y: who.y + 6 };
    world.tick(world.last);
    assert.equal(world.nearby.action, `hello:${who.id}`);
    assert.equal(labels.at(-1), `say hello to ${who.person.name}`);
    world.interact();
    assert.deepEqual(actions, [`hello:${who.id}`]);
    world.tick(world.last);
    assert.equal(labels.filter(Boolean).length, 1, 'staying beside them doesn\'t offer it twice');
    // beside the bench the neighbor there is the one to talk to, whoever else is close
    const bench = scenes.town.points.find(point => point.id === 'bench');
    world.player = { x: bench.x, y: bench.y };
    world.tick(world.last);
    assert.equal(world.nearby.id, 'bench');
    // indoors nobody from the street is offered
    world.enter('arcade'); world.player = { x: who.x + 12, y: who.y + 6 }; world.tick(world.last);
    assert.ok(!String(world.nearby?.action).startsWith('hello:'));
  } finally { Object.assign(globalThis, previous); }
});

test('the neighbors met are saved, and the page opens a hello', () => {
  const load = saved => loadProgress({ getItem: () => JSON.stringify(saved) });
  assert.deepEqual(load({}).met, []);
  assert.deepEqual(load({ met: ['shirley', 'shirley', 7, null, 'june'] }).met, ['shirley', 'june']);
  assert.deepEqual(load({ met: 'everyone' }).met, []);
  const page = readFileSync(new URL('../portfolio.js', import.meta.url), 'utf8');
  assert.match(page, /action\.startsWith\('hello:'\)\) \{ hello\(action\.slice\(6\)\)/);
  assert.match(page, /helloWords\(id, /);
});
