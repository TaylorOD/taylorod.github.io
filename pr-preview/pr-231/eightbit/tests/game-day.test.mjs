import test from 'node:test';
import assert from 'node:assert/strict';
import { timeAt, weekLength } from '../clock.js';
import { cast, castById, dressed } from '../cast.js';
import { townWeek, townsfolk, weeks, activities, timeline } from '../week.js';
import { holdWeather } from '../weather.js';
import { readFileSync } from 'node:fs';
import { wardrobes, gameOutfit, wearing, dress, bobcats } from '../wardrobe.js';
import { gameClothesOn } from '../game-schedule.js';
import { regularWeeks } from '../arcade-room.js';
import { looks, drawPose } from '../proof/people.js';
import { outfitFor } from '../week-view.js';
import { townThings, townBuildings, stadiumShape } from '../proof/town.js';
import { scenes, isWalkable } from '../scenes.js';
import { gameDays, games, fans, fansOut, gameDay, gameDayActors, gameDayLights, stadiumGlow, stadiumCrowd, stadiumToday, stadiumLines, banner, towers } from '../game-day.js';
import { pennant, lampFlag, streetBanner, stadiumLights, stadiumSeats, pressBox, stadiumClub, videoBoard, bowlReach, bowlRim, griz } from '../proof/game-day-art.js';
import { textWidth } from '../proof/font.js';
import { places, route } from '../week.js';
import { campusScale } from '../campus-life.js';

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

test('the game is on in any weather: every fan is through the gate when they would be under a clear sky', () => {
  const gate = id => timeline(id, 0).find(s => s.act === 'game' && s.day === 5);
  const dry = Object.fromEntries(fans.map(f => [f.id, gate(f.id).arrive]));
  for (const [kind, season] of [['rain', 'summer'], ['rain', 'fall'], ['snow', 'winter'], ['wind', 'fall'], ['fog', 'winter']]) {
    holdWeather(kind, season);
    try {
      // whatever the weather called off on the way, nobody is early, late or missing
      // (someone walking a step behind someone else sets off after them from wherever they were,
      // so they can be a few seconds either way)
      for (const fan of fans) assert.ok(Math.abs(gate(fan.id).arrive - dry[fan.id]) < (weeks[fan.id][5].some(o => o.with) ? 3000 : 1), `${fan.id} is through the gate ${Math.round(gate(fan.id).arrive - dry[fan.id])} off in the ${kind}`);
      every(game.kickoff, game.final, 1500, t => {
        const town = townWeek(t);
        for (const fan of fans) { const m = town.find(p => p.id === fan.id); assert.ok(m.act === 'game' && m.inside && !m.moving, `${fan.id} at ${t} in the ${kind} is ${m.act}`); }
        assert.deepEqual(ids(town.filter(m => m.act === 'game')), ids(fans));
      });
      // and something was called off for somebody, or this checks nothing
      if (kind === 'rain') assert.ok(fans.some(f => timeline(f.id, 0).gone.some(s => s.day === 5 && s.fan)), 'rain calls off a stop on the way to the game');
    } finally { holdWeather('clear'); }
  }
});

test('they walk up the right side of the avenue and back down the left, across the whole road', () => {
  const onAvenue = m => m.moving && Math.abs(m.x - 434) < 40 && m.y > 320 && m.y < 540;
  const up = new Set(), down = new Set();
  every(game.kickoff - 30000, game.kickoff, 250, t => { for (const m of fansOut(t)) if (onAvenue(m) && m.direction === 'up') { assert.ok(m.x > 434, `${m.id} going up at ${Math.round(m.x)}`); up.add(Math.round((m.x - 434) / ((m.y - 222) / 338) / 10)); } });
  every(game.final, game.final + 30000, 250, t => { for (const m of fansOut(t)) if (onAvenue(m) && m.direction === 'down') { assert.ok(m.x < 434, `${m.id} going down at ${Math.round(m.x)}`); down.add(Math.round((434 - m.x) / ((m.y - 222) / 338) / 10)); } });
  assert.ok(up.size >= 3, `lanes going up: ${[...up]}`);
  assert.ok(down.size >= 3, `lanes coming down: ${[...down]}`);
});

