import { room, roomLayers, paintRoom, stair, stations, obstacles } from './proof/room.js';
import { looks } from './proof/people.js';
import { createActor } from './proof/sim.js';
import { RoomLife, roomScale } from './room-life.js';

export const arcadeScale = roomScale;

// Regulars who hang out all day. Each one loops through a few stations and waits a turn
// when someone else is on one. Sam works the bar from inside the lower part of the L.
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

  // Coming down from the roof starts on the top tread.
  arriveFromRoof() {
    const s = this.stations.get('stairs-up');
    s.occupant = 'player';
    this.player = { ...createActor('player', looks.taylor, [{ station: s.id, time: 0 }], 0, { start: s.approach }),
      station: s, state: 'climbing', climbDir: -1, climbAt: stair.steps - 1, arrived: true, direction: 'left' };
  }
}