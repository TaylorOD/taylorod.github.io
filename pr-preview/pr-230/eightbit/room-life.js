import { looks, drawPose } from './proof/people.js';
import { createStations, createActor, update, poseOf, hiddenStates, setCrowd, useRoom } from './proof/sim.js';

// A room drawn on the native grid at two world pixels per native pixel. The room, its
// regulars and the player all share one set of stations, so a seat that someone is using
// is taken for everyone, and nobody is hidden to make room.
export const roomScale = 2;
const native = point => ({ x: point.x / roomScale, y: point.y / roomScale });
const settled = new Set(['waiting', 'using', 'turn', 'lowering', 'rising', 'idle']);

export class RoomLife {
  // room: { width, height, door, scene, stations, paint(ctx), layers(frame, time, life), cast }
  constructor(room) { this.room = room; this.reset(); }

  reset() {
    this.stations = createStations(this.room.stations);
    this.clock = 0;
    this.player = null;
    useRoom(this.room);
    this.regulars = (this.room.cast || []).map(([id, plan, start, delay]) => createActor(id, looks[id], plan, delay, { start, loop: true }));
  }

  get people() { return this.player ? [...this.regulars, this.player] : this.regulars; }

  // The player takes over a station. The action fires once they are actually in place.
  use(position, point, onArrive) {
    const station = this.stations.get(point.station);
    useRoom(this.room);
    this.player = { ...createActor('player', looks.taylor, [{ station: station.id, time: Infinity }], 0, { start: native(position) }), direction: 'up', onArrive, arrived: false, point };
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
  // since the action fires at the end of it.
  step(delta, regulars = true, free = null) {
    this.clock += delta;
    useRoom(this.room);
    // The player walking around freely still counts, so regulars go round them when they stand still.
    this.you = free && !this.player ? { id: 'you', x: free.x / roomScale, y: free.y / roomScale, state: free.walking ? 'walk' : 'idle' } : null;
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

  // Regulars who are standing, waiting or playing block the player's route the same way the
  // sim blocks theirs. People right next to the start or the end are left out so nobody gets boxed in.
  obstaclesFor(from, to) {
    return this.regulars.filter(r => settled.has(r.state) && !hiddenStates.has(r.state)
      && Math.hypot(r.x - from.x / roomScale, r.y - from.y / roomScale) > 18 && Math.hypot(r.x - to.x / roomScale, r.y - to.y / roomScale) > 18)
      .map(r => [r.x - 6, r.y + 1, 12, -2].map(v => v * roomScale));
  }

  worldPosition() { return this.player ? { x: this.player.x * roomScale, y: this.player.y * roomScale } : null; }

  backdrop() {
    if (!this.painted) {
      const { width, height } = this.room;
      this.painted = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), { width, height });
      this.room.paint(this.painted.getContext('2d'));
    }
    return this.painted;
  }

  // Draws the room with every person merged into its layers by their feet.
  // `extra` holds anything else in world coordinates, like the companion and hidden friends.
  draw(ctx, player, time, still, extra = []) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.scale(roomScale, roomScale);
    // Rooms that show the outdoors leave it clear in the backdrop: the town clock paints the sky
    // there, and the weather goes on with it. this.weather is { sky, time, night } from the town.
    this.room.sky?.(ctx, this.light, this.weather);
    ctx.drawImage(this.backdrop(), 0, 0);
    const frame = still ? 0 : Math.floor(time / 240);
    const layers = this.room.layers(frame, still ? 0 : time, this);
    const add = (a, pose, look) => {
      const surface = a.state === 'using' && a.station?.handsSort;
      layers.push({ y: a.sortY ?? a.y, actor: true, draw: c => drawPose(c, look, pose, a.x, a.y, surface ? 'body' : null) });
      if (surface) layers.push({ y: surface, actor: true, draw: c => drawPose(c, look, pose, a.x, a.y, 'hands') });
    };
    for (const a of this.people) {
      if (hiddenStates.has(a.state)) continue;
      const pose = poseOf(a);
      if (still && pose.kind === 'walk') pose.frame = 0;
      if (a === this.player && player.carry && (pose.kind === 'walk' || pose.kind === 'stand')) pose.carry = true;
      add(a, pose, a.look);
    }
    if (!this.player) {
      const at = native(player);
      add({ ...at, state: 'free' }, { kind: player.walking && !still ? 'walk' : 'stand', direction: player.direction, frame: Math.floor(time / 110) % 4, carry: player.carry }, looks.taylor);
    }
    // out in the open Taylor wears what the weather calls for, the same as down in the street
    const worn = this.weather && !this.postcard && this.room.wear?.(this.weather, player, this.player && poseOf(this.player), this.player ? this.player : native(player));
    if (worn) layers.push({ y: worn.y + .001, actor: true, draw: worn.draw });
    for (const item of extra) layers.push({ y: item.y / roomScale, actor: true, draw: c => { c.save(); c.scale(1 / roomScale, 1 / roomScale); item.draw(c); c.restore(); } });
    layers.sort((a, b) => a.y - b.y || (a.actor ? 1 : 0) - (b.actor ? 1 : 0));
    for (const layer of layers) layer.draw(ctx);
    // whatever is falling or blowing goes over everyone
    if (this.weather && !this.postcard) this.room.over?.(ctx, this.weather, this.light);
    ctx.restore();
  }
}
