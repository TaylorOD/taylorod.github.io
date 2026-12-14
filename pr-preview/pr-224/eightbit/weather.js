// The weather in town. It comes and goes by the town's own clock, so the same moment of the same
// week always has the same sky, and a week is never quite like the one before. What falls depends
// on the season: rain from spring to fall, snow in winter, wind any time of year, and the fog of
// a valley inversion on fall and winter mornings.
// This file only knows the forecast and the sky. What the weather looks like is in
// proof/weather-art.js and weather-view.js, and what it does to everyone's day is in
// weather-habits.js.
import { clock, timeAt } from './clock.js';
import { dayLength } from './daylight.js';
import { season, airLight } from './seasons.js';

export const kinds = ['rain', 'snow', 'wind', 'fog'];
export const fair = Object.freeze({ kind: 'fair', amount: 0 });
// What a week of each season brings, one spell to a day, on days the week picks. Every week has
// each kind its season gets, so nobody has to wait a month of visits to see the fog.
export const seasonWeather = {
  spring: ['rain', 'wind', 'rain'],
  summer: ['rain', 'wind'],
  fall: ['rain', 'fog', 'wind', 'rain'],
  winter: ['snow', 'fog', 'wind', 'snow'],
};
// How long the weather takes to come in and to clear, in real time.
export const ramp = 7000;

// a steady number from 0 up to 1 for a week, a day and a question
function chance(a, b, c) {
  let h = (Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(c + 1, 1013904223)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// The moment an hour of a day of a week comes round, counted the way the clock counts them:
// week 0 starts on the Monday the town's life begins, at 8 in the evening.
export function momentOf(week, day, hour) {
  const since = week * 168 + day * 24 + hour - 20, cycle = Math.floor(since / 24), h = 20 + since - cycle * 24;
  return cycle * dayLength + (h >= 24 ? timeAt(1, h - 24) : timeAt(0, h));
}
// When a spell of each kind falls in its day, by the hour. A daytime hour goes by in seven and a
// half seconds, so the day's weather sets in for most of the day. Fog is in the valley before
// dawn and burns off through the morning. A summer rain is an afternoon thunderstorm.
function hoursFor(kind, name, week, day) {
  const a = chance(week, day, 1), b = chance(week, day, 2), evening = chance(week, day, 3) < .4;
  if (kind === 'fog') return [4.5, (name === 'winter' ? 10 : 9.5) + a * 1.5];
  if (kind === 'rain' && name === 'summer') return [15 + a * 2, 18 + a * 2 + b];
  if (kind === 'wind') return [11 + a * 3, 16 + a * 3 + b * 2];
  return evening ? [19.5 + a, 23 + b * 2] : [8 + a * 4, 14 + a * 4 + b * 3];
}
// The spells of one week of a season, in order: what kind, which day, from and to which hour,
// and the moments those are. Hours past midnight run on into the next morning.
const forecasts = new Map();
export function forecast(week, name = season) {
  const key = `${name}:${week}`;
  if (forecasts.has(key)) return forecasts.get(key);
  if (forecasts.size > 40) forecasts.clear();
  const due = [...(seasonWeather[name] || [])], spells = [];
  let free = [0, 1, 2, 3, 4, 5, 6].sort((x, y) => chance(week, x, 0) - chance(week, y, 0));
  // The very first evening in town, something comes through once the sunset is over: a first
  // visit sees the weather without waiting for it, and it has cleared by eleven.
  if (week === 0 && due.length) { spells.push({ kind: due.shift(), day: 0, from: 21.25, to: 22.75 }); free = free.filter(day => day); }
  due.forEach((kind, i) => {
    const day = free[i], [from, to] = hoursFor(kind, name, week, day);
    // the week's weather is over by Sunday midnight, so each week's forecast stands alone
    spells.push({ kind, day, from, to: day === 6 ? Math.min(to, 23.9) : to });
  });
  for (const s of spells) { s.start = momentOf(week, s.day, s.from); s.end = momentOf(week, s.day, s.to); }
  spells.sort((x, y) => x.start - y.start);
  forecasts.set(key, spells);
  return spells;
}

// ?weather=snow on the page's address holds one kind of weather to look at, and ?weather=clear
// holds the sky clear. Any other time it's the forecast.
export function weatherFor(search = '') {
  const asked = new URLSearchParams(search).get('weather');
  return asked === 'clear' || kinds.includes(asked) ? asked : null;
}
// Away from a page, the way the tests run, the sky is always clear: the town and everyone's week
// exactly as written, the same every time.
let held = { pin: typeof location === 'undefined' ? 'clear' : weatherFor(location.search), season };
// Hold a kind of weather, or 'clear', or nothing for the forecast, in a season. The model sheets
// and the tests use it to look at each kind.
export function holdWeather(pin = 'clear', name = season) { held = { pin, season: name }; }
// What a week of the town's life is living under, for anything that keeps a week worked out.
export const weatherKey = week => held.pin === 'clear' ? '' : held.pin || `${held.season}${week}`;

// The weather at a moment: its kind, and how far in it is, from 0 as it starts and clears to 1.
export function weatherAt(time, { pin = held.pin, season: name = held.season } = held) {
  if (pin === 'clear') return fair;
  if (pin) return { kind: pin, amount: 1 };
  for (const s of forecast(clock(time).week, name)) {
    if (time >= s.start && time < s.end) return { kind: s.kind, amount: Math.max(.05, Math.min(1, (time - s.start) / ramp, (s.end - time) / ramp)), spell: s };
  }
  return fair;
}

// The kinds of weather that come through between one moment and another. The river folk ask
// before they go down to the water: each has kinds they won't go out in.
export function weatherThrough(from, to, { pin = held.pin, season: name = held.season } = held) {
  if (pin === 'clear') return [];
  if (pin) return [pin];
  const found = new Set();
  for (const week of new Set([clock(from).week, clock(to).week])) for (const s of forecast(week, name)) if (s.start < to && s.end > from) found.add(s.kind);
  return [...found];
}
// Whether the sky stays fair the whole way from one moment to another. The paragliders ask
// before they hike up: they don't launch into weather that's on its way.
export const fairThrough = (from, to, sky) => !weatherThrough(from, to, sky).length;

// What each kind does to the air: the color the sky leans toward under it, how far, and how many
// stars still show. Wind leaves the sky alone, and so does fog: an inversion sits in the valley
// with clear sky over it.
export const weatherAir = {
  rain: { tint: [122, 134, 146], amount: .8, stars: 0 },
  snow: { tint: [188, 196, 206], amount: .78, stars: 0 },
};
export function weatherLight(light, sky) {
  const air = weatherAir[sky.kind];
  if (!air) return light;
  return airLight(light, { tint: air.tint, amount: air.amount * sky.amount, stars: 1 - (1 - air.stars) * sky.amount });
}
// The word for it on the place label, and the label's day with the weather after it: "tuesday
// afternoon, snow". On a fair day the line is left as it is.
export const weatherWords = { rain: 'rain', snow: 'snow', wind: 'windy', fog: 'fog' };
export function weatherLine(line, time, sky = weatherAt(time)) {
  return weatherWords[sky.kind] ? `${line}, ${weatherWords[sky.kind]}` : line;
}