test('everybody has game day clothes of their own: Griz colors, and Bobcat blue and gold for the three who went to Montana State', () => {
  const everyone = [...cast.map(p => p.id), ...Object.keys(regularWeeks)];
  const colors = o => [o.shirt, o.vest, o.jacket, o.stripe, o.check, o.trim, o.collar].filter(Boolean);
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const blueish = c => { const [r, g, b] = rgb(c); return b > r + 30 && b > g + 20; };
  const over = o => o.jacket || o.vest || o.shirt;
  const outfits = everyone.map(id => [id, gameOutfit(id)]);
  for (const [id, o] of outfits) {
    assert.ok(o, `${id} has nothing for game day`);
    // it's theirs: not one of the week's outfits, and not the top they wear any other day
    assert.ok(!wardrobes[id].clothes.includes(o) && !wardrobes[id].clothes.some(c => over(c) === over(o) && (c.style || 'hoodie') === (o.style || 'hoodie')), id);
    if (bobcats.includes(id)) {
      assert.ok(colors(o).some(blueish) && !colors(o).some(c => griz_colors.has(c)), `${id} is a Bobcat`);
      // a dark blue, nothing like the visitor's own light blue hoodie
      const [tr, tg, tb] = rgb(looks.taylor.shirt);
      for (const c of colors(o)) { const [r, g, b] = rgb(c); assert.ok(Math.hypot(r - tr, g - tg, b - tb) > 80, `${id} ${c}`); }
    } else {
      assert.ok(colors(o).some(c => griz_colors.has(c)), `${id} has no Griz colors`);
      assert.ok(!colors(o).some(blueish), `${id} is in blue`);
    }
  }
  // no two alike
  const key = o => JSON.stringify([o.style || 'hoodie', o.shirt, o.vest, o.jacket, o.stripe, o.check, o.trim, o.collar, o.number]);
  assert.equal(new Set(outfits.map(([, o]) => key(o))).size, outfits.length);
  // two or three Bobcats in the whole town, each with Montana State in their own story
  assert.ok(bobcats.length >= 2 && bobcats.length <= 3);
  const story = readFileSync(new URL('../town-life.md', import.meta.url), 'utf8');
  for (const id of bobcats) {
    const theirs = story.slice(story.indexOf(`### ${castById[id].name}\n`)).split('\n###')[0];
    assert.match(theirs, /Montana State/, `${id}'s story`); assert.match(theirs, /Bobcat/, `${id}'s story`);
  }
  // a jersey has a number of its own, and the kids are the ones with a pennant
  const jerseys = outfits.filter(([, o]) => o.style === 'jersey');
  assert.ok(jerseys.length >= 5);
  for (const [id, o] of jerseys) assert.ok(Number.isInteger(o.number) && o.number > 0 && o.number < 100 && o.trim, id);
  assert.equal(new Set(jerseys.map(([, o]) => o.number)).size, jerseys.length);
  assert.deepEqual(outfits.filter(([, o]) => o.pennant).map(([id]) => id).sort(), ['pip', 'theo']);
});

