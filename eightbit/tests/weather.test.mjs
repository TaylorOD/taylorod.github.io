import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kinds, fair, seasonWeather, ramp, momentOf, forecast, weatherFor, holdWeather, weatherKey, weatherAt, weatherThrough, fairThrough, weatherAir, weatherLight, weatherWords, weatherLine } from '../weather.js';
import { callsOff, habits, anyone, habitOf, calledOff, calledOffAt, gearFor, riverHabits, onTheRiver } from '../weather-habits.js';
import { blown, wearing, flyingWeather, viewSky, viewOver, weatherOnRiver } from '../weather-view.js';
import { umbrella, hood, woolHat, rainfall, snowfall, gusts, fogBank, cloudDeck, rainRings, mist } from '../proof/weather-art.js';
import { riverTop, riverBottom } from '../proof/river-shape.js';
import { fishers, fisherMoment, waveMoment, waveSessions, raftPosition, raftDays, tubers, tubeDays } from '../river-life.js';
import { roofRoom } from '../roof-room.js';
import { houseRoom } from '../house-room.js';
import { arcadeRoom } from '../arcade-room.js';
import { paintRoom, roomOutside, roomWindows } from '../proof/room.js';
import { roof } from '../proof/roof.js';
import { weeks, activities, timeline, personMoment, townsfolk, fixed } from '../week.js';
import { gettingAbout } from '../week-view.js';
import { castById } from '../cast.js';
import { clock, weekLength, timeAt } from '../clock.js';
import { daylight } from '../daylight.js';
import { seasons } from '../seasons.js';
import { sessions, sessionLength, paragliders } from '../paragliders.js';

const walkers = townsfolk.filter(p => !fixed[p.id]);
const hours = spell => spell.to - spell.from;
// every test leaves the sky clear, the way the rest of the tests expect it
const under = (pin, name, fn) => { holdWeather(pin, name); try { return fn(); } finally { holdWeather('clear'); } };

// A canvas stand in that keeps every fill, and notes anything that would blur the grid.
function recorder({ alpha = false } = {}) {
  const pixels = new Map(), problems = [], stack = [], alphas = new Set();
  return {
    pixels, problems, alphas, fillStyle: '#000', _alpha: 1,
    get globalAlpha() { return this._alpha; }, set globalAlpha(v) { this._alpha = v; alphas.add(v); if (v !== 1 && !alpha) problems.push('alpha'); },
    save() { stack.push(this._alpha); }, restore() { this._alpha = stack.pop(); },
    translate() { problems.push('translate'); }, scale() { problems.push('scale'); },
    fillRect(x, y, w, h) {
      if (![x, y, w, h].every(Number.isInteger)) problems.push(`fraction ${x},${y},${w},${h}`);
      if (!/^#[0-9a-f]{6}$/i.test(this.fillStyle)) problems.push(`color ${this.fillStyle}`);
      if (w <= 0 || h <= 0) problems.push(`empty ${x},${y},${w},${h}`);
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) pixels.set(`${x + xx},${y + yy}`, this.fillStyle);
    },
    fill() { problems.push('path fill'); }, drawImage() { problems.push('image'); },
  };
}
const spots = ctx => [...ctx.pixels.keys()].map(k => k.split(',').map(Number));

test('away from a page the sky is always clear, so the town is the town as written', () => {
  for (let t = 0; t < weekLength * 3; t += 7919) assert.equal(weatherAt(t), fair);
  assert.equal(weatherKey(0), ''); assert.equal(weatherKey(7), '');
  assert.equal(fair.kind, 'fair'); assert.equal(fair.amount, 0);
});

test('?weather= holds one kind, or a clear sky, and anything else is the forecast', () => {
  for (const kind of kinds) assert.equal(weatherFor(`?weather=${kind}`), kind);
  assert.equal(weatherFor('?season=winter&weather=snow'), 'snow');
  assert.equal(weatherFor('?weather=clear'), 'clear');
  for (const search of ['', '?weather=', '?weather=hail', '?season=fall']) assert.equal(weatherFor(search), null, search);
  under('fog', 'fall', () => { assert.deepEqual(weatherAt(123456), { kind: 'fog', amount: 1 }); assert.equal(weatherKey(3), 'fog'); });
  under(null, 'fall', () => assert.equal(weatherKey(3), 'fall3'));
});

test('every week of a season gets each kind of weather that season has, a spell to a day', () => {
  assert.deepEqual(Object.keys(seasonWeather).sort(), [...seasons].sort());
  for (const name of seasons) {
    assert.ok(!seasonWeather[name].includes(name === 'winter' ? 'rain' : 'snow'), `${name} has the wrong thing falling`);
    assert.equal(seasonWeather[name].includes('fog'), name === 'fall' || name === 'winter', `${name} fog`);
    assert.ok(seasonWeather[name].includes('wind'), `${name} wind`);
    for (let week = 0; week < 24; week++) {
      const spells = forecast(week, name);
      assert.deepEqual(spells.map(s => s.kind).sort(), [...seasonWeather[name]].sort(), `${name} week ${week}`);
      assert.equal(new Set(spells.map(s => s.day)).size, spells.length, `${name} week ${week}: two spells in one day`);
      for (const [i, s] of spells.entries()) {
        assert.ok(kinds.includes(s.kind));
        assert.ok(hours(s) >= 1.4 && hours(s) <= 9, `${name} week ${week} ${s.kind} lasts ${hours(s)} hours`);
        assert.ok(s.end > s.start + ramp * 2, 'long enough to come all the way in');
        if (i) assert.ok(s.start > spells[i - 1].end + ramp, `${name} week ${week}: spells run together`);
        // it falls in the week and on the day it says, by the town's own clock
        const c = clock(s.start);
        assert.equal(c.week, week); assert.equal(c.day, s.day); assert.ok(Math.abs(c.hour - s.from) < .01, `${c.hour} is not ${s.from}`);
        assert.equal(clock(s.end - 1).week, week, 'a week\'s weather is over by Sunday midnight');
      }
    }
  }
});

test('the forecast is the same every time it\'s asked, and no two weeks run alike', () => {
  for (const name of seasons) {
    const shape = week => forecast(week, name).map(s => `${s.kind}${s.day}@${s.from.toFixed(2)}`).join(' ');
    const seen = new Set();
    for (let week = 1; week < 13; week++) { assert.equal(shape(week), shape(week)); seen.add(shape(week)); }
    assert.equal(seen.size, 12, `${name} repeats a week`);
    // over a season of weeks the weather gets round to every day
    const days = new Set(); for (let week = 0; week < 24; week++) for (const s of forecast(week, name)) days.add(s.day);
    assert.equal(days.size, 7, name);
  }
});

