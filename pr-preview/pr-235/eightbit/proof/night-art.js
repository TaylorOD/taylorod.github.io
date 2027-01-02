import { box } from './people.js';
import { t, parts, townBuildings, townThings, townOccluders, occluderIds, disc, carouselBox, carouselFront, dressed } from './town.js';
import { riverTop } from './river-shape.js';
import { townLights } from '../night.js';

// How the town looks after dark. night.js says which lights are on. This draws them: windows
// that are lit or dark one by one, the dark laid over town with every lamp, lit window and sign
// cut out of it, more stars, and the carousel shut up for the night.
//
// Nothing here repaints the town. A dark window is the window as painted with its colors
// swapped for three tones of night glass. A lit one is the window as painted, left out of the
// dark, with any cool pane swapped for warm glass. So it works the same in every season and
// with whatever else dresses the town.
//
// Everyone who moves is drawn on a sheet of their own after dark, and the dark goes over them
// without the windows cut out of it. So someone walking past a lit window is a dark figure
// against it, and someone under a lamp is lit by it.

// ---------- colors ----------
export const nightTones = {
  // glass with no light behind it: the sky's reflection, the pane, the frame
  glass: ['#3a4a66', '#2b3852', '#1f2a40'],
  // the dark itself, the same blue the game has always laid over the night
  dark: '#07162f',
  // what a lamp adds to the ground it shines on
  lamp: '#ffc070',
  stars: ['#fffbe6', '#eee8c9', '#b9c3da', '#8f9cbc'],
  // a carousel bulb and the cupola's lamp, switched off
  bulb: '#8a7a62', cupola: t.dimGlass[1],
};
// A pane painted cool, with the evening in it, turns warm when the light behind it is on.
const warmFor = {
  [t.dimGlass[0]]: t.glass[1], [t.dimGlass[1]]: t.glass[1], [t.dimGlass[2]]: t.glass[2],
  '#9aaaa0': t.glass[0], '#7c8f80': t.glass[1], '#4f7f80': t.glass[1], '#c9b48a': t.glass[0], '#e7d3a6': '#ffe3a0',
};
const shutColors = { '#fff0b8': nightTones.bulb, '#f2b860': nightTones.bulb, '#f6d38a': nightTones.cupola };

// ---------- which windows there are ----------
// Every window and glazed door the buildings recorded while they were painted, with what the
// night needs to know about each: whose it is, whether it's on the ground floor, and its number
// among that building's ground floor or upstairs windows, in the order they were painted. They
// come building by building in the town's own order, each one once however often its building
// has been drawn, so the list is the same wherever it's asked for.
let windowList = null, windowsFrom = -1;
export function townWindows() {
  if (windowList && windowsFrom === parts.length) return windowList;
  const base = Object.fromEntries(townBuildings.map(b => [b.id, b.base])), order = Object.fromEntries(townBuildings.map((b, i) => [b.id, i]));
  const seen = new Set(), count = {};
  const once = p => { const key = [p.owner, p.kind, p.x, p.y, p.w, p.h].join(); return !seen.has(key) && seen.add(key); };
  windowList = parts.filter(p => (p.kind === 'window' || p.kind === 'door') && p.owner in base && once(p))
    .sort((a, b) => order[a.owner] - order[b.owner]).map(p => {
      const ground = p.y + p.h > base[p.owner] - 30, key = `${p.owner}|${ground}`;
      count[key] = (count[key] ?? -1) + 1;
      return { ...p, ground, n: count[key] };
    });
  windowsFrom = parts.length;
  return windowList;
}

