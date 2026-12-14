import { timeAt, weekLength } from './clock.js';
import { townThings } from './proof/town.js';
import { box } from './proof/people.js';
import { weeks, townsfolk, timeline, townWeek } from './week.js';
import { lampFlag, streetBanner, stadiumLights } from './proof/game-day-art.js';

// Game day. The Griz play at home on Saturday night, under the lights. The flags and the banner
// go up on University Avenue on Saturday morning. As the sun gets low the people in town whose
// Saturday night is their own put on their maroon and walk up the avenue to campus, and for once
// they take the whole road. They're in their seats by kickoff, the stadium lights glow over the
// pines behind Main Hall through the game, and after the final whistle everybody walks back down
// the avenue and home.
//
// Who goes is in everyone's own week in week-plan.js, as a Saturday outing to the `game` at
// campus, and what they wear to it is in wardrobe.js. Nothing here moves anybody. This is the
// schedule, the avenue's decorations, the stadium lights and a look at who's out.
//
// A week of game days, Monday first, with null for the days there's no game.
export const gameDays = [null, null, null, null, null, { kickoff: 21, final: 22.5 }, null];
// when the flags go up that morning, and the kickoff and the final whistle, within the town's week
export const games = gameDays.flatMap((g, day) => g ? [{ day, up: timeAt(day, 8), kickoff: timeAt(day, g.kickoff), final: timeAt(day, g.final) }] : []);

// Everyone in town with the game in their week, and the last moment any of them is still on the
// way home, which is when the flags come down.
export const fans = townsfolk.filter(p => weeks[p.id].some(day => day.some(outing => outing.chain.some(([act]) => act === 'game'))));
let lastHome = null;
function wayHome(game) {
  // how long after the final whistle each fan's walk home ends, whichever week their timeline counts it in
  const after = step => ((step.arrive - game.final) % weekLength + weekLength) % weekLength;
  if (lastHome === null) lastHome = Math.max(0, ...fans.flatMap(p => {
    const line = timeline(p.id), seat = line.findIndex(s => s.act === 'game' && s.day === game.day);
    return line.slice(seat + 1).filter(s => s.fan && s.day === game.day).map(after);
  })) + 4000;
  return lastHome;
}
// The game this moment belongs to, if it's a game day, and how long it is since kickoff.
function gameAt(time) {
  const t = ((time % weekLength) + weekLength) % weekLength;
  for (const game of games) if (t >= game.up && t < game.final + wayHome(game)) return { game, since: t - game.kickoff, after: t - game.final };
  return null;
}
// The fans out of doors right now in their game day clothes: on the way there, at whatever they
// stop for first, or on the way home.
export const fansOut = time => townWeek(time).filter(m => m.step?.fan && !m.inside);

// What's going on: '' any other day, 'flags' while the avenue is dressed and quiet, 'crowd' while
// anyone is on the walk up to the gate, 'game' from kickoff to the final whistle and 'home'
// while they walk back.
export function gameDay(time) {
  const now = gameAt(time);
  if (!now) return '';
  if (now.after >= 0) return 'home';
  if (now.since >= 0) return 'game';
  return fansOut(time).some(m => m.act === 'game') ? 'crowd' : 'flags';
}

// The avenue's lamps, nearest pair first, from the town's own list of street things.
const lampPosts = townThings.filter(item => /^street-lamp-\d+[lr]$/.test(item.id)).map(item => ({ x: item.box[0] + 8, base: item.base, h: item.box[3] - 4, f: item.id.endsWith('l') ? -1 : 1 }));
export const banner = (() => { const [a, b] = lampPosts.filter(post => post.base === lampPosts[0].base).sort((p, q) => p.x - q.x); return { x0: a.x, x1: b.x, y: a.base - a.h + 1, base: a.base }; })();

// Game day as things to sort and draw with the rest of the town: a flag on every lamp post up the
// avenue, on the side away from the road, and the banner between the two nearest lamps.
export function gameDayActors(ctx, time, reduced = false) {
  if (reduced || !gameAt(time)) return [];
  return [
    ...lampPosts.map(post => ({ y: post.base + .1, draw: () => lampFlag(ctx, post.x, post.base, post.h, post.f) })),
    { y: banner.base + .2, draw: () => streetBanner(ctx, banner.x0, banner.x1, banner.y) },
  ];
}

// The stadium is behind Main Hall at the foot of Mount Sentinel. From town all you see of it is
// the tops of its light towers over the pines, and on game night their glow. They come on as the
// crowd walks up and go off once the stands have emptied. This is drawn after the night falls
// over the town, so the lights stay bright.
export const towers = [[566, 214], [604, 206], [650, 210], [690, 204]];
export function stadiumGlow(time) {
  const now = gameAt(time);
  if (!now || now.since < -30000 || now.after > 9000) return 0;
  return Math.min(1, (now.since + 30000) / 6000, (9000 - now.after) / 6000);
}
export function gameDayLights(ctx, time, reduced = false) {
  const on = reduced ? 0 : stadiumGlow(time);
  if (!on) return;
  const opacity = ctx.globalAlpha;
  for (const [x, y] of towers) {
    for (let dy = -40; dy < 40; dy += 4) for (let dx = -40; dx < 40; dx += 4) {
      const falloff = Math.max(0, 1 - Math.hypot(dx + 2, dy + 2) / 40);
      if (!falloff) continue;
      ctx.globalAlpha = opacity * on * .3 * falloff * falloff;
      box(ctx, x + dx, y - 18 + dy, 4, 4, '#fff2cf');
    }
  }
  ctx.globalAlpha = opacity * on;
  for (const [x, y] of towers) stadiumLights(ctx, x, y);
  ctx.globalAlpha = opacity;
}
