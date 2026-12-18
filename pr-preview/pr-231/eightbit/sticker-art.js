import { townBuildings, parts, carouselBack, carouselFront, carouselHorse, brassRing, wilmaMarquee, mailbox, bench } from './proof/town.js';
import { objects, roomLayers } from './proof/room.js';
import { drawCabinet } from './proof/props.js';
import { paintHouse, houseLayers } from './proof/house.js';
import { paintRoof, roofLayers, roofSky } from './proof/roof.js';
import { drawPose, looks } from './proof/people.js';
import { surferLook } from './proof/townsfolk.js';
import { scoutFront } from './proof/dog.js';
import { castById, dressed } from './cast.js';
import { drawCompanion } from './companions.js';
import { daylight, paintSky } from './daylight.js';
import { wave, drawWave, drawRider, riderLift } from './river-life.js';
import { riverCenter } from './proof/river-shape.js';
import { activities } from './week.js';
import { drawPerson } from './week-view.js';
import { stalls } from './market.js';
import { marketStall } from './proof/market-art.js';
import { hellos } from './hellos.js';
import { stickers } from './stickers.js';

// The pictures in the sticker book. Nothing is drawn here. Every sticker is one of the game's
// own models drawn alone, sized to fit a page and given the white edge of a cut sticker. The
// neighbors are each pictured at their own thing, from hellos.js.
const blank = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// A model drawn alone on a clear canvas. `box` is where it sits in its own scene.
function alone([x, y, w, h], draw) {
  const c = blank(w, h), g = c.getContext('2d');
  g.translate(-x, -y); draw(g);
  return c;
}

// A building records its windows and signs for the town as it draws. Drawing one for a sticker
// must leave that list as it was.
function building(id) {
  const b = townBuildings.find(item => item.id === id), kept = parts.length;
  const art = alone(b.box, g => b.draw(g));
  parts.length = kept;
  return art;
}

// The furniture of a room with no wall or floor behind it, cut down to one piece.
const furniture = (layers, box) => alone(box, g => { for (const layer of [...layers].sort((a, b) => a.y - b.y)) layer.draw(g); });
// People are all drawn four times their size and the machines three, so they match each other.
const person = (look, pose) => [alone([-32, -70, 64, 80], g => drawPose(g, look, pose, 0, 0)), { zoom: 4 }];
// A neighbor at their own thing, drawn the way the town draws them in their week: on the bike,
// out with the dog, sweeping, on a bench with a book, behind their stall at the market. Someone
// sitting gets a bench under them, and whoever runs a stall gets the stall, which stands in
// front of them the way it does on the lawn.
const stride = 150;
function atTheirThing(id, { at, going, facing = 'down' }) {
  const a = activities[at], stall = at === 'vend' && stalls.find(item => item.who === id);
  const m = { id, person: castById[id], act: at, moving: going ? a.move || 'walk' : null, direction: going || facing, pose: a.pose, hold: a.hold, carry: a.carry, x: 0, y: stall ? -14 : 0, scale: 1 };
  const art = trim(alone([-60, -96, 120, 108], g => {
    if (a.pose === 'sit') bench(g, -20, 0, 40);
    drawPerson(g, m, going ? stride : 0);
    if (stall) marketStall(g, 0, 0, stall.kind, true);
  }));
  // Whole pixels, as big as the page allows and no bigger than anyone else in the book. A hat or
  // a head of curls may stand a little over the top, so nobody shrinks for being tall.
  const room = stickerSize - stickerRim * 2;
  return [art, { zoom: Math.max(2, Math.min(4, Math.floor(room / art.width), Math.floor((room + 24) / art.height))) }];
}
const neighbor = id => hellos[id] ? atTheirThing(id, hellos[id]) : person(dressed(castById[id], null, 0), { kind: 'stand', direction: 'down' });

const recipes = {
  wilma: () => building('wilma'), campus: () => building('main-hall'), runners: () => building('runners-edge'),
  basal: () => building('basal'), shakespeare: () => building('shakespeare'), sbg: () => building('sbg'),
  arcade: () => building('arcade'), cabin: () => building('cabin'),
  carousel: () => alone([160, 780, 250, 190], g => {
    carouselBack(g);
    [[214, '#f1ead8', '#b8473d'], [262, '#b9895b', '#2f6f84'], [310, '#3c3f45', '#d5a43f'], [356, '#f1ead8', '#3f7f58']].forEach(([x, coat, saddle], i) => carouselHorse(g, x, 928 + (i % 2) * 5, 1, coat, saddle));
    carouselFront(g, 0);
  }),
  river: () => { const y = Math.round(riverCenter(wave.crest)); return alone([wave.crest - 46, y - 44, wave.east - wave.crest + 54, 84], g => { drawWave(g, 0); drawRider(g, { look: surferLook, board: '#e1ad56', x: wave.crest + 14, y: y + 3 - riderLift }, 0); }); },
  bar: () => furniture(roomLayers(0), [68, 176, 122, 76]),
  rooftop: () => alone([100, 30, 184, 104], g => { roofSky(g, daylight(0, true), paintSky); paintRoof(g); for (const layer of roofLayers()) layer.draw(g); }),
  desk: () => furniture(houseLayers(0, 0), [288, 140, 86, 78]),
  bookshelf: () => alone([144, 84, 86, 66], g => paintHouse(g)),
  mailbox: () => alone([996, 608, 32, 42], g => mailbox(g, 1000, 648)),
  pizza: () => person(looks.taylor, { kind: 'stand', direction: 'down', carry: true }),
  show: progress => alone([62, 480, 174, 31], g => wilmaMarquee(g, progress?.shows?.at(-1))),
  ride: () => alone([296, 870, 40, 72], g => carouselHorse(g, 314, 928, 1, '#f1ead8', '#b8473d')),
  // the ring is small, so it grows more than most to sit well beside the horse
  brass: () => [alone([-10, -10, 20, 20], g => brassRing(g, 0, 0)), { zoom: 9 }],
  scout: () => alone([-20, -40, 40, 44], g => scoutFront(g, 0, 0, 0)),
  // Walt is where he always is
  walt: () => atTheirThing('walt', { at: 'benchCup' }),
};

