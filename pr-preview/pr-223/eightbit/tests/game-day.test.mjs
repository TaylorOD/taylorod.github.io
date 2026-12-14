import test from 'node:test';
import assert from 'node:assert/strict';
import { timeAt, weekLength } from '../clock.js';
import { cast, castById } from '../cast.js';
import { townWeek, townsfolk, weeks, activities } from '../week.js';
import { wardrobes, gameOutfit, wearing } from '../wardrobe.js';
import { outfitFor } from '../week-view.js';
import { townThings } from '../proof/town.js';
import { gameDays, games, fans, fansOut, gameDay, gameDayActors, gameDayLights, stadiumGlow, banner, towers } from '../game-day.js';
import { pennant, lampFlag, streetBanner, stadiumLights, griz } from '../proof/game-day-art.js';

const [game] = games, dayLength = weekLength / 7;
const ids = people => people.map(p => p.id).sort();
const griz_colors = new Set(Object.values(griz));
const every = (from, to, step, check) => { for (let t = from; t <= to; t += step) check(t); };

test('the Griz play one game a week, on Saturday night, and the avenue is dressed for it from the morning', () => {
  assert.equal(games.length, 1);
  assert.deepEqual(gameDays.map(Boolean), [false, false, false, false, false, true, false]);
  assert.ok(game.up < game.kickoff && game.kickoff < game.final);
  // nothing on the avenue and no lights from Monday to Friday, or on Sunday afternoon
  for (const day of [0, 1, 2, 3, 4]) every(timeAt(day, 0), timeAt(day, 0) + dayLength - 1, 4000, t => {
    assert.equal(gameDay(t), '', `day ${day}`); assert.equal(gameDayActors({}, t).length, 0); assert.equal(stadiumGlow(t), 0);
  });
  assert.equal(gameDay(timeAt(6, 14)), '');
  assert.equal(gameDay(timeAt(5, 7)), '', 'before the flags go up');
  assert.equal(gameDay(timeAt(5, 12)), 'flags');
  assert.equal(gameDay(game.kickoff - 12000), 'crowd');
  assert.equal(gameDay(game.kickoff + 1000), 'game');
  assert.equal(gameDay(game.final + 8000), 'home');
  // the flags come down once the last fan is home, in the small hours of Sunday
  assert.equal(gameDay(timeAt(6, 1)), 'home');
  assert.equal(gameDay(timeAt(6, 6)), '');
  // a flag on every lamp post up the avenue and the one banner, and nothing for reduced motion
  const lamps = townThings.filter(item => /^street-lamp-\d+[lr]$/.test(item.id));
  assert.equal(gameDayActors({}, timeAt(5, 12)).length, lamps.length + 1);
  assert.equal(gameDayActors({}, timeAt(5, 12), true).length, 0);
  assert.ok(banner.x0 < 434 && banner.x1 > 434, 'the banner hangs across the avenue');
});

test('the crowd is the town\'s own people: nobody new, and nobody who works or has plans that night', () => {
  assert.deepEqual(ids(fans), ['fern', 'ivy', 'julie', 'june', 'mina', 'nora', 'pip', 'ray', 'rob', 'salad', 'sam', 'steve', 'theo']);
  for (const fan of fans) {
    assert.ok(castById[fan.id] && townsfolk.includes(fan), fan.id);
    // the game is in their own Saturday and no other day
    weeks[fan.id].forEach((day, d) => assert.equal(day.some(o => o.chain.some(([act]) => act === 'game')), d === game.day, `${fan.id} day ${d}`));
  }
  assert.equal(activities.game.inside, true);
  // the ones who stay away are where their own week puts them at kickoff
  const now = Object.fromEntries(townWeek(game.kickoff).map(m => [m.id, m]));
  for (const id of ['raven', 'dex', 'lou']) assert.ok(['work', 'break'].includes(now[id].act), `${id} is ${now[id].act}`);
  for (const id of ['walt', 'raven', 'dex', 'lou', 'shirley', 'lena', 'leah', 'wren', 'dev']) assert.ok(!fans.some(p => p.id === id), id);
  // and everyone in the cast still has a week, a wardrobe and a row on the cast sheet
  for (const person of townsfolk) assert.ok(weeks[person.id] && wardrobes[person.id], person.id);
  assert.equal(cast.filter(p => !p.river).length, townsfolk.length);
});

test('every fan is in their seat from kickoff to the final whistle, and only fans are at the game', () => {
  every(game.kickoff, game.final, 500, t => {
    const town = townWeek(t);
    for (const fan of fans) { const m = town.find(p => p.id === fan.id); assert.ok(m.act === 'game' && m.inside && !m.moving, `${fan.id} at ${t} is ${m.act}`); }
    assert.deepEqual(ids(town.filter(m => m.act === 'game')), ids(fans));
    assert.equal(fansOut(t).length, 0);
  });
  // they walk up in the last half minute and are all out again soon after the whistle
  assert.ok(fansOut(game.kickoff - 12000).length >= 4);
  assert.ok(fansOut(game.final + 8000).length >= 6);
});

