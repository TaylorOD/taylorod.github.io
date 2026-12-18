import { house, houseStations, houseObstacles, paintHouse, houseOutside, houseLayers, scoutAt } from './proof/house.js';
import { RoomLife } from './room-life.js';
import { viewSky, viewOver } from './weather-view.js';
import { leahLayers, leahAtHome, leahSpots } from './leah-home.js';

// The woods and the view out of the windows, painted once.
let outside = null;
function outdoors() {
  if (!outside) {
    outside = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(house.width, house.height) : Object.assign(document.createElement('canvas'), { width: house.width, height: house.height });
    houseOutside(outside.getContext('2d'));
  }
  return outside;
}

export const houseRoom = {
  width: house.width, height: house.height, door: house.door, stations: houseStations, cast: [],
  scene: { bounds: house.bounds, obstacles: houseObstacles(), grid: 4 },
  // The house is painted with its windows and the woods round it left clear. The outdoors goes on
  // behind it every frame, with the weather over it: the cabin's evening clouds over in rain and
  // snow, what's falling falls past the glass, and fog shuts the valley out of the big window.
  paint: ctx => paintHouse(ctx, { outside: false }),
  sky: (ctx, light, weather) => {
    ctx.drawImage(outdoors(), 0, 0);
    if (!weather) return;
    viewSky(ctx, weather.sky, weather.time, house.width, 100);
    viewOver(ctx, weather.sky, weather.time, house.width, house.height, { fogTop: 26, far: .62, near: .34 });
  },
  // the house itself and Scout, and Leah whenever her week has her home
  layers: (frame, time, life) => [...houseLayers(frame, time, life), ...leahLayers(life, time, !time)],
};

// Spots Scout uses in the house, in native pixels. She walks between them along clear lines
// round the furniture: in from the door past the rug, up to her bed, or up onto the green chair.
export const spots = {
  door: { x: 192, y: 236 }, hall: { x: 176, y: 200 }, mid: { x: 152, y: 170 },
  bed: { x: 140, y: 155 }, chairFront: { x: 104, y: 168 }, seat: { x: 102, y: 150 },
  ballRest: { x: 158, y: 166 },
};
// Where the ball rolls to while she plays, out on the open floor between the rug and the fireplace.
export const playSpots = [{ x: 206, y: 184 }, { x: 262, y: 172 }, { x: 240, y: 204 }, { x: 196, y: 170 }, { x: 270, y: 196 }];
// While Leah's home the ball only goes where it can't roll into her by the fire.
export const playSpotsFor = lifeTime => leahAtHome(lifeTime) ? playSpots.filter(p => leahSpots.every(l => Math.hypot(p.x - l.x, p.y - l.y) > 30)) : playSpots;
const trot = 44, chase = 62;

// What Scout means to be doing at a moment of the town clock. She's home exactly when the town
// says so. Each visit home she naps on her bed, naps on the big green chair, or plays with her
// ball first and then naps on the bed. A few seconds before she heads out she walks to the door.
export function scoutPlan(lifeTime, speed = 1.55) {
  const secs = Math.max(0, lifeTime) * speed / 1000, home = scoutAt(lifeTime, speed).home;
  if (!home) return { activity: 'away' };
  const homeT = (secs - 66 + 90) % 90, visit = Math.floor((secs + 24) / 90), kind = visit % 3;
  if (homeT >= 28.4) return { activity: 'leave', homeT, kind };
  if (kind === 2 && homeT >= 1.5 && homeT < 16) return { activity: 'play', homeT, kind };
  // the green chair is Leah's while she's home, so then Scout naps on her bed
  return { activity: kind === 1 && !leahAtHome(lifeTime) ? 'napChair' : 'napBed', homeT, kind };
}

// Leah and Scout live here, and both keep the same day as the town. The world hands over its
// clock each step so Scout is home exactly when the town says so, and Leah is in exactly when
// her week has her in through the cabin door.
export class HouseLife extends RoomLife {
  constructor() {
    super(houseRoom);
    this.lifeTime = 0;
    this.scout = { x: spots.bed.x, y: spots.bed.y, f: 1, route: [], mode: 'nap', where: 'bed', hidden: false, frameTime: 0 };
    this.ball = { x: spots.ballRest.x, y: spots.ballRest.y, held: false, roll: null };
    this.play = null;
  }

  step(delta, regulars = true, free = null) {
    super.step(delta, regulars, free);
    if (this.player) this.called = false;
    this.stepScout(regulars ? delta : 0);
  }

  // She comes over as soon as someone heads for her bed, so she's there when they kneel.
  get petting() { return this.called || this.people.some(p => p.station?.id === 'dog-bed' && !['rising', 'stepOut'].includes(p.state)); }
  // The world says where the player is walking. Heading for her bed calls her over right away.
  heading(point) { this.called = point?.station === 'dog-bed'; }
  cancel() { this.called = false; super.cancel(); }

  // Route from wherever she is to a named spot, going round the coffee table and the sofa.
  routeTo(name) {
    const s = this.scout, path = [];
    if (s.where === 'seat') path.push(spots.chairFront);
    if (s.where === 'door') path.push(spots.hall);
    if (name === 'door') path.push(spots.mid, spots.hall, spots.door);
    else if (name === 'seat') path.push(spots.mid, spots.chairFront, spots.seat);
    else if (name === 'bed') path.push(spots.mid, spots.bed);
    else path.push(spots.mid, spots[name] || name);
    s.route = path.map(p => ({ ...p })); s.goal = name; s.where = 'moving';
  }

