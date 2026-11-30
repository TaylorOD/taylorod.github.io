import { room, roomLayers, paintRoom, stair } from './proof/room.js';
import { looks, drawPose } from './proof/people.js';
import { createStations, createActor, update, poseOf, hiddenStates, setCrowd } from './proof/sim.js';

// The game's arcade is the proof room drawn at two world pixels per native pixel.
// The room, the regulars and the player all share one set of stations, so a seat that
// someone is using is taken for everyone, and nobody is hidden to make room.
export const arcadeScale = 2;
const native = point => ({ x: point.x / arcadeScale, y: point.y / arcadeScale });

// Regulars who hang out all day. Each one loops through a few stations and waits a turn
// when someone else is on one. Sam works the bar from inside the lower part of the L.
const cast = [
  ['sam', [{ station: 'bar-taps', time: 6 }, { station: 'bar-register', time: 4 }], { x: 120, y: 226 }, 0],
  ['rae', [{ station: 'pinball-1', time: 9 }, { station: 'stool-moonbean', time: 12 }, { station: 'bar-front', time: 7 }, { station: 'pinball-0', time: 8 }], { x: 230, y: 214 }, .6],
  ['jo', [{ station: 'stool-snowcrust', time: 14 }, { station: 'pinball-2', time: 9 }, { station: 'stool-sweat', time: 12 }], { x: 150, y: 150 }, 1.8],
  ['ash', [{ station: 'stool-fight', time: 11 }, { station: 'pinball-0', time: 10 }, { station: 'stool-reachoutt', time: 13 }], { x: 300, y: 214 }, 3],
];

export class ArcadeLife {
  constructor() { this.reset(); }

  reset() {
    this.stations = createStations();
    this.clock = 0;
    this.player = null;
    this.regulars = cast.map(([id, plan, start, delay]) => createActor(id, looks[id], plan, delay, { start, loop: true }));
  }

  get people() { return this.player ? [...this.regulars, this.player] : this.regulars; }

  // The player takes over a station. The action fires once they are actually in place:
  // seated on the stool, standing at the bar, or at the top of the stairs.
  use(position, point, onArrive) {
    const station = this.stations.get(point.station);
    const at = native(position);
    // A regular in the seat finishes up and steps aside. The player waits for them.
    this.player = { ...createActor('player', looks.taylor, [{ station: station.id, time: Infinity }], 0, { start: at }), direction: 'up', onArrive, arrived: false, point };
    return this.player;
  }

  // The dialog closed, so the player gets up and walks out of the station.
  release() {
    const p = this.player;
    if (!p) return;
    if (p.state === 'using' || p.state === 'upstairs') p.timer = 0;
    else if (['toWait', 'waiting', 'idle', 'toStation'].includes(p.state)) this.cancel();
  }

  // Walking away while still waiting gives the turn back.
  cancel() {
    const p = this.player;
    if (!p) return;
    if (p.station?.occupant === 'player') { p.station.occupant = null; p.station.clearAt = this.clock; }
    this.player = null;
  }

  // True while the player is in a scripted move, so keys and clicks wait for it to finish.
  get busy() { return !!this.player && !['toWait', 'waiting'].includes(this.player.state); }

  // Regulars only move when motion is allowed. The player's own sequence always runs,
  // since the project opens at the end of it.
  step(delta, regulars = true, free = null) {
    this.clock += delta;
    // The player walking around freely still counts, so regulars go round them when they stand still.
    this.you = free && !this.player ? { id: 'you', x: free.x / arcadeScale, y: free.y / arcadeScale, state: free.walking ? 'walk' : 'idle' } : null;
    setCrowd(this.you ? [...this.people, this.you] : this.people);
    const p = this.player;
    if (p) {
      // While the player waits, whoever has the seat wraps up soon instead of finishing a long turn.
      const wanted = p.plan[0] && this.stations.get(p.plan[0].station);
      const sitter = wanted && ['toWait', 'waiting'].includes(p.state) && this.regulars.find(r => r.station === wanted && r.state === 'using');
      if (sitter) sitter.timer = Math.min(sitter.timer, .4);
      update(p, this.stations, delta, this.clock);
      const ready = p.state === 'using' || p.state === 'upstairs';
      if (ready && !p.arrived) { p.arrived = true; p.onArrive?.(); }
      if (p.state === 'idle' && !p.plan.length) { this.player = null; this.finished = p; }
    }
    if (regulars) for (const a of this.regulars) update(a, this.stations, delta, this.clock);
  }