// ---------- every glow ----------
// Each light in town as flat shapes on whole pixels: what it leaves out of the dark, and how
// much. A lamp is its lantern, two rings of light round it and three on the ground at its foot.
// A lit window is left out of the dark, and on the street it spills over the sidewalk. `cut` is how much of the dark a shape takes away, and `warm` shapes also take a
// little of the lamp's color.
const ring = (cx, cy, rx, ry, cut, warm = false) => ({ kind: 'disc', cx, cy, rx, ry, cut, warm });
const rect = (x, y, w, h, cut) => ({ kind: 'box', x, y, w, h, cut });
// light on the ground in front of a lit front: a strip that widens as it comes forward, in steps
const spill = (x, w, y, depth, cut) => ({ kind: 'spill', x, w, y, depth, cut });
function lampGlows(item) {
  const [bx, by, , bh] = item.box, x = bx + 8, h = bh - 4, base = item.base, s = Math.min(1, h / 96), r = n => Math.max(2, Math.round(n * s));
  const big = h >= 60, hw = Math.max(3, Math.round(h * .16)), top = base - h;
  const lantern = big ? rect(x - 4, top + 2, 9, 9, 1) : rect(x - Math.floor(hw / 2), top + 1, hw, hw - 1, 1);
  const cy = big ? top + 6 : top + Math.round(hw / 2);
  return [
    ring(x, cy, r(20), r(20), .12, true), ring(x, cy, r(11), r(11), .22, true), lantern,
    ring(x, base + 1, r(52), r(15), .18), ring(x, base + 1, r(36), r(10), .24, true), ring(x, base + 1, r(20), r(6), .3, true),
  ];
}
// the lamps on a wall, each one once however often its building has been drawn
function wallLamps() { const seen = new Set(); return parts.filter(p => p.kind === 'lamp' && !seen.has(`${p.x},${p.y}`) && seen.add(`${p.x},${p.y}`)); }
export function townGlows(lights, windows = townWindows()) {
  const glows = [];
  for (const item of townThings) if (item.kind === 'lamp') glows.push(...lampGlows(item));
  // the two lamps on the arcade's wall, and the clock on Main Hall's tower, lit all night
  for (const p of wallLamps()) glows.push(ring(p.x + 6, p.y + 5, 18, 18, .22, true), ring(p.x + 6, p.y + 5, 9, 9, .3, true), rect(p.x, p.y, p.w, p.h, 1));
  glows.push(ring(434, 214, 11, 11, .3), ring(434, 214, 6, 6, 1));
  const street = Object.fromEntries(townBuildings.map(b => [b.id, b.base])), thrown = [];
  const sign = (owner, kind) => parts.find(p => p.owner === owner && p.kind === kind);
  windows.forEach((w, i) => {
    if (!lights.lit[i]) return;
    glows.push({ kind: 'window', i, cut: 1 });
    // a lit front on the street throws its light over the sidewalk, and the cabin's door over the step
    if (w.owner === 'cabin') { if (w.kind === 'door') glows.push(spill(w.x, w.w, street.cabin, 14, .24)); }
    else if (w.ground && street[w.owner] >= 550) thrown.push([w.x, w.x + w.w, street[w.owner]]);
  });
  if (lights.marquee) {
    const board = sign('wilma', 'sign'), blade = sign('wilma', 'blade');
    if (board) { glows.push(rect(board.x - 8, board.y - 8, board.w + 16, board.h + 16, .3), rect(board.x, board.y, board.w, board.h, 1)); thrown.push([board.x, board.x + board.w, street.wilma]); }
    if (blade) glows.push(rect(blade.x - 5, blade.y - 5, blade.w + 10, blade.h + 10, .25), rect(blade.x, blade.y, blade.w, blade.h, 1));
  }
  // lit fronts side by side throw one pool of light between them, not one each with a gap
  thrown.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < thrown.length;) {
    let [x0, x1, y] = thrown[i], j = i + 1;
    for (; j < thrown.length && thrown[j][0] - x1 <= 48; j++) { x1 = Math.max(x1, thrown[j][1]); y = Math.max(y, thrown[j][2]); }
    glows.push(spill(x0, x1 - x0, y, 40, .24));
    i = j;
  }
  if (lights.arcade) {
    const board = sign('arcade', 'sign');
    if (board) glows.push(rect(board.x - 4, board.y - 4, board.w + 8, board.h + 8, .25), rect(board.x, board.y, board.w, board.h, 1));
  }
  if (lights.carousel) {
    const { cx, left, right, floor } = carouselBox;
    glows.push(ring(cx, floor + 6, 150, 36, .18), ring(cx, floor + 6, 118, 27, .24, true),
      rect(left + 10, 868, right - left - 20, floor - 868, .55), rect(left - 6, 860, right - left + 12, 14, .7),
      ring(cx, 820, 22, 14, .25, true), rect(cx - 10, 816, 20, 8, 1));
  }
  return glows;
}
// One glow drawn flat in a color: the dark is cut and tinted with these.
export function glowShape(ctx, glow, color) {
  if (glow.kind === 'disc') disc(ctx, glow.cx, glow.cy, glow.rx, glow.ry, color);
  if (glow.kind === 'box') box(ctx, glow.x, glow.y, glow.w, glow.h, color);
  if (glow.kind === 'spill') for (let d = 0; d < glow.depth; d += 4) box(ctx, glow.x - 2 - d / 2, glow.y + d, glow.w + 4 + d, 4, color);
}

