// Portions of cached scenery that should cover actors standing behind them.
export const foreground = {
  town: [[218, 490, 76, 44, 520], [762, 490, 76, 44, 520], [250, 422, 76, 78, 494]],
  arcade: [[216, 344, 96, 128, 470], [376, 344, 96, 128, 470], [536, 344, 96, 128, 470], [696, 344, 96, 128, 470], [216, 520, 96, 128, 646], [352, 584, 128, 64, 646], [536, 520, 96, 128, 646], [696, 520, 96, 128, 646]],
  cabin: [[132, 406, 136, 68, 474], [500, 328, 118, 94, 422], [489, 422, 140, 58, 480]],
};

// A tree that someone stands behind fades so they stay in view. Behind means their feet are
// above the tree's foot and their body overlaps what the tree covers on screen.
export function fadeBehind(tree, actors) {
  const [x, y, w, h] = tree.box;
  return actors.some(a => !a.hidden && a.y < tree.base && a.x + (a.w || 28) / 2 > x && a.x - (a.w || 28) / 2 < x + w && a.y > y && a.y - (a.h || 50) < y + h) ? .28 : 1;
}