test('they walk up the right side of the avenue and back down the left, across the whole road', () => {
  const onAvenue = m => m.moving && Math.abs(m.x - 434) < 40 && m.y > 320 && m.y < 540;
  const up = new Set(), down = new Set();
  every(game.kickoff - 30000, game.kickoff, 250, t => { for (const m of fansOut(t)) if (onAvenue(m) && m.direction === 'up') { assert.ok(m.x > 434, `${m.id} going up at ${Math.round(m.x)}`); up.add(Math.round((m.x - 434) / ((m.y - 222) / 338) / 10)); } });
  every(game.final, game.final + 30000, 250, t => { for (const m of fansOut(t)) if (onAvenue(m) && m.direction === 'down') { assert.ok(m.x < 434, `${m.id} going down at ${Math.round(m.x)}`); down.add(Math.round((434 - m.x) / ((m.y - 222) / 338) / 10)); } });
  assert.ok(up.size >= 3, `lanes going up: ${[...up]}`);
  assert.ok(down.size >= 3, `lanes coming down: ${[...down]}`);
});

test('fans wear their own maroon or silver to the game, and only on the way there and back', () => {
  const colors = o => [o.shirt, o.vest, o.jacket, o.stripe, o.check].filter(Boolean);
  for (const fan of fans) {
    const o = gameOutfit(fan.id);
    assert.ok(o, fan.id);
    assert.ok(colors(o).some(c => griz_colors.has(c)), `${fan.id} has no Griz colors`);
    // it's theirs: the same person underneath, and not one of the week's outfits
    const look = wearing(fan.id, fan.look, game.kickoff, 'game');
    assert.equal(look.skin, fan.look.skin); assert.equal(look.hair, fan.look.hair); assert.equal(look.shirt, o.shirt);
    assert.ok(!wardrobes[fan.id].clothes.includes(o));
  }
  // nobody without the game in their week has game clothes
  for (const person of townsfolk) if (!fans.includes(person)) assert.equal(gameOutfit(person.id), null, person.id);
  // the kids carry a pennant
  assert.deepEqual(ids(fans.filter(p => gameOutfit(p.id).pennant)), ['pip', 'theo']);
  // out of doors on the way up and the way home everyone who's a fan is dressed for it
  for (const t of [game.kickoff - 12000, game.final + 8000]) for (const m of fansOut(t)) assert.equal(outfitFor(m), 'game', m.id);
  // and on any other evening nobody is
  for (const day of [0, 1, 2, 3, 4, 6]) every(timeAt(day, 19), timeAt(day, 23), 2000, t => { for (const m of townWeek(t)) if (!m.inside) assert.notEqual(outfitFor(m), 'game', `${m.id} day ${day}`); });
});

test('the stadium lights come on as the crowd walks up, stay on through the game and go off after', () => {
  assert.equal(stadiumGlow(timeAt(5, 12)), 0);
  assert.equal(stadiumGlow(game.kickoff - 31000), 0);
  assert.ok(stadiumGlow(game.kickoff - 27000) > 0 && stadiumGlow(game.kickoff - 27000) < 1);
  every(game.kickoff - 20000, game.final, 1000, t => assert.equal(stadiumGlow(t), 1));
  assert.equal(stadiumGlow(game.final + 10000), 0);
  assert.equal(towers.length, 4);
  // behind Main Hall, over the pines, well clear of the avenue
  for (const [x, y] of towers) assert.ok(x > 540 && y < 230, `${x},${y}`);
});

test('game day is drawn on whole pixels in flat colors', () => {
  const problems = [];
  const ctx = {
    fillStyle: '#000', globalAlpha: 1,
    fillRect(x, y, w, h) { if (![x, y, w, h].every(Number.isInteger)) problems.push(`fraction ${x},${y},${w},${h}`); if (!/^#[0-9a-f]{6}$/i.test(this.fillStyle)) problems.push(this.fillStyle); },
  };
  for (const f of [1, -1]) for (const k of [1, .75, .5, .3125, .25]) for (const frame of [0, 1]) pennant(ctx, 100, 100, f, k, frame);
  for (const item of townThings.filter(item => /^street-lamp-\d+[lr]$/.test(item.id))) for (const f of [1, -1]) lampFlag(ctx, item.box[0] + 8, item.base, item.box[3] - 4, f);
  streetBanner(ctx, banner.x0, banner.x1, banner.y);
  stadiumLights(ctx, 600, 210, true); stadiumLights(ctx, 600, 210, false);
  for (const actor of gameDayActors(ctx, timeAt(5, 12))) actor.draw();
  gameDayLights(ctx, game.kickoff + 1000);
  assert.deepEqual([...new Set(problems)], []);
  assert.equal(ctx.globalAlpha, 1, 'the glow puts the canvas back as it found it');
});
