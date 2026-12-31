import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadProgress } from '../content.js';
import { carouselStory } from '../places.js';
import { takeRide, rideWords, brassOdds } from '../carousel-ride.js';

test('every ride counts, and a lucky reach catches the brass ring', () => {
  const progress = {};
  const first = takeRide(progress, .9);
  assert.deepEqual(first, { brass: false, rides: 1, brassRings: 0 });
  const second = takeRide(progress, brassOdds - .01);
  assert.deepEqual(second, { brass: true, rides: 2, brassRings: 1 });
  assert.equal(takeRide(progress, brassOdds).brass, false, 'right on the odds is a plain ring');
  assert.deepEqual({ rides: progress.rides, brass: progress.brass }, { rides: 3, brass: 1 });
  let caught = 0; const many = {};
  for (let i = 0; i < 6000; i++) if (takeRide(many, (i * 0.618034) % 1).brass) caught++;
  assert.ok(Math.abs(caught / 6000 - brassOdds) < .01, 'about one ride in six');
  assert.equal(typeof takeRide({}).brass, 'boolean', 'a real ride rolls for itself');
});

test('the card says what happened and keeps the tally', () => {
  const plain = rideWords({ brass: false, rides: 1, brassRings: 0 }), brass = rideWords({ brass: true, rides: 5, brassRings: 2 });
  assert.equal(plain.title, 'round you go.');
  assert.match(plain.lead, /plain/);
  assert.equal(plain.again, 'ride again');
  assert.equal(plain.tally, '1 ride so far, 0 brass rings.');
  assert.equal(brass.title, 'the brass ring!');
  assert.match(brass.lead, /wins another ride/);
  assert.equal(brass.again, 'take the free ride');
  assert.equal(brass.tally, '5 rides so far, 2 brass rings.');
  assert.equal(rideWords({ brass: true, rides: 2, brassRings: 1 }).tally, '2 rides so far, 1 brass ring.');
  const leads = new Set([1, 2, 3].map(rides => rideWords({ brass: false, rides, brassRings: 0 }).lead));
  assert.equal(leads.size, 3, 'plain rides don\'t all read the same');
});

test('the carousel card offers the ride, the page takes it, and the count is saved', () => {
  assert.match(carouselStory, /<button class="primary" data-ui="ride">take a ride<\/button>/);
  const page = readFileSync(new URL('../portfolio.js', import.meta.url), 'utf8');
  assert.match(page, /ride: \(\) => \{ const turn = takeRide\(progress\)/);
  assert.match(page, /data-ui="ride">\$\{words\.again\}/);
  const load = saved => loadProgress({ getItem: () => JSON.stringify(saved) });
  assert.deepEqual([load({}).rides, load({}).brass], [0, 0]);
  assert.deepEqual([load({ rides: 7, brass: 2 }).rides, load({ rides: 7, brass: 2 }).brass], [7, 2]);
  assert.deepEqual([load({ rides: 'lots', brass: -1 }).rides, load({ rides: 'lots', brass: -1 }).brass], [0, 0]);
  assert.equal(load({ rides: 2, brass: 9 }).brass, 2, 'no more brass rings than rides');
});