test('when each kind comes: fog before dawn, summer storms and the wind after noon', () => {
  for (const name of seasons) for (let week = 1; week < 24; week++) for (const s of forecast(week, name)) {
    if (s.kind === 'fog') { assert.equal(s.from, 4.5); assert.ok(s.to >= 9.5 && s.to <= 11.5, `fog until ${s.to}`); }
    if (s.kind === 'wind') assert.ok(s.from >= 11 && s.to <= 21, `wind ${s.from} to ${s.to}`);
    if (s.kind === 'rain' && name === 'summer') assert.ok(s.from >= 15 && s.to <= 21, `summer rain ${s.from} to ${s.to}`);
  }
});

test('a first visit sees weather in its first minute, after the sunset, and it clears', () => {
  for (const name of seasons) {
    const first = forecast(0, name)[0];
    assert.equal(first.kind, seasonWeather[name][0]); assert.equal(first.day, 0);
    assert.ok(first.start > 30000 && first.start < 60000, `${name} starts at ${first.start}`);
    assert.equal(weatherAt(0, { season: name, pin: null }), fair, 'the opening sunset is clear');
    assert.equal(weatherAt((first.start + first.end) / 2, { season: name, pin: null }).kind, first.kind);
    // reduced motion holds the town at one moment, and that moment is fair
    assert.equal(weatherAt(108000, { season: name, pin: null }), fair);
  }
});

test('weather comes in and clears gradually', () => {
  const s = forecast(2, 'fall')[1], at = time => weatherAt(time, { season: 'fall', pin: null });
  assert.equal(at(s.start - 1), fair); assert.equal(at(s.end), fair);
  assert.equal(at(s.start).amount, .05);
  assert.ok(Math.abs(at(s.start + ramp / 2).amount - .5) < .01);
  assert.equal(at(s.start + ramp).amount, 1); assert.equal(at(s.end - ramp).amount, 1);
  assert.ok(at(s.end - ramp / 4).amount < .3);
  assert.equal(at(s.start + ramp).spell, s);
  let last = 0; for (let t = s.start; t <= s.start + ramp; t += 250) { const a = at(t).amount; assert.ok(a >= last); last = a; }
});

test('rain and snow cloud the sky over, and wind and fog leave it alone', () => {
  const noon = daylight(timeAt(1, 12)), night = daylight(timeAt(1, 1));
  assert.deepEqual(Object.keys(weatherAir).sort(), ['rain', 'snow']);
  for (const light of [noon, night]) {
    assert.equal(weatherLight(light, fair), light);
    for (const kind of ['wind', 'fog']) assert.equal(weatherLight(light, { kind, amount: 1 }), light, kind);
    for (const kind of ['rain', 'snow']) {
      const full = weatherLight(light, { kind, amount: 1 });
      assert.notDeepEqual(full, light, kind);
      assert.equal(full.label, light.label); assert.equal(full.night, light.night);
    }
  }
  assert.equal(weatherLight(night, { kind: 'rain', amount: 1 }).stars, 0, 'no stars through the cloud');
});

test('the place label says the weather after the day, and nothing on a fair day', () => {
  assert.deepEqual(Object.keys(weatherWords).sort(), [...kinds].sort());
  assert.equal(weatherLine('tuesday afternoon', 0), 'tuesday afternoon');
  assert.equal(weatherLine('tuesday afternoon', 0, { kind: 'snow', amount: 1 }), 'tuesday afternoon, snow');
  assert.equal(weatherLine('friday evening', 0, { kind: 'wind', amount: .2 }), 'friday evening, windy');
  under('fog', 'fall', () => assert.equal(weatherLine('monday dawn', 5), 'monday dawn, fog'));
});

