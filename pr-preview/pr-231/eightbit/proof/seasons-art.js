import { box } from './people.js';
import { t, pine, leafTree, disc, dressTown, parts } from './town.js';

// What the town looks like in each season. Spring is the town as painted. The others dress it
// through dressTown in town.js, with the same rules as everything else: flat color on whole
// pixels, three tones a material.
//
// A season changes three things. Flat ground and far hills swap their tones for the season's,
// color for color, as they're painted. Trees are drawn the season's way: hazed in summer, turned
// in fall with larch gold among the far pines, bare or snowed on in winter. And in winter snow
// settles on top of whatever stands up, found from the thing's own outline as it draws.

const hex = color => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
const blend = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const wash = (tones, color, k) => tones.map(tone => blend(tone, color, k));
const rand = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (seed, n) => Math.floor(rand(seed * 7919 + 101)() * n);

// ---------- the tones ----------
const haze = '#d9c3ad';
export const snow = ['#f7fafa', '#e6edf0', '#c9d6de'];
// Leaf colors for the fall, five tones each like t.leaf: cottonwood and aspen gold, maple orange
// and red, and one still turning.
export const fallLeaves = {
  gold: ['#f6dc74', '#ecc24e', '#d69f3a', '#b07a30', '#7e5628'],
  amber: ['#f4b45c', '#e8923e', '#cf7030', '#a4522a', '#743a24'],
  red: ['#ee8a5c', '#d9603f', '#b94732', '#8f342c', '#632626'],
  turning: ['#d6d066', '#b4b84e', '#8c9c42', '#667c3a', '#4a5c32'],
};
const fallMix = ['gold', 'gold', 'gold', 'amber', 'amber', 'red', 'turning'];
// western larch, the one conifer that turns: gold among the green on the far slopes each October
export const larch = ['#e2c060', '#d0aa4e', '#b89244', '#a07c3e', '#826536'];
const summerLeaf = ['#9cbc56', '#739a42', '#52823a', '#386632', '#284e2d'];

// tones by material for each season, only the materials that change
export const seasonTones = {
  summer: {
    far: wash(t.far, haze, .55), ridge: wash(t.ridge, haze, .42), snow: wash(['#8f9d9c', '#84928f', '#788684'], haze, .5),
    sentinel: wash(['#b9ae6a', '#a69c5f', '#818056'], haze, .14), hillL: wash(['#b8aa6c', '#a59862', '#7c7a58'], haze, .2),
    pineFar: wash(t.pineFar, haze, .3), pineMid: wash(t.pineMid, haze, .15),
    meadow: ['#869c52', '#778d4b', '#667d44'],
  },
  fall: {
    sentinel: ['#b7a765', '#a3955a', '#7f7a52'], hillL: ['#b5a56a', '#a2935e', '#7a7654'],
    meadow: ['#b0a058', '#9f914f', '#8a7d46'], grass: ['#8a9a4c', '#7a8c46', '#6a7c40'], park: ['#70894c', '#667f49', '#587144'],
    leaf: fallLeaves.gold, flower: ['#d9743a', '#c95f36', '#f0c44e'],
  },
  winter: {
    far: ['#b9c9d6', '#a9bccb', '#8fa6b8'], ridge: ['#9db4c2', '#8aa5b6', '#7491a4'], snow: ['#f5f4ee', '#e8e9e6', '#ccd3d9'],
    sentinel: ['#f1f5f6', '#dfe8ed', '#b9cad8'], hillL: ['#eef3f4', '#dbe5ea', '#b4c6d4'], letter: ['#cdbb97', '#bfad8a', '#a8977a'],
    meadow: ['#f4f7f7', '#e9eff2', '#d3dee6'], grass: ['#f4f7f7', '#e7eef1', '#d2dee6'], park: ['#f2f6f7', '#e3ebef', '#cfdbe4'],
    path: wash(t.path, snow[1], .45), roof: snow,
    river: ['#2f6f7a', '#1c5a66', '#d5e3ea'], rock: [snow[0], t.rock[1], t.rock[2]],
    leaf: [t.leaf[0], t.leaf[1], snow[0], '#4b6444', t.leaf[4]], flower: ['#c9503c', '#a8402f', '#d8c8a0'],
  },
};
// colors the town's art writes out itself instead of taking from t: the tufts and wildflower
// clumps on the banks and lawns, and the marks on Mount Jumbo
const literals = {
  summer: { '#91a07b': '#b3ad86' },
  fall: { '#91a07b': '#b9ab78', '#4a7e3a': '#7a7a3c', '#8cb043': '#c9a94e', '#5f8f3a': '#a8873e', '#b4cc52': '#e0c46a', '#4f8a45': '#7d7a40', '#6a9c4a': '#9a8a48', '#5f9a4c': '#8a8a44', '#3f7a3e': '#6a7038', '#86b05a': '#b0a352' },
  winter: { '#91a07b': '#c3d1db', '#4a7e3a': '#d2dee6', '#8cb043': '#b9a070', '#5f8f3a': '#9a8258', '#b4cc52': '#d0bc8c', '#4f8a45': '#b9a888', '#6a9c4a': snow[0], '#5f9a4c': '#8fa58c', '#3f7a3e': '#6f8a72', '#86b05a': snow[0] },
};
// The color swaps for a season: every tone of every material that changes, and the literals.
export function seasonColors(season) {
  const map = new Map();
  for (const [material, tones] of Object.entries(seasonTones[season] || {})) t[material].forEach((from, i) => map.set(from, tones[i]));
  for (const [from, to] of Object.entries(literals[season] || {})) map.set(from, to);
  return map;
}

