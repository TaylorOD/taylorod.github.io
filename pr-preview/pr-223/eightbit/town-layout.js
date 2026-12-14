import { lowPathTop } from './proof/river-shape.js';
import { parkPathOutline } from './proof/park-shape.js';

// World coordinates match the approved 1536 by 1024 painting.
export const townLayout = {
  width: 1536, height: 1024, north: 656, south: 800,
  arcade: { x: 1304, y: 576 }, cabin: { x: 1416, y: 264 },
  wilma: { x: 144, y: 576 }, bench: { x: 560, y: 656 },
  campus: { x: 432, y: 304 },
};

// The roads are unions of polygons, so the player cannot cut through the block,
// river or trees. Adjacent surfaces overlap at their entrances.
export const townPaths = [
  [[0,558],[1536,558],[1536,600],[0,600]],
  [[0,641],[1536,641],[1536,672],[0,672]],
  // the lower path follows the river's bends
  lowerPath(),
  [[847,580],[947,580],[947,660],[972,660],[972,813],[824,813],[824,660],[847,660]],
  // University Avenue, up the road to Main Hall's door
  [[386,580],[482,580],[443,291],[425,291]],
  // the walk from the top of the avenue along the front of Main Hall to the stadium gate. It's
  // only a few pixels deep that far away, so the neighbors keep to it and the visitor stops at
  // the top of the avenue.
  [[427,284],[570,284],[570,293],[427,293]],
  [[1438,580],[1498,580],[1486,478],[1467,427],[1408,369],[1386,344],[1385,328],[1421,281],[1432,248],[1400,248],[1394,274],[1357,321],[1356,350],[1380,387],[1435,442],[1454,485]],
  // the park path, down from the lower path to the plaza
  parkPathOutline(),
  // the grass along the front of the Saturday market's stalls, off the park path
  [[508, 888], [632, 888], [632, 912], [508, 912]],
  // the plaza by the carousel, in front of the low wall round its back
  [[84,948],[94,928],[108,919],[139,907],[178,898],[225,892],[504,890],[504,948],[470,958],[452,972],[430,982],[400,991],[80,991]],
];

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