test('everyone who walks about town has their own way with the weather, written down', () => {
  const written = readFileSync(new URL('../town-life.md', import.meta.url), 'utf8');
  assert.match(written, /^## the weather$/m);
  assert.deepEqual(Object.keys(habits).sort(), walkers.map(p => p.id).sort());
  const said = new Set();
  for (const [id, habit] of Object.entries(habits)) {
    assert.ok(habit.words.length > 40, `${id} needs more than a word`);
    assert.ok(written.includes(`* **${castById[id].name}.** ${habit.words}`), `${id}'s way with the weather isn't in town-life.md as written`);
    assert.ok(!said.has(habit.words), `${id} has someone else's line`); said.add(habit.words);
    assert.ok(['umbrella', 'hood', null].includes(habit.rain), `${id} rain`);
    assert.ok(['umbrella', 'hood', 'hat', null].includes(habit.snow), `${id} snow`);
    if (habit.rain === 'umbrella' || habit.snow === 'umbrella') assert.match(habit.umbrella, /^#[0-9a-f]{6}$/, `${id} umbrella color`);
    if (habit.snow === 'hat') assert.match(habit.hat, /^#[0-9a-f]{6}$/, `${id} hat color`);
    // they only keep doing, or give up, things they actually do in their week, in weather that matters to them
    const does = new Set(weeks[id].flat().flatMap(outing => outing.chain.map(([act]) => act)));
    for (const [list, expected] of [[habit.still, true], [habit.not, false]]) for (const [kind, acts] of Object.entries(list || {})) {
      assert.ok(kinds.includes(kind), `${id} ${kind}`);
      for (const act of acts) {
        assert.ok(does.has(act), `${id} never does ${act}`);
        assert.equal(callsOff[kind].includes(act), expected, `${id} ${kind} ${act} says nothing new`);
      }
    }
  }
  // nobody wears blue but Taylor, in the rain as on any other day
  assert.ok(written.includes(anyone.words[0].toLowerCase() + anyone.words.slice(1)), 'what a newcomer does is written down too');
  assert.equal(habitOf('someone new'), anyone); assert.equal(habitOf('walt'), habits.walt);
});

test('the weather only calls off things done outside, standing or sitting about', () => {
  assert.deepEqual(Object.keys(callsOff).sort(), [...kinds].sort());
  for (const [kind, acts] of Object.entries(callsOff)) for (const act of acts) {
    const a = activities[act];
    assert.ok(a, `${kind} calls off ${act}, which nobody does`);
    assert.ok(!a.inside && !a.move, `${kind} can't call off ${act}`);
  }
  // work, class, a run, the dog, a ride and a delivery happen in anything
  for (const kind of kinds) for (const act of ['home', 'work', 'shop', 'class', 'show', 'jog', 'bike', 'dog', 'scout', 'deliver', 'break']) {
    for (const p of walkers) assert.equal(calledOff(p.id, act, kind), false, `${kind} stops ${p.id}'s ${act}`);
  }
  assert.equal(calledOff('ivy', 'read', 'rain'), true); assert.equal(calledOff('ivy', 'read', 'fog'), false);
  assert.equal(calledOff('walt', 'sit', 'rain'), false, 'Walt stays on his bench');
  assert.equal(calledOff('walt', 'read', 'rain'), true, 'but the book stays dry');
  assert.equal(calledOff('nora', 'watchRiver', 'rain'), false); assert.equal(calledOff('nora', 'watchRiver', 'fog'), true);
  assert.equal(calledOff('wren', 'sketch', 'fog'), false, 'Wren draws in the fog'); assert.equal(calledOff('wren', 'sketch', 'wind'), true);
  assert.equal(calledOff('anyone', 'sit', 'fair'), false);
  // people look at the sky before they sit down: weather on the way in before they'd leave counts
  const sky = time => ({ kind: time >= 1000 ? 'rain' : 'fair' });
  assert.equal(calledOffAt('ivy', 'read', 0, 500, sky), false);
  assert.equal(calledOffAt('ivy', 'read', 0, 1000, sky), true);
  assert.equal(calledOffAt('ivy', 'read', 600, 800, sky), true);
});

test('what people put up or on: nothing held on a run, a bike or with a hand full', () => {
  for (const p of walkers) for (const kind of kinds) for (const how of ['walk', 'jog', 'bike', 'dog', 'carry', 'sit']) {
    const gear = gearFor(p.id, kind, how);
    if (kind === 'wind' || kind === 'fog' || how === 'bike') assert.equal(gear, null, `${p.id} ${kind} ${how}`);
    if (how === 'jog') assert.ok(gear === null || (kind === 'snow' && gear === 'hat'), `${p.id} jogging in ${kind} with ${gear}`);
    if (how === 'dog' || how === 'carry') assert.notEqual(gear, 'umbrella', `${p.id} has no hand for it`);
    if (kind === 'rain') assert.notEqual(gear, 'hat');
  }
  assert.equal(gearFor('leah', 'rain'), 'umbrella'); assert.equal(gearFor('leah', 'rain', 'dog'), 'hood');
  assert.equal(gearFor('walt', 'snow', 'sit'), 'umbrella');
  assert.equal(gearFor('steve', 'rain'), null); assert.equal(gearFor('taylor', 'rain'), 'hood'); assert.equal(gearFor('taylor', 'snow'), 'hat');
  assert.deepEqual(wearing('walt', { kind: 'rain', amount: 1 }, 'sit'), { gear: 'umbrella', color: habits.walt.umbrella });
  assert.deepEqual(wearing('sam', { kind: 'snow', amount: .5 }), { gear: 'hat', color: habits.sam.hat });
  assert.equal(wearing('walt', { kind: 'rain', amount: .1 }), null, 'not for the first few drops');
  assert.equal(wearing('walt', fair), null); assert.equal(wearing('walt', { kind: 'wind', amount: 1 }), null);
  // how someone's getting about, from what the week says they're doing
  assert.equal(gettingAbout({ moving: 'bike' }), 'bike'); assert.equal(gettingAbout({ moving: 'jog' }), 'jog');
  assert.equal(gettingAbout({ moving: 'scout' }), 'dog'); assert.equal(gettingAbout({ pose: 'sit' }), 'sit');
  assert.equal(gettingAbout({ moving: 'walk', carry: 'cup' }), 'carry'); assert.equal(gettingAbout({ moving: 'walk' }), 'walk');
  // hardly anyone in town wears blue, since that's Taylor's color, and that goes for umbrellas
  // and hats: only someone whose own shirt is that color has a hat to match
  const blue = c => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), max = Math.max(r, g, b), min = Math.min(r, g, b);
    if (max - min < 30 || max !== b && !(b > r && g > r && Math.abs(g - b) < 12)) return false;
    const h = max === b ? 60 * ((r - g) / (max - min)) + 240 : 60 * ((b - r) / (max - min)) + 120;
    return h >= 190 && h <= 255;
  };
  for (const [id, habit] of Object.entries(habits)) for (const color of [habit.umbrella, habit.hat].filter(Boolean)) {
    assert.ok(!blue(color) || color === castById[id].look.shirt, `${id}'s ${color} is blue`);
  }
});

// everyone's week under each kind of weather, held all week long: the hardest week there is
const outingOf = s => `${s.day}/${s.outing}`;
test('weather only ever drops a stop outside, and never where an outing ends up', () => {
  const clear = Object.fromEntries(walkers.map(p => [p.id, timeline(p.id, 0).map(s => ({ ...s }))]));
  let dropped = 0;
  for (const [kind, name] of [['rain', 'spring'], ['snow', 'winter'], ['wind', 'fall'], ['fog', 'fall']]) under(kind, name, () => {
    for (const p of walkers) {
      const line = timeline(p.id, 0), before = clear[p.id];
      assert.equal(line.length + line.gone.length, before.length, `${p.id} ${kind}`);
      dropped += line.gone.length;
      for (const s of line.gone) {
        assert.ok(s.link !== undefined, `${p.id} lost a walk with Scout`);
        if (!s.with) assert.ok(calledOff(p.id, s.act, kind), `${p.id} skipped ${s.act} for ${kind}`);
        assert.ok(!activities[s.act].inside, `${p.id} skipped ${s.act}`);
        // they still go on somewhere that outing: a later stop of the same one is kept
        assert.ok(line.some(o => outingOf(o) === outingOf(s) && o.link > s.link), `${p.id}'s ${s.act} was the end of the outing`);
      }
      // the last stop of every outing is where it was, so everyone's day still ends up the same
      const ends = l => { const last = new Map(); for (const s of l) if (s.link !== undefined) last.set(outingOf(s), s.place); return [...last]; };
      assert.deepEqual(ends(line).sort(), ends(before).sort(), `${p.id} ${kind}`);
      // nothing the weather calls off is left, unless it's where the outing ends or they follow someone
      for (const s of line) if (!s.with && s.link !== undefined && calledOff(p.id, s.act, kind)) {
        assert.ok(!line.some(o => outingOf(o) === outingOf(s) && o.link > s.link) || before.every(o => outingOf(o) !== outingOf(s) || o.link <= s.link), `${p.id} still stops to ${s.act} in the ${kind}`);
      }
      for (const [i, s] of line.entries()) {
        assert.ok(Number.isFinite(s.start) && Number.isFinite(s.arrive) && s.arrive >= s.start, `${p.id} ${kind} step ${i}`);
        if (i) assert.ok(s.start >= line[i - 1].start, `${p.id} ${kind} goes back in time at ${s.act}`);
        assert.equal(s.from, i ? line[i - 1].place : line.at(-1).place, `${p.id} ${kind} sets off from somewhere they aren't`);
      }
      // anything that starts by the clock still starts by the clock
      for (const s of line) if (s.hour !== null && s.hour !== undefined && !s.with) {
        const was = before.find(o => outingOf(o) === outingOf(s) && o.link === 0);
        assert.equal(s.start, was.start, `${p.id} ${kind} sets off at a different time`);
      }
    }
  });
  assert.ok(dropped > 40, `only ${dropped} stops dropped all week`);
  // and with the sky clear again it's the same week it always was
  for (const p of walkers) assert.deepEqual(timeline(p.id, 0).map(s => [s.act, s.place, s.start, s.arrive]), clear[p.id].map(s => [s.act, s.place, s.start, s.arrive]), p.id);
});

test('people who walk together still walk together in the weather', () => {
  let together = 0;
  for (const [kind, name] of [['rain', 'spring'], ['snow', 'winter'], ['wind', 'fall'], ['fog', 'fall']]) under(kind, name, () => {
    for (const p of walkers) for (const s of timeline(p.id, 0)) {
      if (!s.with) continue;
      const line = timeline(s.with, 0), theirs = line.filter(o => o.day === s.day && o.link === s.link && o.outing !== undefined).sort((x, y) => Math.abs(x.outing - s.outing) - Math.abs(y.outing - s.outing))[0];
      if (!theirs) continue;
      together++;
      assert.equal(s.start, theirs.start + s.behind, `${p.id} isn't behind ${s.with} in the ${kind}`);
    }
  });
  assert.ok(together > 20);
});

test('in the weather everyone is still somewhere real all week, and where their habit says', () => {
  for (const [kind, name] of [['rain', 'spring'], ['snow', 'winter'], ['wind', 'fall'], ['fog', 'fall']]) under(kind, name, () => {
    const seen = new Set();
    for (let t = weekLength; t < weekLength * 2; t += 1700) for (const p of walkers) {
      const m = personMoment(p.id, t);
      if (m.inside) continue;
      assert.ok(Number.isFinite(m.x) && Number.isFinite(m.y), `${p.id} ${kind} at ${t}`);
      // anyone stopped outside doing something the weather calls off is at the end of their outing
      if (!m.moving && m.step?.link !== undefined && !m.step.with && calledOff(p.id, m.act, kind)) {
        const line = timeline(p.id, 1);
        assert.ok(!line.some(o => outingOf(o) === outingOf(m.step) && o.link > m.step.link), `${p.id} is out to ${m.act} in the ${kind}`);
      }
      if (!m.moving) seen.add(`${p.id}:${m.act}`);
    }
    if (kind === 'rain' || kind === 'snow') assert.ok(seen.has('walt:sit') || seen.has('walt:benchCup'), `Walt isn't on his bench in the ${kind}`);
    if (kind === 'rain') assert.ok(!seen.has('ivy:read') && !seen.has('wren:sketch') && !seen.has('raven:sketch'), 'paper out in the rain');
    if (kind === 'wind') assert.ok(!seen.has('julie:sweep'), 'Julie sweeping into the wind');
    if (kind === 'snow') assert.ok(seen.has('julie:sweep'), 'Julie clears the walk');
  });
});

test('under the forecast a stop is only dropped when the weather is really there', () => {
  under(null, 'fall', () => {
    let dropped = 0, kept = 0;
    for (const week of [1, 2, 3]) for (const p of walkers) {
      const line = timeline(p.id, week), base = week * weekLength;
      kept += line.length; dropped += line.gone.length;
      for (const s of line.gone) {
        if (s.with) continue;
        const stay = weeks[p.id][s.day].find(outing => outing.hour === s.outing).chain[s.link][2] * 1000;
        assert.ok([0, .5, 1].some(k => weatherAt(base + s.arrive + stay * k).kind !== 'fair'), `${p.id} skipped ${s.act} under a fair sky in week ${week}`);
      }
    }
    assert.ok(dropped > 0 && dropped < kept / 8, `${dropped} of ${kept + dropped} stops dropped: weather should be the exception`);
  });
  // a different week of weather is a different week of stops for somebody
  under(null, 'fall', () => {
    const shape = week => walkers.map(p => timeline(p.id, week).gone.map(s => `${s.day}${s.act}`).join()).join('|');
    assert.notEqual(shape(1), shape(2));
  });
});

test('the paragliders only fly an evening that stays fair', () => {
  // under a clear sky they fly as they always have
  for (const start of sessions) assert.ok(flyingWeather(start + 5000) && paragliders(start + 5000).length);
  for (const kind of kinds) under(kind, 'fall', () => { for (const start of sessions) assert.equal(flyingWeather(start + 5000), false, kind); });
  // under the forecast: an evening with weather anywhere in it is off from the first launch to
  // the last landing, so nobody vanishes mid air, and a fair one is flown all the way through
  for (const name of seasons) under(null, name, () => {
    let flown = 0, grounded = 0;
    for (let week = 0; week < 40; week++) for (const start of sessions) {
      const from = week * weekLength + start, wet = forecast(clock(from).week, name).some(s => s.start < from + sessionLength && s.end > from);
      assert.equal(fairThrough(from, from + sessionLength), !wet);
      const calls = new Set(); for (let t = from; t < from + sessionLength; t += 900) calls.add(flyingWeather(t));
      assert.deepEqual([...calls], [!wet], `${name} week ${week}: they change their minds mid flight`);
      wet ? grounded++ : flown++;
    }
    assert.ok(flown > grounded && grounded > 0, `${name}: flew ${flown}, grounded ${grounded}`);
  });
  // any other time of the week there's nobody to ground
  assert.equal(under('rain', 'fall', () => flyingWeather(sessions[0] - 60000)), true);
});

// ---------- the drawing ----------
const box = [0, 0, 1536, 1024];
test('everything that falls and blows is flat color on whole pixels, inside the part of town on screen', () => {
  for (const [name, draw] of [['rain', rainfall], ['snow', snowfall], ['wind', gusts]]) {
    const whole = recorder(); draw(whole, ...box, 4321, 1);
    assert.deepEqual(whole.problems, [], name);
    assert.ok(whole.pixels.size > 600, `${name} draws ${whole.pixels.size} pixels`);
    assert.ok(new Set(whole.pixels.values()).size <= 6, `${name} has too many colors`);
    // only what's on screen is drawn, with a few pixels of overhang for a streak crossing the edge
    const view = [400, 300, 320, 240], part = recorder(); draw(part, ...view, 4321, 1);
    assert.ok(part.pixels.size > 20 && part.pixels.size < whole.pixels.size / 4, name);
    for (const [x, y] of spots(part)) assert.ok(x >= 400 - 64 && x < 720 + 64 && y >= 300 - 12 && y < 540 + 12, `${name} draws at ${x},${y}`);
    // the same moment always looks the same, the next moment doesn't, and it comes in gradually
    const again = recorder(); draw(again, ...box, 4321, 1);
    assert.deepEqual([...again.pixels], [...whole.pixels], name);
    const later = recorder(); draw(later, ...box, 4821, 1);
    assert.notDeepEqual([...later.pixels.keys()].sort(), [...whole.pixels.keys()].sort(), `${name} doesn't move`);
    const some = recorder(); draw(some, ...box, 4321, .3);
    assert.ok(some.pixels.size > 0 && some.pixels.size < whole.pixels.size * .6, `${name} at a third`);
    const none = recorder(); draw(none, ...box, 4321, 0);
    assert.equal(none.pixels.size, 0, `${name} at nothing`);
  }
});

test('rain comes down out of the east, snow drifts, and the wind blows east to west', () => {
  // follow the crowd: where the middle of everything drawn moves between two moments close together
  const lowest = (draw, time) => { const c = recorder(); draw(c, ...box, time, 1); return c; };
  const rainA = lowest(rainfall, 1000), rainB = lowest(rainfall, 1010);
  // a streak's top pixel ten milliseconds on is a few pixels lower
  const tops = c => spots(c).filter(([x, y]) => !c.pixels.has(`${x},${y - 1}`) && c.pixels.has(`${x},${y + 3}`)).length;
  assert.ok(tops(rainA) > 300 && tops(rainB) > 300);
  const wind = recorder(); gusts(wind, ...box, 0, 1, blown.fall);
  const colors = new Set(wind.pixels.values());
  assert.ok(colors.has(blown.fall), 'the wind carries the season\'s leaves');
  assert.deepEqual(Object.keys(blown).sort(), [...seasons].sort());
  // long flat streaks: at least a few runs of twenty pixels in a row
  const long = spots(wind).filter(([x, y]) => { for (let i = 1; i < 20; i++) if (!wind.pixels.has(`${x + i},${y}`)) return false; return !wind.pixels.has(`${x - 1},${y}`); }).length;
  assert.ok(long >= 10, `${long} streaks`);
});

test('the fog lies in the valley in flat bands and leaves the peaks, the L and the cabin in the clear', () => {
  const ctx = recorder({ alpha: true }); fogBank(ctx, ...box, 0, 1);
  assert.deepEqual(ctx.problems, []);
  const all = spots(ctx);
  assert.ok(all.length > 800000, 'it fills the town');
  for (const [x, y] of all) {
    assert.ok(y >= 186, `fog up at ${x},${y}`);
    // the cabin stands at about 1340 to 1480, 100 to 245, on a hill that rises out of the fog
    assert.ok(!(x >= 1340 && y < 245), `fog over the cabin at ${x},${y}`);
  }
  // never thick enough to hide the town: half at its thickest, over the trees and the roofs,
  // and thin along the river walk in front where people are
  for (const a of ctx.alphas) assert.ok(a > 0 && a <= .5, `alpha ${a}`);
  assert.ok(Math.min(...ctx.alphas) <= .2, 'thin in front');
  assert.ok(ctx.alphas.size > 6, 'thicker and thinner by depth');
  assert.equal(ctx.globalAlpha, 1, 'it puts the alpha back');
  // level as a lake: the same top all the way across the valley
  const top = x => Math.min(...all.filter(([px, py]) => px === x && py >= 200).map(([, py]) => py));
  assert.equal(top(100), top(700)); assert.equal(top(700), top(1100));
  assert.ok(top(1500) > top(1100) + 60, 'lower against the hill');
  const thin = recorder({ alpha: true }); fogBank(thin, ...box, 0, .3);
  assert.ok(Math.max(...thin.alphas) < .25);
});

test('a hood and a wool hat come out the size of the child they are on', async () => {
  const { sizedFor, drawPose, looks } = await import('../proof/people.js');
  const { wearOn } = await import('../weather-view.js');
  for (const id of ['pip', 'theo']) for (const direction of ['down', 'up', 'left', 'right']) {
    // the child with no hair on, to find the top and the sides of the head
    const look = castById[id].look, skull = [], moved = []; let tx = 0, ty = 0;
    const bare = { fillStyle: '', save() { moved.push([tx, ty]); }, restore() { [tx, ty] = moved.pop(); }, translate(x, y) { tx += x; ty += y; }, fillRect(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) skull.push([x + tx + i, y + ty + j]); } };
    drawPose(bare, { ...look, hair: null, pigtails: false }, { kind: 'stand', direction }, 100, 200);
    const top = Math.min(...skull.map(p => p[1])), head = skull.filter(p => p[1] < top + 6).map(p => p[0]);
    for (const gear of ['hood', 'hat']) {
      const ctx = recorder(); wearOn(ctx, { gear, color: '#c8453d' }, look, 100, 200, direction);
      assert.deepEqual(ctx.problems, [], `${id} ${gear} ${direction}`);
      const all = spots(ctx), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
      // on the head: over the crown, no wider than the head and a little each side, and no lower than the chin
      assert.ok(Math.min(...ys) < top && Math.min(...ys) >= top - 12, `${id} ${gear} ${direction} sits on the crown`);
      assert.ok(Math.min(...xs) >= Math.min(...head) - 4 && Math.max(...xs) <= Math.max(...head) + 4, `${id} ${gear} ${direction} fits the head`);
      assert.ok(Math.max(...ys) <= top + 17, `${id} ${gear} ${direction} stops at the shoulders`);
      // and smaller than the same thing on a grown up
      const grown = recorder(); wearOn(grown, { gear, color: '#c8453d' }, looks.taylor, 100, 200, direction);
      assert.ok(ctx.pixels.size < grown.pixels.size, `${id} ${gear} ${direction} is child sized`);
    }
  }
  const ctx = recorder();
  assert.equal(sizedFor(ctx, looks.taylor, 100, 200), ctx, 'a grown up is drawn on as before');
});

