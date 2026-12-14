// The seasons in town. They follow the real calendar, read in Missoula's own time zone so the
// town turns on the same day for everyone, wherever they're visiting from. The dates are when
// each one tends to show up in the valley, not the almanac's: snow from the middle of November,
// green from the middle of March, smoke haze from the solstice, and the larch and cottonwoods
// turning from the middle of September.
// What each season looks like is in proof/seasons-art.js. This file only knows the calendar and
// the sky.
export const seasons = ['spring', 'summer', 'fall', 'winter'];
// the month and day each season starts
export const seasonStarts = { spring: [3, 15], summer: [6, 21], fall: [9, 15], winter: [11, 15] };

export function seasonOf(month, day) {
  let name = 'winter';
  for (const season of seasons) { const [m, d] = seasonStarts[season]; if (month > m || (month === m && day >= d)) name = season; }
  return name;
}
// The month and day it is in Missoula at a moment. Falls back to the visitor's own date if the
// browser can't say.
export function missoulaDay(now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', month: 'numeric', day: 'numeric' }).formatToParts(now);
    const read = type => Number(parts.find(part => part.type === type).value);
    return [read('month'), read('day')];
  } catch { return [now.getMonth() + 1, now.getDate()]; }
}
export const seasonOn = now => seasonOf(...missoulaDay(now));
// The season to show. ?season=winter on the page's address picks one to look at, any other time
// it's the calendar's.
export function seasonFor(search = '', now = new Date()) {
  const asked = new URLSearchParams(search).get('season');
  return seasons.includes(asked) ? asked : seasonOn(now);
}
// Away from a page, the way the tests run, it's spring: the town as painted, the same every day.
export const season = typeof location === 'undefined' ? 'spring' : seasonFor(location.search);

// What the season does to the air: the color the sky leans toward, how far, and how many of the
// stars still show. Summer is wildfire haze, winter a pale cold sky. The weather can lean the sky
// the same way later, through airLight.
export const seasonAir = {
  summer: { tint: [222, 190, 160], amount: .5, stars: .35 },
  winter: { tint: [224, 231, 238], amount: .3, stars: 1 },
};
// A light with its sky leaned toward a tint. The lean fades out with the daylight, so nights keep
// their own dark and only lose stars.
export function airLight(light, air) {
  if (!air) return light;
  const amount = air.amount * Math.max(0, 1 - light.night / .48);
  const colors = light.colors.map(color => {
    const from = color.match(/\d+/g).map(Number);
    return `rgb(${from.map((value, i) => Math.round(value + (air.tint[i] - value) * amount)).join(',')})`;
  });
  return { ...light, colors, stars: light.stars * air.stars };
}
export const seasonLight = (light, name = season) => airLight(light, seasonAir[name]);
