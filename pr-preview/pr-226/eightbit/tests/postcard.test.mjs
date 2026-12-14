import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { World } from '../world.js';

// A canvas that takes any drawing call and counts the rectangles filled on it.
function fakeCanvas() {
  const canvas = { width: 0, height: 0, fills: 0, dataset: {}, addEventListener() {}, getBoundingClientRect: () => ({ width: 1200, height: 900 }) };
  const state = { fillRect() { canvas.fills++; }, measureText: text => ({ width: String(text).length * 6 }), canvas };
  const ctx = new Proxy(state, { get: (target, key) => key in target ? target[key] : () => ctx, set: (target, key, value) => { target[key] = value; return true; } });
  canvas.getContext = () => ctx;
  return canvas;
}

test('the postcard is drawn from the roof in the game and waits on no picture', () => {
  const names = ['matchMedia', 'ResizeObserver', 'document', 'window', 'requestAnimationFrame', 'Image'];
  const previous = Object.fromEntries(names.map(key => [key, globalThis[key]]));
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.document = { hidden: false, addEventListener() {}, createElement: () => fakeCanvas() };
  globalThis.window = { addEventListener() {} };
  globalThis.requestAnimationFrame = () => 1;
  globalThis.Image = class { constructor() { throw new Error('the postcard asked for a picture file'); } };
  try {
    class HeadlessWorld extends World { draw() {} }
    const world = new HeadlessWorld(fakeCanvas(), { progress: { pet: 'slice', found: [], stamps: [], pizza: 'delivered' } });
    for (const pose of ['hello', 'pizza', 'view']) {
      const card = world.postcard(pose);
      assert.deepEqual([card.width, card.height], [960, 640], pose);
      assert.ok(card.fills > 500, `${pose} is drawn`);
    }
  } finally { for (const [key, value] of Object.entries(previous)) { if (value === undefined) delete globalThis[key]; else globalThis[key] = value; } }
});

test('the game loads none of the old painted rooms', () => {
  const folder = new URL('../', import.meta.url);
  for (const file of readdirSync(folder).filter(name => name.endsWith('.js'))) {
    assert.doesNotMatch(readFileSync(new URL(file, folder), 'utf8'), /assets\/(arcade|cabin|rooftop|town)|\$\{id\}\.png/, file);
  }
});