test('the cloud that comes over stays in the sky', () => {
  const ctx = recorder({ alpha: true }); cloudDeck(ctx, 1536, 0, 1, '#75818e');
  assert.deepEqual(ctx.problems, []);
  for (const [, y] of spots(ctx)) assert.ok(y >= -8 && y < 190, `cloud at ${y}`);
  assert.ok(ctx.pixels.size > 20000);
  assert.equal(ctx.globalAlpha, 1);
  const later = recorder({ alpha: true }); cloudDeck(later, 1536, 600000, 1, '#75818e');
  assert.notDeepEqual([...later.pixels.keys()].sort(), [...ctx.pixels.keys()].sort(), 'it drifts');
});

test('umbrellas, hoods and wool hats sit on the head, on whole pixels', () => {
  for (const f of [1, -1]) {
    const ctx = recorder(); umbrella(ctx, 100, 200, f, '#d07a5a');
    assert.deepEqual(ctx.problems, []);
    const all = spots(ctx), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    // the canopy clears the top of the head, hair and all, at 150, and covers it side to side
    const canopy = all.filter(([, y]) => y < 200 - 52);
    assert.ok(Math.max(...canopy.map(p => p[1])) <= 200 - 53 && Math.min(...ys) >= 200 - 64);
    assert.ok(Math.min(...xs) <= 100 - 9 && Math.max(...xs) >= 100 + 9, 'the canopy covers the head');
    assert.equal(Math.max(...xs) - Math.min(...xs) + 1, 35);
    // the shaft comes down on the side it's held, to the hand
    const shaft = all.filter(([, y]) => y > 200 - 50);
    assert.ok(shaft.every(([x]) => f > 0 ? x > 100 + 6 : x < 100 - 6), 'the shaft is clear of the face');
    assert.ok(Math.max(...ys) <= 200 - 16 && Math.max(...ys) >= 200 - 22);
    assert.ok(new Set(ctx.pixels.values()).has('#d07a5a'));
    // facing the other way it's the same umbrella mirrored about the head
    const other = recorder(); umbrella(other, 100, 200, -f, '#d07a5a');
    assert.deepEqual(spots(other).map(([x, y]) => `${200 - x},${y}`).sort(), all.map(([x, y]) => `${x},${y}`).sort());
  }
  const high = recorder(), low = recorder(); umbrella(high, 0, 0, 1, '#5a5f6a', -23); umbrella(low, 0, 0, 1, '#5a5f6a', -16);
  assert.ok(low.pixels.size > high.pixels.size, 'a lower hand, a longer shaft');
  for (const direction of ['down', 'up', 'left', 'right']) {
    const ctx = recorder(); hood(ctx, 100, 200, direction, '#8a6a4a', '#6a4f38');
    assert.deepEqual(ctx.problems, [], direction);
    const all = spots(ctx);
    for (const [x, y] of all) assert.ok(x >= 100 - 12 && x <= 100 + 12 && y >= 200 - 52 && y <= 200 - 26, `hood ${direction} at ${x - 100},${y - 200}`);
    // from the front and the sides the face shows. From behind it's all hood
    const face = direction === 'left' ? [-5, -36] : direction === 'right' ? [5, -36] : [0, -36];
    assert.equal(ctx.pixels.has(`${100 + face[0]},${200 + face[1]}`), direction === 'up', direction);
    assert.ok(ctx.pixels.has(`100,${200 - 49}`), 'over the crown');
  }
  const left = recorder(), right = recorder(); hood(left, 0, 0, 'left'); hood(right, 0, 0, 'right');
  assert.deepEqual(spots(right).map(([x, y]) => `${-x},${y}`).sort(), spots(left).map(([x, y]) => `${x},${y}`).sort(), 'the hood mirrors');
  const hat = recorder(); woolHat(hat, 100, 200, '#c8453d');
  assert.deepEqual(hat.problems, []);
  for (const [x, y] of spots(hat)) assert.ok(Math.abs(x - 100) <= 10 && y >= 200 - 57 && y <= 200 - 44, `hat at ${x - 100},${y - 200}`);
  assert.ok(new Set(hat.pixels.values()).size === 3, 'three tones of wool');
});

