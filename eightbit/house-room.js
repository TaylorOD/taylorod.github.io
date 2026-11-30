import { house, houseStations, houseObstacles, paintHouse, houseLayers } from './proof/house.js';
import { RoomLife } from './room-life.js';
import { leahLayers } from './leah-home.js';

export const houseRoom = {
  width: house.width, height: house.height, door: house.door, stations: houseStations, cast: [],
  scene: { bounds: house.bounds, obstacles: houseObstacles(), grid: 4 },
  paint: paintHouse,
  // the house itself and Scout, and Leah whenever her week has her home
  layers: (frame, time, life) => [...houseLayers(frame, time, life), ...leahLayers(life, time, !time)],
};

// Leah and Scout live here, and both keep the same day as the town. The world hands over its
// clock each step so Scout is on the bed exactly when the town says Scout is home, and Leah is
// in exactly when her week has her in through the cabin door.
export class HouseLife extends RoomLife {
  constructor() { super(houseRoom); this.lifeTime = 0; }
}
