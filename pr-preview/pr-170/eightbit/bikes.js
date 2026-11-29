import { bike as bike_, riderLooks } from './proof/townsfolk.js';
import { drawPose } from './proof/people.js';

export function bikePosition(time, index = 0) {
  const travel = ((time / 1000 * (index ? 48 : 58) + index * 590) % 1152);
  return { x: index ? 1088 - travel : travel - 64, y: index ? 480 : 552, facing: index ? -1 : 1 };
}

// A cyclist on the river walk: the small grid bike with the rider pedaling on it.
export function drawBike(ctx, bike, time, index) {
  const frame = Math.floor(time / 120) % 4, f = bike.facing;
  bike_(ctx, Math.round(bike.x), bike.y, f, frame, index ? '#9b6584' : '#d39364');
  drawPose(ctx, riderLooks[index % 2], { kind: 'ride', direction: f > 0 ? 'right' : 'left', frame }, Math.round(bike.x) - f * 2, bike.y);
}

export function bikeActors(ctx, time, reduced = false) {
  return [0,1].map(index => {
    const moment = reduced ? 7000 : time;
    const bike = bikePosition(moment,index);
    return { y: bike.y, draw: () => drawBike(ctx,bike,reduced ? 0 : time,index) };
  });
}