test('the Saturday market goes up in any weather, and only the rain thins out who comes to look', () => {
  // the stalls are under canvas: running one is never called off, and nobody holds anything up behind one
  for (const kind of kinds) for (const p of walkers) assert.equal(calledOff(p.id, 'vend', kind), false, `${kind} shuts ${p.id}'s stall`);
  assert.equal(gettingAbout({ act: 'vend', moving: null }), 'cover');
  for (const id of ['julie', 'wren', 'hazel']) {
    assert.equal(gearFor(id, 'rain', 'cover'), null, `${id} under the canvas`);
    assert.equal(gearFor(id, 'snow', 'cover'), habits[id].snow === 'hat' ? 'hat' : null, `${id} in the snow`);
    assert.ok(weeks[id][5].some(outing => outing.chain.some(([act]) => act === 'vend')), `${id} has a stall on Saturday`);
  }
  // looking round the stalls is off in the rain for most, and on in everything else
  const lookers = walkers.filter(p => weeks[p.id][5].some(outing => outing.chain.some(([act]) => act === 'browse')));
  assert.ok(lookers.length >= 5, 'people come to the market');
  const keen = lookers.filter(p => !calledOff(p.id, 'browse', 'rain')).map(p => p.id).sort();
  assert.deepEqual(keen, ['raven', 'salad', 'shirley']);
  for (const kind of ['snow', 'wind', 'fog']) for (const p of lookers) assert.equal(calledOff(p.id, 'browse', kind), false, `${kind} keeps ${p.id} from the market`);
  // on a wet Saturday the stall holders are behind their stalls all the same, and the keen three still turn up
  const at = (id, hour) => personMoment(id, timeAt(5, hour));
  under('rain', 'spring', () => {
    for (const id of ['julie', 'wren', 'hazel']) assert.equal(at(id, 11).act, 'vend', `${id} at 11 in the rain`);
    const seen = new Set();
    for (let hour = 8; hour < 21; hour += .25) for (const p of lookers) if (at(p.id, hour)?.act === 'browse') seen.add(p.id);
    assert.deepEqual([...seen].sort(), keen);
  });
  under('snow', 'winter', () => {
    const seen = new Set();
    for (let hour = 8; hour < 21; hour += .25) for (const p of lookers) if (at(p.id, hour)?.act === 'browse') seen.add(p.id);
    assert.deepEqual([...seen].sort(), lookers.map(p => p.id).sort(), 'everyone still comes in the snow');
  });
});

