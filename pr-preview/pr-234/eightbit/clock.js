// The town's week. One day is the six minute daylight cycle, and the clock is mapped so the
// light matches the hour: sunset is 8 pm, the dark hours run to dawn at 6, daytime is 7 to 7.
// A first visit starts on Monday at sunset, and the week runs Monday to Sunday, 42 minutes in all.
// The game saves where the week had got to, so the next visit picks up from there.
import { dayLength } from './daylight.js';

export const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const weekLength = dayLength * 7;
// phase of the light cycle, and the hour it is then, counted from 8 pm
const knots = [[0, 20], [.16, 21.5], [.30, 23], [.57, 28.5], [.63, 30], [.69, 31], [.94, 43], [1, 44]];
function hourAt(phase) {
  let i = 0; while (i < knots.length - 2 && phase > knots[i + 1][0]) i++;
  const [p0, h0] = knots[i], [p1, h1] = knots[i + 1];
  return h0 + (h1 - h0) * (phase - p0) / (p1 - p0);
}
function phaseAt(hour) {
  let i = 0; while (i < knots.length - 2 && hour > knots[i + 1][1]) i++;
  const [p0, h0] = knots[i], [p1, h1] = knots[i + 1];
  return p0 + (p1 - p0) * (hour - h0) / (h1 - h0);
}

// What day and hour it is at a moment of the town's life.
export function clock(time) {
  const t = Math.max(0, Number.isFinite(time) ? time : 0), cycle = Math.floor(t / dayLength), phase = (t % dayLength) / dayLength;
  const total = cycle * 24 + hourAt(phase), day = Math.floor(total / 24) % 7, hour = total % 24;
  return { day, dayName: days[day], hour, week: Math.floor(total / 24 / 7) };
}
// The moment within the first week a given day and hour comes round. Day 0 is Monday.
export function timeAt(day, hour) {
  // hours before 8 pm belong to the light cycle that began the evening before
  const fromEvening = hour >= 20 ? hour : hour + 24, cycle = hour >= 20 ? day : day - 1;
  return ((cycle + 7) % 7) * dayLength + phaseAt(fromEvening) * dayLength;
}
// True while the clock is between two hours on that day, wrapping past midnight when needed.
export function between(c, from, to) { return from <= to ? c.hour >= from && c.hour < to : c.hour >= from || c.hour < to; }
