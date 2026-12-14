import { hiddenFriends } from './hunt-art.js';
import { daylight, paintSky } from './daylight.js';
import { scoutActors } from './scout.js';
import { canEnter, hitTest, nearbyPath } from './navigation.js';
import { followTrail } from './companions.js';
import { putIn, floatStep, floatDone, floatTap, bankSpot, underBridge } from './river-float.js';
import { scenes, findSmoothPath as findPath, isWalkable } from './scenes.js';
import { person, pet, box, text } from './art.js';
import { drawTown } from './town-view.js';
import { weatherAt } from './weather.js';
import { ArcadeLife } from './arcade-room.js';
import { HouseLife } from './house-room.js';
import { RoofLife } from './roof-room.js';
import { neighborNear } from './neighbors.js';

// Rooms drawn on the native grid keep their own people. Other scenes have none.
const noLife = { busy: false, player: null, cancel() {}, release() {}, obstaclesFor: () => [] };

export class World {
  constructor(canvas, { progress, onAction, onRoom, onNearby, onMove, onPosition, onDaylight }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.progress = progress;
    this.onAction = onAction;
    this.onRoom = onRoom;
    this.onNearby = onNearby;
    this.onMove = onMove; this.onPosition = onPosition; this.onDaylight = onDaylight;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this.keys = new Set();
    this.direction = 'down';
    this.cache = new Map();
    this.path = [];
    this.camera = { x: 0, y: 0 };
    this.paused = false;
    // the town's week picks up where the last visit left it
    this.lifeTime = progress?.clock > 0 ? progress.clock : 0;
    this.lastMove = 0;
    this.rooms = { arcade: new ArcadeLife(), cabin: new HouseLife(), rooftop: new RoofLife() };
    this.enter('town');
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    canvas.addEventListener('pointerdown', event => this.click(event));
    canvas.addEventListener('pointermove', event => { this.hovered = this.paused ? null : hitTest(this.scene, this.pointerPosition(event)); canvas.style.cursor = this.hovered ? 'pointer' : 'crosshair'; });
    canvas.addEventListener('pointerleave', () => { this.hovered = null; });
    canvas.addEventListener('keydown', event => this.key(event, true));
    canvas.addEventListener('keyup', event => this.key(event, false));
    canvas.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('blur', () => this.keys.clear());
    document.addEventListener('visibilitychange', () => {
      this.keys.clear();
      if (document.hidden) { cancelAnimationFrame(this.frame); this.frame = null; }
      else { this.last = performance.now(); this.frame = requestAnimationFrame(time => this.tick(time)); }
    });
    this.last = performance.now();
    this.frame = requestAnimationFrame(time => this.tick(time));
  }

  enter(id, returnPoint) {
    if (!scenes[id] || !canEnter(id, this.progress)) id = 'town';
    this.enteredAt = performance.now();
    this.lastMove = this.enteredAt;
    const previous = this.id;
    this.life.cancel();
    this.stop(); this.id = id; this.scene = scenes[id];
    this.player = { ...(returnPoint || this.scene.spawn) };
    this.life.cancel(); this.queued = null;
    this.float = null;
    // Coming down from the roof, the player climbs down the spiral stairs into the room.
    if (id === 'arcade' && previous === 'rooftop') { this.life.arriveFromRoof(); this.player = this.life.worldPosition(); }
    // Coming up from the arcade, the player climbs out of the hatch onto the roof.
    if (id === 'rooftop' && previous === 'arcade') { this.life.arriveFromStairs(); this.player = this.life.worldPosition(); }
    const foot = id === 'arcade' && previous === 'rooftop' ? this.scene.points.find(point => point.id === 'roof') : id === 'rooftop' && previous === 'arcade' ? this.scene.spawn : this.player;
    this.companion = { x: foot.x, y: foot.y, direction: 'down' };
    if (isWalkable(this.scene, this.player.x - 28, this.player.y)) this.companion.x -= 28;
    this.trail = [];
    if (id === 'town' && !this.progress.visited && !this.reduced.matches) {
      this.companion = { x: this.player.x - 32, y: this.player.y, direction: 'down' };
      this.trail = findPath(this.scene, this.companion, this.player);
    }
    this.nearby = null; this.hovered = null; this.transition = this.reduced.matches ? 0 : 1;
    this.resize(); this.onRoom?.(id, this.scene);
  }

