import { timeAt, weekLength } from './clock.js';
import { gameDays } from './game-schedule.js';
import { townThings, stadiumShape } from './proof/town.js';
import { box } from './proof/people.js';
import { weeks, townsfolk, timeline, townWeek } from './week.js';
import { lampFlag, streetBanner, stadiumLights, stadiumSeats, pressBox, stadiumClub, videoBoard } from './proof/game-day-art.js';

// Game day. The Griz play at home on Saturday night, under the lights. The flags and the banner
// go up on University Avenue on Saturday morning. As the sun gets low the people in town whose
// Saturday night is their own put on their maroon and walk up the avenue to campus, and for once
// they take the whole road. At the top they turn along the front of Main Hall to the stadium gate.
// They're in their seats by kickoff, the stadium is lit through the game, and after the final
// whistle everybody walks back down the avenue and home.
//
// Who goes is in everyone's own week in week-plan.js, as a Saturday outing to the `game` at the
// stadium. What everybody wears on game day, whether they go or not, is in wardrobe.js. Nothing here moves anybody. This is the
// schedule, the avenue's decorations, the stadium lights and a look at who's out.
//
// The week of game days, Monday first, is in game-schedule.js.
export { gameDays };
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

// What the stadium's card says at a moment of the town's week: what's going on, the hour of the
// kickoff, and, while the game is on, the people from town who are in the stands.
const hour = h => `${(Math.floor(h) + 11) % 12 + 1}${h % 1 ? `:${String(Math.round(h % 1 * 60)).padStart(2, '0')}` : ''}`;
export function stadiumToday(time) {
  const now = gameAt(time), state = gameDay(time), next = now?.game ?? games[0];
  const crowd = state === 'game' ? townWeek(time).filter(m => m.inside && m.act === 'game').map(m => m.person.name) : [];
  return { state, kickoff: hour(gameDays[next.day].kickoff), crowd };
}
const listed = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
const safe = words => words.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function stadiumLines(today) {
  const at = `kickoff is at ${today.kickoff}`;
  if (today.state === 'game') return ['<strong>the griz are playing right now</strong>, under the lights.', ...(today.crowd.length ? [`in the stands: ${safe(listed(today.crowd))}.`] : [])];
  if (today.state === 'home') return ['the final whistle has gone, and everybody is walking home down the avenue.'];
  if (today.state === 'crowd') return [`<strong>it's game night.</strong> the gates are open and the town is on its way up. ${at}.`];
  if (today.state === 'flags') return [`<strong>it's game day.</strong> the flags are up on the avenue, and ${at} tonight.`];
  return [`the griz play here every saturday night. ${at}.`, 'come back on a saturday to see the avenue fill up.'];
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

// The stadium stands next door to Main Hall, drawn with the rest of the town in proof/town.js.
// On game night its lights come on as the crowd walks up and go off once the stands have
// emptied, the glass boxes and the big screen are lit, and from kickoff to the final whistle the
// upper deck is full.
// This is drawn after the night falls over the town, so the lights stay bright.
export const towers = stadiumShape.towers;
export function stadiumGlow(time) {
  const now = gameAt(time);
  if (!now || now.since < -30000 || now.after > 9000) return 0;
  return Math.min(1, (now.since + 30000) / 6000, (9000 - now.after) / 6000);
}
// How full the stands are: they fill over the last minutes before kickoff and empty after the
// final whistle.
export function stadiumCrowd(time) {
  const now = gameAt(time);
  if (!now || now.since < -12000 || now.after > 3000) return 0;
  return Math.min(1, (now.since + 12000) / 9000, (3000 - now.after) / 3000);
}
export function gameDayLights(ctx, time, reduced = false) {
  const on = reduced ? 0 : stadiumGlow(time);
  if (!on) return;
  const opacity = ctx.globalAlpha, { bowl, seats, press, club, board } = stadiumShape, crowd = stadiumCrowd(time);
  // the glow round each rack of lights, on one grid of four pixel squares so that where two
  // glows meet they add up square by square
  const heads = towers.map(([x, y, pole]) => [x, y - pole - 4]);
  const x0 = Math.floor((Math.min(...heads.map(h => h[0])) - 40) / 4) * 4, x1 = Math.max(...heads.map(h => h[0])) + 40;
  const y0 = Math.floor((Math.min(...heads.map(h => h[1])) - 40) / 4) * 4, y1 = Math.max(...heads.map(h => h[1])) + 40;
  for (let gy = y0; gy < y1; gy += 4) for (let gx = x0; gx < x1; gx += 4) {
    let glow = 0;
    for (const [hx, hy] of heads) { const falloff = Math.max(0, 1 - Math.hypot(gx + 2 - hx, gy + 2 - hy) / 40); glow += .3 * falloff * falloff; }
    if (glow < .004) continue;
    ctx.globalAlpha = opacity * on * Math.min(.45, glow);
    box(ctx, gx, gy, 4, 4, '#fff2cf');
  }
  // the big screen, then the upper deck under the lights in front of its legs, with the crowd
  // in once they're through the gate
  ctx.globalAlpha = opacity * on;
  videoBoard(ctx, board.x, board.y, board.foot, true);
  stadiumSeats(ctx, bowl, seats.block, seats.top, seats.bottom);
  if (crowd) { ctx.globalAlpha = opacity * on * crowd; stadiumSeats(ctx, bowl, seats.block, seats.top, seats.bottom, true); }
  ctx.globalAlpha = opacity * on;
  pressBox(ctx, press.x, press.y, press.w, true); stadiumClub(ctx, bowl, club.y, true);
  for (const [x, y, pole] of towers) stadiumLights(ctx, x, y, true, pole);
  ctx.globalAlpha = opacity;
}
