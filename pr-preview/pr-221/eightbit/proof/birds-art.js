import { box } from './people.js';

// Hot Coco and the birds of Missoula, on the same grid as everyone else. Everything faces right
// and mirrors for left. The birds are small, so they're drawn from pixel maps: each letter is a
// color, a dot is see-through, and the bottom middle of the map is where the bird stands.
export function sprite(ctx, x, y, f, rows, pal) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length)), ox = Math.floor(w / 2);
  rows.forEach((row, j) => [...row].forEach((ch, i) => { const c = pal[ch]; if (c) box(ctx, f > 0 ? x - ox + i : x + ox - i, y - h + j, 1, 1, c); }));
}

// ---------- Hot Coco ----------
// An orange tabby with a white chest and socks. Walking, sitting, washing a paw, stalking low,
// mid pounce, curled up asleep, and sitting up watching a bird she just missed.
const coco = { fur: '#e08a3a', light: '#f2a85a', stripe: '#b8642a', white: '#f6e8d4', nose: '#e89aa0', eye: '#7aa84a', pupil: '#1e2a14', ear: '#d98a8a' };
function mir(ctx, x, y, f) { return (vx, vy, w, h, c) => box(ctx, f > 0 ? x + vx : x - vx - w, y + vy, w, h, c); }
function cocoHead(r, hx, hy, up = false) {
  r(hx, hy, 8, 7, coco.fur); r(hx + 1, hy, 6, 1, coco.light);
  r(hx, hy - 2, 2, 2, coco.fur); r(hx + 5, hy - 2, 2, 2, coco.fur); r(hx + 1, hy - 1, 1, 1, coco.ear); r(hx + 5, hy - 1, 1, 1, coco.ear);
  r(hx + 2, hy + 1, 1, 1, coco.stripe); r(hx + 4, hy + 1, 1, 1, coco.stripe);
  r(hx + 5, hy + (up ? 2 : 3), 2, 1, coco.eye); r(hx + 6, hy + (up ? 2 : 3), 1, 1, coco.pupil);
  r(hx + 5, hy + 5, 3, 2, coco.white); r(hx + 8, hy + 4, 1, 1, coco.nose);
}
export function cocoWalk(ctx, x, y, f = 1, frame = 0) {
  const r = mir(ctx, x, y, f), s = [0, 1, 0, -1][frame % 4];
  for (const [lx, o, near] of [[-9, s, 0], [-6, -s, 1], [3, -s, 0], [6, s, 1]]) { r(lx + o, -4, 2, 4, near ? coco.fur : coco.stripe); r(lx + o, -1, 2, 1, near ? coco.white : coco.stripe); }
  r(-10, -9, 18, 6, coco.fur); r(-9, -10, 16, 1, coco.light); r(-9, -4, 16, 1, coco.stripe);
  for (const sx of [-7, -3, 1]) r(sx, -9, 2, 4, coco.stripe);
  r(5, -8, 3, 4, coco.white);
  r(-12, -11, 2, 3, coco.fur); r(-13, -14, 2, 3, coco.fur); r(-12, -16, 2, 2, coco.stripe);   // tail up and curling
  cocoHead(r, 6, -15);
}
export function cocoSit(ctx, x, y, f = 1, mode = 'sit', frame = 0) {
  const r = mir(ctx, x, y, f);
  r(-12, -2, 14, 2, coco.fur); r(-12, -2, 2, 2, coco.stripe);                                  // tail round her feet
  r(-7, -11, 11, 11, coco.fur); r(-6, -11, 9, 1, coco.light); r(-7, -7, 2, 4, coco.stripe); r(-3, -9, 2, 5, coco.stripe);
  r(0, -14, 6, 12, coco.fur); r(2, -13, 4, 11, coco.white); r(1, -2, 3, 2, coco.white); r(4, -2, 3, 2, coco.white);
  if (mode === 'groom') { r(5, -17, 3, 6, coco.white); cocoHead(r, 0, -21); r(7, -16, 2, 2, coco.nose); return; }
  cocoHead(r, 0, mode === 'watch' ? -23 : -21, mode === 'watch');
}
export function cocoStalk(ctx, x, y, f = 1, frame = 0) {
  const r = mir(ctx, x, y, f), s = frame % 2;
  r(-11, -6, 3, 2, coco.fur); r(-15, -5, 4, 1, coco.fur); r(-16 - s, -5, 1, 1, coco.stripe);      // tail low and twitching
  r(-10, -8, 17, 5, coco.fur); r(-9, -9, 6, 1, coco.light); for (const sx of [-6, -2, 2]) r(sx, -8, 2, 4, coco.stripe);
  for (const lx of [-9, -5, 3, 6]) { r(lx, -3, 2, 3, coco.fur); r(lx, -1, 2, 1, coco.white); }
  cocoHead(r, 7, -11);
}
export function cocoPounce(ctx, x, y, f = 1) {
  const r = mir(ctx, x, y, f);
  r(-14, -16, 4, 2, coco.fur); r(-17, -17, 3, 1, coco.stripe);
  r(-11, -19, 18, 6, coco.fur); r(-10, -20, 16, 1, coco.light); for (const sx of [-7, -3, 1]) r(sx, -19, 2, 5, coco.stripe);
  r(-13, -14, 4, 2, coco.fur); r(-15, -13, 3, 2, coco.white);                                  // hind legs pushing off
  r(7, -16, 6, 2, coco.fur); r(12, -16, 3, 2, coco.white);                                     // front paws reaching
  cocoHead(r, 7, -25);
}
export function cocoSleep(ctx, x, y, f = 1, breath = 0) {
  const r = mir(ctx, x, y, f);
  r(-9, -7 - breath, 16, 7 + breath, coco.fur); r(-8, -8 - breath, 13, 1, coco.light);
  for (const sx of [-6, -2, 2]) r(sx, -7 - breath, 2, 3, coco.stripe);
  r(-9, -2, 15, 2, coco.stripe); r(4, -3, 6, 3, coco.fur); r(9, -3, 2, 2, coco.white);           // tail wrapped round to the nose
  r(2, -6, 7, 5, coco.fur); r(2, -8, 2, 2, coco.fur); r(6, -8, 2, 2, coco.fur); r(5, -4, 3, 1, coco.stripe); // head tucked, eyes shut
}