  // Coming down from the roof starts on the top tread.
  arriveFromRoof() {
    const s = this.stations.get('stairs-up');
    s.occupant = 'player';
    this.player = { ...createActor('player', looks.taylor, [{ station: s.id, time: 0 }], 0, { start: s.approach }),
      station: s, state: 'climbing', climbDir: -1, climbAt: stair.steps - 1, arrived: true, direction: 'left' };
  }

  // Regulars who are standing, waiting or playing block the player's route the same way the
  // sim blocks theirs. People right next to the start or the end are left out so nobody gets boxed in.
  obstaclesFor(from, to) {
    const settled = new Set(['waiting', 'using', 'turn', 'lowering', 'rising', 'idle']);
    return this.regulars.filter(r => settled.has(r.state) && !hiddenStates.has(r.state)
      && Math.hypot(r.x - from.x / arcadeScale, r.y - from.y / arcadeScale) > 18 && Math.hypot(r.x - to.x / arcadeScale, r.y - to.y / arcadeScale) > 18)
      .map(r => [r.x - 6, r.y + 1, 12, -2].map(v => v * arcadeScale));
  }

  worldPosition() { return this.player ? { x: this.player.x * arcadeScale, y: this.player.y * arcadeScale } : null; }
}

let backdrop = null;
function roomBackdrop() {
  if (!backdrop) {
    backdrop = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(room.width, room.height) : Object.assign(document.createElement('canvas'), { width: room.width, height: room.height });
    paintRoom(backdrop.getContext('2d'));
  }
  return backdrop;
}

// Draws the room with every person merged into its layers by their feet.
// `extra` holds anything else in world coordinates, like the companion and hidden friends.
export function drawArcade(ctx, life, player, time, still, extra = []) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.scale(arcadeScale, arcadeScale);
  ctx.drawImage(roomBackdrop(), 0, 0);
  const frame = still ? 0 : Math.floor(time / 240);
  const layers = roomLayers(frame);
  const add = (a, pose, look) => {
    const surface = a.state === 'using' && a.station?.handsSort;
    layers.push({ y: a.sortY ?? a.y, actor: true, draw: c => drawPose(c, look, pose, a.x, a.y, surface ? 'body' : null) });
    if (surface) layers.push({ y: surface, actor: true, draw: c => drawPose(c, look, pose, a.x, a.y, 'hands') });
  };
  for (const a of life.people) {
    if (hiddenStates.has(a.state)) continue;
    const pose = poseOf(a);
    if (still && pose.kind === 'walk') pose.frame = 0;
    if (a === life.player && player.carry && (pose.kind === 'walk' || pose.kind === 'stand')) pose.carry = true;
    add(a, pose, a.look);
  }
  if (!life.player) {
    const at = native(player);
    add({ ...at, state: 'free' }, { kind: player.walking && !still ? 'walk' : 'stand', direction: player.direction, frame: Math.floor(time / 110) % 4, carry: player.carry }, looks.taylor);
  }
  for (const item of extra) layers.push({ y: item.y / arcadeScale, actor: true, draw: c => { c.save(); c.scale(1 / arcadeScale, 1 / arcadeScale); item.draw(c); c.restore(); } });
  layers.sort((a, b) => a.y - b.y || (a.actor ? 1 : 0) - (b.actor ? 1 : 0));
  for (const layer of layers) layer.draw(ctx);
  ctx.restore();
}
