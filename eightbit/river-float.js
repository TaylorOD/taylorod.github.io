import { riverCenter, riverTop, riverBottom, lowPathTop } from './proof/river-shape.js';
import { wave, waveMoment, tubers, tubeTrips, fishers, fisherMoment, raftPosition, drawTuber, winterLook } from './river-life.js';
import { looks } from './proof/people.js';
import { tubeRack, rackTubes } from './proof/float-art.js';

// Floating the river. Taylor takes a tube from the rack at the east end of the lower path, sets
// it on the water and drifts west with the current: past Brennan's Wave, under the bridge and
// along the river walk to the take-out by the carousel. Up and down steer across the river,
// left paddles on, right trails a hand to slow down, and hopping out early lands on the path.
// The float keeps clear of everyone else out there the same way the other tubers do. It goes
// round the far side of the wave while someone is on it and over the lip when it's free, wide
// of Dale's line while he's fishing, on the far side of the raft, and a tube apart from the
// other tubes.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * clamp(k, 0, 1);

export const floatTrip = {
  putIn: 1440, takeOut: 440,        // where the tube goes on the water, and where the float ends
  lane: 6, far: -15, near: 8,       // lanes run across the river from its middle, in pixels
  speed: 28, paddle: 14, drag: 12,  // pixels a second: the current, paddling on, trailing a hand
  steer: 24, settle: 30, yield: 40, // how fast the tube crosses the river: steered, eased over, making room
  gap: 44, clear: 13,               // a tube's length and a tube's width, kept from other tubes
};
const T = floatTrip;
// the rack stands on the grass beside the lower path, and the float starts from the path by it
export const tubeRackSpot = { x: 1440, y: 852 };
export const floatStart = { x: 1440, y: 800 };
export const floatTube = rackTubes.at(-1);

// Three stretches have room for one tube at a time along the far side: round Brennan's Wave while
// someone is riding it or paddling out, past Dale's line while he's fishing, and wherever the
// raft is, which takes the near side of the river and floats about as fast as a tube does.
const waveNarrows = { id: 'wave', at: wave.crest + 14, half: 60, ease: 100, lane: -20 };
const lineNarrows = { id: 'line', at: 630, half: 45, ease: 60, lane: -10 };
const raftNarrows = time => ({ id: 'raft', at: raftPosition(time).x, half: 56, ease: 50, lane: -11 });
const taken = m => !!m.rider || m.paddlers.length > 0;
const dale = fishers.find(f => f.id === 'dale');
const fishing = time => { const m = fisherMoment(dale, time); return !!m && m.mode !== 'walk'; };
// Who else is on the river right now. It looks a few seconds ahead for the wave and the line,
// so the tube is already over when a surfer paddles out or Dale starts to cast. With reduced
// motion the river holds still: one surfer always on the wave and nobody else afloat.
export function riverNow(time, reduced = false) {
  if (reduced) return { tubes: [], narrows: [waveNarrows, ...(fishing(21000) ? [lineNarrows] : [])] };
  // the other tubes shift over as the wave is taken or comes free, so each counts as taking up
  // both where it is and where it will be in half a second
  const soon = time + 4000, next = tubers(time + 500), laneOf = t => t.y - riverCenter(t.x);
  return {
    tubes: tubers(time).map(t => { const later = next.find(o => o.trip === t.trip && o.i === t.i); return { x: t.x, lane: Math.max(laneOf(t), later ? laneOf(later) : -Infinity) }; }),
    narrows: [...(taken(waveMoment(time)) || taken(waveMoment(soon)) ? [waveNarrows] : []), ...(fishing(time) || fishing(soon) ? [lineNarrows] : []), raftNarrows(time)],
  };
}
// how far toward the near bank the tube may sit at x
export function nearLane(x, narrows) {
  return narrows.reduce((lane, n) => Math.min(lane, lerp(T.near, n.lane, 1 - (Math.abs(x - n.at) - n.half) / n.ease)), T.near);
}