// ---------- birds ----------
// American robin: dark head, grey back, orange breast.
const robinPal = { k: '#2e2a28', g: '#6a625c', o: '#d4643a', O: '#e88a5a', y: '#e8b84a', w: '#f2efe6', l: '#9a7a5a' };
export const robin = {
  perch: ['....kk...', '...kwky..', '...kkk...', '.ggkOO...', 'gggoOO...', '.ggooo...', '...oo....', '...l.l...'],
  peck: ['.........', '..gg.....', 'ggggkk...', '.ggokwk..', '..oookky.', '..ooo....', '...l.l...'],
  fly: [['...g.....', '...gg....', '.gggkky..', '..ooO....'], ['.gggkky..', '..ooO....', '..gg.....', '...g.....']],
};
// Black-billed magpie: black and white with a long blue-green tail.
const magpiePal = { k: '#15171c', w: '#f1f1ec', t: '#2c5470', T: '#3f7a8a', l: '#2a2a2a' };
export const magpie = {
  perch: ['..........kk...', '.........kkkk..', '........kkkkkk.', '.......kkwwkk..', '......kwwwwk...', 'Tttttkkwwwk....', 'ttt...kkkk.....', '.......l.l.....'],
  hop: ['..........kk...', '.........kkkk..', '........kkkkkk.', '.......kkwwkk..', 'Ttttttkwwwwk...', 'ttt...kkkkk....', '......l...l....'],
  fly: [['......kw........', '.....kwwk.......', 'Tttkkkkkkkkk....', '....kwwk........'], ['Tttkkkkkkkkk....', '....kwwk........', '.....kwwk.......', '......kw........']],
};
// Black-capped chickadee: black cap and bib, white cheeks, buff sides.
const chickPal = { k: '#1c1c20', w: '#f0eee6', g: '#8e938e', b: '#d8c49a', l: '#5a5a5a' };
export const chickadee = {
  perch: ['..kk..', '.kwwk.', 'gkkw..', 'ggbb..', '.gbb..', '..l...'],
  fly: [['.g....', 'gkkw..', '.gb...'], ['gkkw..', '.gb...', '.g....']],
};
// Osprey: white below and on the head, dark brown back and eye stripe, crooked wings in flight.
const ospreyPal = { w: '#f4f2ec', W: '#d8d4ca', b: '#5a3e2c', B: '#3e2a1e', k: '#1e1a18', y: '#e8c84a', f: '#c9d6d8', F: '#7d9296' };
export const osprey = {
  perch: ['....www.....', '...wwkwk....', '...bkwwwky...', '..bbbwww....', '.bbbbwwW....', '.bbbbwwww...', 'bBbbbwwww...', 'bBbbbwwwW...', '.bbbbwww....', '.bbbbww.....', '..bb.ww.....', '..k...k.....'],
  fly: [['b.......................b', 'bb.....................bb', '.bbw.................wbb.', '..bww......www......wwb..', '....bwwwwwwwwwkwwwwwb....', '.........bwwwwwky........', '..........bBBb...........'],
    ['.........................', '.........bwwwwk..........', '....bwwwwwwwwwwwwwwb.....', '..bwww.....bBBb.....wwwb.', '.bbw.................wbbb', 'bb.....................bb']],
  dive: ['....bb....', '...bwwb...', '..bwwwwb..', '.bbwwwwbb.', 'bb.wwww.bb', '...wwww...', '....ww....', '....ky....'],
  fish: ['FfffffF.', '.FffF...'],
};
// Great blue heron: blue grey, a dark plume, a long yellow bill and long legs.
const heronPal = { g: '#6e8496', G: '#8ea2b2', k: '#2a2e36', w: '#e8ecef', y: '#e0b040', l: '#4a4a48' };
export const heron = {
  stand: ['....kk.....', '...wwwk....', '...wwkyyyy.', '...ww......', '....gw.....', '....gG.....', '...gG......', '...gw......', '..ggGG.....', '.gggggG....', 'ggggggGG...', '.kgggggG...', '..ggggg....', '....l.l....', '....l.l....', '....l.l....', '....l.l....', '...ll.ll...'],
  strike: ['...........', '...........', '...........', '...........', '...........', '...gG......', '..gggGG....', '.ggggggwwk.', 'ggggggGwwyyyy', '.kgggggG...', '..ggggg....', '....l.l....', '....l.l....', '....l.l....', '....l.l....', '...ll.ll...'],
  fly: [['gg......................', '.ggg..................gg', '..gggG.............Gggg.', '....ggGGgggggggggGGgg...', 'll.....gggggggggwwkyyy..', '..l......gggggg.........'],
    ['....ggGGgggggggggGGgg...', 'll.....gggggggggwwkyyy..', '..l..gggG.....Gggg......', '....ggg..........ggg....', '...gg..............gg...']],
};
// Canada goose: brown body, black neck, white chin strap.
const goosePal = { b: '#6a5a48', B: '#8a7a64', k: '#1a1a1a', w: '#f0eee8', l: '#d8cfc0' };
export const goose = {
  fly: [['.......bb.........', '........bb........', '........bbb.......', '...bbbbbbbbbkkkkk.', '...llllllll...kkwk', '.b...........k....'],
    ['...bbbbbbbbbkkkkk.', '...lllbbbllll.kkwk', '........bb...k....', '.........bb.......', '..........b.......']],
  swim: ['...........kk.', '..........kkwk', '..........k...', '.bBBBBBBBBk...', 'bbbbbbbbbbb...', '.llllllll.....'],
};
// Mallards: the drake with his green head and white collar, the hen mottled brown.
const mallardPal = { G: '#2f6b3a', w: '#f0eee8', c: '#7a4a32', g: '#b8b4a8', k: '#1a1a1a', y: '#e2c04a', h: '#9a7a54', H: '#7a5c3c', o: '#e08a3a' };
export const mallard = {
  drake: ['.......GG..', '......GGGy.', '.......w...', '.kgggggcc..', 'kggggggcc..'],
  hen: ['.......hh..', '......hHhy.', '.......h...', '.HhhhhHhh..', 'HhhHhhhhh..'],
};
// Bald eagle: dark wings flat out, white head and tail.
const eaglePal = { b: '#3a2a20', B: '#4e3a2c', w: '#f4f2ec', y: '#e8c84a' };
export const eagle = {
  soar: ['bbbb..........................bbbb', '.bbbbbbbbb..............bbbbbbbbb.', '..bBbbbbbbbbbbbbbbbbbbbbbbbbbbBb..', '....bbbbbbbbbbbbbbbbbbbbbbbbbb....', '.........ww.bbbbbbbbbbwwy.........', '..........www.............'],
};
// Northern rough-winged swallows over the water in the evening: brown backs, pale bellies.
const swallowPal = { n: '#5a4a3e', w: '#e8e4da' };
export const swallow = { fly: [['n.......n', '.nn...nn.', '..nnwnn..', '...nn....'], ['..nnwnn..', '.nn...nn.', 'n.......n', '.........']] };