test('game day clothes are on all Saturday, whatever anyone is doing, and off again every other day', () => {
  const sat = timeAt(5, 5), sun = timeAt(6, 5);
  assert.ok(!gameClothesOn(sat - 1000) && gameClothesOn(sat + 1000) && gameClothesOn(timeAt(5, 23)) && gameClothesOn(timeAt(6, 2)) && !gameClothesOn(sun + 1000));
  for (const day of [0, 1, 2, 3, 4]) assert.ok(!gameClothesOn(timeAt(day, 12)) && !gameClothesOn(timeAt(day, 23)), `day ${day}`);
  const top = look => JSON.stringify([look.style || 'hoodie', look.shirt, look.jacket, look.vest]);
  const gameTop = person => top(dress(person.look, gameOutfit(person.id)));
  // out of doors on Saturday everyone is in them, except on a run or out with the dog
  let seen = 0, runs = 0;
  every(sat + 500, sun - 500, 1500, t => { for (const m of townWeek(t)) {
    if (m.inside) continue;
    const how = outfitFor(m), look = dressed(m.person, how, t);
    if (how === 'jog' || how === 'dog') { runs++; assert.notEqual(top(look), gameTop(m.person), `${m.id} runs in them`); continue; }
    seen++; assert.equal(top(look), gameTop(m.person), `${m.id} at ${t} doing ${m.act}`);
    // the same person underneath
    assert.equal(look.skin, m.person.look.skin); assert.equal(look.hair, m.person.look.hair);
  } });
  assert.ok(seen > 500 && runs > 0);
  // an apron still goes over the top at work
  const julie = dressed(castById.julie, 'work', timeAt(5, 12));
  assert.ok(julie.apron && top(julie) === gameTop(castById.julie));
  // the river folk and the arcade's regulars too
  for (const id of ['gus', 'kai', 'jess', 'bo', 'rae', 'ash']) assert.equal(wearing(id, looks.taylor, timeAt(5, 12)).shirt, gameOutfit(id).shirt, id);
  // all the way to the game and home, in the small hours of Sunday
  for (const t of [game.kickoff - 12000, game.final + 8000]) for (const m of fansOut(t)) assert.equal(top(dressed(m.person, outfitFor(m), t)), gameTop(m.person), m.id);
  // the riders keep the helmet for the Saturday ride and leave it at home for the walk to the game
  for (const id of ['fern', 'rob']) {
    assert.ok(dressed(castById[id], null, timeAt(5, 11)).helmet, `${id} rides in a helmet`);
    assert.ok(!dressed(castById[id], 'game', game.kickoff - 12000).helmet, `${id} walks up without it`);
  }
  // and on any other day nobody is
  for (const day of [0, 1, 2, 3, 4, 6]) every(timeAt(day, 7), timeAt(day, 23), 3000, t => { for (const m of townWeek(t)) if (!m.inside) assert.notEqual(top(dressed(m.person, outfitFor(m), t)), gameTop(m.person), `${m.id} day ${day}`); });
});

test('a jersey is drawn on whole pixels, with its bands and its number', () => {
  const fills = [];
  const ctx = { fillStyle: '#000', globalAlpha: 1, save() {}, restore() {}, translate() {}, scale() {}, fillRect(x, y, w, h) { assert.ok([x, y, w, h].every(Number.isInteger)); fills.push(this.fillStyle); } };
  for (const id of ['pip', 'lou', 'rob']) for (const direction of ['down', 'up', 'left', 'right']) {
    fills.length = 0;
    const o = gameOutfit(id);
    drawPose(ctx, dress(castById[id].look, o), { kind: 'stand', direction }, 0, 0);
    assert.ok(fills.filter(c => c === o.trim).length >= 4, `${id} ${direction}`);
  }
});

test('the stadium lights come on as the crowd walks up, stay on through the game and go off after', () => {
  assert.equal(stadiumGlow(timeAt(5, 12)), 0);
  assert.equal(stadiumGlow(game.kickoff - 31000), 0);
  assert.ok(stadiumGlow(game.kickoff - 27000) > 0 && stadiumGlow(game.kickoff - 27000) < 1);
  every(game.kickoff - 20000, game.final, 1000, t => assert.equal(stadiumGlow(t), 1));
  assert.equal(stadiumGlow(game.final + 10000), 0);
  // a light pole at each corner of the stadium, inside its own outline and clear of the avenue
  const { box } = townBuildings.find(b => b.id === 'stadium');
  assert.equal(towers.length, 4);
  for (const [x, y, pole] of towers) assert.ok(x - 6 >= box[0] && x + 7 <= box[0] + box[2] && y - pole - 8 >= box[1] && y <= box[1] + box[3] && x > 540, `${x},${y}`);
  // the stands fill as the crowd comes through the gate and are empty again soon after
  assert.equal(stadiumCrowd(game.kickoff - 20000), 0);
  every(game.kickoff, game.final, 1000, t => assert.equal(stadiumCrowd(t), 1));
  assert.equal(stadiumCrowd(game.final + 4000), 0);
});