test('the kinds of weather between two moments', () => {
  assert.deepEqual(weatherThrough(0, weekLength), [], 'clear away from a page');
  under('fog', 'fall', () => assert.deepEqual(weatherThrough(0, 10), ['fog']));
  assert.deepEqual(weatherThrough(0, 10, { pin: 'snow', season: 'winter' }), ['snow']);
  // under the forecast, a stretch has a kind exactly when a spell of it overlaps
  for (const name of seasons) for (let week = 0; week < 3; week++) {
    const spells = forecast(week, name);
    for (const s of spells) {
      assert.ok(weatherThrough(s.start + 1, s.start + 2, { pin: null, season: name }).includes(s.kind));
      assert.ok(weatherThrough(s.start - 5000, s.start + 1, { pin: null, season: name }).includes(s.kind), 'on its way in counts');
    }
    const monday = momentOf(week, 0, 0), whole = weatherThrough(monday, monday + weekLength - 1, { pin: null, season: name });
    assert.deepEqual([...whole].sort(), [...new Set(spells.map(s => s.kind))].sort());
    assert.equal(fairThrough(monday, monday + weekLength - 1, { pin: null, season: name }), false);
  }
});

test('the river folk each have weather they won\'t go out in, written down', () => {
  const written = readFileSync(new URL('../town-life.md', import.meta.url), 'utf8');
  const names = { gus: 'Gus', dale: 'Dale', kai: 'Kai', mia: 'Mia', leo: 'Leo', jess: 'Jess' };
  assert.deepEqual(Object.keys(riverHabits).sort(), ['dale', 'gus', 'jess', 'kai', 'leo', 'mia', 'raft', 'tubers']);
  assert.deepEqual(fishers.map(f => f.id).sort(), ['dale', 'gus']);
  for (const [id, habit] of Object.entries(riverHabits)) {
    assert.ok(habit.words.length > 40, id);
    assert.ok(written.includes(`* **${habit.who || names[id]}.** ${habit.words}`), `${id}'s way with the weather isn't in town-life.md as written`);
    assert.ok(habit.not.length && habit.not.every(kind => kinds.includes(kind)), id);
    for (const kind of kinds) under(kind, 'fall', () => assert.equal(onTheRiver(id, 0, 10), !habit.not.includes(kind), `${id} in ${kind}`));
    assert.equal(onTheRiver(id, 0, 10), true, `${id} on a fair day`);
  }
  assert.equal(onTheRiver('someone else', 0, 10), true);
});

