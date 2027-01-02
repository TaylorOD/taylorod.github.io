import { lowPathTop } from './proof/river-shape.js';
import { bridge, plazaShape, townThings } from './proof/town.js';
import { parkPathOutline } from './proof/park-shape.js';

// World coordinates match the approved 1536 by 1024 painting.
export const townLayout = {
  width: 1536, height: 1024, north: 656, south: 800,
  arcade: { x: 1304, y: 576 }, cabin: { x: 1416, y: 264 },
  wilma: { x: 144, y: 576 }, bench: { x: 560, y: 656 },
  campus: { x: 432, y: 304 },
};

// How far east and west anyone's feet go on the bridge and on the walk down to it. A person is
// 30 wide and the walkable test already keeps their feet 7 inside every edge.
// The inside test counts a shape's left edge and not its right, hence the 1.
const halfPerson = 15, feet = 7;
export const bridgeWalk = [bridge.x0 + bridge.rail + halfPerson - feet, bridge.x1 - bridge.rail - halfPerson + feet + 1];

// The lawn in front of the Saturday market's three stalls. Its back edge is the front of the
// stalls, and it runs down onto the plaza's paving and the park path.
export const marketLawn = [[496, 886], [636, 886], [640, 910], [560, 928], [496, 930]];

// The roads are unions of polygons, so the player cannot cut through the block,
// river or trees. Adjacent surfaces overlap at their entrances.
export const townPaths = [
  [[0,558],[1536,558],[1536,600],[0,600]],
  [[0,641],[1536,641],[1536,672],[0,672]],
  // the lower path follows the river's bends
  lowerPath(),
  // the stone walk down from the sidewalk and the bridge's deck, one straight strip. It stops
  // half a person short of the rails, so nobody stands over them.
  [[bridgeWalk[0],580],[bridgeWalk[1],580],[bridgeWalk[1],813],[bridgeWalk[0],813]],
  // University Avenue, up the road to Main Hall's door
  [[386,580],[482,580],[443,291],[425,291]],
  // the walk from the top of the avenue along the front of Main Hall to the stadium gate. It's
  // only a few pixels deep that far away, so the neighbors keep to it and the visitor stops at
  // the top of the avenue.
  [[427,284],[570,284],[570,293],[427,293]],
  [[1438,580],[1498,580],[1486,478],[1467,427],[1408,369],[1386,344],[1385,328],[1421,281],[1432,248],[1400,248],[1394,274],[1357,321],[1356,350],[1380,387],[1435,442],[1454,485]],
  // the park path, down from the lower path to the plaza, and the plaza's own paving
  parkPathOutline(), plazaFloor(),
  // the one patch of lawn anyone walks on: the corner between the plaza and the park path,
  // where the Saturday market's stalls stand along the back and people look round in front
  marketLawn,
];

// The plaza's paving, traced from the same shape it is painted from: square along the back and
// the right, round at the left and along the front. The left side stops a little short of the
// low wall, so nobody's boots end up on top of it.
function plazaFloor() {
  const { cx, cy, rx, ry, back, right } = plazaShape, points = [[right, back], [cx, back]];
  for (let a = 96; a <= 360; a += 6) {
    const r = a < 270 ? rx - 8 : rx;
    points.push([Math.round(cx + r * Math.cos(a * Math.PI / 180)), Math.round(cy - ry * Math.sin(a * Math.PI / 180))]);
  }
  return [...points, [right, cy]];
}

// What stands on the ground and can't be walked through: the carousel, and the foot of every
// lamp, bench, bin, planter and post. A person passes in front of them or behind them.
const footOf = ({ kind, box: [x, , w], base }) => ['bench', 'bin', 'planter', 'post'].includes(kind) ? [x + 1, base - 8, w - 2, 8] : [x + w / 2 - 3, base - 4, 6, 4];
// The bridge's rails count too, each with half a person's room beside it, so nobody rounds the
// corner onto the deck with a shoulder over the rail.
const beside = halfPerson - feet, span = bridge.bottom - bridge.top;
const rails = [[bridge.x0, bridge.top, bridge.rail + beside, span], [bridge.x1 - bridge.rail - beside, bridge.top, bridge.rail + beside, span]];
export const townObstacles = [[174,870,218,85], ...townThings.map(footOf), ...rails];

function lowerPath() {
  const xs = []; for (let x = 0; x <= 1536; x += 16) xs.push(x);
  return [...xs.map(x => [x, lowPathTop(x) - 4]), ...xs.reverse().map(x => [x, lowPathTop(x) + 33])];
}

export function insidePolygon(x, y, points) {
  let inside = false;
  for (let i=0,j=points.length-1;i<points.length;j=i++) {
    const [ax,ay]=points[i], [bx,by]=points[j];
    if ((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside;
  }
  return inside;
}
