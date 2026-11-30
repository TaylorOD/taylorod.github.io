// Walking up the street toward campus people get smaller with distance. Below the bottom of the
// street everyone is full size, and at Main Hall's steps they're about a quarter size.
export function campusScale(x, y) {
  if (x < 340 || x > 480 || y >= 566) return 1;
  return .28 + .72 * Math.max(0, Math.min(1, (y - 303) / 263));
}
