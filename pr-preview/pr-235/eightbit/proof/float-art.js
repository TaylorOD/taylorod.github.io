import { box as px } from './people.js';
import { mix } from './townsfolk.js';
import { signText } from './font.js';

// The tube rack at the put-in: a wooden post with a TUBES sign and inner tubes stacked over it,
// the same tubes people float the river in. The top one is Taylor's, and it's gone from the
// stack while it's out on the water.
const wood = ['#d89a5a', '#b8783f', '#8a5630'];
export const rackTubes = ['#2b2e33', '#f2c230', '#f08a3c'];
function ring(ctx, x, cy, color, open) {
  const light = mix(color, '#ffffff', .35), dark = mix(color, '#000000', .3);
  for (let dy = -6; dy <= 6; dy++) {
    const half = Math.round(18 * Math.sqrt(Math.max(0, 1 - (dy / 6.5) ** 2)));
    px(ctx, x - half, cy + dy, half * 2, 1, dy <= -2 ? light : dy > 3 ? dark : color);
  }
  if (open) for (let dy = -3; dy <= 3; dy++) {
    const half = Math.round(9 * Math.sqrt(Math.max(0, 1 - (dy / 3.5) ** 2)));
    px(ctx, x - half, cy - 2 + dy, half * 2, 1, dark);
  }
}
export function tubeRack(ctx, x, y, tubes = rackTubes.length) {
  for (let i = 0; i < tubes; i++) ring(ctx, x, y - 7 - i * 5, rackTubes[i], i === tubes - 1);
  const top = y - 9 - (tubes - 1) * 5;
  px(ctx, x - 1, y - 40, 3, top - (y - 40), wood[1]); px(ctx, x - 1, y - 40, 1, top - (y - 40), wood[0]); px(ctx, x + 1, y - 40, 1, top - (y - 40), wood[2]);
  px(ctx, x - 17, y - 50, 35, 11, wood[1]); px(ctx, x - 17, y - 50, 35, 1, wood[0]); px(ctx, x - 17, y - 40, 35, 1, wood[2]);
  signText(ctx, 'TUBES', x + 1, y - 48, '#f4f0e2');
}
