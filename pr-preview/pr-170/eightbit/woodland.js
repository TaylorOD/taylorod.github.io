import { townBuildings, occluderIds, hillPines } from './proof/town.js';

// The outlines of the buildings that wildlife can pass behind, from the town drawing. The town
// draws these buildings again over anything standing behind them, so an elk or a pine behind the
// arcade is covered by it. The cabin is its A frame, not its box.
export const woodlandBuildings = townBuildings.filter(b => occluderIds.includes(b.id)).map(b => {
  if (b.id === 'cabin') return [[1354, 247], [1413, 95], [1481, 247]];
  const [x, y, w, h] = b.box;
  return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
});

// The pines on the hill come from the town drawing, so the trees Scout chases squirrels up
// are the trees on screen. Only the ones standing in the open are chase trees, so Scout is
// never hidden behind a building at the foot of one.
export { hillPines as woodlandTrees };
