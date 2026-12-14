import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stickers, pages, collect, bookPages, stickerNews } from '../stickers.js';
import { hasPicture } from '../sticker-art.js';
import { loadProgress, projects, pets } from '../content.js';
import { wilmaBands } from '../wilma-bands.js';
import { neighbors } from '../neighbors.js';
import { takeRide } from '../carousel-ride.js';
import { scenes } from '../scenes.js';
import { World } from '../world.js';

const load = saved => loadProgress({ getItem: () => JSON.stringify(saved) });
const ids = list => list.map(sticker => sticker.id);
const spots = stickers.flatMap(sticker => sticker.spots || []);

test('every sticker has a page, a name, a hint, a picture and one clear way to earn it', () => {
  assert.equal(new Set(ids(stickers)).size, stickers.length, 'no two stickers share an id');
  for (const sticker of stickers) {
    assert.ok(pages.some(page => page.id === sticker.page), `${sticker.id} is on a page`);
    assert.ok(sticker.name && sticker.hint, `${sticker.id} has a name and a hint`);
    assert.ok(hasPicture(sticker), `${sticker.id} has a picture`);
    assert.ok(sticker.spots?.length || sticker.have, `${sticker.id} can be earned`);
    assert.ok(!(sticker.spots && sticker.have), `${sticker.id} is earned one way, not two`);
    for (const spot of sticker.spots || []) {
      const [scene, point] = spot.split(':');
      assert.ok(scenes[scene]?.points.some(item => item.id === point), `${sticker.id} is earned at ${spot}, a real spot`);
    }
    if (sticker.room) assert.ok(scenes[sticker.room], `${sticker.id} is earned in a real room`);
  }
});

test('walking up to a spot puts its sticker in the book once', () => {
  const progress = load({});
  assert.deepEqual(collect(progress), []);
  assert.deepEqual(collect(progress, { spot: 'town:nowhere', room: 'town' }), []);
  assert.deepEqual(ids(collect(progress, { spot: 'town:wilma', room: 'town' })), ['wilma']);
  assert.deepEqual(collect(progress, { spot: 'town:wilma', room: 'town' }), [], 'only the first visit counts');
  assert.deepEqual(ids(collect(progress, { spot: 'arcade:wilma', room: 'town' })), [], 'the same point name in another room is another spot');
  // stepping through the arcade door earns the arcade, and so does doing anything once inside
  assert.deepEqual(ids(collect(load({}), { spot: 'town:arcade', room: 'town' })), ['arcade']);
  assert.deepEqual(ids(collect(load({}), { spot: 'arcade:pizza', room: 'arcade' })), ['arcade', 'bar']);
  assert.deepEqual(ids(collect(load({}), { room: 'rooftop' })), ['rooftop']);
  assert.deepEqual(progress.stickers, ['wilma']);
  assert.deepEqual(bookPages(progress).got, 1);
});

test('machines, lilgotchi and the pizza delivery come from what the game already saves', () => {
  // a save from before the book existed gets its stickers the first time the book looks
  const old = load({ stamps: ['relay', 'poker'], found: ['cypunk'], pizza: 'delivered' });
  assert.deepEqual(old.stickers, []);
  // in the book's own order, and a delivered pizza has always meant slice was found
  assert.deepEqual(ids(collect(old)), ['pizza', 'machine-relay', 'machine-poker', 'friend-slice', 'friend-cypunk']);
  assert.deepEqual(collect(old), []);
  old.stamps.push('fight');
  assert.deepEqual(ids(collect(old)), ['machine-fight']);
  assert.equal(stickers.filter(sticker => sticker.project).length, projects.length, 'a sticker for every machine');
  assert.equal(stickers.filter(sticker => sticker.pet).length, pets.length, 'a sticker for every lilgotchi');
});

test('the book is saved in the order it filled, and a damaged save is tidied', () => {
  const progress = load({});
  collect(progress, { spot: 'town:river' }); collect(progress, { spot: 'town:campus' });
  assert.deepEqual(load(progress).stickers, ['river', 'campus']);
  assert.deepEqual(load({ stickers: ['wilma', 'wilma', 7, null, 'basal'] }).stickers, ['wilma', 'basal']);
  assert.deepEqual(load({ stickers: 'all of them' }).stickers, []);
  // a sticker the book no longer knows is not counted, and a save with no book at all still collects
  assert.equal(bookPages(load({ stickers: ['wilma', 'a sticker from another game'] })).got, 1);
  const bare = { pet: 'slice', found: [], adopted: false, stamps: [], pizza: 'none', visited: false };
  assert.deepEqual(ids(collect(bare, { spot: 'town:sbg' })), ['sbg']);
  assert.deepEqual(bare.stickers, ['sbg']);
});

