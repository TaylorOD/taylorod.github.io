import { room, roomLayers, paintRoom, roomOutside, roomWindows, stair, stations, obstacles } from './proof/room.js';
import { viewSky, viewOver } from './weather-view.js';
import { looks } from './proof/people.js';
import { createActor } from './proof/sim.js';
import { RoomLife } from './room-life.js';
import { barKeeper } from './week.js';
import { clock, between } from './clock.js';
import { wearing } from './wardrobe.js';


// The regulars. While they're in, each one loops through a few stations and waits a turn when
// someone else is on one. The bartender works from inside the lower part of the L: Sam opens, and
// Lou takes over for the late shift, whoever the town's week has behind the bar.
const cast = [
  ['sam', [{ station: 'bar-taps', time: 6 }, { station: 'bar-register', time: 4 }], { x: 120, y: 226 }, 0],
  ['rae', [{ station: 'pinball-1', time: 9 }, { station: 'stool-moonbean', time: 12 }, { station: 'bar-front', time: 7 }, { station: 'pinball-0', time: 8 }], { x: 230, y: 214 }, .6],
  ['jo', [{ station: 'stool-snowcrust', time: 14 }, { station: 'pinball-2', time: 9 }, { station: 'stool-sweat', time: 12 }], { x: 150, y: 150 }, 1.8],
  ['ash', [{ station: 'stool-fight', time: 11 }, { station: 'pinball-0', time: 10 }, { station: 'stool-reachoutt', time: 13 }], { x: 300, y: 214 }, 3],
];

// Rae, Jo and Ash each have their own week, Monday first: the hours they're in the arcade, or null
// on a day off. When their hours are up they finish the game they're on and walk out the door, and
// they come back in through it when their hours start again. Monday night they're all in.
// Who they are, told in full in town-life.md:
//   Rae  works days in an office downtown, so comes in after work. Tuesday is dinner at Rae's mom's
//        and Sunday is for staying home.
//   Jo   chemistry student, in after the last class. Wednesday is lab and Saturday a job on campus.
//   Ash  cooks at the place across the river where Leo tends bar. Thursday and Friday are the
//        dinner rush, Saturday is the day off.
export const regularWeeks = {
  rae: [[17, 23], null, [17, 23.5], [18, 22], [18, 24], [13, 23], null],
  jo: [[15, 21.5], [15, 21], null, [15, 22], [19, 24], null, [12, 18]],
  ash: [[19, 23], [18, 23], [19, 24], null, null, [12, 24], [13, 19]],
};
export function regularIn(id, time) {
  const c = clock(time), hours = regularWeeks[id]?.[c.day];
  return !!hours && between(c, hours[0], hours[1]);
}
const resting = new Set(['idle', 'toWait', 'waiting']);

export const arcadeRoom = {
  width: room.width, height: room.height, door: room.door, stations, cast,
  scene: { bounds: room.bounds, obstacles: obstacles(), grid: 4 },
  // The back wall is painted with the glass of its two windows left clear. The pines outside go
  // on behind it every frame, and the town's weather over them, only where the glass is.
  paint: ctx => paintRoom(ctx, { outside: false }), layers: frame => roomLayers(frame),
  sky: (ctx, light, weather) => {
    roomOutside(ctx);
    if (!weather?.sky.amount) return;
    ctx.save(); ctx.beginPath();
    for (const w of roomWindows) ctx.rect(w.x, w.y, w.w, w.h);
    ctx.clip();
    viewSky(ctx, weather.sky, weather.time, room.width, 40);
    viewOver(ctx, weather.sky, weather.time, room.width, 64, { fogTop: 30, far: .6, near: .45 });
    ctx.restore();
  },
};

export class ArcadeLife extends RoomLife {
  constructor() { super(arcadeRoom); }

  step(delta, regulars = true, free = null) {
    if (regulars) this.keepHours();
    super.step(delta, regulars, free);
  }

  // When Taylor walks in, whoever's on is already inside and whoever's off just isn't there. While
  // Taylor's in the room they come and go by the door.
  keepHours() {
    const time = this.lifeTime ?? 0;
    if (this.seen === undefined || Math.abs(time - this.seen) > 5000) this.placed = false;
    this.seen = time;
    for (const a of this.regulars) {
      if (!regularWeeks[a.id]) continue;
      const due = regularIn(a.id, time);
      if (!this.placed) {
        const [, plan, start, delay] = cast.find(([id]) => id === a.id);
        if (!due) { a.station && (a.station.occupant = null); Object.assign(a, { state: 'gone', station: null, loop: false, plan: [] }); }
        else if (a.state === 'gone' || !a.loop) Object.assign(a, createActor(a.id, a.look, plan, delay, { start, loop: true }));
        continue;
      }
      if (due && a.state === 'gone') Object.assign(a, createActor(a.id, a.look, a.original, .5, { loop: true }));
      else if (!due && a.loop) {
        a.loop = false;
        if (resting.has(a.state)) { a.plan = [{ do: 'exit' }]; a.state = 'idle'; a.timer = 0; a.route = []; }
        else a.plan = [a.plan[0], { do: 'exit' }];
      }
    }
    this.placed = true;
  }

  draw(ctx, player, time, still, extra = []) {
    const bar = this.regulars.find(r => r.id === 'sam');
    if (bar) bar.look = barKeeper(this.lifeTime ?? 0);
    // the regulars in the day's clothes
    for (const r of this.regulars) if (r !== bar) r.look = wearing(r.id, looks[r.id], this.lifeTime ?? 0);
    return super.draw(ctx, player, time, still, extra);
  }

  // Coming down from the roof starts on the top tread.
  arriveFromRoof() {
    const s = this.stations.get('stairs-up');
    s.occupant = 'player';
    this.player = { ...createActor('player', looks.taylor, [{ station: s.id, time: 0 }], 0, { start: s.approach }),
      station: s, state: 'climbing', climbDir: -1, climbAt: stair.steps - 1, arrived: true, direction: 'left' };
  }
}