// ---------- the windows, lit and dark ----------
// Each building is drawn once more by itself, and every window opening is read off it: the
// pixels inside the window that aren't the color of its rim, so the wall round an arch and the
// frame round a shop window stay out of it. From those come two cutouts of the building's
// windows: every opening in night glass, and the cool panes in warm glass.
// A flower box on a sill stands in front of its window and is no part of the glass. These are
// the greens and petals such boxes are drawn in, as the season in town paints them today.
const plantColors = ['#4f8a45', '#6a9c4a', '#5f9a4c', '#86b05a', '#3f7a3e', '#fbe0c8', ...t.flower];
function plantsNow() {
  const c = sheet(plantColors.length, 8), g = c.getContext('2d');
  // each color in a column of its own, tall enough that winter's snow only lies on the top of it
  dressed(g, 'night-plants', paint => plantColors.forEach((color, i) => box(paint, i, 0, 1, 8, color)));
  return new Set(new Uint32Array(g.getImageData(0, 7, plantColors.length, 1).data.buffer));
}
const rgba = hex => (255 << 24 | parseInt(hex.slice(5, 7), 16) << 16 | parseInt(hex.slice(3, 5), 16) << 8 | parseInt(hex.slice(1, 3), 16)) >>> 0;
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let fronts = null;
function buildFronts(art) {
  const windows = townWindows(), tones = nightTones.glass.map(rgba);
  const warm = new Map(Object.entries(warmFor).map(([from, to]) => [rgba(from), rgba(to)]));
  const backdrop = art?.getContext('2d'), plants = plantsNow();
  fronts = new Map(); fronts.count = windows.length; darks.town.key = darks.people.key = null;
  for (const b of townBuildings) {
    const mine = windows.map((w, i) => ({ ...w, i })).filter(w => w.owner === b.id);
    if (!mine.length) continue;
    const [bx, by, bw, bh] = b.box, drawn = sheet(bw, bh), g = drawn.getContext('2d'), kept = parts.length;
    g.translate(-bx, -by); b.draw(g); parts.length = kept;
    const px = new Uint32Array(g.getImageData(0, 0, bw, bh).data.buffer);
    // a building that isn't drawn again over what's behind it only counts where the town shows
    // it: a tree painted in front of a window keeps its leaves
    const shown = occluderIds.includes(b.id) || !backdrop ? px : new Uint32Array(backdrop.getImageData(bx, by, bw, bh).data.buffer);
    const dark = g.createImageData(bw, bh), lit = g.createImageData(bw, bh);
    const darkPx = new Uint32Array(dark.data.buffer), litPx = new Uint32Array(lit.data.buffer);
    for (const w of mine) {
      const x0 = Math.max(0, w.x - bx), y0 = Math.max(0, w.y - by), x1 = Math.min(bw, w.x + w.w - bx), y1 = Math.min(bh, w.y + w.h - by);
      w.clip = [x0, y0, x1 - x0, y1 - y0];
      const rim = new Set(plants);
      for (let x = x0; x < x1; x++) { rim.add(px[y0 * bw + x]); rim.add(px[(y1 - 1) * bw + x]); }
      for (let y = y0; y < y1; y++) { rim.add(px[y * bw + x0]); rim.add(px[y * bw + x1 - 1]); }
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const at = y * bw + x, color = px[at];
        if (rim.has(color) || color >>> 24 !== 255 || shown[at] !== color) continue;
        const bright = (color & 255) * .299 + (color >>> 8 & 255) * .587 + (color >>> 16 & 255) * .114;
        darkPx[at] = tones[bright > 150 ? 0 : bright > 80 ? 1 : 2];
        if (warm.has(color)) litPx[at] = warm.get(color);
      }
    }
    const cut = image => { const c = sheet(bw, bh); c.getContext('2d').putImageData(image, 0, 0); return c; };
    fronts.set(b.id, { id: b.id, x: bx, y: by, windows: mine, dark: cut(dark), lit: cut(lit), now: sheet(bw, bh), key: null });
  }
}
// A building's windows as they are right now, each one lit or dark, kept until one changes.
function frontNow(front, lights) {
  const key = front.windows.map(w => lights.lit[w.i] ? 1 : 0).join('');
  if (key !== front.key) {
    const g = front.now.getContext('2d'); g.clearRect(0, 0, front.now.width, front.now.height);
    for (const w of front.windows) { const [x, y, cw, ch] = w.clip; if (cw > 0 && ch > 0) g.drawImage(lights.lit[w.i] ? front.lit : front.dark, x, y, cw, ch, x, y, cw, ch); }
    front.key = key;
  }
  return front.now;
}