test('the stadium is a place in town: next door to Main Hall, with a gate the fans walk to', () => {
  const stadium = townBuildings.find(b => b.id === 'stadium'), hall = townBuildings.find(b => b.id === 'main-hall');
  assert.ok(stadium && stadium.box[0] >= hall.box[0] + hall.box[2], 'it stands clear of Main Hall');
  assert.ok(stadium.box[0] + stadium.box[2] < 720, 'and well short of the cabin on the hill');
  // the gate is in its front wall, and the walk to it runs from the top of the avenue
  const gate = places.stadium, { x, w } = stadiumShape.gate;
  assert.ok(gate.x >= x && gate.x <= x + w && Math.abs(gate.y - stadium.base) <= 2, 'the gate is at the foot of the wall');
  const walk = route('basal', 'stadium').points;
  assert.deepEqual([walk.at(-1).x, walk.at(-1).y], [gate.x, gate.y]);
  assert.ok(walk.some(p => Math.abs(p.x - 434) < 3 && p.y > 300), 'up the avenue first');
  // the fans who go are that far away by the time they reach it, so they're as small as at the steps
  assert.equal(campusScale(gate.x, gate.y), .24);
  assert.ok(Math.abs(campusScale(500, 289) - campusScale(432, 304)) < .01);
  // the visitor looks at it from the top of the avenue, by tapping it, and the university is still
  // what the E key finds there
  const scene = scenes.town, point = scene.points.find(p => p.id === 'stadium'), campus = scene.points.find(p => p.id === 'campus');
  assert.equal(point.action, 'stadium');
  assert.ok(isWalkable(scene, point.x, point.y));
  assert.ok(scene.points.indexOf(campus) < scene.points.indexOf(point));
  const [hx, hy, hw, hh] = point.hit, [cx, cy, cw, ch] = campus.hit;
  assert.ok(hx >= cx + cw || hx + hw <= cx || hy >= cy + ch || hy + hh <= cy, 'its tap area is its own');
  assert.ok(hx >= stadium.box[0] && hx + hw <= stadium.box[0] + stadium.box[2] && hy >= stadium.box[1] && hy + hh <= stadium.box[1] + stadium.box[3]);
  // the visitor can't walk the gate walk: it's a few pixels deep, for the neighbors only
  assert.ok(!isWalkable(scene, 500, 289));
});