  resize() {
    const bounds = this.canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const scale = this.id === 'town' ? (bounds.width < 600 ? .75 : Math.max(bounds.width / 1536, bounds.height / 1024)) : bounds.width < 600 ? .9 : Math.min(bounds.width / 960, bounds.height / 620);
    this.canvas.width = Math.round(bounds.width / scale);
    this.canvas.height = Math.round(bounds.height / scale);
    this.ctx.imageSmoothingEnabled = false; this.updateCamera(true);
  }

  updateCamera(snap = false, elapsed = 1 / 60) {
    const target = {
      x: Math.max(0, Math.min(this.scene.width - this.canvas.width, this.player.x - this.canvas.width / 2)),
      y: Math.max(0, Math.min(this.scene.height - this.canvas.height, this.player.y - this.canvas.height * .62)),
    };
    if (this.canvas.width > this.scene.width) target.x = (this.scene.width - this.canvas.width) / 2;
    if (this.canvas.height > this.scene.height) target.y = (this.scene.height - this.canvas.height) / 2;
    const factor = snap || this.reduced.matches ? 1 : 1 - Math.exp(-9 * elapsed);
    this.camera.x += (target.x - this.camera.x) * factor; this.camera.y += (target.y - this.camera.y) * factor;
  }

  stop() { this.keys?.clear(); this.path = []; this.destination = null; }
  get life() { return this.rooms[this.id] || noLife; }

  pause(value) { this.paused = value; this.stop(); if (!value) this.life.release(); }

  // In a room drawn on the grid, a station point hands the player to the station: they sit, stand at the
  // counter or climb, and the action fires once they are in place. A locked roof just says so.
  arrive(point) {
    if (this.rooms[this.id] && point.station && !(point.id === 'roof' && !canEnter('rooftop', this.progress))) {
      this.life.use(this.player, point, () => this.onAction(point.action, point));
      return;
    }
    this.onAction(point.action, point);
  }

