// The outlines of the shops, the arcade and the cabin in the town drawing.
// Woodland wildlife can travel behind these buildings, never across their faces.
export const woodlandBuildings = [
  [[524,297],[681,297],[681,292],[819,292],[819,280],[995,280],[995,299],[1154,299],[1154,562],[524,562]],
  [[1154,378],[1436,378],[1436,562],[1154,562]],
  [[1356,236],[1415,94],[1478,240],[1478,255],[1356,255]],
];

export function behindWoodlandBuildings(ctx, draw) {
  ctx.save(); ctx.beginPath(); ctx.rect(0,0,1536,1024);
  for (const points of woodlandBuildings) {
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();
  }
  ctx.clip('evenodd'); draw(); ctx.restore();
}

// The pines on the hill come from the town drawing, so the trees Scout chases squirrels up
// are the trees on screen. Only the ones standing in the open are chase trees, so Scout is
// never hidden behind a building at the foot of one.
export { hillPines as woodlandTrees } from './proof/town.js';
