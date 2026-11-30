import { box } from './proof/people.js';
import { clock, timeAt, weekLength } from './clock.js';

// Paragliders off Mount Jumbo. The L hill has a launch you can only hike to, so it's paragliders
// that fly it, not hang gliders, who fly Mount Sentinel. A couple of evenings a week a few pilots
// hike up above the L, lay out their wings and launch one after another around sunset. They work
// the ridge in front of the L for a while, back and forth in the lift, then glide out west across
// the valley over town in the last light and away. Everything is worked out from the time.
export const launch = { x: 1384, y: 46 };
// Wednesday and Saturday, from just before sunset
export const flyingDays = [[2, 18.9], [5, 18.7]];
// each pilot works their own height band on the ridge, so nobody flies through anybody
const pilots = [
  { wing: ['#e2483d', '#f2c230'], at: 0, soar: 26000, phase: Math.PI, band: 48, center: 1300 },
  { wing: ['#3f8fd0', '#f4f0e6'], at: 9000, soar: 22000, phase: Math.PI / 2, band: 66, center: 1292 },
  { wing: ['#4fb072', '#f08a3a'], at: 27000, soar: 30000, phase: Math.PI / 2, band: 84, center: 1284 },
];
export const inflate = 2500, glideOut = 26000;
const sessionLength = Math.max(...pilots.map(p => p.at + inflate + p.soar + glideOut));
// where each session starts, within the town's week
export const sessions = flyingDays.map(([day, hour]) => timeAt(day, hour));

// The ridge loop: back and forth along the face of the hill, a little higher on the turns, all
// above the cabin's roof. It starts and ends at the launch side of the loop.
function ridge(t, p) {
  const a = t / 4200 + p.phase;
  return { x: p.center + Math.sin(a) * 58, y: p.band + Math.cos(a * 2) * 2, bank: Math.cos(a) };
}
const ease = k => k * k * (3 - 2 * k);
export function paragliders(time) {
  const t = ((time % weekLength) + weekLength) % weekLength, out = [];
  for (const start of sessions) {
    const s = t - start;
    if (s < 0 || s >= sessionLength) continue;
    pilots.forEach((p, i) => {
      const k = s - p.at;
      if (k < 0) return;
      // laying out and pulling the wing up overhead on the slope above the L
      if (k < inflate) { out.push({ i, wing: p.wing, x: launch.x + i * 6, y: launch.y + i, rise: k / inflate, standing: true, bank: 0 }); return; }
      const air = k - inflate, from = { x: launch.x + i * 6, y: launch.y + i };
      // the first seconds off the hill ease from the launch onto the ridge loop
      if (air < p.soar) {
        const r = ridge(air, p), blend = ease(Math.min(1, air / 3000));
        out.push({ i, wing: p.wing, x: from.x + (r.x - from.x) * blend, y: from.y + (r.y - from.y) * blend, bank: r.bank * blend });
        return;
      }
      // then out west over the valley, slowly losing height, and off the edge of town
      const g = air - p.soar;
      if (g >= glideOut) return;
      const end = ridge(p.soar, p), q = g / glideOut, lift = Math.sin(q * Math.PI * 3) * 3;
      out.push({ i, wing: p.wing, x: end.x + (-60 - end.x) * q, y: end.y + (128 - end.y) * ease(q) + lift, bank: -.4 });
    });
  }
  return out;
}
export const flyingNow = time => paragliders(time).length > 0;

// A paraglider from across the valley: the wing a curved row of cells in two colors with a dark
// leading edge, the lines down to the pilot sitting in the harness, all on whole pixels. Banking
// drops one tip of the wing.
export function drawParaglider(ctx, g) {
  const x = Math.round(g.x), y = Math.round(g.y), half = 9;
  const top = g.standing ? Math.round(y - 4 - 9 * g.rise) : y - 13;
  for (let c = -half; c <= half; c++) {
    if (g.standing && Math.abs(c) > Math.round(half * Math.max(.3, g.rise))) continue;
    const curve = Math.round((c / half) ** 2 * 3), tilt = Math.round((c / half) * g.bank * 2), cy = top + curve + tilt;
    box(ctx, x + c, cy, 1, 1, '#2a2a30');
    box(ctx, x + c, cy + 1, 1, 2, g.wing[Math.floor((c + half) / 2) % 2]);
  }
  // lines from the wing to the harness, every other pixel
  if (!g.standing || g.rise > .6) {
    for (const end of [-6, 0, 6]) {
      const ey = top + 3 + Math.round((end / half) ** 2 * 3) + Math.round((end / half) * g.bank * 2);
      for (let k = 1; k < y - 3 - ey; k += 2) box(ctx, x + Math.round(end * (1 - k / (y - 3 - ey))), ey + k, 1, 1, '#cfc8b8');
    }
  }
  // the pilot: legs out front sitting in the harness, or standing on the slope
  if (g.standing) { box(ctx, x - 1, y - 5, 2, 2, '#e0b090'); box(ctx, x - 1, y - 3, 2, 3, '#2a2a30'); }
  else { box(ctx, x - 1, y - 4, 2, 2, '#e0b090'); box(ctx, x - 1, y - 2, 3, 2, '#2a2a30'); box(ctx, x + 1, y - 1, 2, 1, '#2a2a30'); }
}
export { clock };
