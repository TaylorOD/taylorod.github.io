import { roof, roofStations, roofObstacles, paintRoof, roofLayers, roofSky } from './proof/roof.js';
import { looks } from './proof/people.js';
import { createActor } from './proof/sim.js';
import { paintSky } from './daylight.js';
import { RoomLife } from './room-life.js';

export const roofRoom = {
  width: roof.width, height: roof.height, door: roof.door, stations: roofStations, cast: [],
  scene: { bounds: roof.bounds, obstacles: roofObstacles(), grid: 4 },
  paint: paintRoof, layers: (frame, time, life) => roofLayers(!life?.postcard),
  sky: (ctx, light) => roofSky(ctx, light, paintSky),
};

export class RoofLife extends RoomLife {
  constructor() { super(roofRoom); }

  // Coming up from the arcade, Taylor climbs out of the hatch and steps onto the deck.
  arriveFromStairs() {
    const s = this.stations.get('stairs-down');
    s.occupant = 'player';
    this.player = { ...createActor('player', looks.taylor, [{ station: s.id, time: 0 }], 0, { start: s.anchor }),
      station: s, state: 'rising', timer: .25, arrived: true, direction: 'left' };
  }
}