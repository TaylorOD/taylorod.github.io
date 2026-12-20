import { projects, pets } from './content.js';
import { cast } from './cast.js';

// The sticker book. It fills as you walk up to places, open the machines and meet people.
// A sticker is earned one of three ways:
//   spots  walking up to one of these points, written scene:point as in scenes.js
//   room   doing anything at all while inside that room
//   have   something the save already keeps, so an old save gets its stickers on the next visit
export const pages = [
  { id: 'town', name: 'around town' },
  { id: 'machines', name: 'the machines' },
  { id: 'friends', name: 'friends' },
];

const place = (id, name, hint, spots, extra = {}) => ({ id, page: 'town', name, hint, spots, ...extra });
// Everyone in town who can be met on the street. Walt has his own sticker, earned by talking to
// him: at his bench, or on the path when he's walking home or back.
const neighbors = cast.filter(person => !person.river && person.id !== 'walt');

export const stickers = [
  place('wilma', 'the Wilma', 'stop outside the Wilma', ['town:wilma']),
  place('campus', 'the university', 'walk up to the university', ['town:campus']),
  place('runners', "Runner's Edge", "stop by Runner's Edge", ['town:runners']),
  place('basal', 'Basal', 'stop by Basal', ['town:basal']),
  place('shakespeare', 'Shakespeare & Co.', 'stop by the bookstore', ['town:shakespeare']),
  place('sbg', 'SBG Missoula', 'stop by SBG', ['town:sbg']),
  place('carousel', 'the carousel', 'visit the carousel', ['town:carousel']),
  place('river', "Brennan's Wave", 'watch the wave on the river', ['town:river']),
  place('arcade', 'last best arcade', 'step into the arcade', ['town:arcade'], { room: 'arcade' }),
  place('bar', 'coins & beer', 'stand at the arcade bar', ['arcade:pizza']),
  place('rooftop', 'above it all', 'take in the view from the roof', ['rooftop:view'], { room: 'rooftop' }),
  place('cabin', 'home base', 'visit the cabin', ['town:cabin'], { room: 'cabin' }),
  place('desk', "taylor's desk", 'sit down at the desk', ['cabin:about']),
  place('bookshelf', 'the bookshelf', 'look over the bookshelf', ['cabin:books']),
  place('mailbox', 'the mailbox', 'say hello at the mailbox', ['town:mailbox']),
  place('pizza', 'special delivery', 'deliver a pizza', null, { have: progress => progress.pizza === 'delivered' }),
  place('show', 'a night at the Wilma', 'stop by the Wilma while a show is on', null, { have: progress => progress.shows?.length > 0 }),
  place('ride', 'a carousel ride', 'take a ride on the carousel', null, { have: progress => progress.rides > 0 }),
  place('brass', 'the brass ring', 'catch the brass ring on the carousel', null, { have: progress => progress.brass > 0 }),

  ...projects.map(project => ({ id: `machine-${project.id}`, page: 'machines', name: project.name, hint: 'open this one at the arcade', project: project.id, have: progress => progress.stamps?.includes(project.id) })),

  ...pets.map(pet => ({ id: `friend-${pet.id}`, page: 'friends', name: pet.name, hint: 'a lilgotchi is hiding', pet: pet.id, have: progress => progress.found?.includes(pet.id) })),
  { id: 'scout', page: 'friends', name: 'Scout', hint: 'visit the dog bed at the cabin', spots: ['cabin:pets'] },
  { id: 'walt', page: 'friends', name: 'Walt', hint: 'talk to the neighbor on the bench', person: 'walt', spots: ['town:bench'] },
  ...neighbors.map(person => ({ id: `neighbor-${person.id}`, page: 'friends', name: person.name, hint: `say hello to ${person.name}`, person: person.id, have: progress => progress.met?.includes(person.id) })),
];

// Puts every sticker just earned into the book and returns them. `where` is the spot walked up
// to and the room the visitor is standing in, either of which can be left out.
export function collect(progress, { spot, room } = {}) {
  const kept = progress.stickers ||= [], fresh = [];
  for (const sticker of stickers) {
    if (kept.includes(sticker.id)) continue;
    if (sticker.have?.(progress) || (spot && sticker.spots?.includes(spot)) || (room && sticker.room === room)) { kept.push(sticker.id); fresh.push(sticker); }
  }
  return fresh;
}

// The book as it is shown: each page with its stickers, which ones are in, and the totals.
export function bookPages(progress) {
  const kept = progress.stickers || [], book = stickers;
  const shown = pages.map(page => {
    const all = book.filter(sticker => sticker.page === page.id).map(sticker => ({ ...sticker, got: kept.includes(sticker.id) }));
    return { ...page, stickers: all, got: all.filter(sticker => sticker.got).length };
  }).filter(page => page.stickers.length);
  return { pages: shown, got: shown.reduce((sum, page) => sum + page.got, 0), total: book.length };
}

// What to say when stickers land: one by name, several by count.
export function stickerNews(fresh) {
  if (!fresh.length) return '';
  if (fresh.length > 1) return `${fresh.length} new stickers in your book.`;
  // a name that ends in its own full stop, like "Shakespeare & Co.", doesn't get a second one
  const name = fresh[0].name;
  return `new sticker: ${name}${name.endsWith('.') ? '' : '.'}`;
}