// ---------- painting through a season ----------
// A canvas that swaps colors as they're set, and can tell a watcher about every block filled.
// One is kept for each real canvas, so nothing is made over again each frame.
const RAW = Symbol('the canvas underneath');
const kept = new WeakMap();
function through(ctx, colors) {
  const raw = ctx[RAW] ?? ctx;
  let made = kept.get(raw);
  if (!made || made.colors !== colors) {
    const state = { watch: null }, bound = new Map();
    const fillRect = (x, y, w, h) => { state.watch?.(x, y, w, h); raw.fillRect(x, y, w, h); };
    const canvas = new Proxy(raw, {
      get(target, key) {
        if (key === RAW) return raw;
        if (key === 'fillRect') return fillRect;
        const value = target[key];
        if (typeof value !== 'function') return value;
        if (!bound.has(key)) bound.set(key, value.bind(target));
        return bound.get(key);
      },
      set(target, key, value) { target[key] = key === 'fillStyle' ? colors.get(value) ?? value : value; return true; },
    });
    kept.set(raw, made = { colors, state, canvas, raw });
  }
  return made;
}
const rawOf = ctx => ctx[RAW] ?? ctx;

// ---------- trees ----------
function stroke(ctx, x0, y0, x1, y1, thick, color) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), upright = Math.abs(y1 - y0) >= Math.abs(x1 - x0);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + (x1 - x0) * s / steps), y = Math.round(y0 + (y1 - y0) * s / steps);
    if (upright) box(ctx, x - Math.floor(thick / 2), y, thick, 1, color); else box(ctx, x, y - Math.floor(thick / 2), 1, thick, color);
  }
}
const barks = [t.trunk, ['#8a7058', '#6e5844', '#4e3f32'], ['#e4dccb', '#cfc6b2', '#8f877a']];
// A leafy tree in winter: the trunk, limbs forking up and out to where the crown was, twigs at
// the ends, and snow lying along the tops of the limbs and round the foot.
export function bareTree(ctx, x, root, h, w, seed = 1, snowy = true) {
  const rng = rand(seed * 7919 + 3), roll = rng(), bark = roll < .62 ? barks[0] : roll < .86 ? barks[1] : barks[2];
  const tw = Math.max(2, Math.min(10, Math.round(w * .1 + rng() * 2))), lean = Math.round((rng() - .5) * Math.max(2, w * .08));
  const fork = root - Math.round(h * (.3 + rng() * .08)), top = root - h, reach = w / 2;
  // a drift round the foot, kept above the root so the tree stands no lower than it did in leaf
  const drift = Math.max(1, Math.round(w * .03));
  if (snowy) disc(ctx, x, root - drift - 1, tw + Math.round(w * .12), drift, snow[1]);
  for (let y = fork; y < root; y++) {
    const k = (root - y) / (root - fork), cx = Math.round(x + lean * k), flare = y >= root - 2 ? 2 : y >= root - 4 ? 1 : 0, half = Math.floor(tw / 2) + (tw > 2 ? flare : 0);
    box(ctx, cx - half, y, half * 2 + 1, 1, bark[1]); box(ctx, cx - half, y, 1, 1, bark[0]); box(ctx, cx + half, y, 1, 1, bark[2]);
  }
  // limbs stay inside the round crown the tree has in leaf: one that would leave it stops short
  const cy = top + h * .4, ry = h * .4, inside = (px, py) => ((px - x) / reach) ** 2 + ((py - cy) / ry) ** 2 <= 1;
  const limb = (x0, y0, angle, length, thick, depth) => {
    let x1, y1, tries = 0;
    do { x1 = x0 + Math.cos(angle) * length; y1 = y0 - Math.sin(angle) * length; length *= .7; } while (!inside(x1, y1) && ++tries < 4);
    if (!inside(x1, y1)) return;
    length /= .7;
    stroke(ctx, Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), thick, depth < 2 ? bark[1] : bark[2]);
    if (snowy && depth < 3 && Math.abs(x1 - x0) > Math.abs(y1 - y0) * .7) {
      const steps = Math.round(Math.abs(x1 - x0));
      for (let s = 1; s < steps; s++) box(ctx, Math.round(x0 + (x1 - x0) * s / steps), Math.round(y0 + (y1 - y0) * s / steps) - Math.floor(thick / 2) - 1, 1, 1, snow[0]);
    }
    if (length < 4 || depth > 3) return;
    const spread = .45 + rng() * .3;
    for (let i = 0; i < 2; i++) {
      // every limb keeps reaching upward and outward, the way a cottonwood's do
      const next = Math.max(.3, Math.min(Math.PI - .3, angle + (i - .5) * 2 * spread + (rng() - .5) * .3));
      limb(x1, y1, next, length * (.62 + rng() * .14), Math.max(1, thick - 1), depth + 1);
    }
  };
  const mains = 3, thick = Math.max(1, Math.round(tw * .6));
  for (let i = 0; i < mains; i++) limb(x + lean, fork + Math.round(rng() * 3), Math.PI / 2 + (i - 1) * (.6 + rng() * .2) + (rng() - .5) * .2, h * (.2 + rng() * .06), thick, 0);
  if (snowy) box(ctx, x + lean - Math.floor(tw / 2), fork - 1, tw, 1, snow[0]);
}
// Leaves let go under a turned tree: a scatter in its own colors round its foot.
function fallenLeaves(ctx, tree, tones) {
  const rng = rand(tree.seed * 389 + 7), rx = Math.min(tree.w * .55, tree.w / 2 + 6), ry = Math.max(1, Math.min(6, tree.w * .08));
  for (let i = 0; i < Math.round(tree.w * .5); i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng());
    box(ctx, Math.round(tree.x + Math.cos(a) * rx * d), Math.round(tree.base - 1 + Math.sin(a) * ry * d), tree.w > 40 && rng() < .4 ? 2 : 1, 1, tones[Math.floor(rng() * 3)]);
  }
}
const far = tree => tree.tones === 'pineFar' || tree.tones === 'pineMid';
const isLarch = tree => tree.area === 'forest' && (far(tree) ? pick(tree.seed, 4) === 0 : pick(tree.seed, 7) === 0);
// A tree drawn the season's way. Says true when it drew it, so the town doesn't draw it again.
export function seasonTree(ctx, tree, season) {
  const g = rawOf(ctx), leafy = tree.shape !== 'pine';
  if (season === 'summer') {
    if (leafy) leafTree(g, tree.x, tree.base, tree.h, tree.w, tree.seed, summerLeaf);
    else if (far(tree)) pine(g, tree.x, tree.base, tree.h, tree.w, seasonTones.summer[tree.tones], tree.seed);
    else return false;
  } else if (season === 'fall') {
    if (leafy) {
      const tones = fallLeaves[fallMix[pick(tree.seed, fallMix.length)]];
      fallenLeaves(g, tree, tones); leafTree(g, tree.x, tree.base, tree.h, tree.w, tree.seed, tones);
    } else if (isLarch(tree)) pine(g, tree.x, tree.base, tree.h, tree.w, wash(larch, t[tree.tones][1], tree.tones === 'pineFar' ? .3 : tree.tones === 'pineMid' ? .15 : 0), tree.seed);
    else return false;
  } else if (season === 'winter') {
    if (leafy) bareTree(g, tree.x, tree.base, tree.h, tree.w, tree.seed);
    else {
      // snow on the boughs: the highlight of every tier goes white, fainter on the far slopes
      const tones = t[tree.tones || 'pine'], white = tree.tones === 'pineFar' ? blend(snow[1], tones[0], .45) : tree.tones === 'pineMid' ? blend(snow[1], tones[0], .25) : snow[0];
      pine(g, tree.x, tree.base, tree.h, tree.w, [white, ...tones.slice(1)], tree.seed);
      if (tree.h > 40) box(g, tree.x - 1, tree.base - tree.h, 2, 2, white);
    }
  } else return false;
  return true;
}

