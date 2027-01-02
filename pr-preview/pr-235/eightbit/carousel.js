const coats = ['#e8d7ad', '#aa7351', '#d7d4bd', '#795a47', '#d4a56b', '#ede0bf'];
const saddles = ['#ac5e58', '#668e86', '#bd9551', '#8b7895', '#608b8e', '#a96060'];

// Where each carousel horse is round the ring. The town drawing puts them on the grid.
export function carouselHorses(time, reduced = false) {
  const angle = (reduced ? 0 : time % 18000 / 18000) * Math.PI * 2;
  return coats.map((coat, index) => {
    const phase = angle + index * Math.PI / 3;
    return {
      x: 260 + Math.cos(phase) * 55,
      y: 717 + Math.sin(phase) * 8,
      bob: Math.sin(phase * 2 + index) * 3,
      facing: Math.sin(phase) >= 0 ? -1 : 1,
      coat, saddle: saddles[index],
    };
  }).sort((a, b) => a.y - b.y);
}