  // Walk along the route. Returns true once she's at the end of it.
  walk(delta, speed = trot) {
    const s = this.scout;
    let budget = speed * delta;
    while (budget > 0 && s.route.length) {
      const t = s.route[0], dx = t.x - s.x, dy = t.y - s.y, d = Math.hypot(dx, dy);
      if (d > .01) { s.dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; if (Math.abs(dx) > .3) s.f = Math.sign(dx); }
      if (d <= budget) { s.x = t.x; s.y = t.y; s.route.shift(); budget -= d; } else { s.x += dx / d * budget; s.y += dy / d * budget; budget = 0; }
    }
    s.mode = s.route.length ? 'walk' : s.mode;
    if (!s.route.length && s.goal) { s.where = typeof s.goal === 'string' ? s.goal : 'floor'; s.goal = null; return true; }
    return !s.route.length;
  }

  stepScout(delta) {
    const s = this.scout, plan = scoutPlan(this.lifeTime);
    s.frameTime += delta;
    if (plan.activity === 'away') { s.hidden = true; s.x = spots.door.x; s.y = spots.door.y; s.where = 'door'; s.route = []; s.goal = null; this.play = null; if (this.ball.held) this.dropBall(); return; }
    if (s.hidden) { s.hidden = false; s.where = 'door'; }
    // with motion turned off she's simply in place for whatever she's doing
    if (!delta) { const at = plan.activity === 'napChair' ? spots.seat : spots.bed; Object.assign(s, { x: at.x, y: at.y, where: plan.activity === 'napChair' ? 'seat' : 'bed', route: [], goal: null, mode: 'nap', hidden: false }); return; }
    // being petted wins: she comes to her bed and lies down with her head up
    let want = plan.activity === 'leave' ? 'door' : plan.activity === 'napChair' ? 'seat' : 'bed';
    if (this.petting) want = 'bed';
    if (plan.activity === 'play' && !this.petting) { this.stepPlay(delta, plan); return; }
    if (this.play) this.endPlay();
    if (this.ball.held) {
      // put the ball back by the bed before anything else
      if (s.goal !== 'ballRest' && s.where !== 'ballRest') this.routeTo('ballRest');
      if (this.walk(delta)) this.dropBall();
      s.mode = 'carry'; if (!s.route.length) s.mode = 'stand';
      return;
    }
    if (s.where !== want) {
      if (s.goal !== want) this.routeTo(want);
      this.walk(delta, this.petting ? chase : trot);
      if (want === 'seat' && s.route.length === 1) s.hop = true; else s.hop = false;
      return;
    }
    s.hop = false;
    s.mode = want === 'door' ? 'wait' : this.petting && want === 'bed' ? 'awake' : 'nap';
    if (want === 'door') s.hidden = true;           // out of sight down the front steps
  }

  // Ball play: walk to the ball, play bow, nudge it so it rolls to the next spot, chase it, repeat.
  stepPlay(delta, plan) {
    const s = this.scout, b = this.ball;
    if (!this.play) this.play = { stage: 'fetch', t: 0, next: 0 };
    const p = this.play;
    p.t += delta;
    if (p.stage === 'fetch') {
      if (s.goal !== 'ball') { this.routeTo({ x: b.x - 8 * Math.sign(b.x - s.x || 1), y: b.y }); s.goal = 'ball'; }
      if (this.walk(delta)) { p.stage = 'bow'; p.t = 0; s.f = b.x >= s.x ? 1 : -1; }
      s.mode = s.route.length ? 'walk' : 'bow';
      return;
    }
    if (p.stage === 'bow') {
      s.mode = 'bow';
      if (p.t > .7) {
        const spots = playSpotsFor(this.lifeTime), to = spots[p.next++ % spots.length];
        b.roll = { from: { x: b.x, y: b.y }, to, t: 0, d: .9 };
        p.stage = 'chase'; p.t = 0;
      }
      return;
    }
    if (p.stage === 'chase') {
      if (b.roll) {
        b.roll.t += delta;
        const k = Math.min(1, b.roll.t / b.roll.d), e = 1 - (1 - k) ** 2;
        b.x = b.roll.from.x + (b.roll.to.x - b.roll.from.x) * e; b.y = b.roll.from.y + (b.roll.to.y - b.roll.from.y) * e;
        if (k >= 1) b.roll = null;
      }
      if (p.t > .15) {
        // run straight after it and stop just behind it
        const side = b.x >= s.x ? -1 : 1;
        s.route = [{ x: b.x + side * 9, y: b.y }]; s.goal = 'ball';
        this.walk(delta, chase); s.mode = 'run';
        if (!b.roll && !s.route.length) { p.stage = 'bow'; p.t = 0; s.f = b.x >= s.x ? 1 : -1; }
      }
    }
  }

  endPlay() { if (!this.ball.held) { this.ball.held = true; this.ball.roll = null; } this.play = null; }
  dropBall() { const s = this.scout; this.ball.held = false; this.ball.x = Math.round(s.x + s.f * 10); this.ball.y = Math.round(s.y); }
}