test('who is on the river under each kind of weather', () => {
  const gus = fishers.find(f => f.id === 'gus'), dale = fishers.find(f => f.id === 'dale');
  const week = fn => { const out = []; for (let day = 0; day < 7; day++) for (let hour = 0; hour < 24; hour += .25) out.push(fn(timeAt(day, hour), day, hour)); return out; };
  const fair = {
    gus: week(t => !!fisherMoment(gus, t)), dale: week(t => !!fisherMoment(dale, t)),
    wave: week(t => { const w = waveMoment(t); return [w.rider?.who, ...w.waiting.map(x => x.who)].filter(Boolean).sort().join(); }),
    raft: week(t => raftPosition(t).x < 1640), tubes: week(t => tubers(t).length),
  };
  assert.ok(fair.gus.some(Boolean) && fair.dale.some(Boolean) && fair.raft.some(Boolean) && fair.tubes.some(Boolean));
  for (const kind of kinds) under(kind, kind === 'snow' ? 'winter' : 'fall', () => {
    const no = id => riverHabits[id].not.includes(kind);
    assert.deepEqual(week(t => !!fisherMoment(gus, t)), no('gus') ? fair.gus.map(() => false) : fair.gus, `Gus in ${kind}`);
    assert.deepEqual(week(t => !!fisherMoment(dale, t)), fair.dale.map(() => false), `Dale in ${kind}`);
    assert.deepEqual(week(t => raftPosition(t).x < 1640), no('raft') ? fair.raft.map(() => false) : fair.raft, `the raft in ${kind}`);
    assert.deepEqual(week(t => tubers(t).length), fair.tubes.map(() => 0), `tubers in ${kind}`);
    // on the wave, exactly the ones who go out in this, and nobody who wasn't coming anyway
    const out = new Set();
    week(t => { const w = waveMoment(t); for (const who of [w.rider?.who, ...w.waiting.map(x => x.who)]) if (who) out.add(who); });
    const expected = [['kai', 'Kai'], ['mia', 'Mia'], ['leo', 'Leo'], ['jess', 'Jess']].filter(([id]) => !no(id)).map(([, name]) => name).sort();
    assert.deepEqual([...out].sort(), expected, `the wave in ${kind}`);
  });
  // under the forecast everyone decides once for a whole session: there all of it or not at all
  for (const name of seasons) under(null, name, () => {
    for (let wk = 1; wk < 3; wk++) for (let day = 0; day < 7; day++) {
      for (const [from, to, crew] of waveSessions[day]) {
        const who = hour => { const w = waveMoment(momentOf(wk, day, hour)); return new Set([w.rider?.who, ...w.waiting.map(x => x.who), ...w.paddlers.map(p => p.look.name)].filter(Boolean)); };
        const start = who(from + .05), end = who(to - .05);
        assert.deepEqual([...start].sort(), [...end].sort(), `${name} week ${wk} day ${day} session ${from}`);
        assert.ok(start.size <= crew.length);
      }
      const hours = gus.hours[day];
      if (hours) {
        const t = hour => momentOf(wk, day, hour);
        assert.equal(!!fisherMoment(gus, t(hours[0] + .1)), !!fisherMoment(gus, t(hours[1] - .1)), `Gus ${name} week ${wk} day ${day}`);
      }
    }
  });
  assert.equal(raftDays.length, 7); assert.equal(tubeDays.length, 7);
});

test('rain leaves rings on the river, on whole pixels, clear of the bridge', () => {
  const ctx = recorder(); rainRings(ctx, 0, 1);
  assert.deepEqual(ctx.problems, []);
  const all = spots(ctx);
  assert.ok(all.length > 150, 'rings all along the river');
  for (const [x, y] of all) {
    assert.ok(x >= -6 && x <= 1542, `ring at ${x}`);
    const px = Math.max(0, Math.min(1536, x));
    assert.ok(y >= riverTop(px) + 2 && y <= riverBottom(px) - 2, `ring out of the river at ${x},${y}`);
    assert.ok(!(x > 812 && x < 986), `ring under the bridge at ${x}`);
  }
  assert.ok(new Set(ctx.pixels.values()).size === 3, 'a drop, then a ring, then a wider fainter one');
  const later = recorder(); rainRings(later, 5000, 1);
  assert.notDeepEqual([...later.pixels.keys()].sort(), [...ctx.pixels.keys()].sort(), 'they come and go');
  const light = recorder(); rainRings(light, 0, .3);
  assert.ok(light.pixels.size < ctx.pixels.size / 2, 'fewer in a light rain');
  // only rain makes them
  for (const kind of ['snow', 'wind', 'fog', 'fair']) { const none = recorder(); weatherOnRiver(none, { kind, amount: 1 }, 0); assert.equal(none.pixels.size, 0, kind); }
  const rain = recorder(); weatherOnRiver(rain, { kind: 'rain', amount: 1 }, 0); assert.equal(rain.pixels.size, ctx.pixels.size);
});

test('fog from the roof and out of a window is flat bands below its top', () => {
  const ctx = recorder({ alpha: true }); mist(ctx, 0, 0, 384, 256, 40, .5, .12, 1);
  assert.deepEqual(ctx.problems, []);
  const all = spots(ctx);
  assert.ok(all.every(([x, y]) => x >= 0 && x < 384 && y >= 40 && y < 256), 'only below the top of the bank');
  assert.equal(all.length, 384 * 216);
  for (const a of ctx.alphas) assert.ok(a > 0 && a <= .5, `alpha ${a}`);
  assert.ok(Math.min(...ctx.alphas) < .2, 'thin by the bottom');
  assert.equal(ctx.globalAlpha, 1);
  assert.equal(new Set(ctx.pixels.values()).size, 1, 'one flat color');
  const thin = recorder({ alpha: true }); mist(thin, 0, 0, 384, 256, 40, .5, .12, .3);
  assert.ok(Math.max(...thin.alphas) < .2);
});

