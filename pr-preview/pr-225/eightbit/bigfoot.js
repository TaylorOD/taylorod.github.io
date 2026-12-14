import { dayLength } from './daylight.js';

// Once a day in town, somewhere in the daylight, Bigfoot crosses the hill below the cabin. He
// comes out of the trees at the east edge of town, crosses the grass, stops short of the trail to look
// straight at you, then walks on into the pines past the trail and is gone. Every other day he goes
// the other way, out from behind those pines and off into the trees at the edge. The hill pines sort
// with him, so the ones at the edge and the pair past the trail stand in front of him and hide him
// coming and going. He fades out only while that pair covers him.
export const bigfootPath = { y: 338, hide: 1300, edge: 1562, stop: 1445, speed: .014, look: 2600, fade: 22 };

// a different time each day, from about seven in the morning to five in the afternoon
const hash = n => (Math.imul(n + 1, 2654435761) >>> 0) / 4294967296;
export const bigfootStart = cycle => (cycle + .7 + .17 * hash(cycle)) * dayLength;
export const bigfootLength = (bigfootPath.edge - bigfootPath.hide) / bigfootPath.speed + bigfootPath.look;

// Where he is at a moment of the town's life, or null when he isn't out.
export function bigfootMoment(time) {
  const cycle = Math.floor(time / dayLength), t = time - bigfootStart(cycle);
  if (t < 0 || t >= bigfootLength) return null;
  const { y, hide, edge, stop, speed, look, fade } = bigfootPath;
  const west = cycle % 2 === 0, from = west ? edge : hide, f = west ? -1 : 1;
  const toStop = Math.abs(stop - from) / speed, looking = t >= toStop && t < toStop + look;
  const walked = t < toStop ? t : looking ? toStop : t - look, x = from + f * walked * speed;
  return { x, y, f, look: looking, frame: Math.floor(walked / 220) % 4, alpha: Math.min(1, Math.abs(x - hide) / fade) };
}
