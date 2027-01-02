import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

test('the game loads none of the old painted rooms', () => {
  const folder = new URL('../', import.meta.url);
  for (const file of readdirSync(folder).filter(name => name.endsWith('.js'))) {
    assert.doesNotMatch(readFileSync(new URL(file, folder), 'utf8'), /assets\/(arcade|cabin|rooftop|town)|\$\{id\}\.png/, file);
  }
});