// ---------- the dark ----------
// The whole night in one piece: the dark blue over everything, with every glow cut out of it.
// There are two of it. The town's has the lit windows cut out. The one for whoever stands in
// front of the town doesn't, so a lit window never shows through a person. Each is only made
// again when a light goes on or off.
const darks = { town: { sheet: null, key: null }, people: { sheet: null, key: null } };
function darkNow(lights, whose = 'town') {
  const dark = darks[whose], key = lights.lit.map(on => on ? 1 : 0).join('') + [lights.marquee, lights.arcade, lights.carousel].map(Number).join('');
  if (dark.sheet && key === dark.key) return dark.sheet;
  dark.sheet ||= sheet(1536, 1024); dark.key = key;
  const g = dark.sheet.getContext('2d'), windows = townWindows();
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; box(g, 0, 0, 1536, 1024, nightTones.dark);
  const glows = townGlows(lights, windows);
  g.globalCompositeOperation = 'destination-out';
  for (const glow of glows) {
    g.globalAlpha = glow.cut;
    if (glow.kind !== 'window') { glowShape(g, glow, '#000000'); continue; }
    if (whose !== 'town') continue;
    const w = windows[glow.i], front = fronts.get(w.owner), [x, y, cw, ch] = front.windows.find(one => one.i === glow.i).clip;
    if (cw > 0 && ch > 0) g.drawImage(front.dark, x, y, cw, ch, front.x + x, front.y + y, cw, ch);
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = .16;
  for (const glow of glows) if (glow.warm) glowShape(g, glow, nightTones.lamp);
  g.globalAlpha = 1;
  return dark.sheet;
}

// ---------- what the town view calls ----------
// Which lights are on at this moment, worked out a few times a second and kept in between.
let kept = null, keptAt = -1;
export function nightNow(time, light, art) {
  const tick = Math.floor(time / 300), windows = townWindows();
  if (!kept || tick !== keptAt || kept.lit.length !== windows.length) { kept = townLights(time, windows); keptAt = tick; }
  if ((!fronts || fronts.count !== windows.length) && typeof document !== 'undefined' && light.lights > 0) buildFronts(art);
  return { ...kept, light, time, ready: !!fronts && light.lights > 0 };
}
// Straight after the backdrop: the buildings people can walk behind, drawn again the way they
// are by day, then every window in town, lit or dark, and the river walk's lamps on the water.
export function nightGround(ctx, night, reduced = false) {
  if (!night.ready) return;
  for (const b of townOccluders()) ctx.drawImage(b.canvas, b.x, b.top);
  ctx.save(); ctx.globalAlpha = night.light.lights;
  for (const front of fronts.values()) ctx.drawImage(frontNow(front, night), front.x, front.y);
  ctx.globalAlpha = night.light.lights * .8;
  lampsOnWater(ctx, reduced ? 0 : night.time);
  ctx.restore();
}
// What everyone who moves is drawn on. By day that's the town itself. After dark it's a clear
// sheet the size of the view, lined up with it, that goes over the town once the dark is on both.
let stage = null;
export function nightStage(view, night) {
  if (!night.ready || !view.canvas) return view;
  const { width, height } = view.canvas;
  if (!stage || stage.width !== width || stage.height !== height) stage = sheet(width, height);
  const g = stage.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, width, height);
  g.setTransform(view.getTransform());
  return g;
}
// A building people can walk behind, in its turn among them. By day it's drawn over whoever is
// behind it. After dark it's already in the town with its windows, so it rubs out whoever is
// behind it instead.
export function nightFront(ctx, b) {
  if (!stage || ctx.canvas !== stage) { ctx.drawImage(b.canvas, b.x, b.top); return; }
  ctx.globalCompositeOperation = 'destination-out'; ctx.drawImage(b.canvas, b.x, b.top); ctx.globalCompositeOperation = 'source-over';
}
// The dark, as deep as the hour makes it: over the town with the lit windows left out, over
// everyone in front with only the lamps and signs left out, and then they go onto the town.
export function nightOver(view, night, people = view) {
  const deep = night.ready ? night.light.night : 0;
  if (deep > 0) { view.save(); view.globalAlpha = deep; view.drawImage(darkNow(night), 0, 0); view.restore(); }
  if (people === view) return;
  if (deep > 0) { people.save(); people.globalCompositeOperation = 'source-atop'; people.globalAlpha = deep; people.drawImage(darkNow(night, 'people'), 0, 0); people.restore(); }
  view.save(); view.setTransform(1, 0, 0, 1, 0, 0); view.drawImage(people.canvas, 0, 0); view.restore();
}

