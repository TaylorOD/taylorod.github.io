import { avenueScale } from './proof/town.js';

// Walking up University Avenue toward campus people get smaller with distance, by the same
// perspective as the lamps, trees and houses along it. Below the bottom of the avenue everyone
// is full size, and at Main Hall's steps they're about a quarter size.
export function campusScale(x, y) {
  if (x < 340 || x > 530 || y >= 560) return 1;
  return Math.max(.24, Math.min(1, avenueScale(y)));
}
