import { clock } from './clock.js';

// The Griz schedule: a week of game days, Monday first, with null for the days there's no game.
// They play at home every Saturday night, all year. It's here by itself so the wardrobe can know
// what day it is without knowing anything else about game day.
export const gameDays = [null, null, null, null, null, { kickoff: 21.25, final: 22.75 }, null];

// Game day clothes go on first thing in the morning and stay on until everybody is home and in
// bed, in the small hours of the next day.
export function gameClothesOn(time) {
  const c = clock(time);
  return Boolean(c.hour >= 5 ? gameDays[c.day] : gameDays[(c.day + 6) % 7]);
}