test('the stadium is drawn like the real one, seen from the campus side', () => {
  const { x, w, rim, bowl, seats, club, press, board, towers } = stadiumShape, stadium = townBuildings.find(b => b.id === 'stadium');
  const inside = (bx, by, bw, bh) => bx >= stadium.box[0] && bx + bw <= stadium.box[0] + stadium.box[2] && by >= stadium.box[1] && by + bh <= stadium.box[1] + stadium.box[3];
  // what each row of the upper deck is painted, left to right
  const rows = new Map();
  const ctx = { fillStyle: '#000', globalAlpha: 1, fillRect(px, py, pw, ph) { if (ph !== 1) return; const row = rows.get(py) || rows.set(py, new Map()).get(py); for (let i = 0; i < pw; i++) row.set(px + i, this.fillStyle); } };
  stadiumSeats(ctx, bowl, seats.block, seats.top, seats.bottom);
  const maroon = new Set([griz.maroon, griz.dark]), silver = new Set(['#c9cbc8', '#a9adab']);
  for (const [, row] of rows) {
    const cells = [...row].sort((a, b) => a[0] - b[0]), block = cells.filter(([, c]) => maroon.has(c)).map(([px]) => px);
    // silver bleachers on both wings, the maroon seats only in the middle block
    assert.ok(cells[0][1] === '#b9b6ad' && cells.at(-1)[1] === '#b9b6ad', 'the rim of the bowl at each end of the row');
    assert.ok(cells.filter(([, c]) => silver.has(c)).length >= 8);
    assert.ok(block[0] - cells[0][0] >= 5 && cells.at(-1)[0] - block.at(-1) >= 5, 'a wing of bleachers each side');
    assert.equal(block[0] - cells[0][0], cells.at(-1)[0] - block.at(-1), 'the two wings are the same');
    // the glass box sits over the maroon block, no wider than it
    assert.ok(press.x >= block[0] && press.x + press.w <= block.at(-1) + 1);
  }
  assert.equal(rows.size, seats.bottom - seats.top);
  // the box is wide enough for the words on it, and sits on the top row
  assert.ok(textWidth('MONTANA GRIZZLIES') <= press.w - 2);
  assert.equal(press.y + 15, seats.top);
  // under the deck runs the row of glass, down to the top of the lower stand over the near rim
  assert.equal(club.y, seats.bottom); assert.ok(club.y + 10 <= rim);
  for (const [bx, by, bw, bh] of [[press.x, press.y, press.w, 15], [board.x, board.y, 11, 10], [x, seats.top, w, rim - seats.top]]) assert.ok(inside(bx, by, bw, bh), `${bx},${by}`);
  // the two far poles stand behind the wings of the deck, the near two at the ends of the wall
  assert.ok(towers[1][0] < press.x && towers[2][0] > press.x + press.w && towers[1][1] === seats.top && towers[2][1] === seats.top);
  assert.equal(towers[1][0] + towers[2][0], bowl.mid * 2 - 1); assert.equal(towers[0][0] + towers[3][0], bowl.mid * 2 - 1);
  assert.ok(towers[0][0] >= x && towers[3][0] <= x + w);
  // lit, the glass and the screen change and nothing else moves
  const paint = draw => { const out = []; draw({ fillStyle: '#000', fillRect(...r) { out.push([...r, this.fillStyle]); } }); return out; };
  for (const draw of [lit => c => pressBox(c, press.x, press.y, press.w, lit), lit => c => stadiumClub(c, bowl, club.y, lit), lit => c => videoBoard(c, board.x, board.y, board.foot, lit)]) {
    const dark = paint(draw(false)), bright = paint(draw(true));
    assert.ok(bright.some(r => ['#f6c46e', '#2f6b4a'].includes(r[4])) && !dark.some(r => ['#f6c46e', '#2f6b4a'].includes(r[4])));
    assert.deepEqual(dark.map(r => r.slice(0, 4)), bright.slice(0, dark.length).map(r => r.slice(0, 4)));
  }
});

test('the stadium is one bowl: both ends come round in the same curve', () => {
  const { x, w, rim, bowl, seats, club, press, board } = stadiumShape;
  // the oval is as wide as the stadium and sits in the middle of it
  assert.equal(bowl.half * 2, w); assert.equal(x + bowl.half, bowl.mid); assert.equal(bowl.ends + bowl.sag, rim);
  // the far side: every row is centred, the rows only get wider on the way down and never jump,
  // so the edge is one curve from the top row round to the full width at each end
  let last = 0;
  for (let y = seats.top; y <= bowl.ends; y++) {
    const reach = bowlReach(bowl, y);
    assert.ok(reach >= last, `row ${y} is narrower than the one above`);
    if (y > seats.top) assert.ok(reach - last <= 7, `row ${y} jumps out`);
    last = reach;
  }
  assert.equal(bowlReach(bowl, bowl.ends), bowl.half);
  // the top row is wide enough for the glass box and its two pylons, and no wider than the wall
  assert.ok(bowl.mid - bowlReach(bowl, seats.top) <= press.x - 7 && bowl.mid + bowlReach(bowl, seats.top) >= press.x + press.w + 7);
  // the curve is steep at the ends and flat at the top, like the end of an oval
  assert.ok(bowlReach(bowl, bowl.ends - 6) >= bowl.half - 2 && bowlReach(bowl, seats.top + 4) <= bowl.half - 20);
  // the near rim: lowest in the middle, coming up to meet the far side at each end, the same
  // both sides and never more than a pixel at a step
  assert.equal(bowlRim(bowl, bowl.mid), rim); assert.equal(bowlRim(bowl, bowl.mid - 1), rim);
  for (let i = 0; i < bowl.half; i++) {
    const left = bowlRim(bowl, x + i), right = bowlRim(bowl, x + w - 1 - i);
    assert.equal(left, right, `the rim differs ${i} in from the ends`);
    if (i) { const step = left - bowlRim(bowl, x + i - 1); assert.ok(step >= 0 && step <= 1, `the rim steps ${step} at ${i}`); }
  }
  assert.ok(bowlRim(bowl, x) <= bowl.ends + 1 && bowlRim(bowl, x) >= bowl.ends);
  // nothing of the far side is painted in front of the near rim: the row of glass stops at it
  const cells = [];
  stadiumClub({ fillStyle: '#000', fillRect(px, py, pw, ph) { for (let i = 0; i < pw; i++) for (let j = 0; j < ph; j++) cells.push([px + i, py + j]); } }, bowl, club.y, true);
  assert.ok(cells.length > 0 && cells.every(([px, py]) => py < bowlRim(bowl, px) && px >= x && px < x + w));
  const columns = new Map(); for (const [px] of cells) columns.set(px, (columns.get(px) || 0) + 1);
  assert.equal(columns.get(bowl.mid), 10); assert.ok(columns.get(Math.min(...columns.keys())) < 10, 'the rim comes up in front of the glass at the ends');
  assert.equal(Math.min(...columns.keys()) + Math.max(...columns.keys()), bowl.mid * 2 - 1);
  // the big screen stands over the south end, clear of the glass box, its legs down into the stand
  assert.ok(board.x >= press.x + press.w + 7 && board.x + 11 <= x + w);
  for (const leg of [board.x + 2, board.x + 8]) {
    let top = seats.top; while (bowlReach(bowl, top) < Math.abs(leg + .5 - bowl.mid)) top++;
    assert.ok(board.y + 10 <= top && board.foot >= top, `the leg at ${leg} does not stand in the stand`);
  }
});

