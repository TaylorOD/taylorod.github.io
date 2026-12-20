// Night in town, by the clock and by who's home. Nothing here draws: proof/night-art.js does.
// Nobody's week changes for the night. The lights follow the people instead: a shop is lit
// while someone's in it for work or a visit, a home is lit while whoever lives there is in and
// still up, the Wilma's marquee burns while the show is on, and the carousel shuts once it's dark.
import { clock } from './clock.js';
import { townWeek, homeSpell } from './week.js';
import { doors } from './wilma-tonight.js';

// For anyone who's asked for less motion the sky holds at one sunset, a little after half past
// eight on Monday, and the town's lights hold at that moment with it.
export const heldEvening = 21600;

// hours past noon count on through the night, so half past one in the morning is 25.5
const evening = hour => hour < 12 ? hour + 24 : hour;

// ---------- the carousel ----------
// It opens when the first family comes to the plaza and runs on through the blue hour with its
// bulbs lit, until it's properly dark at half past ten. Shut, the horses stand still and the
// bulbs are off.
export const carouselHours = { open: 9, shut: 22.5 };
export function carouselOpen(time) { const { hour } = clock(time); return hour >= carouselHours.open && hour < carouselHours.shut; }

// ---------- who's still up ----------
// When each person who lives in town turns in and gets up, as evening hours and morning hours.
// Leah's are from her story: up to bed at midnight, down at half past five. The rest fit their
// weeks. Salad Taylor is out front of Basal before it opens and Julie sweeps soon after, Shirley
// jogs first thing, and Raven and Wren keep late hours and late mornings. Walt is out on his
// bench until late and only home for a few hours in the small of the night, long past his
// bedtime, so his light is on for a while after he gets in and then goes out.
export const bedtimes = {
  leah: [24, 5.5], salad: [23.5, 5.5], julie: [23.5, 6], shirley: [22.5, 5.75], raven: [26, 8.5], wren: [25, 8], walt: [23, 5],
};
export function asleep(id, hour) {
  const [bed, up] = bedtimes[id], e = evening(hour);
  return e >= bed && e < up + 24;
}
// Someone who gets in after their bedtime keeps a light on this long before turning in: about
// half an hour of the night, in the game's own time.
export const windDown = 9000;

// What goes on behind a door that isn't being at home.
const business = new Set(['work', 'shop', 'coffee', 'class', 'games', 'show']);
// The two doors with people living over them. Once the place shuts, whoever lives there and is
// still inside has gone upstairs, until it opens again.
export const shuts = { basal: [21.5, 6.5], wilma: [24.5, 12] };
function shut(place, hour) {
  if (!shuts[place]) return false;
  const [from, to] = shuts[place], e = evening(hour);
  return e >= from && e < to + 24;
}
const livesAt = (m, place) => m.person.home === place;

// Is this person at home with a light on?
export function homeLit(id, time, moments = townWeek(time)) {
  const m = moments.find(one => one.id === id), { hour } = clock(time);
  if (!m || !m.inside || !livesAt(m, m.place)) return false;
  if (business.has(m.act) && !shut(m.place, hour)) return false;
  if (!asleep(id, hour)) return true;
  // straight to bed if they were already in the building, a while up if they just walked in
  const spell = business.has(m.act) ? null : homeSpell(id, m.place, time);
  return !!spell && spell.since < windDown;
}
// Is the ground floor behind this door lit: is anyone in there for work or a visit?
export function floorLit(place, time, moments = townWeek(time)) {
  const { hour } = clock(time);
  return moments.some(m => m.inside && m.place === place && business.has(m.act)
    && !(livesAt(m, place) && (shut(place, hour) || asleep(m.id, hour))));
}

