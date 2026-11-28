import test from 'node:test';
import assert from 'node:assert/strict';
import { World,poseDuration } from '../world.js';

test('click travel reaches a cabinet and triggers its action once', () => {
  const previous = Object.fromEntries(['matchMedia', 'ResizeObserver', 'document', 'window', 'requestAnimationFrame'].map(key => [key, globalThis[key]]));
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.document = { hidden: false, addEventListener() {} };
  globalThis.window = { addEventListener() {} };
  globalThis.requestAnimationFrame = () => 1;
  try {
    const actions = [];
    const canvas = { width: 800, height: 600, dataset: {}, getContext: () => ({}), getBoundingClientRect: () => ({ width: 1200, height: 900 }), addEventListener() {} };
    class HeadlessWorld extends World { draw() {} }
    const world = new HeadlessWorld(canvas, { progress: { pet: 'sprout', stamps: [] }, onAction: action => actions.push(action) });
    world.enter('arcade');
    assert.ok(Math.hypot(world.companion.x-world.player.x,world.companion.y-world.player.y)>=44,'the companion has a clear spawn beside the player');
    world.goTo('lilgotchi');
    let time = world.last;
    for (let i = 0; i < 1000; i++) { time += 16; world.tick(time); }
    assert.deepEqual(actions, ['project:lilgotchi']);
    assert.deepEqual(world.player, { x: 240, y: 272 });
    world.walk('arrowdown', true); world.walk('arrowdown', false);
    assert.equal(world.player.y,272,'leaving a seat does not snap the feet');
    time+=poseDuration+16;world.tick(time);
    assert.equal(world.player.y,280,'a quick tap is preserved after standing up');
    world.player.y = 272;
    const outdoorTime = world.lifeTime, gaitDistance=world.gaitDistance;
    assert.ok(gaitDistance>0,'travel advances the gait');
    world.pause(true); world.walk('arrowdown', true); world.tick(time + 16);
    assert.deepEqual(world.player, { x: 240, y: 272 }, 'dialogs pause movement');
    assert.equal(world.lifeTime, outdoorTime, 'dialogs pause the outdoor clock');
    assert.equal(world.gaitDistance,gaitDistance,'waiting cannot advance footsteps');
    world.enter('town');
    assert.equal(world.lifeTime, outdoorTime, 'room changes preserve the clock');
    world.pause(false); world.reduced.matches = true; world.tick(time + 32);
    assert.equal(world.lifeTime, outdoorTime, 'reduced motion freezes the clock');
    world.reduced.matches = false; world.tick(time + 48);
    assert.ok(world.lifeTime > outdoorTime, 'the clock resumes with movement');
  } finally { for (const [key, value] of Object.entries(previous)) { if (value === undefined) delete globalThis[key]; else globalThis[key] = value; } }
});
