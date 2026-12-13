import { timeAt, weekLength } from './clock.js';

// When Leah takes Scout out on the leash. Scout's own day goes round in cycles: inside on the
// bed, out the door after a squirrel, back in to sleep. A walk with Leah takes the place of one
// whole cycle, starting while Scout is inside, so she never vanishes from the hill mid chase.
// Leah walks her most evenings. Scout's cycles don't line up
// with the week, so the walks are found fresh for each week from the first cycle after the hour.
export const scoutSpeed = 1.55;
export const scoutCycle = 90000 / scoutSpeed;
// out the door at phase 8 of a cycle and back in by phase 66 of the same one. A cycle is about a
// minute, which is an hour or so of the evening, so the walks are in the evening after dinner.
export const scoutOut = 8000 / scoutSpeed, scoutIn = 66000 / scoutSpeed;
export const scoutWalkHours = [[0, 21.6], [1, 20.6], [3, 20.3], [5, 20.8], [6, 20.4]];
const cache = new Map();
export function scoutWalksIn(week) {
  if (!cache.has(week)) {
    if (cache.size > 6) cache.clear();
    cache.set(week, scoutWalkHours.map(([day, hour]) => {
      const from = week * weekLength + timeAt(day, hour), start = Math.ceil(from / scoutCycle) * scoutCycle;
      return { day, hour, start, out: start + scoutOut, back: start + scoutIn, end: start + scoutCycle };
    }));
  }
  return cache.get(week);
}
// the walk Scout is on at this moment, if any
export function scoutWalk(time) {
  const week = Math.floor(time / weekLength);
  for (const w of [week, week - 1]) { const hit = scoutWalksIn(w).find(x => time >= x.start && time < x.end); if (hit) return hit; }
  return null;
}
