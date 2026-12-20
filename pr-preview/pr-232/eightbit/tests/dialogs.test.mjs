import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { jobs, careerStories } from '../content.js';
import { scenes } from '../scenes.js';

const source = readFileSync(new URL('../portfolio.js', import.meta.url), 'utf8');
// Every dialog the game can open, by the name a button or a place asks for it with.
const block = source.slice(source.indexOf('const actions = {'), source.indexOf('actions[action]?.();'));
const [first, ...rest] = block.split('\n').slice(1);
const handlers = new Set([
  ...first.split(',').map(entry => entry.split(':')[0].trim()).filter(Boolean),
  ...rest.flatMap(line => [...line.matchAll(/(?:^\s+|\), )'?([\w-]+)'?: (?:async )?\(\) =>/g)].map(match => match[1])),
]);
const buttons = new Set([...source.matchAll(/data-ui="([\w-]+)"/g)].map(match => match[1]));
const places = new Set(Object.values(scenes).flatMap(scene => scene.points.map(point => point.action)));

test('every button in a dialog opens something', () => {
  assert.ok(handlers.size > 20, 'the list of dialogs was read');
  // The story buttons are written from the job list, so they count by their stories.
  for (const job of jobs) buttons.add(job.story);
  for (const name of buttons) assert.ok(handlers.has(name), `nothing answers the ${name} button`);
});

test('every dialog can be reached from a button or a place in the game', () => {
  for (const job of jobs) buttons.add(job.story);
  for (const name of handlers) assert.ok(buttons.has(name) || places.has(name), `nothing in the game opens ${name}`);
});

test('the work history is one step from the desk and every job opens its story', () => {
  const about = source.slice(source.indexOf('function about()'), source.indexOf('function work()'));
  assert.match(about, /data-ui="work"/, 'a bit about taylor leads to the work history');
  assert.ok(places.has('about'));
  assert.deepEqual(jobs.map(job => job.story).sort(), Object.keys(careerStories).sort(), 'one story for each job');
  const stories = source.slice(source.indexOf('function career('), source.indexOf('function contact()'));
  assert.match(stories, /data-ui="work"/, 'a story leads back to the work history');
});
