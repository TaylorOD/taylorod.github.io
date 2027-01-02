import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const game = fileURLToPath(new URL('..', import.meta.url));
const site = resolve(game, '..');
const walk = folder => readdirSync(folder).flatMap(name => {
  const path = join(folder, name);
  return statSync(path).isDirectory() ? walk(path) : [path];
});
const gameFiles = walk(game);
const pages = [...gameFiles.filter(path => path.endsWith('.html')), ...readdirSync(site).filter(name => name.endsWith('.html')).map(name => join(site, name)), join(site, '8-bit-missoula', 'index.html')];
const scripts = gameFiles.filter(path => /\.m?js$/.test(path));
const read = path => readFileSync(path, 'utf8');

// Every local file a script or a page asks for, by import, script tag or image address.
const wanted = new Set();
for (const path of [...scripts, ...pages]) {
  for (const match of read(path).matchAll(/(?:from\s*|import\s*\(?\s*|src\s*=\s*)['"]([^'"]+)['"]/g)) {
    if (/^(https?:)?\/\//.test(match[1])) continue;
    wanted.add(resolve(dirname(path), match[1].split(/[?#]/)[0]));
  }
}

test('every script in the game is loaded by a page, another script or a test', () => {
  const idle = scripts.filter(path => !path.endsWith('.test.mjs') && !wanted.has(path)).map(path => relative(game, path));
  assert.deepEqual(idle, []);
});

test('every image in the game assets is used by a page or a script', () => {
  const text = [...scripts, ...pages].map(read).join('\n');
  const idle = walk(join(game, 'assets')).map(path => relative(game, path)).filter(name => !text.includes(name));
  assert.deepEqual(idle, []);
});

test('the old painted scenes are gone from the drawing code', () => {
  const art = read(join(game, 'art.js'));
  assert.doesNotMatch(art, /paintScene|ambience/);
  assert.doesNotMatch(read(join(game, 'world.js')), /paintScene|ambience/);
});
