// Puts the weather into the town: the cloud over the sky before the mountains go on, what falls
// and blows and the fog over everything once everyone's drawn, and the umbrellas, hoods and wool
// hats on the people who are out in it.
import { box, sizedFor, fitPoint } from './proof/people.js';
import { umbrella, hood, woolHat, rainfall, snowfall, gusts, fogBank, cloudDeck, rainRings, mist } from './proof/weather-art.js';
import { weatherAir, fairThrough } from './weather.js';
import { sessions, sessionLength } from './paragliders.js';
import { weekLength } from './clock.js';
import { gearFor, habitOf } from './weather-habits.js';
import { season } from './seasons.js';

// what a wind carries, by the season: blossom, cottonwood fluff, leaves, snow off the roofs
export const blown = { spring: '#f3c9d6', summer: '#f4f0e6', fall: '#d98a3a', winter: '#f6f8fb' };
const deck = { rain: '#75818e', snow: '#b4bec9' };

// Under rain and snow the sky clouds over: a flat gray across it that dims the sun to a pale
// disc, then the layers of cloud. This goes on after the sky and before the mountains.
export function weatherSky(ctx, sky, time, width = 1536, height = 212) {
  const air = weatherAir[sky.kind];
  if (!air || !sky.amount) return;
  ctx.save(); ctx.globalAlpha = .6 * sky.amount; box(ctx, 0, 0, width, height, deck[sky.kind]); ctx.restore();
  cloudDeck(ctx, width, time, sky.amount, deck[sky.kind]);
}

// Over the town, once everyone is drawn and before the night's lighting goes on: rain darkens and
// dulls everything a little, snow pales it, and then whatever is falling or blowing. view is the
// part of the town on screen, x, y, w, h. night is how dark it is, so the pale washes don't
// light up the dark.
export function weatherOver(ctx, sky, view, time, night = 0, name = season) {
  if (!sky.amount) return;
  const [x, y, w, h] = view, day = 1 - Math.min(1, night / .48) * .75;
  const wash = (color, alpha) => { ctx.save(); ctx.globalAlpha = alpha; box(ctx, x, y, w, h, color); ctx.restore(); };
  if (sky.kind === 'rain') { wash('#2f3d4b', .22 * sky.amount); rainfall(ctx, x, y, w, h, time, sky.amount); }
  else if (sky.kind === 'snow') { wash('#e3e9f0', .14 * sky.amount * day); snowfall(ctx, x, y, w, h, time, sky.amount); }
  else if (sky.kind === 'wind') gusts(ctx, x, y, w, h, time, sky.amount, blown[name]);
  else if (sky.kind === 'fog') fogBank(ctx, x, y, w, h, time, sky.amount);
}

// On the river, before anyone on it is drawn: the rings the rain leaves.
export function weatherOnRiver(ctx, sky, time) {
  if (sky.kind === 'rain' && sky.amount) rainRings(ctx, time, sky.amount);
}

// The same weather from somewhere that isn't down in the street: up on the arcade roof, and out
// of the windows of the cabin and the arcade. A view is a room's own picture, width by height.
// The cloud over a view's sky, down to where its skyline is. Goes on before the view is painted.
export function viewSky(ctx, sky, time, width, height) {
  const air = weatherAir[sky.kind];
  if (!air || !sky.amount) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, width, height); ctx.clip();
  ctx.globalAlpha = .6 * sky.amount; box(ctx, 0, 0, width, height, deck[sky.kind]); ctx.globalAlpha = 1;
  cloudDeck(ctx, width, time, sky.amount, deck[sky.kind]);
  ctx.restore();
}
// What's falling, blowing or lying over a view. fogTop is how far down the view the top of the
// fog is: from the roof the peaks stand out of it, and out of a window it's all there is.
export function viewOver(ctx, sky, time, width, height, { night = 0, name = season, fogTop = 0, far = .5, near = .15 } = {}) {
  if (!sky.amount) return;
  if (sky.kind === 'fog') mist(ctx, 0, 0, width, height, fogTop, far, near, sky.amount);
  else weatherOver(ctx, sky, [0, 0, width, height], time, night, name);
}

// What someone has up or on right now: an umbrella, a hood or a wool hat, and its color.
// how is how they're getting about: 'walk', 'jog', 'bike', 'dog' with a leash in their hand,
// 'carry' with their hands full, or 'sit'.
export function wearing(id, sky, how = 'walk') {
  if (sky.amount < .15) return null;
  const gear = gearFor(id, sky.kind, how);
  if (!gear) return null;
  const habit = habitOf(id);
  return { gear, color: gear === 'umbrella' ? habit.umbrella : gear === 'hat' ? habit.hat : null };
}

// Far up the street toward campus people are drawn smaller, so what they wear is too: drawn at
// full size off screen and copied down the same way the person was.
const sprite = typeof document !== 'undefined' ? document.createElement('canvas') : null;
if (sprite) { sprite.width = 96; sprite.height = 104; }
// Draws what someone's wearing over them, at their feet x, y, facing the way they face.
export function wearOn(ctx, wear, look, x, y, direction = 'down', scale = 1, seated = false) {
  if (!wear) return;
  const lower = seated ? 2 : 0, side = direction === 'left' || direction === 'right';
  const draw = (c, px, py) => {
    // a hood or a hat on a child is fitted to their head the way the head itself is (people.js)
    if (wear.gear === 'hood') hood(sizedFor(c, look, px, py + lower, direction), px, py + lower, direction, look.hood || look.shirt, look.hoodDark || look.shirtDark);
    else if (wear.gear === 'hat') woolHat(sizedFor(c, look, px, py + lower, direction), px, py + lower, wear.color);
    else if (wear.gear === 'umbrella') {
      // on a bench the umbrella is in the hand on the knee, away from the cup and the cane. A child
      // would hold it lower and closer in, with the canopy as far down as the top of their head is.
      const f = seated || direction === 'left' ? -1 : 1, [hand, grip] = fitPoint(look, 9, seated ? -16 : side ? -20 : -23), drop = fitPoint(look, 0, -46)[1] + 46;
      umbrella(c, px + f * (hand - 9), py + lower + drop, f, wear.color, grip - drop);
    }
  };
  if (scale >= .999 || !sprite) return draw(ctx, Math.round(x), Math.round(y));
  const s = sprite.getContext('2d'); s.clearRect(0, 0, 96, 104);
  draw(s, 48, 94);
  const k = Math.max(.25, Math.round(scale * 16) / 16);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, Math.round(x - 48 * k), Math.round(y - 94 * k), Math.round(96 * k), Math.round(104 * k));
  ctx.restore();
}

// The paragliders only fly an evening that's fair from the first launch until the last of them
// is off over the valley: in rain, snow, wind or fog, or with any on the way, nobody hikes up.
export function flyingWeather(time) {
  const base = Math.floor(time / weekLength) * weekLength, start = sessions.find(s => time - base >= s && time - base < s + sessionLength);
  return start === undefined || fairThrough(base + start, base + start + sessionLength);
}