test('the whole book can be filled, page by page', () => {
  const progress = load({});
  const start = bookPages(progress);
  assert.deepEqual(start.pages.map(page => [page.id, page.got, page.stickers.length]), [['town', 0, 19], ['machines', 0, 8], ['friends', 0, 6 + neighbors.length]]);
  assert.equal(start.total, stickers.length);
  for (const spot of spots) collect(progress, { spot, room: spot.split(':')[0] });
  progress.stamps = projects.map(project => project.id); progress.found = pets.map(pet => pet.id); progress.pizza = 'delivered';
  progress.met = neighbors.map(person => person.id); progress.shows = [wilmaBands[0]]; takeRide(progress, 1); takeRide(progress, 0);
  collect(progress);
  const full = bookPages(progress);
  assert.equal(full.got, full.total);
  assert.ok(full.pages.every(page => page.got === page.stickers.length && page.stickers.every(sticker => sticker.got)));
  // and it all comes back from the save
  assert.equal(bookPages(load(JSON.parse(JSON.stringify(progress)))).got, full.total);
});

test('neighbors met, a show caught, a carousel ride and the brass ring each earn a sticker', () => {
  const progress = load({});
  assert.deepEqual(collect(progress), [], 'nothing met, caught or ridden yet');
  // everyone who can be greeted in town has a sticker, and nobody else does
  assert.deepEqual(stickers.filter(sticker => sticker.id.startsWith('neighbor-')).map(sticker => sticker.person).sort(), neighbors.map(person => person.id).sort());
  assert.ok(!ids(stickers).includes('neighbor-walt'), 'Walt has his own sticker at the bench');
  progress.met.push(neighbors[0].id);
  assert.deepEqual(ids(collect(progress)), [`neighbor-${neighbors[0].id}`]);
  progress.shows.push(wilmaBands[0]);
  assert.deepEqual(ids(collect(progress)), ['show']);
  takeRide(progress, 1);
  assert.deepEqual(ids(collect(progress)), ['ride']);
  takeRide(progress, 1); progress.shows.push(wilmaBands[1]);
  assert.deepEqual(collect(progress), [], 'one sticker each, however many rides and shows');
  // a plain ring is no sticker, the brass one is, and only the first time
  takeRide(progress, 0);
  assert.deepEqual(ids(collect(progress)), ['brass']);
  takeRide(progress, 0);
  assert.deepEqual(collect(progress), []);
  // a first ride that catches the brass ring lands both at once
  const lucky = load({}); takeRide(lucky, 0);
  assert.deepEqual(ids(collect(lucky)), ['ride', 'brass']);
  // an old save that already met people and rode gets them on the next visit
  assert.deepEqual(ids(collect(load({ met: [neighbors[1].id], rides: 3, brass: 1 }))), ['ride', 'brass', `neighbor-${neighbors[1].id}`]);
});

test('news of a sticker names one and counts several', () => {
  const progress = load({});
  assert.equal(stickerNews([]), '');
  assert.equal(stickerNews(collect(progress, { spot: 'town:river' })), "new sticker: Brennan's Wave.");
  assert.equal(stickerNews(collect(progress, { spot: 'town:shakespeare' })), 'new sticker: Shakespeare & Co.');
  progress.stamps.push('relay', 'fight');
  assert.equal(stickerNews(collect(progress)), '2 new stickers in your book.');
});

test('walking up to something tells the page which spot it was', () => {
  const previous = Object.fromEntries(['matchMedia', 'ResizeObserver', 'document', 'window', 'requestAnimationFrame'].map(key => [key, globalThis[key]]));
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.document = { hidden: false, addEventListener() {} };
  globalThis.window = { addEventListener() {} };
  globalThis.requestAnimationFrame = () => 1;
  try {
    const canvas = { width: 800, height: 600, dataset: {}, getContext: () => ({}), getBoundingClientRect: () => ({ width: 1200, height: 900 }), addEventListener() {} };
    class HeadlessWorld extends World { draw() {} }
    const seen = [], progress = load({});
    const world = new HeadlessWorld(canvas, { progress, onAction: (action, spot) => seen.push([action, `${world.id}:${spot?.id}`]) });
    const run = () => { let time = world.last; for (let i = 0; i < 1500; i++) { time += 16; world.tick(time); } world.last = time; };
    // a click on the Wilma walks there, the interact key at the river, and a seat at a machine
    world.goTo('wilma'); run();
    const river = scenes.town.points.find(point => point.id === 'river');
    world.player = { x: river.x, y: river.y }; world.tick(world.last + 16); world.interact();
    world.enter('arcade'); world.goTo('relay'); run();
    assert.deepEqual(seen, [['wilma', 'town:wilma'], ['river', 'town:river'], ['project:relay', 'arcade:relay']]);
    for (const [, spot] of seen) collect(progress, { spot, room: spot.split(':')[0] });
    assert.deepEqual(progress.stickers, ['wilma', 'river', 'arcade']);
  } finally {
    for (const [key, value] of Object.entries(previous)) { if (value === undefined) delete globalThis[key]; else globalThis[key] = value; }
  }
});

test('the page hands every action to the book, and the game page loads its styles', () => {
  const page = readFileSync(new URL('../portfolio.js', import.meta.url), 'utf8');
  assert.match(page, /function handleAction\(action, spot\) \{\n  if \(book\.handle\(action, spot\)\) return;/);
  assert.match(page, /saveProgress\(progress\);\n  book\.refresh\(\);/);
  const html = readFileSync(new URL('../../8-bit-missoula/index.html', import.meta.url), 'utf8');
  assert.match(html, /eightbit\/sticker-book\.css/);
});
