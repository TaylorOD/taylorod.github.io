import test from 'node:test';
import assert from 'node:assert/strict';
import { floatTrip as T, floatStart, tubeRackSpot, floatTube, putIn, floatStep, floatDone, floatTap, bankSpot, underBridge, riverNow, floatAfloat, floatLook, tubeRackActor, floatWords } from '../river-float.js';
import { tubers, waveMoment, wave, raftPosition, fishers, fisherMoment, tubeTrips, winterLook, drawRiverLife, drawTuber } from '../river-life.js';
import { riverCenter, riverTop, riverBottom, lowPathBottom } from '../proof/river-shape.js';
import { townProps, bridge } from '../proof/town.js';
import { rackTubes } from '../proof/float-art.js';
import { tubeColors, tuberLooks } from '../proof/townsfolk.js';
import { looks } from '../proof/people.js';
import { scenes, isWalkable } from '../scenes.js';
import { timeAt, weekLength } from '../clock.js';
import { World } from '../world.js';
import { readFileSync } from 'node:fs';

const frame = 1 / 60, idle = () => ({ steer: 0, paddle: 0 });
// Tuesday at three in the morning: nobody on the wave, no raft, no tubers and nobody fishing.
const quiet = timeAt(1, 3);
// One float from the put-in to the take-out, a frame at a time, the way the game steps it.
function float(start, input = idle, each = () => {}) {
  const f = putIn(start); let time = start, frames = 0;
  while (!floatDone(f) && frames < 60 * 240) { floatStep(f, input(time, f), frame, time); each(f, time); time += 1000 * frame; frames++; }
  return { f, seconds: frames * frame };
}
const inWater = f => f.y - 11 > riverTop(f.x) && f.y + 3 < riverBottom(f.x);