// The tube goes on the water in the usual lane, or beyond the raft when that's going by.
export function putIn(time = 0, reduced = false) {
  const lane = Math.min(T.lane, nearLane(T.putIn, riverNow(time, reduced).narrows));
  return { x: T.putIn, lane, y: Math.round(riverCenter(T.putIn) + lane), aim: null, lift: 0 };
}
// One step of the float. input.steer is -1 toward the far bank, 1 toward the near one, and
// input.paddle is 1 to paddle on downstream, -1 to trail a hand.
export function floatStep(f, input, dt, time, reduced = false) {
  const { tubes, narrows } = riverNow(time, reduced), pace = tubeTrips.speed * 1000;
  let speed = T.speed + (input.paddle > 0 ? T.paddle : input.paddle < 0 ? -T.drag : 0), hold = null, hurry = false;
  // Coming up on a narrow stretch, sort out who goes first: keep pace behind a tube that's just
  // ahead, hang back to let a tube that's alongside go by, and paddle on past one just behind.
  for (const n of narrows) {
    const gate = n.at + n.half + n.ease;
    if (f.x < n.at - n.half - n.ease - 30 || f.x > gate + 100) continue;
    for (const o of tubes) {
      const d = o.x - f.x;
      if (d <= -T.gap - 8 || d >= T.gap + 8) continue;
      if (d <= -T.gap) speed = Math.min(speed, pace);
      else if (d < 22) hold = Math.min(hold ?? Infinity, f.x > gate ? Math.min(6, (f.x - gate) * 2) : 0);
      else hurry = true;
    }
  }
  if (hold !== null) speed = Math.min(speed, hold); else if (hurry) speed = Math.max(speed, 44);
  let x = f.x - speed * dt, lane = f.lane;
  if (input.steer) { lane += input.steer * T.steer * dt; f.aim = null; }
  else if (f.aim !== null) {
    const d = f.aim - lane; lane += Math.sign(d) * Math.min(Math.abs(d), T.steer * dt);
    if (Math.abs(f.aim - lane) < .01) f.aim = null;
  }
  // through a narrow stretch the tube eases over to the far side, never jumps
  const limit = nearLane(x, narrows), ceiling = f.lane > limit ? Math.max(limit, f.lane - T.settle * dt) : limit;
  lane = clamp(lane, Math.min(T.far, ceiling), ceiling);
  // Other tubes. Coming up behind one in the same lane, this tube stays a length back. One that's
  // alongside, or catching up from behind, gets a tube's width of room on its near side, and where
  // there's no room to give, it nudges this tube along ahead of it.
  for (let pass = 0; pass < 3; pass++) for (const o of tubes) {
    const need = Math.round(riverCenter(o.x) + o.lane) + T.clear - riverCenter(x);
    if (Math.abs(o.x - x) >= T.gap || lane >= need) continue;
    const beside = Math.abs(o.x - f.x) < T.gap - 1;
    if (!beside && o.x < f.x) x = o.x + T.gap;
    else if (beside || need <= ceiling) lane = Math.max(lane, Math.min(need, f.lane + T.yield * dt));
    else x = o.x - T.gap;
  }
  f.x = x; f.lane = lane; f.y = Math.round(riverCenter(x) + lane);
  // over the lip of the wave when nobody's on it
  const free = !narrows.includes(waveNarrows), onWave = lane > -wave.above && lane < wave.below;
  f.lift = free && onWave ? Math.round(5 * clamp(1 - Math.abs(x - wave.crest) / 14, 0, 1)) : 0;
  return f;
}
export const floatDone = f => f.x <= T.takeOut;
// A tap on the tube or on the near bank hops out, and a tap on the water steers over to it.
export function floatTap(f, point, onTube = false) {
  if (onTube || point.y >= riverBottom(point.x)) return 'hop-out';
  if (point.y > riverTop(point.x)) f.aim = clamp(point.y - riverCenter(point.x), T.far, T.near);
  return null;
}
// Hopping out lands on the lower path straight across from the tube, anywhere but under the bridge.
export const underBridge = x => x > 796 && x < 1000;
export const bankSpot = x => ({ x: Math.round(x), y: lowPathTop(Math.round(x)) + 12 });

// what the game says as the float goes: putting in, hopping out, trying to under the bridge, and the end
export const floatWords = {
  in: 'you’re on the river. hop out whenever you like.',
  out: 'back on dry land.',
  bridge: 'hang on till you’re out from under the bridge.',
  end: 'end of the float. the carousel is right behind you.',
};

// Taylor on the river: out of the hoodie and into swim trunks, the hoodie's own blue.
export const floatLook = { ...looks.taylor, swim: 'trunks', suit: '#669ec9' };
// ---------- drawing ----------
// Taylor in the tube goes in with everything else on the water, so the raft, the other tubers
// and the bridge sort with that tube the same as with each other. The float runs all year, and
// when it's cold out, which is winter, Taylor floats in a beanie like everyone else in a tube.
export function floatAfloat(ctx, f, time, reduced = false, cold = false) {
  if (!f) return [];
  const y = f.y - f.lift + (reduced ? 0 : Math.round(Math.sin(time / 650 + 2)));
  return [{ y: f.y, draw: () => drawTuber(ctx, Math.round(f.x), y, cold ? winterLook(floatLook) : floatLook, floatTube, reduced ? 0 : time) }];
}
export const tubeRackActor = (ctx, f) => ({ y: tubeRackSpot.y, draw: () => tubeRack(ctx, tubeRackSpot.x, tubeRackSpot.y, rackTubes.length - (f ? 1 : 0)) });
