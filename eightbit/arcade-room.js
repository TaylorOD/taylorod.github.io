import { room, roomLayers, paintRoom, stair, stations, obstacles } from './proof/room.js';
import { looks } from './proof/people.js';
import { createActor } from './proof/sim.js';
import { RoomLife, roomScale } from './room-life.js';
import { barKeeper } from './week.js';
import { wearing } from './wardrobe.js';

export const arcadeScale = roomScale;

// Regulars who hang out all day. Each one loops through a few stations and waits a turn
// when someone else is on one. The bartender works from inside the lower part of the L: Sam
// opens, and Lou takes over for the late shift, whoever the town's week has behind the bar.
const cast = [
  ['sam', [{ station: 'bar-taps', time: 6 }, { station: 'bar-register', time: 4 }], { x: 120, y: 226 }, 0],
  ['rae', [{ station: 'pinball-1', time: 9 }, { station: 'stool-moonbean', time: 12 }, { station: 'bar-front', time: 7 }, { station: 'pinball-0', time: 8 }], { x: 230, y: 214 }, .6],
  ['jo', [{ station: 'stool-snowcrust', time: 14 }, { station: 'pinball-2', time: 9 }, { station: 'stool-sweat', time: 12 }], { x: 150, y: 150 }, 1.8],
  ['ash', [{ station: 'stool-fight', time: 11 }, { station: 'pinball-0', time: 10 }, { station: 'stool-reachoutt', time: 13 }], { x: 300, y: 214 }, 3],
];

export const arcadeRoom = {
  width: room.width, height: room.height, door: room.door, stations, cast,
  scene: { bounds: room.bounds, obstacles: obstacles(), grid: 4 },
  paint: paintRoom, layers: frame => roomLayers(frame),
};

export class ArcadeLife extends RoomLife {
  constructor() { super(arcadeRoom); }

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