test('the stadium\'s card says what is going on there', () => {
  const quiet = stadiumToday(timeAt(2, 14));
  assert.deepEqual({ state: quiet.state, kickoff: quiet.kickoff, crowd: quiet.crowd }, { state: '', kickoff: '9:15', crowd: [] });
  assert.match(stadiumLines(quiet)[0], /every saturday night\. kickoff is at 9:15\./);
  assert.match(stadiumLines(stadiumToday(timeAt(5, 12)))[0], /game day.*kickoff is at 9:15 tonight/);
  assert.match(stadiumLines(stadiumToday(game.kickoff - 12000))[0], /gates are open/);
  const playing = stadiumToday(game.kickoff + 4000);
  assert.deepEqual([...playing.crowd].sort(), fans.map(p => p.name).sort());
  const lines = stadiumLines(playing);
  assert.match(lines[0], /playing right now/);
  for (const fan of fans) assert.ok(lines[1].includes(fan.name), fan.name);
  assert.match(stadiumLines(stadiumToday(game.final + 8000))[0], /walking home/);
  // nothing from a name can break the card
  assert.equal(stadiumLines({ state: 'game', kickoff: '9:15', crowd: ['A <b>'] })[1], 'in the stands: A &lt;b&gt;.');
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
  for (const [x, y, pole] of towers) stadiumLights(ctx, x, y, true, pole);
  for (const crowd of [false, true]) stadiumSeats(ctx, stadiumShape.bowl, stadiumShape.seats.block, stadiumShape.seats.top, stadiumShape.seats.bottom, crowd);
  pressBox(ctx, stadiumShape.press.x, stadiumShape.press.y, stadiumShape.press.w, true);
  for (const lit of [false, true]) { stadiumClub(ctx, stadiumShape.bowl, stadiumShape.club.y, lit); videoBoard(ctx, stadiumShape.board.x, stadiumShape.board.y, stadiumShape.board.foot, lit); }
  townBuildings.find(b => b.id === 'stadium').draw(ctx);
  for (const actor of gameDayActors(ctx, timeAt(5, 12))) actor.draw();
  gameDayLights(ctx, game.kickoff + 1000);
  assert.deepEqual([...new Set(problems)], []);
  assert.equal(ctx.globalAlpha, 1, 'the glow puts the canvas back as it found it');
});
