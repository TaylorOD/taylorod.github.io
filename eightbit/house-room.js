import { house, houseStations, houseObstacles, paintHouse, houseLayers } from './proof/house.js';
import { RoomLife } from './room-life.js';

export const houseRoom = {
  width: house.width, height: house.height, door: house.door, stations: houseStations, cast: [],
  scene: { bounds: house.bounds, obstacles: houseObstacles(), grid: 4 },
  paint: paintHouse, layers: houseLayers,
};

// Nobody else lives here but Scout, who keeps the same day as the town. The world hands
// over its clock each step so Scout is on the bed exactly when the town says Scout is home.
export class HouseLife extends RoomLife {
  constructor() { super(houseRoom); this.lifeTime = 0; }
}