function recipe(sticker) {
  if (recipes[sticker.id]) return recipes[sticker.id];
  if (sticker.project === 'poker') return () => furniture(roomLayers(0), [206, 138, 118, 55]);
  if (sticker.project) return () => { const o = objects.find(item => item.id === `cabinet-${sticker.project}`); return [alone([o.x - 24, o.y - 80, 48, 84], g => drawCabinet(g, o, 0)), { zoom: 3 }]; };
  // The original lilgotchi is drawn in pale lines for dark places, so its sticker is printed on dark paper.
  if (sticker.pet) return () => [alone([-24, -48, 48, 52], g => drawCompanion(g, 0, 0, sticker.pet)), { zoom: 6, paper: sticker.pet === 'original' ? '#24403f' : undefined }];
  if (sticker.person) return () => neighbor(sticker.person);
  return null;
}
export const hasPicture = sticker => !!recipe(sticker);

// Cuts the clear margins off, so a generous box round a model costs nothing.
function trim(art) {
  const { width, height } = art, data = art.getContext('2d').getImageData(0, 0, width, height).data;
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3]) {
    if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y;
  }
  if (right < 0) return art;
  const c = blank(right - left + 1, bottom - top + 1); c.getContext('2d').drawImage(art, -left, -top);
  return c;
}

// A model fills the page. A small one grows by whole pixels so every pixel stays a hard square,
// and a big one is scaled smoothly, the way a printed sticker would be.
function fit(art, room, zoom) {
  const big = Math.max(art.width, art.height), fill = room / big, k = zoom || (fill >= 2 ? Math.min(6, Math.floor(fill)) : fill);
  const c = blank(Math.round(art.width * k), Math.round(art.height * k)), g = c.getContext('2d');
  g.imageSmoothingEnabled = !Number.isInteger(k); g.imageSmoothingQuality = 'high';
  g.drawImage(art, 0, 0, c.width, c.height);
  return c;
}

// The shape of the art in one flat color.
function shape(art, color) {
  const c = blank(art.width, art.height), g = c.getContext('2d');
  g.drawImage(art, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  return c;
}

// A sticker is one solid piece of paper: the art's own shape stamped all the way round it for
// the white edge, every gap that paper would close filled in, and the art printed on top.
function cut(art, rim, paper = '#fffaf0') {
  const c = blank(art.width + rim * 2, art.height + rim * 2), g = c.getContext('2d'), flat = shape(art, paper);
  for (let dx = -rim; dx <= rim; dx++) for (let dy = -rim; dy <= rim; dy++) if (dx * dx + dy * dy <= rim * rim + rim) g.drawImage(flat, rim + dx, rim + dy);
  // Whatever clear canvas can't be reached from the outside is a hole in the paper. Fill it.
  const { width, height } = c, image = g.getImageData(0, 0, width, height), data = image.data;
  const outside = new Uint8Array(width * height), queue = [];
  const reach = i => { if (!outside[i] && data[i * 4 + 3] < 128) { outside[i] = 1; queue.push(i); } };
  for (let x = 0; x < width; x++) { reach(x); reach((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { reach(y * width); reach(y * width + width - 1); }
  while (queue.length) {
    const i = queue.pop(), x = i % width;
    if (x > 0) reach(i - 1); if (x < width - 1) reach(i + 1); if (i >= width) reach(i - width); if (i < width * (height - 1)) reach(i + width);
  }
  const holes = blank(width, height), h = holes.getContext('2d'), filled = h.createImageData(width, height);
  for (let i = 0; i < outside.length; i++) if (!outside[i] && data[i * 4 + 3] < 255) filled.data[i * 4 + 3] = 255;
  h.putImageData(filled, 0, 0);
  g.globalCompositeOperation = 'destination-over'; g.drawImage(shape(holes, paper), 0, 0); g.globalCompositeOperation = 'source-over';
  g.drawImage(art, rim, rim);
  return c;
}

export const stickerSize = 208, stickerRim = 5;
const made = new Map();
// A finished sticker, twice the size it is shown so it stays sharp on a dense screen.
// An empty spot in the book is the same shape with nothing printed on it yet.
export function stickerPicture(id, progress, got = true) {
  const sticker = stickers.find(item => item.id === id), draw = sticker && recipe(sticker);
  if (!draw) return null;
  const key = `${id}:${got}:${id === 'show' ? progress?.shows?.at(-1) : ''}`;
  if (!made.has(key)) {
    const [art, { zoom, paper } = {}] = [draw(progress)].flat();
    const whole = cut(fit(trim(art), stickerSize - stickerRim * 2, zoom), stickerRim, paper);
    made.set(key, got ? whole : shape(whole, '#a98f68'));
  }
  return made.get(key);
}