export const birdPalettes = { robin: robinPal, magpie: magpiePal, chickadee: chickPal, osprey: ospreyPal, heron: heronPal, goose: goosePal, mallard: mallardPal, eagle: eaglePal, swallow: swallowPal };
export const birdModels = { robin, magpie, chickadee, osprey, heron, goose, mallard, eagle, swallow };
export function drawBird(ctx, species, pose, x, y, f = 1, frame = 0) {
  const model = birdModels[species][pose], rows = Array.isArray(model[0]) ? model[frame % model.length] : model;
  sprite(ctx, Math.round(x), Math.round(y), f, rows, birdPalettes[species]);
}

// The osprey nest: a pole on the river bank with a platform and a big pile of sticks on top,
// like the one by the ballpark.
export function ospreyPole(ctx, x, base, top) {
  box(ctx, x - 2, top, 5, base - top, '#6b5440'); box(ctx, x - 2, top, 1, base - top, '#8a7058'); box(ctx, x + 2, top, 1, base - top, '#4e3e30');
  box(ctx, x - 14, top + 8, 29, 2, '#4e3e30'); box(ctx, x - 13, top + 10, 2, 3, '#4e3e30'); box(ctx, x + 12, top + 10, 2, 3, '#4e3e30');
  box(ctx, x - 11, top + 2, 23, 3, '#5a4a38');
}
export function ospreyNest(ctx, x, top) {
  box(ctx, x - 13, top + 1, 27, 7, '#6a5038'); box(ctx, x - 11, top - 1, 23, 3, '#8a6a48');
  for (let i = -12; i <= 12; i += 3) { box(ctx, x + i, top + (i % 2 ? 2 : 5), 4, 1, '#4a3626'); box(ctx, x + i - 1, top + 7, 2, 2, '#4a3626'); }
  box(ctx, x - 15, top + 3, 3, 1, '#7a5e40'); box(ctx, x + 13, top + 2, 3, 1, '#7a5e40');
}