// ---------- the river ----------
// Each lamp on the river walk shows in the water below it: three short strokes that shift a
// pixel back and forth with the current.
export function lampsOnWater(ctx, time = 0) {
  for (const item of townThings) {
    if (item.kind !== 'lamp' || item.base !== 648) continue;
    const x = item.box[0] + 8, top = riverTop(x) + 5, beat = Math.floor(time / 520);
    [[7, 0], [5, 6], [3, 11]].forEach(([w, dy], i) => box(ctx, x - Math.floor(w / 2) + ((beat + i) % 2 ? 1 : -1), top + dy, w, 2, i ? t.glass[1] : t.glass[0]));
  }
}

// ---------- the sky ----------
// More stars than the dusk has: faint ones in three tones, ten bright ones that twinkle, the
// Big Dipper standing on its handle over the north end of town, and now and then a shooting
// star. They keep clear of the moon and the clouds, and hold still for anyone who's asked for
// less motion.
const dipper = [[978, 22], [1003, 17], [1027, 24], [1049, 36], [1054, 57], [1085, 62], [1091, 39]];
const brightStars = [[64, 24], [203, 61], [318, 14], [467, 47], [596, 22], [741, 66], [842, 12], [1180, 28], [1311, 58], [1463, 19]];
const clouds = [[.09, 38, 115], [.34, 19, 90], [.63, 82, 160], [.82, 54, 110]].map(([x, y, w]) => [Math.round(1536 * x) - 2, y - 10, w + 4, 18]);
const clear = (x, y, moon) => !(moon && Math.abs(x - moon[0]) < 17 && Math.abs(y - moon[1]) < 17) && !clouds.some(([cx, cy, cw, ch]) => x >= cx && x < cx + cw && y >= cy && y < cy + ch);
export function nightStars(ctx, time = 0, reduced = false, moon = null) {
  const [glint, pale, blue, faint] = nightTones.stars;
  for (let i = 0; i < 150; i++) {
    const x = (i * 397 + 211) % 1536, y = 4 + (i * 131 + i * i * 7) % 150;
    if (clear(x, y, moon)) box(ctx, x, y, 1, 1, i % 4 === 0 ? pale : i % 4 === 1 ? blue : faint);
  }
  brightStars.forEach(([x, y], i) => {
    if (!clear(x, y, moon)) return;
    // each one draws in its arms for a moment, on its own beat
    const small = !reduced && Math.floor((time + i * 977) / 430) % 7 === 0;
    if (!small) { box(ctx, x - 1, y, 3, 1, blue); box(ctx, x, y - 1, 1, 3, blue); }
    box(ctx, x, y, 1, 1, glint);
  });
  for (const [x, y] of dipper) if (clear(x, y, moon)) { box(ctx, x, y, 2, 2, glint); box(ctx, x - 1, y + 2, 1, 1, blue); box(ctx, x + 2, y - 1, 1, 1, blue); }
  if (reduced) return;
  // a shooting star every half minute or so: a bright head and a tail that shortens as it goes
  const span = 27000, lasts = 560, turn = Math.floor(time / span), since = time - turn * span - 4000 - (turn * 7919) % 15000;
  if (since < 0 || since >= lasts) return;
  const step = Math.floor(since / 40), x = 180 + (turn * 613) % 1100 + step * 8, y = 8 + (turn * 211) % 46 + step * 3;
  box(ctx, x, y, 2, 1, glint);
  for (let k = 1; k <= Math.min(4, 14 - step); k++) box(ctx, x - k * 4, y - Math.round(k * 1.5), 3, 1, k < 3 ? pale : blue);
}
// The stars as bright as the hour and the season's air leave them.
export function nightSky(ctx, light, time = 0, reduced = false) {
  if (!(light.stars > 0)) return;
  ctx.save(); ctx.globalAlpha = light.stars;
  nightStars(ctx, time, reduced, light.moon.y < 190 ? [Math.round(1536 * light.moon.x), Math.round(light.moon.y)] : null);
  ctx.restore();
}

// ---------- the carousel, shut ----------
// The front of the carousel with its bulbs and the cupola's lamp switched off. It's the same
// drawing with those three colors swapped, so the roof, the eave and the poles can't drift.
function swapped(ctx, colors) {
  return new Proxy(ctx, {
    get(target, key) { const value = target[key]; return typeof value === 'function' ? value.bind(target) : value; },
    set(target, key, value) { target[key] = key === 'fillStyle' ? colors[value] ?? value : value; return true; },
  });
}
export function shutCarousel(ctx) { carouselFront(swapped(ctx, shutColors), 0); }
