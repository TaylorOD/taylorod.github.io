import { findSmoothPath } from '../scenes.js';
import { room, stations, obstacles } from './room.js';

// Walking uses the shared game pathfinder on a scene built from the object records.
export const scene = { bounds: room.bounds, obstacles: obstacles(), grid: 4 };
export const speed = 32;

const beats = { step: .35, lower: .22, turn: .12 };

export function createStations() {
  return new Map(stations.map(s => [s.id, { ...s, occupant: null }]));
}

export function createActor(id, look, plan, delay = 0) {
  return { id, look, plan: [...plan], x: room.door.x, y: room.door.y, direction: 'up', state: 'outside', timer: delay, route: [], walkTime: 0, useTime: 0, frame: 0, log: [] };
}

function say(actor, text, time) { actor.log.unshift(`${time.toFixed(1)}s ${text}`); actor.log.length = Math.min(actor.log.length, 6); actor.note = text; }

function face(dx, dy) { return Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up'; }

function routeTo(actor, target) {
  actor.route = findSmoothPath(scene, actor, target);
  if (!actor.route.length && Math.hypot(target.x - actor.x, target.y - actor.y) > 1) actor.route = [{ x: target.x, y: target.y }];
}

function walk(actor, delta) {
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
}

export function update(actor, stationsById, delta, time) {
  actor.timer -= delta;
  const next = actor.plan[0];
  switch (actor.state) {
    case 'outside': if (actor.timer <= 0) { actor.state = 'idle'; say(actor, 'came in the door', time); } return;
    case 'idle': {
      if (actor.timer > 0) return;
      if (!next) { actor.state = 'gone'; say(actor, 'left the arcade', time); return; }
      if (next.do === 'exit') { routeTo(actor, room.door); actor.state = 'toExit'; say(actor, 'heading out', time); return; }
      const s = stationsById.get(next.station);
      if (s.occupant && s.occupant !== actor.id) { routeTo(actor, s.wait); actor.state = 'toWait'; say(actor, `${s.id} is taken, going to wait`, time); return; }
      s.occupant = actor.id; actor.station = s; routeTo(actor, s.approach); actor.state = 'toStation'; say(actor, `reserved ${s.id}`, time); return;
    }
    case 'toWait': if (walk(actor, delta)) { actor.state = 'waiting'; actor.direction = next && stationsById.get(next.station).wait.facing; say(actor, 'waiting nearby', time); } return;
    case 'waiting': {
      const s = stationsById.get(next.station);
      actor.direction = s.wait.facing;
      if (!s.occupant) { s.occupant = actor.id; actor.station = s; routeTo(actor, s.approach); actor.state = 'toStation'; say(actor, `${s.id} opened up`, time); }
      return;
    }
    case 'toStation': if (walk(actor, delta)) { actor.state = 'turn'; actor.timer = beats.turn; actor.direction = actor.station.facing === 'left' ? 'left' : 'up'; } return;
    case 'turn': if (actor.timer <= 0) {
      const s = actor.station;
      if (s.pose === 'pinball') { actor.state = 'using'; actor.direction = 'left'; actor.timer = next.time; say(actor, `playing ${s.id}`, time); }
      else { actor.state = 'stepIn'; actor.timer = beats.step; actor.direction = 'up'; }
    } return;
    case 'stepIn': {
      const s = actor.station;
      glide(actor, s.approach, s.anchor, 1 - Math.max(0, actor.timer) / beats.step); actor.walkTime += delta;
      if (actor.timer <= 0) { actor.state = 'lowering'; actor.timer = beats.lower; actor.direction = s.facing; }
      return;
    }
    case 'lowering': if (actor.timer <= 0) { actor.state = 'using'; actor.timer = next.time; say(actor, `sitting at ${actor.station.id}`, time); } return;
    case 'using': actor.useTime += delta; if (actor.timer <= 0) {
      if (actor.station.pose === 'pinball') { finish(actor, time); }
      else { actor.state = 'rising'; actor.timer = beats.lower; say(actor, 'getting up', time); }
    } return;
    case 'rising': if (actor.timer <= 0) { actor.state = 'stepOut'; actor.timer = beats.step; actor.direction = 'down'; } return;
    case 'stepOut': {
      const s = actor.station;
      glide(actor, s.anchor, s.approach, 1 - Math.max(0, actor.timer) / beats.step); actor.walkTime += delta;
      if (actor.timer <= 0) finish(actor, time);
      return;
    }
    case 'toExit': if (walk(actor, delta)) { actor.plan.shift(); actor.state = 'gone'; say(actor, 'left the arcade', time); } return;
  }
}

function finish(actor, time) {
  actor.station.occupant = null; say(actor, `freed ${actor.station.id}`, time);
  actor.station = null; actor.plan.shift(); actor.state = 'idle'; actor.timer = .3;
}

// The drawn pose for the actor right now. Every station pose comes from the station record.
export function poseOf(actor) {
  const walkFrame = Math.floor(actor.walkTime * 1000 / 110) % 4;
  const s = actor.station;
  switch (actor.state) {
    case 'toWait': case 'toStation': case 'toExit': case 'stepIn': case 'stepOut':
      return { kind: 'walk', direction: actor.direction, frame: walkFrame };
    case 'lowering': case 'rising':
      return { kind: 'lower', direction: s.pose === 'seatSide' ? s.facing : 'up' };
    case 'using': {
      const frame = Math.floor(actor.useTime * 1000 / (s.pose === 'seatSide' ? 700 : 240)) % 2;
      return { kind: s.pose, direction: s.facing, frame, seat: s.seat, surface: s.surface, reach: s.reach };
    }
    default: return { kind: 'stand', direction: actor.direction };
  }
}
