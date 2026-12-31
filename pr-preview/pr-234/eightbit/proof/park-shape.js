// The path that winds down through the park, from the lower path by the river to the plaza
// round the carousel. It is one smooth curve with a width, the way the river is, and everything
// about it reads its shape from here: the gravel that's drawn, where the player can walk, and
// the line the neighbors walk along.
import { lowPathTop } from './river-shape.js';

// the middle of the path, top to bottom, a smooth curve through these points
export const parkPathKnots = [[766, lowPathTop(766) + 14], [740, 832], [716, 860], [694, 884], [664, 912], [622, 925], [560, 927], [498, 923]];
// half the path's width: it opens out where it leaves the lower path, and a little as it comes
// up to the plaza, where it meets the whole open side of the paving
const half = 19, mouth = 30, flare = 12, plazaFlare = 4, plazaReach = 110;

// Catmull-Rom through the knots, a few points to each span, each with how far along it is
function centerline() {
  const k = parkPathKnots, at = i => k[Math.max(0, Math.min(k.length - 1, i))], out = [];
  for (let i = 0; i < k.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < 12; s++) {
      const u = s / 12, u2 = u * u, u3 = u2 * u;
      out.push([0, 1].map(c => .5 * (2 * p1[c] + (p2[c] - p0[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * u3)));
    }
  }
  out.push(k[k.length - 1]);
  let along = 0;
  return out.map(([x, y], i) => { if (i) along += Math.hypot(x - out[i - 1][0], y - out[i - 1][1]); return { x, y, along }; });
}
const line = centerline(), length = line[line.length - 1].along;
const halfAt = along => half + flare * Math.max(0, 1 - along / mouth) ** 2 + plazaFlare * Math.max(0, 1 - (length - along) / plazaReach);

// Every pixel of the path, worked out once.
const bounds = { x0: 420, y0: 776, x1: 840, y1: 1000 };
let mask = null;
function pixels() {
  if (mask) return mask;
  const w = bounds.x1 - bounds.x0, h = bounds.y1 - bounds.y0;
  mask = new Uint8Array(w * h);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], reach = Math.ceil(Math.max(halfAt(a.along), halfAt(b.along))) + 1;
    const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
    for (let y = Math.floor(Math.min(a.y, b.y)) - reach; y <= Math.ceil(Math.max(a.y, b.y)) + reach; y++) {
      for (let x = Math.floor(Math.min(a.x, b.x)) - reach; x <= Math.ceil(Math.max(a.x, b.x)) + reach; x++) {
        if (x < bounds.x0 || x >= bounds.x1 || y < bounds.y0 || y >= bounds.y1) continue;
        const u = Math.max(0, Math.min(1, ((x + .5 - a.x) * dx + (y + .5 - a.y) * dy) / len2));
        const gap = Math.hypot(x + .5 - a.x - dx * u, y + .5 - a.y - dy * u);
        if (gap <= halfAt(a.along + (b.along - a.along) * u)) mask[(y - bounds.y0) * w + x - bounds.x0] = 1;
      }
    }
  }
  return mask;
}
export function onParkPath(x, y) {
  if (x < bounds.x0 || x >= bounds.x1 || y < bounds.y0 || y >= bounds.y1) return false;
  return pixels()[(y - bounds.y0) * (bounds.x1 - bounds.x0) + x - bounds.x0] === 1;
}
export const parkPathBounds = bounds;

// The ground the player can walk on: the same path, as one outline down one side and back up
// the other.
export function parkPathOutline() {
  const left = [], right = [];
  for (let i = 0; i < line.length; i += 4) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], p = line[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y), nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len, r = halfAt(p.along);
    left.push([Math.round(p.x + nx * r), Math.round(p.y + ny * r)]); right.push([Math.round(p.x - nx * r), Math.round(p.y - ny * r)]);
  }
  return [...left, ...right.reverse()];
}
