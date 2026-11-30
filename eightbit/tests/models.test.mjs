import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// Anything new that gets drawn gets a model in the same change (scene rule 14). Every drawing the
// town's art files export has to be used on one of the model sheets, so a new animal or a new pose
// can't go in without one.
const proof = new URL('../proof/', import.meta.url);
const sheets = ['town-models', 'townsfolk', 'cast'].map(name => readFileSync(new URL(`${name}.html`, proof), 'utf8')).join('\n');
const onSheet = new Set(sheets.match(/\w+/g));
const artFiles = [...new Set(['critters.js', 'dog.js', 'birds-art.js', ...readdirSync(proof).filter(file => file.endsWith('-art.js'))])];
// draws any bird from its rows and palette, the birds themselves are on the sheet through birdModels
const helpers = new Set(['sprite']);

test('everything the town draws has a model on a model sheet', async () => {
  for (const file of artFiles) {
    const art = await import(new URL(file, proof));
    const drawings = Object.entries(art).filter(([name, value]) => typeof value === 'function' && !helpers.has(name));
    assert.ok(drawings.length, file);
    for (const [name] of drawings) assert.ok(onSheet.has(name), `${name} from ${file} has no model`);
  }
});