// ---------- everyone else's windows ----------
// The neighbors nobody's met: the other apartments in the Wilma, the rooms over the shops, the
// houses up the avenue and Main Hall. Each window keeps its own hours, the same every week,
// a quarter of an hour either way from night to night. Some are out for the evening, a few
// stay up half the night, and some are up before it's light.
// away: out for the night, in every hundred. out: the earliest lights out, with `spread` more
// quarter hours after it. owls: how many in a hundred stay up `late` hours longer. early: how many
// are up before dawn.
const homesProfile = { away: 18, out: 22, spread: 14, owls: 8, late: 2.5, early: 30 };
const hallProfile = { away: 35, out: 21.5, spread: 8, owls: 8, late: 3, early: 15 };
function hash(...parts) {
  let h = 2166136261;
  for (const ch of parts.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return h >>> 0;
}
export function neighborLit(owner, n, time) {
  const c = clock(time), e = evening(c.hour), p = owner === 'main-hall' ? hallProfile : homesProfile;
  // the small hours belong to the evening before
  const night = c.week * 7 + c.day - (c.hour < 12 ? 1 : 0);
  const own = hash(owner, n), tonight = hash(owner, n, night);
  if (tonight % 100 < p.away) return false;
  const out = p.out + (own % p.spread) * .25 + ((tonight >>> 8) % 3 - 1) * .25 + ((own >>> 8) % 100 < p.owls ? p.late : 0);
  const up = (own >>> 16) % 100 < p.early ? 29.25 + ((own >>> 24) % 8) * .25 : Infinity;
  return (e >= 16 && e < out) || (e >= up && e < 33);
}

// ---------- the whole town ----------
// Which door each building's ground floor is behind, and whose windows are whose. The cabin is
// all Leah's. Over Basal it's Salad Taylor and Julie. In the Wilma's apartments, counting the
// windows a floor at a time from the top left: Wren draws up under the roof, Raven's is the end
// of the next floor down, Walt's is the one that's dark all evening because he's out on his
// bench and only lights for a while when he gets in late at night, and Shirley's is low down,
// an easy climb after a run.
export const doorOf = { wilma: 'wilma', 'runners-edge': 'runners', 'runners-side': 'runners', basal: 'basal', shakespeare: 'books', sbg: 'sbg', arcade: 'arcade' };
export const rooms = {
  cabin: () => ['leah'],
  basal: () => ['salad', 'julie'],
  wilma: n => ({ 3: ['wren'], 5: ['raven'], 19: ['walt'], 21: ['shirley'] })[n],
};

// Every light in town at a moment. `windows` is each window and glazed door in town: who owns
// it, whether it's on the ground floor, and its number among that building's upstairs windows.
// Comes back with which of them are lit, in the same order, and the lights that aren't windows.
export function townLights(time, windows = []) {
  const moments = townWeek(time), { hour } = clock(time), floors = {}, people = {};
  const floor = place => floors[place] ??= floorLit(place, time, moments);
  const person = id => people[id] ??= !!bedtimes[id] && homeLit(id, time, moments);
  const lit = windows.map(w => {
    const who = rooms[w.owner]?.(w.n);
    if (who && (w.owner === 'cabin' || !w.ground)) return who.some(person);
    if (w.ground && doorOf[w.owner]) return floor(doorOf[w.owner]);
    return neighborLit(w.owner, w.ground ? `door${w.n}` : w.n, time);
  });
  return {
    lit,
    // the marquee and the blade sign burn from doors until the show's over at midnight
    marquee: hour >= doors,
    // the arcade's sign is on whenever the arcade is
    arcade: floor('arcade'),
    carousel: carouselOpen(time),
  };
}

// ---------- how loud ----------
// The music drops to under half as the dark comes down, from ten to half past eleven, and comes
// back up with the light.
export function hush(time) {
  const e = evening(clock(time).hour), low = .45;
  if (e < 22 || e >= 31) return 1;
  if (e < 23.5) return 1 - (1 - low) * (e - 22) / 1.5;
  if (e < 29.5) return low;
  return low + (1 - low) * (e - 29.5) / 1.5;
}
