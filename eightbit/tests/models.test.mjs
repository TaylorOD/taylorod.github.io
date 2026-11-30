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

const drawingsIn = async file => Object.entries(await import(new URL(file, proof))).filter(([name, value]) => typeof value === 'function' && !helpers.has(name));

test('everything the town draws has a model on a model sheet', async () => {
  for (const file of artFiles) {
    const drawings = await drawingsIn(file);
    assert.ok(drawings.length, file);
    for (const [name] of drawings) assert.ok(onSheet.has(name), `${name} from ${file} has no model`);
  }
});

// A drawing that takes a facing, f, can turn round in the game, so its models go on the sheet
// through bothWays, which draws every tile facing right and then facing left.
test('everything that can face either way has its models facing both ways', async () => {
  const townModels = readFileSync(new URL('town-models.html', proof), 'utf8');
  assert.match(townModels, /const bothWays = tiles => \[1, -1\]\.flatMap\(f =>/);
  for (const file of artFiles) for (const [name, draw] of await drawingsIn(file)) {
    const source = draw.toString(), params = source.slice(source.indexOf('(') + 1, source.indexOf(')')).split(',').map(p => p.split('=')[0].trim());
    if (!params.includes('f')) continue;
    const turned = new RegExp(String.raw`\b${name}\(ctx\b[^)]*\bf\b`);
    assert.ok(turned.test(townModels), `${name} from ${file} only has models facing one way`);
  }
});
