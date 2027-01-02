import { findSmoothPath, isWalkable } from '../scenes.js';
import { room, stations, obstacles, tread, stair, stairLayers } from './room.js';

// Walking uses the shared game pathfinder on a scene built from the object records.
export const scene = { bounds: room.bounds, obstacles: obstacles(), grid: 4 };
// The room people are walking in right now. The arcade by default, other rooms switch it before they step.
let here = { scene, door: room.door };
export function useRoom(next) { here = next; }
export const speed = 32;

const beats = { step: .35, lower: .22, turn: .12, tread: .26 };
const frameMs = { seatBack: 240, seatSide: 700, pinballBack: 200, counterBack: 320, counterFront: 1300, reachUp: 600, kneel: 260 };

export function createStations(list = stations) {
  return new Map(list.map(s => [s.id, { ...s, occupant: null }]));
}

// Staff start inside and repeat their plan. Visitors come in the door and leave.
export function createActor(id, look, plan, delay = 0, { start, loop = false } = {}) {
  const at = start || here.door;
  return { id, look, plan: [...plan], original: plan, loop, x: at.x, y: at.y, direction: 'up', state: start ? 'idle' : 'outside', timer: delay, route: [], walkTime: 0, useTime: 0, log: [] };
}

function say(actor, text, time) { actor.log.unshift(`${time.toFixed(1)}s ${text}`); actor.log.length = Math.min(actor.log.length, 6); }