  key(event, down) {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
      event.preventDefault();
      if (down && this.life.busy) return;
      if (down) this.life.cancel();
      if (down) { this.path = []; this.destination = null; this.keys.add(key); } else this.keys.delete(key);
    }
    if (down && !event.repeat && ['e', 'enter', ' '].includes(key)) { event.preventDefault(); this.interact(); }
  }

  walk(direction, down) {
    this.path = []; this.destination = null;
    if (!down) { this.keys.delete(direction); return; }
    if (this.paused || this.life.busy) return;
    this.life.cancel();
    // A short tap takes a small step too, even between animation frames.
    const offsets = { arrowup: [0, -8], arrowdown: [0, 8], arrowleft: [-8, 0], arrowright: [8, 0] };
    const [dx, dy] = offsets[direction] || [0, 0];
    if (!this.keys.has(direction) && isWalkable(this.scene, this.player.x + dx, this.player.y + dy)) {
      this.player.x += dx; this.player.y += dy;
    }
    this.keys.add(direction);
  }

  pointerPosition(event) {
    const bounds = this.canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) / bounds.width * this.canvas.width + this.camera.x, y: (event.clientY - bounds.top) / bounds.height * this.canvas.height + this.camera.y };
  }

  click(event) {
    if (this.paused || event.button !== 0) return;
    this.canvas.focus({ preventScroll: true });
    const point = this.pointerPosition(event);
    // Getting up takes a moment. A tap made meanwhile runs as soon as the player is standing.
    if (this.life.busy) { this.queued = point; return; }
    this.life.cancel();
    this.tap(point);
  }

  tap(point) {
    if (this.float) { if (floatTap(this.float, point, !!hitTest(this.scene, point))) this.hopOut(); return; }
    const hit = hitTest(this.scene, point);
    this.canvas.dataset.destination = hit?.id || 'ground';
    if (hit) this.goTo(hit.id);
    else { this.destination = null; this.path = nearbyPath(this.routeScene(point), this.player, point); this.target = this.path.at(-1); }
  }

  goTo(id) {
    const point = this.scene.points.find(item => item.id === id);
    if (!point) return;
    this.keys.clear();
    if (this.life.busy) { this.queued = point; return; }
    this.life.cancel();
    if (Math.hypot(point.x - this.player.x, point.y - this.player.y) < 22) { this.arrive(point); return; }
    this.life.heading?.(point);
    this.path = findPath(this.routeScene(point), this.player, point); this.destination = this.path.length ? point : null; this.target = this.path.at(-1);
  }

  // Indoors, regulars standing still are in the way like furniture, so routes go round them.
  routeScene(to) {
    if (!this.rooms[this.id]) return this.scene;
    const people = this.life.obstaclesFor(this.player, to);
    return people.length ? { ...this.scene, obstacles: [...this.scene.obstacles, ...people] } : this.scene;
  }

  interact() {
    if (this.paused || !this.nearby || this.life.busy) return;
    if (this.float) { this.hopOut(); return; }
    if (this.nearby.station) this.goTo(this.nearby.id); else this.onAction(this.nearby.action, this.nearby);
  }

  // Floating the river. The tube goes on the water at the put-in and the current does the walking:
  // the arrows steer and paddle, the pet keeps pace along the lower path, and the one thing to
  // do out there is hop out, which lands on the path straight across from the tube.
  startFloat() {
    if (this.id !== 'town' || this.float) return;
    this.stop(); this.float = putIn(this.lifeTime, this.reduced.matches); this.direction = 'left';
    this.player = { x: this.float.x, y: this.float.y };
    this.scene = { ...scenes.town, points: [{ id: 'hop-out', label: 'hop out', ...this.player }] };
  }
  drift(delta) {
    const held = (...names) => Number(names.some(name => this.keys.has(name))), float = this.float;
    floatStep(float, { steer: held('arrowdown', 's') - held('arrowup', 'w'), paddle: held('arrowleft', 'a') - held('arrowright', 'd') }, delta, this.lifeTime, this.reduced.matches);
    this.player = { x: float.x, y: float.y }; Object.assign(this.scene.points[0], this.player);
    followTrail(this.companion, this.trail, bankSpot(float.x), delta);
    if (floatDone(float)) { this.endFloat(); this.onAction('afloat:end'); }
  }
  endFloat() {
    if (!this.float || underBridge(this.float.x)) return false;
    this.stop(); this.player = bankSpot(this.float.x); this.direction = 'up';
    this.float = null; this.scene = scenes.town;
    return true;
  }
  // the game says how it went: back on dry land, or still under the bridge
  hopOut() { this.onAction(this.endFloat() ? 'afloat:out' : 'afloat:bridge'); }

  // UI panels grow from the object the visitor actually approached.
  interactionOrigin() {
    const point = this.nearby;
    if (!point) return null;
    const bounds = this.canvas.getBoundingClientRect();
    return { x: bounds.left + (point.x - this.camera.x) / this.canvas.width * bounds.width,
      y: bounds.top + ((point.hit ? point.hit[1] + point.hit[3] / 2 : point.y) - this.camera.y) / this.canvas.height * bounds.height };
  }

  tick(time) {
    const elapsed = Math.max(0, Math.min((time - this.last) / 1000, .25)); this.last = time; this.walking = false;
    if (!this.paused && !this.reduced.matches) this.lifeTime += elapsed * 1000;
    // Substeps preserve real movement speed on slower devices without tunneling through walls.
    const steps = Math.max(1, Math.ceil(elapsed * 60)), delta = elapsed / steps;
    for (let step = 0; step < steps; step++) {
    if (!this.paused && this.float) this.drift(delta);
    else if (!this.paused) {
      let dx = Number(this.keys.has('arrowright') || this.keys.has('d')) - Number(this.keys.has('arrowleft') || this.keys.has('a'));
      let dy = Number(this.keys.has('arrowdown') || this.keys.has('s')) - Number(this.keys.has('arrowup') || this.keys.has('w'));
      if (this.path.length) {
        const next = this.path[0], distance = Math.hypot(next.x - this.player.x, next.y - this.player.y);
        if (distance < 3) {
          this.player = { ...next }; this.path.shift();
          if (!this.path.length && this.destination) { const point = this.destination; this.destination = null; this.arrive(point); }
        } else { dx = (next.x - this.player.x) / distance; dy = (next.y - this.player.y) / distance; }
      }
      const length = Math.hypot(dx, dy);
      if (length) {
        const speed = Math.min(126 * delta, this.path.length ? Math.hypot(this.path[0].x-this.player.x,this.path[0].y-this.player.y) : Infinity), nx = this.player.x + dx / length * speed, ny = this.player.y + dy / length * speed;
        const before = { ...this.player };
        if (isWalkable(this.scene, nx, this.player.y)) this.player.x = nx;
        if (isWalkable(this.scene, this.player.x, ny)) this.player.y = ny;
        this.walking = Math.hypot(before.x - this.player.x, before.y - this.player.y) > .01;
        this.direction = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up';
        if (this.walking) { this.lastMove = time; this.onMove?.(time, this.id); }
      }
      if (this.rooms[this.id]) {
        this.life.lifeTime = this.reduced.matches ? 108000 : this.lifeTime;
        this.life.step(delta, !this.reduced.matches, { ...this.player, walking: this.path.length > 0 || this.keys.size > 0 });
        const held = this.life.player || this.life.finished;
        if (held) {
          const before = { ...this.player };
          this.player = { x: held.x * 2, y: held.y * 2 }; this.direction = held.direction;
          this.walking = Math.hypot(before.x - this.player.x, before.y - this.player.y) > .01;
          this.life.finished = null;
        }
        if (this.queued && !this.life.busy) { const queued = this.queued; this.queued = null; if (queued.id) this.goTo(queued.id); else this.tap(queued); }
      }
      // The companion waits at the foot of the spiral stairs instead of floating up beside the player.
      const stairs = this.life.player?.station; if (stairs?.enter !== 'climb' && stairs?.pose !== 'stepDown') followTrail(this.companion, this.trail, this.player, delta);
    }
    }
    const point = this.scene.points.filter(point => Math.hypot(point.x - this.player.x, point.y - this.player.y) < 53).sort((a, b) => Math.hypot(a.x - this.player.x, a.y - this.player.y) - Math.hypot(b.x - this.player.x, b.y - this.player.y))[0];
    // In town, with nothing else in reach, the nearest neighbor is someone to say hello to.
    const nearest = point || (this.id === 'town' ? neighborNear(this.player, this.reduced.matches ? 108000 : this.lifeTime) : null) || undefined;
    if (nearest?.id !== this.nearby?.id) { this.nearby = nearest; this.onNearby?.(nearest); }
    else if (nearest) this.nearby = nearest;
    this.updateCamera(false, elapsed); this.onPosition?.(this.id, this.player, this.lifeTime); this.transition = Math.max(0, this.transition - elapsed * 3); this.draw(time);
    this.canvas.dataset.position = `${Math.round(this.player.x)},${Math.round(this.player.y)}`;
    this.canvas.dataset.room = this.id;
    if (!document.hidden) this.frame = requestAnimationFrame(next => this.tick(next));
  }

  draw(time) {
    if (this.id === 'town') { drawTown(this, time); return; }
    const ctx = this.ctx;
    const outdoors = this.id === 'rooftop';
    const light = daylight(this.lifeTime, this.reduced.matches);
    const skyLabel = `${this.id}:${light.label}`;
    if (skyLabel !== this.skyLabel) { this.skyLabel = skyLabel; this.onDaylight?.(this.id, light.label); }
    this.canvas.dataset.daylight = light.label;
    box(ctx, 0, 0, this.canvas.width, this.canvas.height, '#182b32');
    ctx.save(); ctx.translate(-Math.round(this.camera.x), -Math.round(this.camera.y));
    if (this.target && this.path.length) { const { x, y } = this.target; box(ctx, x - 7, y - 1, 14, 2, '#e7cf9a'); box(ctx, x - 1, y - 7, 2, 14, '#e7cf9a'); }
    const greeting = time - this.enteredAt < 2200;
    const curious = !this.walking && ['pizza', 'snowcrust', 'lilgotchi', 'relay'].includes(this.nearby?.id);
    const companion = () => {
      if(!this.progress.adopted) return;
      const hop = greeting && !this.reduced.matches ? Math.max(0, Math.sin((time - this.enteredAt) / 150)) * 5 : 0;
      const direction = curious ? this.nearby.x > this.companion.x ? 'right' : 'left' : this.companion.direction;
      pet(ctx, this.companion.x, this.companion.y - hop, this.progress.pet, this.reduced.matches ? 0 : time, !greeting && !curious && time - this.lastMove > 12000, 1, direction, greeting);
      if (greeting || curious) text(ctx, greeting ? '♥' : this.nearby.id === 'snowcrust' || this.nearby.id === 'pizza' ? 'PIZZA?' : '?', this.companion.x, this.companion.y - 44, 8, '#edc389');
    };
    const actors = [
      ...hiddenFriends(ctx,this.id,this.progress,this.reduced.matches?0:time),
      ...scoutActors(ctx, this.id, this.lifeTime, this.reduced.matches),
      { y: this.companion.y, draw: companion },
      { y: this.player.y, person: true, draw: () => person(ctx, this.player.x, this.player.y, this.direction, this.walking && !this.reduced.matches, time, this.progress.pizza === 'carrying') },
    ];

    if (this.rooms[this.id]) {
      // Town visitors who wander in are counted inside, the room shows its own regulars.
      const extra = actors.filter(actor => !actor.person);
      this.life.light = light;
      // the rooms that show the outdoors get the town's weather for this moment
      const still = this.reduced.matches;
      this.life.weather = { sky: weatherAt(still ? 108000 : this.lifeTime), time: still ? 0 : this.lifeTime, night: light.night };
      this.life.draw(ctx, { ...this.player, direction: this.direction, walking: this.walking, carry: this.progress.pizza === 'carrying' }, time, this.reduced.matches || this.paused, extra);
    } else actors.sort((a, b) => a.y - b.y).forEach(actor => actor.draw());
    if (outdoors) { ctx.save(); ctx.globalAlpha = light.night; box(ctx,0,0,768,512,'#07162f'); ctx.restore(); }
    for (const point of this.scene.points) {
      if (point.id !== 'arcade' && point.id === this.hovered?.id) {
        const y = point.hit ? point.hit[1] - 13 : point.y - 60;
        const x = point.hit ? point.hit[0] + point.hit[2] / 2 : point.x;
        const w = point.label.length * 6 + 16;
        box(ctx, x - w / 2, y - 18, w, 18, '#152c34');
        text(ctx, point.label, x, y - 9, 10, '#f4dfb3');
      }
    }
    ctx.restore();
    if (this.transition) { ctx.fillStyle = `rgba(18, 34, 40, ${this.transition})`; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height); }
  }

  postcard(pose = 'hello') {
    const image = document.createElement('canvas'); image.width = 960; image.height = 640;
    const ctx = image.getContext('2d'); ctx.imageSmoothingEnabled = false;
    // The postcard is the game's own rooftop: the town clock's sunset across the top, then the
    // roof at 2x with Taylor drawn the same way as in the game.
    ctx.save(); ctx.scale(.5, .5); paintSky(ctx, 1536, 500, daylight(0, true)); ctx.restore();
    const roof = this.rooms.rooftop, light = roof.light; roof.light = null; roof.postcard = true;
    ctx.save(); ctx.translate(0, 82);
    roof.draw(ctx, { x: 364, y: 360, direction: pose === 'view' ? 'up' : 'down', walking: pose === 'dance', carry: pose === 'pizza' }, 120, pose !== 'dance');
    ctx.restore(); roof.light = light; roof.postcard = false;
    box(ctx, 768, 0, 192, 640, '#f0dfba'); box(ctx, 0, 594, 768, 46, '#f0dfba');
    pet(ctx, 410, 442, this.progress.pet, 0, false, 1.4, pose === 'view' ? 'up' : 'down', true);
    box(ctx, 150, 544, 468, 40, '#3e6057');
    text(ctx, pose === 'pizza' ? 'PIZZA BREAK' : pose === 'view' ? 'MOUNTAIN TIME' : 'HELLO FROM MISSOULA', 384, 565, 13, '#e5d7b0');
    text(ctx, '8 BIT', 864, 91, 23, '#3d5c56'); text(ctx, 'MISSOULA', 864, 123, 19, '#3d5c56');
    text(ctx, 'a little visit', 864, 212, 13, '#5c7262'); text(ctx, 'to missoula.', 864, 233, 13, '#5c7262');
    text(ctx, 'taylor dorsett', 864, 508, 13, '#5c7262'); text(ctx, 'taylordorsett.com', 864, 531, 11, '#5c7262');
    text(ctx, 'THANKS FOR STOPPING BY ♥', 384, 618, 16, '#3d5c56'); return image;
  }
}
