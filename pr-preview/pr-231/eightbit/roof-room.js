import { roof, roofStations, roofObstacles, paintRoof, roofLayers, roofSky } from './proof/roof.js';
import { looks } from './proof/people.js';
import { createActor } from './proof/sim.js';
import { paintSky } from './daylight.js';
import { RoomLife } from './room-life.js';
import { weatherLight } from './weather.js';
import { viewSky, viewOver, wearing, wearOn } from './weather-view.js';

export const roofRoom = {
  width: roof.width, height: roof.height, door: roof.door, stations: roofStations, cast: [],
  scene: { bounds: roof.bounds, obstacles: roofObstacles(), grid: 4 },
  paint: paintRoof, layers: (frame, time, life) => roofLayers(!life?.postcard),
  // The roof is out in the town's weather. The sky clouds over behind the mountains, rain, snow
  // and wind come across the deck, and on a foggy morning the valley floor is under the fog with
  // the peaks standing out of it.
  sky: (ctx, light, weather) => {
    roofSky(ctx, light && weather ? weatherLight(light, weather.sky) : light, paintSky);
    if (light && weather) viewSky(ctx, weather.sky, weather.time, roof.width, roof.skyline + 30);
  },
  over: (ctx, weather) => viewOver(ctx, weather.sky, weather.time, roof.width, roof.height, { night: weather.night, fogTop: 40, far: .5, near: .12 }),
  // Taylor's hood goes up in the rain and the wool hat on in the snow, walking or standing
  wear: (weather, player, pose, at) => {
    if (pose && pose.kind !== 'walk' && pose.kind !== 'stand') return null;
    const cover = wearing('taylor', weather.sky, player.carry ? 'carry' : 'walk');
    return cover && { y: at.sortY ?? at.y, draw: ctx => wearOn(ctx, cover, looks.taylor, at.x, at.y, pose ? pose.direction : player.direction) };
  },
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