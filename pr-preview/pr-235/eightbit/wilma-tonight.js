import { clock } from './clock.js';
import { bandOn } from './wilma-bands.js';
import { townWeek } from './week.js';

// What's happening at the Wilma at a moment of the town's week. The band on the marquee plays
// that night: doors at 8, and the show runs until midnight, when the marquee changes for the next
// day. While it's on, the people from town whose week has them at the show are in the crowd.
export const doors = 20;
export function wilmaTonight(time) {
  const band = bandOn(time), on = clock(time).hour >= doors;
  const crowd = on ? townWeek(time).filter(m => m.inside && m.act === 'show' && m.place === 'wilma').map(m => m.person.name) : [];
  return { band, on, crowd };
}

const listed = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
const safe = words => words.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// The lines the Wilma's card adds under its story: the band, who's inside while the show is on,
// and how many different shows this visitor has caught by stopping by while one was on.
export function wilmaLines(night, caught = []) {
  const lines = [night.on ? `on stage right now: <strong>${safe(night.band)}</strong>.` : `on the marquee: <strong>${safe(night.band)}</strong>. doors at 8 tonight.`];
  if (night.crowd.length) lines.push(`in the crowd: ${safe(listed(night.crowd))}.`);
  if (caught.length) lines.push(`shows you've caught: ${caught.length}.`);
  else if (!night.on) lines.push('come back while the show is on to catch it.');
  return lines;
}

// Stopping by while the show is on catches it, once for each band.
export function catchShow(progress, night) {
  const caught = progress.shows ||= [];
  if (!night.on || caught.includes(night.band)) return false;
  caught.push(night.band);
  return true;
}
