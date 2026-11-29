import { findSmoothPath } from '../scenes.js';
import { room, stations, obstacles, tread, stair, stairLayers } from './room.js';

// Walking uses the shared game pathfinder on a scene built from the object records.
export const scene = { bounds: room.bounds, obstacles: obstacles(), grid: 4 };
export const speed = 32;

const beats = { step: .35, lower: .22, turn: .12, tread: .26 };
const frameMs = { seatBack: 240, seatSide: 700, pinballBack: 200, counterBack: 320, counterFront: 1300 };

export function createStations() {
  return new Map(stations.map(s => [s.id, { ...s, occupant: null }]));
}

// Staff start inside and repeat their plan. Visitors come in the door and leave.
export function createActor(id, look, plan, delay = 0, { start, loop = false } = {}) {
  const at = start || room.door;
  return { id, look, plan: [...plan], original: plan, loop, x: at.x, y: at.y, direction: 'up', state: start ? 'idle' : 'outside', timer: delay, route: [], walkTime: 0, useTime: 0, log: [] };
}

function say(actor, text, time) { actor.log.unshift(`${time.toFixed(1)}s ${text}`); actor.log.length = Math.min(actor.log.length, 6); }

function face(dx, dy) { return Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up'; }

// People standing still count as small obstacles when someone else plans a route,
// so a walker goes round a person who is waiting or playing instead of through them.
let crowd = [];
export function setCrowd(list) { crowd = list; }
const settled = new Set(['waiting', 'using', 'turn', 'lowering', 'rising', 'idle']);
function routeTo(actor, target) {
  actor.goal = target; actor.replan = .5;
  const people = crowd.filter(o => o !== actor && settled.has(o.state) && Math.hypot(o.x - target.x, o.y - target.y) > 18 && Math.hypot(o.x - actor.x, o.y - actor.y) > 18)
    .map(o => [o.x - 10, o.y - 5, 20, 10]);
  // The grid search ends on the nearest cell, so finish on the exact spot.
  actor.route = findSmoothPath(people.length ? { ...scene, obstacles: [...scene.obstacles, ...people] } : scene, actor, target);
  const end = actor.route.at(-1) || actor;
  if (Math.hypot(target.x - end.x, target.y - end.y) > .01) actor.route.push({ x: target.x, y: target.y });
}

function walk(actor, delta) {
  // Re-plan twice a second so a walker reacts to people who stopped after the route was made.
  actor.replan -= delta;
  if (actor.replan <= 0 && actor.goal && actor.route.length > 1) routeTo(actor, actor.goal);
  let budget = speed * delta;
  while (budget > 0 && actor.route.length) {
    const t = actor.route[0], dx = t.x - actor.x, dy = t.y - actor.y, d = Math.hypot(dx, dy);
    if (d > .01) actor.direction = face(dx, dy);
    if (d <= budget) { actor.x = t.x; actor.y = t.y; actor.route.shift(); budget -= d; }
    else { actor.x += dx / d * budget; actor.y += dy / d * budget; budget = 0; }
  }
  actor.walkTime += delta;
  return !actor.route.length;
}

// A scripted move between the approach point and the seat. It never runs through pathfinding,
// because the seat sits inside the stool or chair collision on purpose.
function glide(actor, from, to, progress) {
  actor.x = from.x + (to.x - from.x) * progress; actor.y = from.y + (to.y - from.y) * progress;
  if (Math.abs(to.x - from.x) + Math.abs(to.y - from.y) > .5) actor.direction = face(to.x - from.x, to.y - from.y);
}

// Climbing follows the treads. Position is a fraction of the way between two treads.
function onStairs(actor, at) {
  const i = Math.max(0, Math.min(stair.steps - 1, Math.floor(at))), j = Math.min(stair.steps - 1, i + 1), t = at - i;
  const a = tread(i).foot, b = tread(j).foot;
  actor.x = a.x + (b.x - a.x) * t; actor.y = a.y + (b.y - a.y) * t;
  if (b.x !== a.x) actor.direction = (b.x - a.x) * actor.climbDir > 0 ? 'right' : 'left';
  actor.sortY = tread(Math.round(at)).near ? stairLayers.climberFront : stairLayers.climberBack;
}

function claim(actor, s, time, note) {
  s.occupant = actor.id; actor.station = s; routeTo(actor, s.approach); actor.state = 'toStation'; say(actor, note, time);
}

export function update(actor, stationsById, delta, time) {
  actor.timer -= delta;
  if (!actor.plan.length && actor.loop) actor.plan = [...actor.original];
  const next = actor.plan[0];
  switch (actor.state) {
    case 'outside': if (actor.timer <= 0) { actor.state = 'idle'; say(actor, 'came in the door', time); } return;
    case 'idle': {
      if (actor.timer > 0) return;
      if (!next) { actor.state = 'gone'; say(actor, 'left the arcade', time); return; }
      if (next.do === 'exit') { routeTo(actor, room.door); actor.state = 'toExit'; say(actor, 'heading out', time); return; }
      const s = stationsById.get(next.station);
      if (s.occupant && s.occupant !== actor.id) { routeTo(actor, s.wait); actor.state = 'toWait'; say(actor, `${s.id} is taken, going to wait`, time); return; }
      claim(actor, s, time, `reserved ${s.id}`); return;
    }
    case 'toWait': if (walk(actor, delta)) { actor.state = 'waiting'; actor.direction = stationsById.get(next.station).wait.facing; say(actor, 'waiting nearby', time); } return;
    case 'waiting': {
      const s = stationsById.get(next.station);
      actor.direction = s.wait.facing;
      // Hold until the last person has walked clear, so nobody walks through them.
      if (!s.occupant && time >= (s.clearAt || 0)) claim(actor, s, time, `${s.id} opened up`);
      return;
    }
    case 'toStation': if (walk(actor, delta)) { actor.state = 'turn'; actor.timer = beats.turn; actor.direction = actor.station.facing; } return;
    case 'turn': if (actor.timer <= 0) {
      const s = actor.station;
      if (s.enter === 'stand') { actor.state = 'using'; actor.timer = next.time; actor.useTime = 0; say(actor, `at ${s.id}`, time); }
      else { actor.state = 'stepIn'; actor.timer = beats.step; }
    } return;
    case 'stepIn': {
      const s = actor.station;
      glide(actor, s.approach, s.anchor, 1 - Math.max(0, actor.timer) / beats.step); actor.walkTime += delta;
      if (s.enter === 'climb') actor.sortY = stairLayers.climberFront;
      if (actor.timer <= 0) {
        if (s.enter === 'climb') { actor.state = 'climbing'; actor.climbAt = 0; actor.climbDir = 1; say(actor, 'climbing to the roof', time); }
        else { actor.state = 'lowering'; actor.timer = beats.lower; actor.direction = s.facing; }
      }
      return;
    }
    case 'lowering': if (actor.timer <= 0) { actor.state = 'using'; actor.timer = next.time; actor.useTime = 0; say(actor, `sitting at ${actor.station.id}`, time); } return;
    case 'using': actor.useTime += delta; if (actor.timer <= 0) {
      if (actor.station.enter === 'stand') finish(actor, time);
      else { actor.state = 'rising'; actor.timer = beats.lower; say(actor, 'getting up', time); }
    } return;
    case 'rising': if (actor.timer <= 0) { actor.state = 'stepOut'; actor.timer = beats.step; } return;
    case 'climbing': {
      actor.climbAt += delta / beats.tread * actor.climbDir; actor.walkTime += delta;
      if (actor.climbDir > 0 && actor.climbAt >= stair.steps - 1) { actor.state = 'upstairs'; actor.timer = next.time; actor.sortY = null; say(actor, 'up on the roof', time); return; }
      if (actor.climbDir < 0 && actor.climbAt <= 0) { actor.climbAt = 0; onStairs(actor, 0); actor.sortY = null; actor.state = 'stepOut'; actor.timer = beats.step; return; }
      onStairs(actor, actor.climbAt);
      return;
    }
    case 'upstairs': if (actor.timer <= 0) { actor.state = 'climbing'; actor.climbDir = -1; actor.climbAt = stair.steps - 1; say(actor, 'coming back down', time); } return;
    case 'stepOut': {
      const s = actor.station;
      glide(actor, s.anchor, s.approach, 1 - Math.max(0, actor.timer) / beats.step); actor.walkTime += delta;
      if (s.enter === 'climb') actor.sortY = stairLayers.climberFront;
      if (actor.timer <= 0) finish(actor, time);
      return;
    }
    case 'toExit': if (walk(actor, delta)) { actor.plan.shift(); actor.state = 'gone'; say(actor, 'left the arcade', time); } return;
  }
}

function finish(actor, time) {
  actor.sortY = null; actor.station.occupant = null; actor.station.clearAt = time + .9; say(actor, `freed ${actor.station.id}`, time);
  actor.station = null; actor.plan.shift(); actor.state = 'idle'; actor.timer = .3;
}

export const hiddenStates = new Set(['outside', 'gone', 'upstairs']);

// The drawn pose for the actor right now. Every station pose comes from the station record.
export function poseOf(actor) {
  const walkFrame = Math.floor(actor.walkTime * 1000 / 110) % 4;
  const s = actor.station;
  switch (actor.state) {
    case 'toWait': case 'toStation': case 'toExit': case 'stepIn': case 'stepOut': case 'climbing':
      return { kind: 'walk', direction: actor.direction, frame: walkFrame };
    case 'lowering': case 'rising':
      return { kind: 'lower', direction: s.pose === 'seatSide' ? s.facing : 'up' };
    case 'using': {
      const frame = Math.floor(actor.useTime * 1000 / (frameMs[s.pose] || 300)) % 4;
      return { kind: s.pose, direction: s.facing, frame, seat: s.seat, surface: s.surface };
    }
    default: return { kind: 'stand', direction: actor.direction };
  }
}
