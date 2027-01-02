// The Clark Fork through town. It comes in a little high on the west, bends down past the
// fisherman's stretch, eases back up toward the middle, runs level under the bridge, and bends
// once more at the east end by the wave. Everything along it reads its shape from here: the
// banks, the rocks, the lower path, the park's edge, the raft, the tubers, the bear and the wave.

// the middle of the river, west to east, a smooth curve through these points
const knots = [[-40, 718], [0, 720], [250, 738], [480, 750], [680, 742], [898, 738], [1110, 732], [1330, 744], [1536, 738], [1576, 736]];
export const riverWidth = 68;

export function riverCenter(x) {
  let i = 0;
  while (i < knots.length - 2 && x > knots[i + 1][0]) i++;
  const [x0, y0] = knots[Math.max(0, i - 1)], [x1, y1] = knots[i], [x2, y2] = knots[i + 1], [x3, y3] = knots[Math.min(knots.length - 1, i + 2)];
  const k = Math.max(0, Math.min(1, (x - x1) / (x2 - x1)));
  // Catmull-Rom through the knots, so the bends are smooth
  const m1 = (y2 - y0) / (x2 - x0) * (x2 - x1), m2 = (y3 - y1) / (x3 - x1) * (x2 - x1);
  const h00 = 2 * k ** 3 - 3 * k ** 2 + 1, h10 = k ** 3 - 2 * k ** 2 + k, h01 = -2 * k ** 3 + 3 * k ** 2, h11 = k ** 3 - k ** 2;
  return h00 * y1 + h10 * m1 + h01 * y2 + h11 * m2;
}
export const riverTop = x => Math.round(riverCenter(x) - riverWidth / 2);
export const riverBottom = x => Math.round(riverCenter(x) + riverWidth / 2);
// the lower path keeps at least a strip of bank between it and the water, and never rises
// above where it always ran
export const lowPathTop = x => Math.max(784, riverBottom(x) + 10);
export const lowPathBottom = x => lowPathTop(x) + 30;