test('the tube rack stands on the grass by the lower path, and the float starts from the path beside it', () => {
  const point = scenes.town.points.find(item => item.id === 'float');
  assert.deepEqual({ x: point.x, y: point.y, action: point.action, label: point.label }, { ...floatStart, action: 'float', label: 'float the river' });
  assert.ok(isWalkable(scenes.town, point.x, point.y));
  assert.equal(floatStart.x, tubeRackSpot.x, 'the rack is straight below where Taylor stands');
  assert.equal(T.putIn, tubeRackSpot.x, 'and the tube goes on the water straight above');
  const rack = [tubeRackSpot.x - 18, tubeRackSpot.y - 50, 37, 50], [hx, hy, hw, hh] = point.hit;
  assert.ok(hx <= rack[0] && hy <= rack[1] && hx + hw >= rack[0] + rack[2] && hy + hh >= rack[1] + rack[3], 'a tap anywhere on the rack walks over to it');
  for (let x = rack[0]; x < rack[0] + rack[2]; x++) assert.ok(tubeRackSpot.y - 23 > lowPathBottom(x), `the tubes are off the path at ${x}`);
  const overlap = ([ax, ay, aw, ah], [bx, by, bw, bh]) => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
  for (const prop of townProps) if (prop.box) assert.ok(!overlap(rack, prop.box), `the rack is clear of ${prop.id}`);
  assert.equal(floatTube, rackTubes.at(-1), "Taylor's tube is the top one on the rack");
  assert.ok(!tubeColors.includes(floatTube), 'and nobody else on the river has that color');
  // the rack opens a dialog with a put in button, and the game has words for everything the float reports
  const game = readFileSync(new URL('../portfolio.js', import.meta.url), 'utf8');
  assert.match(game, /float: \(\) => openDialog\([^\n]*data-ui="put-in"[^\n]*data-ui="close"/);
  assert.match(game, /'put-in': \(\) => \{ closeDialog\(\); world\.startFloat\(\);/);
  assert.match(game, /if \(action\.startsWith\('afloat:'\)\) \{ toast\(floatWords\[action\.slice\(7\)\]\); return; \}/);
  assert.deepEqual(Object.keys(floatWords), ['in', 'out', 'bridge', 'end']);
});

test('left alone the tube drifts from the put-in to the take-out, on the water all the way', () => {
  assert.deepEqual(riverNow(quiet).tubes, []);
  let last = T.putIn, lifted = 0;
  const { f, seconds } = float(quiet, idle, f => {
    assert.ok(f.x < last, 'always downstream'); last = f.x;
    assert.ok(inWater(f), `in the water at ${f.x}`);
    assert.equal(f.lane, T.lane);
    assert.equal(f.y, Math.round(riverCenter(f.x) + f.lane), 'on the grid');
    if (f.lift) { lifted++; assert.ok(Math.abs(f.x - wave.crest) < 14, 'the only bump is the wave'); }
  });
  assert.ok(floatDone(f) && f.x > T.takeOut - 1);
  assert.ok(Math.abs(seconds - (T.putIn - T.takeOut) / T.speed) < .1, `${seconds} seconds`);
  assert.ok(lifted > 0, 'with nobody on the wave the tube rides over the lip');
});

test('up and down steer between the banks, left paddles on and right trails a hand', () => {
  for (const [steer, lane] of [[-1, T.far], [1, T.near]]) {
    let reached = false;
    float(quiet, () => ({ steer, paddle: 0 }), f => {
      assert.ok(f.lane >= T.far && f.lane <= T.near && inWater(f), `lane ${f.lane} at ${f.x}`);
      reached ||= f.lane === lane;
    });
    assert.ok(reached, `steering ${steer} reaches lane ${lane}`);
  }
  const paddled = float(quiet, () => ({ steer: 0, paddle: 1 })).seconds, drifted = float(quiet).seconds, dragged = float(quiet, () => ({ steer: 0, paddle: -1 })).seconds;
  assert.ok(Math.abs(paddled - (T.putIn - T.takeOut) / (T.speed + T.paddle)) < .1, `${paddled} paddling`);
  assert.ok(Math.abs(dragged - (T.putIn - T.takeOut) / (T.speed - T.drag)) < .1, `${dragged} trailing a hand`);
  assert.ok(paddled < drifted && drifted < dragged);
  assert.ok(T.speed - T.drag > 0, 'trailing a hand slows the tube, it never stops it');
});

test('a tap on the water steers there, and a tap on the tube or the near bank hops out', () => {
  const f = putIn(quiet), x = f.x - 30;
  assert.equal(floatTap(f, { x, y: riverCenter(x) - 12 }), null);
  assert.equal(f.aim, -12);
  for (let i = 0; i < 120; i++) floatStep(f, idle(), frame, quiet + i * 1000 * frame);
  assert.equal(f.lane, -12, 'the tube eases over to where the tap was');
  assert.equal(f.aim, null);
  floatTap(f, { x, y: riverBottom(x) - 1 }); assert.equal(f.aim, T.near, 'never nearer the bank than the near lane');
  floatTap(f, { x, y: riverTop(x) + 1 }); assert.equal(f.aim, T.far);
  floatStep(f, { steer: 1, paddle: 0 }, frame, quiet); assert.equal(f.aim, null, 'the arrows take over from a tap');
  assert.equal(floatTap(f, { x, y: riverTop(x) - 20 }), null, 'the far bank is out of reach');
  assert.equal(f.aim, null);
  assert.equal(floatTap(f, { x, y: riverBottom(x) + 20 }), 'hop-out');
  assert.equal(floatTap(f, { x: f.x, y: f.y - 20 }, true), 'hop-out');
});

test('the float never touches another tube, anyone on the wave, the raft or a fishing line, however it is steered', () => {
  const ways = [idle, () => ({ steer: -1, paddle: 0 }), () => ({ steer: 1, paddle: 0 }), () => ({ steer: 1, paddle: 1 }), () => ({ steer: -1, paddle: -1 }),
    time => ({ steer: Math.sin(time / 900) > 0 ? 1 : -1, paddle: Math.sin(time / 2300) > .3 ? 1 : Math.sin(time / 2300) < -.3 ? -1 : 0 })];
  const met = { tubes: 0, riders: 0, paddlers: 0, raft: 0, lines: 0 };
  let longest = 0, starts = 0;
  for (let start = 0; start < weekLength; start += 23300, starts++) {
    const { f, seconds } = float(start, ways[starts % ways.length], (f, time) => {
      // the tube itself, an oval 42 across and 16 deep, against a box
      const hits = (x0, y0, x1, y1) => { const nx = Math.max(x0, Math.min(f.x, x1)), ny = Math.max(y0, Math.min(f.y - 4, y1)); return ((nx - f.x) / 21) ** 2 + ((ny - (f.y - 4)) / 8) ** 2 < 1; };
      assert.ok(inWater(f), `in the water at ${time}`);
      for (const o of tubers(time)) if (Math.abs(o.x - f.x) < 60) { met.tubes++; assert.ok(Math.abs(o.x - f.x) >= 40 || Math.abs(o.y - f.y) >= 11, `another tube at ${time}`); }
      const w = waveMoment(time);
      if (w.rider && Math.abs(w.rider.x - f.x) < 44) { met.riders++; assert.ok(w.rider.y - f.y >= 8, `the rider at ${time}`); assert.ok(!hits(w.rider.x - 18, w.rider.y - 3, w.rider.x + 20, w.rider.y + 2), `the board at ${time}`); }
      for (const p of w.paddlers) if (Math.abs(p.x - f.x) < 44) { met.paddlers++; assert.ok(!hits(p.x - 16, p.y - 9, p.x + 18, p.y + 2), `someone paddling out at ${time}`); }
      // the raft and its crew take the near side, and the tube stays clear on the far side
      const raft = raftPosition(time);
      if (Math.abs(raft.x - f.x) < 55) { met.raft++; assert.ok(f.y + 4 < raft.y - 23, `the raft at ${time}`); }
      // a fly drifts from where it lands back toward whoever cast it
      for (const who of fishers) {
        const m = fisherMoment(who, time); if (!m || m.mode === 'walk') continue;
        for (const drift of [0, .5, 1]) { const x = who.spot + 105 - drift * 31, y = riverCenter(who.spot + 90) - 4 + drift * 10; if (Math.abs(x - f.x) < 30) met.lines++; assert.ok(!hits(x - 1, y - 1, x + 2, y + 1), `${who.id}'s line at ${time}`); }
      }
    });
    assert.ok(floatDone(f), `the float starting at ${start} gets there`);
    longest = Math.max(longest, seconds);
  }
  // waiting a turn through a narrow stretch never takes long
  assert.ok(longest < 90, `${longest} seconds`);
  for (const [what, count] of Object.entries(met)) assert.ok(count > 0, `the floats met ${what}`);
});

test('the tube goes round the far side of the wave while someone is on it, and wide of a line in the water', () => {
  // find a float that comes to the wave while it's taken, steering for the near bank the whole way
  let around = 0, through = 0;
  for (let start = 0; start < weekLength && !(around && through); start += 31300) float(start, () => ({ steer: 1, paddle: 0 }), (f, time) => {
    if (Math.abs(f.x - wave.crest) > 14) return;
    const w = waveMoment(time);
    if (w.rider) { around++; assert.ok(f.lane <= -wave.above && f.lift === 0, `round the rider at ${time}, lane ${f.lane}`); }
    else if (!w.paddlers.length && f.lift) through++;
  });
  assert.ok(around > 0 && through > 0, `${around} around, ${through} through`);
  // Tuesday at three in the afternoon Dale fishes below the bridge
  const dale = fishers.find(who => who.id === 'dale'), cast = timeAt(1, 15);
  assert.notEqual(fisherMoment(dale, cast + 20000)?.mode ?? 'walk', 'walk');
  let passed = 0;
  float(cast - 9000, () => ({ steer: 1, paddle: 0 }), (f, time) => {
    const m = fisherMoment(dale, time);
    if (m && m.mode !== 'walk' && Math.abs(f.x - 630) < 45) { passed++; assert.ok(f.lane <= -10, `wide of the line at ${f.x}, lane ${f.lane}`); }
  });
  assert.ok(passed > 0);
});

test('alongside the raft the tube keeps to the far side the whole way down', () => {
  // a Thursday afternoon run, put in just as the raft goes by
  let start = timeAt(3, 13); while (Math.abs(raftPosition(start).x - T.putIn) > 2) start += 50;
  assert.equal(putIn(start).lane, -11, 'the tube goes in beyond the raft');
  assert.equal(putIn(quiet).lane, T.lane);
  let beside = 0;
  float(start, () => ({ steer: 1, paddle: 0 }), (f, time) => {
    const raft = raftPosition(time);
    if (Math.abs(raft.x - f.x) < 55) { beside++; assert.ok(f.lane <= -11 && f.y + 4 < raft.y - 23, `beside the raft at ${f.x}, lane ${f.lane}`); }
  });
  assert.ok(beside > 60 * 20, 'the two float along together');
  assert.ok(Math.abs(T.speed - tubeTrips.speed * 1000) <= 4 && T.speed > tubeTrips.speed * 1000, "Taylor's tube goes a little quicker than the others");
});

test('hopping out lands on the lower path straight across from the tube, anywhere but under the bridge', () => {
  for (let x = T.takeOut; x <= T.putIn; x++) {
    if (underBridge(x)) continue;
    const spot = bankSpot(x);
    assert.equal(spot.x, x);
    assert.ok(spot.y > riverBottom(x) && isWalkable(scenes.town, spot.x, spot.y), `dry land at ${x}`);
  }
  for (let x = bridge.x0; x <= bridge.x1; x++) assert.ok(underBridge(x), `no way out under the bridge at ${x}`);
  assert.ok(!underBridge(T.putIn) && !underBridge(T.takeOut) && !underBridge(wave.crest));
});

test('in the game: put in, steer, hop out early or ride it out to the carousel', () => {
  const previous = Object.fromEntries(['matchMedia', 'ResizeObserver', 'document', 'window', 'requestAnimationFrame'].map(key => [key, globalThis[key]]));
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.document = { hidden: false, addEventListener() {} };
  globalThis.window = { addEventListener() {} };
  globalThis.requestAnimationFrame = () => 1;
  try {
    const actions = [], labels = [];
    const canvas = { width: 800, height: 600, dataset: {}, getContext: () => ({}), getBoundingClientRect: () => ({ width: 1200, height: 900 }), addEventListener() {}, focus() {} };
    class HeadlessWorld extends World { draw() {} }
    const world = new HeadlessWorld(canvas, { progress: { pet: 'sprout', stamps: [] }, onAction: action => actions.push(action), onNearby: point => labels.push(point?.label) });
    let time = world.last;
    const run = frames => { for (let i = 0; i < frames; i++) { time += 16; world.tick(time); } };
    world.enter('arcade'); world.startFloat();
    assert.equal(world.float, null, 'the river is in town');
    world.enter('town'); world.lifeTime = quiet; world.player = { ...floatStart }; world.companion = { x: floatStart.x + 20, y: floatStart.y, direction: 'left' }; world.trail = [];
    run(2);
    assert.equal(world.nearby.id, 'float');
    world.startFloat();
    assert.deepEqual({ x: world.float.x, lane: world.float.lane }, { x: T.putIn, lane: T.lane });
    assert.deepEqual(world.player, { x: world.float.x, y: world.float.y });
    run(60);
    assert.equal(world.nearby.id, 'hop-out', 'out on the water the one thing to do is hop out');
    assert.equal(labels.at(-1), 'hop out');
    assert.ok(world.float.x < T.putIn - 20 && !isWalkable(scenes.town, world.player.x, world.player.y), 'drifting, out on the water');
    assert.equal(world.direction, 'left');
    // the arrows steer and paddle, they don't walk
    const lane = world.float.lane; world.walk('arrowup', true); run(30); world.walk('arrowup', false);
    assert.ok(world.float.lane < lane - 8, 'up steers for the far bank');
    const before = world.float.x; world.walk('arrowleft', true); run(60); world.walk('arrowleft', false);
    assert.ok(before - world.float.x > T.speed + T.paddle - 4, 'left paddles on');
    // a dialog holds the tube where it is
    const held = world.float.x; world.pause(true); run(30);
    assert.equal(world.float.x, held); world.pause(false);
    // the pet keeps pace along the path
    run(240);
    assert.ok(isWalkable(scenes.town, world.companion.x, world.companion.y) && Math.abs(world.companion.x - world.float.x) < 40, `the pet walks the path abreast, at ${world.companion.x},${world.companion.y}`);
    // a tap on the water steers, a tap on the bank hops out
    world.tap({ x: world.float.x - 30, y: riverCenter(world.float.x - 30) + 2 });
    assert.deepEqual(actions, []); assert.equal(world.float.aim, 2);
    // under the bridge there's nowhere to land
    const x = world.float.x; world.float.x = 900;
    world.tap({ x: 900, y: riverBottom(900) + 12 });
    assert.deepEqual(actions, ['afloat:bridge']); assert.ok(world.float);
    assert.equal(world.endFloat(), false);
    world.float.x = x; actions.length = 0;
    world.tap({ x: world.float.x, y: riverBottom(world.float.x) + 12 });
    assert.deepEqual(actions, ['afloat:out']);
    assert.equal(world.float, null); assert.equal(world.scene, scenes.town); assert.equal(world.direction, 'up');
    assert.deepEqual(world.player, bankSpot(x));
    assert.ok(isWalkable(scenes.town, world.player.x, world.player.y));
    assert.equal(world.endFloat(), false, 'nothing to hop out of twice');
    run(2);
    assert.notEqual(world.nearby?.id, 'hop-out');
    world.walk('arrowright', true); run(30); world.walk('arrowright', false);
    assert.ok(world.player.x > bankSpot(x).x + 20, 'back on foot');
    // the interact button hops out too
    world.startFloat(); run(30); actions.length = 0;
    world.interact();
    assert.deepEqual(actions, ['afloat:out']); assert.equal(world.float, null);
    world.startFloat(); run(30);
    // riding it out ends at the take-out by the carousel, and says so once
    actions.length = 0; world.lifeTime = quiet;
    run(60 * 40);
    assert.deepEqual(actions, ['afloat:end']);
    assert.equal(world.float, null); assert.equal(world.scene, scenes.town);
    assert.deepEqual(world.player, bankSpot(world.player.x));
    assert.ok(Math.abs(world.player.x - T.takeOut) < 2 && isWalkable(scenes.town, world.player.x, world.player.y));
    const carousel = scenes.town.points.find(point => point.id === 'carousel');
    assert.ok(Math.abs(carousel.x - world.player.x) < 40 && carousel.y > world.player.y, 'the carousel is right behind');
    // walking into a building is the end of any float
    world.player = { ...floatStart }; world.startFloat(); assert.ok(world.float);
    world.enter('arcade'); assert.equal(world.float, null);
    world.enter('town'); assert.equal(world.scene, scenes.town);
    // with reduced motion the river holds still and the float still runs
    world.reduced.matches = true; world.player = { ...floatStart }; world.startFloat(); actions.length = 0;
    run(60 * 75);
    assert.deepEqual(actions, ['afloat:end']);
    for (const action of ['afloat:out', 'afloat:bridge', 'afloat:end']) assert.ok(floatWords[action.slice(7)], action);
  } finally { for (const [key, value] of Object.entries(previous)) { if (value === undefined) delete globalThis[key]; else globalThis[key] = value; } }
});

test("Taylor's tube and the rack are drawn on the grid in flat colors", () => {
  const problems = [], stack = []; let tx = 0, ty = 0, boxes = 0;
  const ctx = { fillStyle: '', save() { stack.push([tx, ty]); }, restore() { [tx, ty] = stack.pop(); }, translate(x, y) { tx += x; ty += y; }, scale() { problems.push('scale'); },
    fillRect(x, y, w, h) { boxes++; if (![x, y, w, h].every(Number.isInteger) || !/^#[0-9a-f]{6}$/i.test(this.fillStyle)) problems.push(this.fillStyle); } };
  assert.deepEqual(floatAfloat(ctx, null, 0), []);
  const f = putIn(quiet);
  for (let i = 0; i < 600; i++) {
    floatStep(f, { steer: i % 200 < 100 ? 1 : -1, paddle: 0 }, frame, quiet + i * 16);
    const [afloat] = floatAfloat(ctx, f, quiet + i * 16);
    assert.equal(afloat.y, f.y, 'sorted with the rest of the river by where the tube sits');
    afloat.draw();
  }
  floatAfloat(ctx, f, 0, true)[0].draw();
  const full = tubeRackActor(ctx, null), short = tubeRackActor(ctx, f);
  assert.equal(full.y, tubeRackSpot.y); assert.equal(short.y, tubeRackSpot.y);
  boxes = 0; full.draw(); const all = boxes;
  boxes = 0; short.draw();
  assert.ok(boxes < all, "Taylor's tube is off the rack while it's out on the water");
  assert.deepEqual(problems, []);
});

test('in winter Taylor and every other tuber float in a beanie, and the rest of the year nobody does', () => {
  // every box that gets drawn, with its color and where it lands
  const boxes = [], stack = []; let tx = 0, ty = 0;
  const ctx = { fillStyle: '', save() { stack.push([tx, ty]); }, restore() { [tx, ty] = stack.pop(); }, translate(x, y) { tx += x; ty += y; }, beginPath() {}, rect() {}, clip() {},
    fillRect(x, y, w, h) { boxes.push({ color: this.fillStyle, x: x + tx, y: y + ty, w, h }); } };
  const drawn = draw => { boxes.length = 0; draw(); return boxes.map(b => ({ ...b })); };
  const darker = c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * .75).toString(16).padStart(2, '0')).join('');

  // a winter look is the same person in a beanie, with any sun hat left at home
  const everyone = [floatLook, ...tuberLooks];
  for (const look of everyone) {
    const cold = winterLook(look);
    assert.equal(winterLook(look), cold, 'the same look every frame');
    assert.match(cold.beanie, /^#[0-9a-f]{6}$/); assert.equal(cold.hat, null);
    assert.notEqual(cold.beanie, look.suit || look.shirt, `${look.name}'s beanie stands out from the swimsuit`);
    assert.equal(look.beanie, undefined, 'the summer look is left alone');
    assert.deepEqual({ ...cold, beanie: 0, beanieCuff: 0, beaniePom: 0, hat: 0 }, { ...look, beanie: 0, beanieCuff: 0, beaniePom: 0, hat: 0 });
  }
  assert.equal(new Set(everyone.map(look => winterLook(look).beanie)).size, everyone.length, 'everyone has a color of their own');

  // Taylor: the beanie sits on top of the head, above the eyes and no wider than the head and ears
  const f = putIn(quiet), maroon = winterLook(floatLook).beanie;
  const warm = drawn(() => floatAfloat(ctx, f, quiet)[0].draw()), cold = drawn(() => floatAfloat(ctx, f, quiet, false, true)[0].draw());
  assert.ok(!warm.some(b => b.color === maroon), 'no beanie the rest of the year');
  const knit = cold.filter(b => b.color === maroon), eyes = cold.filter(b => b.color === looks.taylor.eye);
  assert.ok(knit.length >= 3 && eyes.length === 2);
  const eyeTop = Math.min(...eyes.map(b => b.y)), middle = (eyes[0].x + eyes[1].x + 2) / 2;
  for (const b of knit) { assert.ok(b.y + b.h <= eyeTop - 4, 'above the brows'); assert.ok(b.x >= middle - 10 && b.x + b.w <= middle + 10, 'on the head'); }
  assert.equal(cold.length - warm.length, 5, 'the beanie is all that changes');
  // with reduced motion too
  assert.ok(drawn(() => floatAfloat(ctx, f, quiet, true, true)[0].draw()).some(b => b.color === maroon));

  // the other tubers: a time with a full group on the water
  let time = tubeTrips.start; while (tubers(time).length < 5) time += 1000;
  const cuffs = tubers(time).map(tb => darker(winterLook(tb.look).beanie));
  const summer = drawn(() => drawRiverLife(ctx, time, false, [], false)), winter = drawn(() => drawRiverLife(ctx, time, false, [], true));
  // (a cuff can share its color with the shaded side of someone's swimsuit, so count them)
  const count = (list, color) => list.filter(b => b.color === color && b.w === 19 && b.h === 3).length;
  for (const cuff of cuffs) { assert.ok(count(winter, cuff) >= 1, 'each tuber has a beanie on in winter'); assert.equal(count(summer, cuff), 0); }
  assert.deepEqual(drawn(() => drawRiverLife(ctx, time)), summer, 'not winter unless the town says so');

  // the town view takes winter from the season the town is wearing, and passes it to both
  const view = readFileSync(new URL('../town-view.js', import.meta.url), 'utf8');
  assert.match(view, /import \{ season, seasonLight \} from '\.\/seasons\.js';/);
  assert.match(view, /const cold = season === 'winter';/);
  assert.match(view, /drawRiverLife\(ctx,moment,reduced,floatAfloat\(ctx,world\.float,moment,reduced,cold\),cold\)/);
});

test('everyone in a tube floats in a swimsuit, Taylor in trunks, and on land Taylor is dressed as ever', () => {
  const boxes = [], stack = []; let tx = 0, ty = 0;
  const ctx = { fillStyle: '', save() { stack.push([tx, ty]); }, restore() { [tx, ty] = stack.pop(); }, translate(x, y) { tx += x; ty += y; }, beginPath() {}, rect() {}, clip() {},
    fillRect(x, y, w, h) { boxes.push({ color: this.fillStyle, x: x + tx, y: y + ty, w, h }); } };
  const drawn = draw => { boxes.length = 0; draw(); return boxes.map(b => ({ ...b })); };
  const cuts = ['trunks', 'onepiece', 'twopiece', 'sunshirt'];

  // every tuber has a cut and a suit color, and between them they wear every cut
  for (const look of tuberLooks) { assert.ok(cuts.includes(look.swim), `${look.name} has a swimsuit`); assert.match(look.suit || look.shirt, /^#[0-9a-f]{6}$/); }
  assert.deepEqual([...new Set(tuberLooks.map(look => look.swim))].sort(), [...cuts].sort());

  // each one, drawn in a tube: the suit shows, the arms are bare unless the suit has sleeves, and
  // nobody is in a hoodie (its hem and middle shades are never drawn)
  for (const look of tuberLooks) {
    const d = drawn(() => drawTuber(ctx, 100, 100, look, tubeColors[0], 0)), suit = look.suit || look.shirt;
    assert.ok(d.some(b => b.color === suit), `${look.name}'s suit is drawn`);
    assert.ok(!d.some(b => b.color === look.shirtHem || b.color === look.shirtMid), `${look.name} is out of the tee`);
    const arms = d.filter(b => b.w === 7 && b.h === 3);
    assert.equal(arms.length, 2);
    for (const arm of arms) assert.equal(arm.color, look.swim === 'sunshirt' ? look.sleeve : look.skin);
    // bare skin under every suit but the sun shirt: a bare chest, a bare middle or bare shoulders
    if (look.swim !== 'sunshirt') assert.ok(d.some(b => b.color === look.skin && b.w === 21 && b.h === 18));
  }

  // Taylor: trunks, a bare chest and bare arms on the river, with nothing of the hoodie showing
  assert.equal(floatLook.swim, 'trunks');
  assert.deepEqual({ ...floatLook, swim: 0, suit: 0 }, { ...looks.taylor, swim: 0, suit: 0 }, 'the same Taylor otherwise');
  assert.equal(looks.taylor.swim, undefined, 'the everyday look is left alone');
  const f = putIn(quiet), hoodie = [looks.taylor.shirt, looks.taylor.shirtLight, looks.taylor.shirtHem, looks.taylor.shirtMid, looks.taylor.sleeve, '#edf0e8'];
  for (const cold of [false, true]) {
    const d = drawn(() => floatAfloat(ctx, f, quiet, false, cold)[0].draw());
    assert.ok(d.some(b => b.color === floatLook.suit), 'the trunks');
    assert.ok(!d.some(b => hoodie.includes(b.color)), 'no hoodie and no bison on the river');
    assert.ok(d.some(b => b.color === looks.taylor.beard), 'still Taylor');
  }
  // the trunks sit at the waist, below the chin and above the feet
  const d = drawn(() => floatAfloat(ctx, f, quiet)[0].draw()), trunks = d.filter(b => b.color === floatLook.suit), eyes = d.filter(b => b.color === looks.taylor.eye);
  assert.ok(Math.min(...trunks.map(b => b.y)) > Math.max(...eyes.map(b => b.y)) + 8);

  // back on land the hoodie is back: the walking Taylor is drawn from the everyday look
  const view = readFileSync(new URL('../town-view.js', import.meta.url), 'utf8');
  assert.doesNotMatch(view, /floatLook/);
});