function face(dx, dy) { return Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up'; }

// People standing still count as small obstacles when someone else plans a route,
// so a walker goes round a person who is waiting or playing instead of through them.
let crowd = [];
export function setCrowd(list) { crowd = list; }
const settled = new Set(['waiting', 'using', 'turn', 'lowering', 'rising', 'idle']);
const walking = new Set(['toWait', 'toStation', 'toExit', 'walk']);
const isSettled = o => settled.has(o.state) || o.yielding > 0;
// A person only blocks their own footprint. Once the walking radius is added it keeps feet 13 apart
// side to side and 6 apart front to back, which is enough to pass just in front of or behind someone.
const footprint = o => [o.x - 6, o.y + 1, 12, -2];
const inside = (o, p) => Math.abs(o.x - p.x) < 13 && Math.abs(o.y - p.y) < 6;
function routeTo(actor, target) {
  actor.goal = target; actor.replan = .5;
  const people = crowd.filter(o => o !== actor && isSettled(o) && !hiddenStates.has(o.state) && !inside(o, target) && !inside(o, actor))
    .map(footprint);
  actor.route = people.length ? findSmoothPath({ ...here.scene, obstacles: [...here.scene.obstacles, ...people] }, actor, target) : [];
  // Boxed in by people for a moment, take the plain route and let the yielding sort it out.
  if (!actor.route.length) actor.route = findSmoothPath(here.scene, actor, target);
  // The grid search ends on the nearest cell, so finish on the exact spot.
  const end = actor.route.at(-1) || actor;
  if (Math.hypot(target.x - end.x, target.y - end.y) > .01) actor.route.push({ x: target.x, y: target.y });
}

// Two walkers heading into each other: one stops for a moment and counts as standing still,
// so the other re-plans round them. The player always has the right of way.
function yieldTo(actor) {
  const next = actor.route[0];
  if (!next) return null;
  const dx = next.x - actor.x, dy = next.y - actor.y, d = Math.hypot(dx, dy) || 1;
  return crowd.find(o => o !== actor && walking.has(o.state) && !(o.yielding > 0) && (o.moving || o.state === 'walk')
    && Math.hypot(o.x - actor.x, o.y - actor.y) < 30 && ((o.x - actor.x) * dx + (o.y - actor.y) * dy) / d > 4
    && (o.id === 'you' || o.id === 'player' || o.id < actor.id));
}

// Feet closer than this read as one person walking through another.
const touching = (a, x, y) => Math.abs(a.x - x) < 12 && Math.abs(a.y - y) < 5;
const ranks = id => id === 'you' || id === 'player' ? '' : id;
// Someone a step would walk into. Moving apart from a person you already touch is allowed.
function clash(actor, x, y) {
  return crowd.find(o => o !== actor && !hiddenStates.has(o.state) && o.state !== 'climbing' && touching(o, x, y)
    && (!touching(o, actor.x, actor.y) || Math.hypot(o.x - x, o.y - y) < Math.hypot(o.x - actor.x, o.y - actor.y)));
}

// Boxed in face to face, the one with less right of way steps to the side and lets the other by.
function stepAside(actor, other) {
  const spots = [[0, -10], [0, 10], [-16, 0], [16, 0], [-14, -9], [14, -9], [-14, 9], [14, 9]]
    .map(([dx, dy]) => ({ x: actor.x + dx, y: actor.y + dy }))
    .filter(p => isWalkable(here.scene, p.x, p.y) && !crowd.some(o => o !== actor && touching(o, p.x, p.y)))
    // the way there has to be clear too, not past someone else
    .filter(p => [.15, .5, 1].every(k => !clash(actor, actor.x + (p.x - actor.x) * k, actor.y + (p.y - actor.y) * k)))
    .sort((a, b) => Math.hypot(b.x - other.x, b.y - other.y) - Math.hypot(a.x - other.x, a.y - other.y));
  if (!spots.length) return false;
  actor.route = [spots[0]]; actor.aside = true; actor.blocked = 0;
  return true;
}

function walk(actor, delta) {
  const was = { x: actor.x, y: actor.y };
  const moved = walkStep(actor, delta);
  actor.moving = actor.x !== was.x || actor.y !== was.y;
  return moved;
}

function walkStep(actor, delta) {
  if (actor.yielding > 0) {
    actor.yielding -= delta;
    if (actor.yielding <= 0 && actor.goal) routeTo(actor, actor.goal);
    return false;
  }
  if (!actor.aside) {
    const other = yieldTo(actor);
    if (other) { actor.yielding = .6; other.replan = 0; return false; }
    // Re-plan twice a second so a walker reacts to people who stopped after the route was made.
    actor.replan -= delta;
    if (actor.replan <= 0 && actor.goal && actor.route.length) routeTo(actor, actor.goal);
  }
  let budget = speed * delta;
  while (budget > 0 && actor.route.length) {
    const t = actor.route[0], dx = t.x - actor.x, dy = t.y - actor.y, d = Math.hypot(dx, dy);
    if (d > .01) actor.direction = face(dx, dy);
    const k = Math.min(1, budget / Math.max(d, .0001)), nx = actor.x + dx * k, ny = actor.y + dy * k;
    // Never step into someone. Wait, try another way, and if two people are stuck face to face,
    // the one with less right of way steps aside.
    const other = clash(actor, nx, ny);
    if (other) {
      actor.blocked = (actor.blocked || 0) + delta;
      if (actor.blocked > .4 && !actor.aside) { actor.blocked = .1; if (actor.goal) routeTo(actor, actor.goal); }
      if ((actor.stuck = (actor.stuck || 0) + delta) > 1.2 && (ranks(actor.id) > ranks(other.id || '') || !walking.has(other.state))) { actor.stuck = 0; stepAside(actor, other); }
      return false;
    }
    actor.blocked = 0; actor.stuck = 0;
    if (d <= budget) { actor.x = t.x; actor.y = t.y; actor.route.shift(); budget -= d; }
    else { actor.x = nx; actor.y = ny; budget = 0; }
  }
  actor.walkTime += delta;
  if (actor.aside && !actor.route.length) { actor.aside = false; actor.yielding = .8; return false; }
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
      if (next.do === 'exit') { routeTo(actor, here.door); actor.state = 'toExit'; say(actor, 'heading out', time); return; }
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
    case 'toStation':
      // Someone is standing right on the spot. Give the turn back and do the next thing instead.
      if (crowd.some(o => o !== actor && settled.has(o.state) && !hiddenStates.has(o.state) && touching(o, actor.station.approach.x, actor.station.approach.y))
        && Math.hypot(actor.x - actor.station.approach.x, actor.y - actor.station.approach.y) < 48) {
        actor.station.occupant = null; actor.station = null; actor.state = 'idle'; actor.timer = 1.5; actor.route = [];
        skip(actor);
        return;
      }
      // No closer for a few seconds, the way is blocked. A regular gives up on it and does the next thing.
      { const d = Math.hypot(actor.x - actor.station.approach.x, actor.y - actor.station.approach.y);
        if (d < (actor.best ?? Infinity) - 2) { actor.best = d; actor.noProgress = 0; } else actor.noProgress = (actor.noProgress || 0) + delta;
        if (actor.noProgress > 4 && actor.id !== 'player') {
          actor.station.occupant = null; actor.station = null; actor.state = 'idle'; actor.timer = .6; actor.route = []; actor.best = null; actor.noProgress = 0;
          skip(actor); return;
        } }
      if (walk(actor, delta)) {
        actor.best = null; actor.noProgress = 0; actor.state = 'turn'; actor.timer = beats.turn; actor.direction = actor.station.facing; } return;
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
    case 'rising': if (actor.timer <= 0) {
      // Stay seated until nobody is standing where the step out lands.
      const s = actor.station;
      if (s.enter !== 'climb' && crowd.some(o => o !== actor && !hiddenStates.has(o.state) && touching(o, s.approach.x, s.approach.y))) { actor.timer = .2; return; }
      actor.state = 'stepOut'; actor.timer = beats.step;
    } return;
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

// Skip a station that cannot be reached right now. Regulars start their loop over without it.
function skip(actor) {
  if (actor.id === 'player') return;
  const skipped = actor.plan.shift();
  if (!actor.plan.length && actor.loop) actor.plan = actor.original.filter(p => p !== skipped);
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
      return { kind: 'lower', direction: ['seatSide', 'kneel', 'stepDown'].includes(s.pose) ? s.facing : 'up' };
    case 'using': {
      const frame = Math.floor(actor.useTime * 1000 / (frameMs[s.pose] || 300)) % 4;
      return { kind: s.pose, direction: s.facing, frame, seat: s.seat, surface: s.surface };
    }
    default: return { kind: 'stand', direction: actor.direction };
  }
}