// ---------- snow on whatever stands up ----------
// While a building or a lamp draws, the top of every column it fills is noted. Snow lies along
// that outline, thicker on a flat run than on a slope or a point, and along the top of awnings.
const caps = new Map();
function snowCap(tops, feet, awnings) {
  const out = [], xs = [...tops.keys()].sort((a, b) => a - b), wide = xs.length ? xs.at(-1) - xs[0] + 1 : 0;
  const lay = (x, y, w, deep) => { out.push([x, y, w, deep, snow[0]]); if (deep > 1) out.push([x, y + deep - 1, w, 1, snow[1]]); };
  for (let i = 0; i < xs.length;) {
    let j = i; while (j + 1 < xs.length && xs[j + 1] === xs[j] + 1 && tops.get(xs[j + 1]) === tops.get(xs[i])) j++;
    const run = j - i + 1, y = tops.get(xs[i]);
    // how far the outline steps down or up on either side: a small step is a slope, a big one a wall
    const steps = [xs[i] - 1, xs[j] + 1].map(x => tops.has(x) ? Math.abs(tops.get(x) - y) : 99), step = Math.min(...steps);
    let deep = run >= 40 ? 6 : run >= 12 ? 4 : run >= 4 ? 3 : run >= 2 ? 2 : 1;
    // down a slope the snow is as deep again as the slope is steep, so it shows as thick as on the flat
    if (run < 4 && wide >= 24 && step <= 4) deep = 2 + 2 * step;
    if (wide < 8) deep = Math.min(deep, 2);
    // never deeper than the thing is tall there, so nothing stands lower under snow
    for (let k = i; k <= j; k++) deep = Math.min(deep, feet.get(xs[k]) - y);
    lay(xs[i], y, run, deep);
    i = j + 1;
  }
  for (const a of awnings) lay(a.x, a.y, a.w, 3);
  return out;
}
function snowedOn(colors) {
  return (ctx, id, draw) => {
    const made = through(ctx, colors);
    if (!caps.has(id)) {
      const tops = new Map(), feet = new Map(), before = parts.length, watching = made.state.watch;
      made.state.watch = (x, y, w, h) => { for (let xx = x; xx < x + w; xx++) if (h > 0) { if (!(tops.get(xx) <= y)) tops.set(xx, y); if (!(feet.get(xx) >= y + h)) feet.set(xx, y + h); } };
      draw(made.canvas); made.state.watch = watching;
      caps.set(id, snowCap(tops, feet, parts.slice(before).filter(part => part.kind === 'awning')));
    } else draw(made.canvas);
    for (const [x, y, w, h, color] of caps.get(id)) box(made.raw, x, y, w, h, color);
  };
}

// ---------- dressing the town ----------
// The dressing for a season, in the shape dressTown in town.js takes. Spring has none.
export function seasonDressing(season) {
  if (!seasonTones[season]) return {};
  const colors = seasonColors(season);
  return {
    season,
    paint: ctx => through(ctx, colors).canvas,
    tree: (ctx, tree) => seasonTree(ctx, tree, season),
    ...(season === 'winter' ? { stand: snowedOn(colors) } : {}),
  };
}
export function dressTownFor(season) { caps.clear(); dressTown(seasonDressing(season)); }
