import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { jobs } from '../content.js';

// The home page lists Taylor's jobs as a little block of code. The game's work history says the same thing.
const home = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const employment = home.slice(home.indexOf('employment'), home.indexOf('projects', home.indexOf('employment')));
const field = (entry, name) => entry.replace(/<[^>]+>/g, '').match(new RegExp(`${name}:\\s*"([^"]+)"`))?.[1];
const listed = employment.split('{').slice(1).map(entry => ({
  company: field(entry, 'company'),
  title: field(entry, 'title'),
  status: field(entry, 'status'),
  url: entry.match(/href="([^"]+)"/)?.[1],
}));

test('the home page lists the jobs the test expects to find', () => {
  assert.equal(listed.length, 3);
  for (const job of listed) assert.ok(job.company && job.title && job.status, JSON.stringify(job));
  assert.equal(listed[0].status, 'current role');
});

test('the work history in the game matches the home page', () => {
  assert.deepEqual(
    jobs.map(job => ({ company: job.company, title: job.title, status: job.when, url: job.url })),
    listed,
  );
});
