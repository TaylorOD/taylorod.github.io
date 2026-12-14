import { clock, days } from './clock.js';
import { dayLength } from './daylight.js';

// The moment the town holds still at when motion is reduced: the sunset the sky is painted at.
export const stillMoment = dayLength * .06;

// What the place label says about the day: the day of the week and the part of the day, in the
// words people use. The light names the part of the day, and the long daytime splits into morning,
// afternoon and evening by the hour. The hours after midnight still belong to the night before,
// so Monday night runs until Tuesday's dawn.
export function dayLine(time, sky) {
  const c = clock(time);
  const part = sky === 'daytime' ? (c.hour < 12 ? 'morning' : c.hour < 17 ? 'afternoon' : 'evening') : sky;
  const lateNight = (sky === 'night' || sky === 'blue hour') && c.hour < 12;
  return `${days[lateNight ? (c.day + 6) % 7 : c.day].toLowerCase()} ${part}`;
}
