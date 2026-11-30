import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../world.js';

test('click travel reaches a cabinet, sits on its stool, triggers its action once and gets up after', () => {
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
    world.enter('arcade'); world.goTo('lilgotchi');
    let time = world.last;
    for (let i = 0; i < 1000; i++) { time += 16; world.tick(time); }
    const stool = world.scene.points.find(point => point.id === 'lilgotchi');
    assert.deepEqual(actions, ['project:lilgotchi']);
    assert.equal(world.arcade.player.state, 'using', 'the action fires once the player is seated');
    assert.ok(world.player.y < stool.y, 'seated on the stool, past the approach spot');
    world.walk('arrowdown', true); world.walk('arrowdown', false);
    assert.ok(world.player.y < stool.y, 'no walking off while seated');
    world.pause(true); world.pause(false);
    for (let i = 0; i < 120; i++) { time += 16; world.tick(time); }
    assert.equal(world.arcade.player, null, 'closing the project gets the player up');
    assert.deepEqual(world.player, { x: stool.x, y: stool.y });
    assert.deepEqual(actions, ['project:lilgotchi']);
    world.walk('arrowdown', true); world.walk('arrowdown', false);
    assert.equal(world.player.y, stool.y + 8, 'a quick direction tap moves between frames');
    world.player.y = stool.y;
    const outdoorTime = world.lifeTime;
    world.pause(true); world.walk('arrowdown', true); world.tick(time + 16);
    assert.deepEqual(world.player, { x: stool.x, y: stool.y }, 'dialogs pause movement');
    assert.equal(world.lifeTime, outdoorTime, 'dialogs pause the outdoor clock');
    world.enter('town');
    assert.equal(world.lifeTime, outdoorTime, 'room changes preserve the clock');
    world.pause(false); world.reduced.matches = true; world.tick(time + 32);
    assert.equal(world.lifeTime, outdoorTime, 'reduced motion freezes the clock');
    world.reduced.matches = false; world.tick(time + 48);
    assert.ok(world.lifeTime > outdoorTime, 'the clock resumes with movement');
  } finally { for (const [key, value] of Object.entries(previous)) { if (value === undefined) delete globalThis[key]; else globalThis[key] = value; } }
});