test('the rooftop and the cabin get the town\'s weather', () => {
  // each has the hooks the room drawing calls: the outdoors behind, and on the roof what falls over everyone
  assert.equal(typeof roofRoom.sky, 'function'); assert.equal(typeof roofRoom.over, 'function'); assert.equal(typeof roofRoom.wear, 'function');
  assert.equal(typeof houseRoom.sky, 'function'); assert.equal(houseRoom.over, undefined, 'indoors nothing falls on anyone');
  // what goes over the roof stays on the roof's own picture
  for (const kind of kinds) {
    const ctx = recorder({ alpha: true });
    ctx.beginPath = ctx.rect = ctx.clip = () => {};
    roofRoom.over(ctx, { sky: { kind, amount: 1 }, time: 0, night: 0 });
    assert.deepEqual(ctx.problems, [], kind);
    assert.ok(ctx.pixels.size > 0, `${kind} shows on the roof`);
    for (const [x, y] of spots(ctx)) assert.ok(x >= -40 && x < roof.width + 40 && y >= -40 && y < roof.height + 40, `${kind} at ${x},${y}`);
    assert.equal(ctx.globalAlpha, 1, kind);
    // from the roof the peaks stand out of the fog
    if (kind === 'fog') assert.ok(Math.min(...spots(ctx).map(p => p[1])) >= 40);
  }
  const none = recorder({ alpha: true }); roofRoom.over(none, { sky: fair, time: 0, night: 0 });
  assert.equal(none.pixels.size, 0, 'nothing on a fair day');
  // the cloud comes over the roof's sky only under rain and snow, and stays above the skyline
  for (const kind of [...kinds, 'fair']) {
    const ctx = recorder({ alpha: true }); ctx.beginPath = ctx.rect = ctx.clip = () => {};
    viewSky(ctx, { kind, amount: kind === 'fair' ? 0 : 1 }, 0, roof.width, roof.skyline + 30);
    assert.equal(ctx.pixels.size > 0, kind === 'rain' || kind === 'snow', kind);
  }
  for (const kind of kinds) {
    const ctx = recorder({ alpha: true }); viewOver(ctx, { kind, amount: 1 }, 0, 384, 256, { fogTop: 26 });
    assert.ok(ctx.pixels.size > 0, kind);
  }
  // Taylor's hood goes up in the rain and a wool hat on in the snow, and nothing in wind, fog or a fair sky
  const worn = kind => roofRoom.wear({ sky: { kind, amount: kind === 'fair' ? 0 : 1 }, time: 0, night: 0 }, { direction: 'down' }, null, { x: 100, y: 150 });
  for (const kind of ['rain', 'snow']) {
    const w = worn(kind); assert.equal(w.y, 150);
    const ctx = recorder(); w.draw(ctx);
    assert.deepEqual(ctx.problems, [], kind);
    for (const [x, y] of spots(ctx)) assert.ok(Math.abs(x - 100) <= 12 && y >= 150 - 57 && y <= 150 - 26, `${kind} at ${x - 100},${y - 150}`);
  }
  for (const kind of ['wind', 'fog', 'fair']) assert.equal(worn(kind), null, kind);
  // sitting down or on the stairs the hood stays off rather than float
  assert.equal(roofRoom.wear({ sky: { kind: 'rain', amount: 1 }, time: 0, night: 0 }, { direction: 'down' }, { kind: 'seatFront', direction: 'down' }, { x: 100, y: 150 }), null);
});

test('the weather shows in the arcade\'s two windows and nowhere else in the room', () => {
  assert.equal(typeof arcadeRoom.sky, 'function'); assert.equal(arcadeRoom.over, undefined, 'indoors nothing falls on anyone');
  const inGlass = (x, y) => roomWindows.some(w => x >= w.x && x < w.x + w.w && y >= w.y && y < w.y + w.h);
  // the pines outside are painted only where the glass is
  const pines = recorder(); roomOutside(pines);
  assert.deepEqual(pines.problems, []);
  assert.equal(pines.pixels.size, roomWindows.length * 20 * 32);
  for (const [x, y] of spots(pines)) assert.ok(inGlass(x, y), `pines at ${x},${y}`);
  // painted with the outside left off, the room is the same room but for the two panes, which are cleared
  const whole = recorder({ alpha: true }), open = recorder({ alpha: true });
  const lenient = ctx => Object.assign(ctx, { cleared: [], clearRect(x, y, w, h) { this.cleared.push([x, y, w, h]); for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) this.pixels.delete(`${x + xx},${y + yy}`); } });
  paintRoom(lenient(whole)); paintRoom(lenient(open), { outside: false });
  assert.deepEqual(whole.cleared, [], 'the room as painted everywhere else is untouched');
  assert.deepEqual(open.cleared, roomWindows.map(w => [w.x, w.y, w.w, w.h]));
  for (const [key, color] of whole.pixels) {
    const [x, y] = key.split(',').map(Number);
    if (!inGlass(x, y)) assert.equal(open.pixels.get(key), color, `the room at ${key}`);
  }
  // the window bars are still across the glass, so some of each pane is painted and some is clear
  for (const w of roomWindows) {
    let clear = 0;
    for (let y = w.y; y < w.y + w.h; y++) for (let x = w.x; x < w.x + w.w; x++) if (!open.pixels.has(`${x},${y}`)) clear++;
    assert.ok(clear > 400 && clear < w.w * w.h, `pane at ${w.x}: ${clear} clear`);
  }
  // the weather is drawn clipped to the two panes
  for (const kind of [...kinds, 'fair']) {
    const ctx = recorder({ alpha: true }); const clips = []; let clipped = 0;
    ctx.beginPath = () => {}; ctx.rect = (...r) => clips.push(r); ctx.clip = () => { clipped++; };
    arcadeRoom.sky(ctx, { night: 0 }, { sky: { kind, amount: kind === 'fair' ? 0 : 1 }, time: 0, night: 0 });
    assert.deepEqual(ctx.problems, [], kind);
    assert.equal(ctx.globalAlpha, 1, kind);
    if (kind === 'fair') { assert.equal(clipped, 0); assert.deepEqual([...ctx.pixels], [...pines.pixels], 'only the pines on a fair day'); continue; }
    assert.ok(clipped >= 1, kind);
    assert.deepEqual(clips.slice(0, roomWindows.length), roomWindows.map(w => [w.x, w.y, w.w, w.h]), `${kind}: the panes are the first thing cut out`);
    assert.notDeepEqual([...ctx.pixels], [...pines.pixels], `${kind} shows in the windows`);
  }
  // with no weather handed over at all the windows still have their pines
  const bare = recorder(); arcadeRoom.sky(bare, { night: 0 });
  assert.deepEqual([...bare.pixels], [...pines.pixels]);
});
