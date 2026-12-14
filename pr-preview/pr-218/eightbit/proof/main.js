import { room, roomLayers, paintRoom, objects, fixtures, stations } from './room.js';
import { looks, drawPose, standing } from './people.js';
import { createStations, createActor, update, poseOf, hiddenStates, setCrowd } from './sim.js';
import { person } from '../art.js';
import { pixelText } from './font.js';

const $ = id => document.getElementById(id);
const view = $('room'), ctx = view.getContext('2d');
view.width = room.width; view.height = room.height;
const backdrop = document.createElement('canvas'); backdrop.width = room.width; backdrop.height = room.height;
paintRoom(backdrop.getContext('2d'));

// Two visitors with overlapping plans, so the relay stool is contested on every loop,
// and Sam working the bar the whole time.
const plans = {
  taylor: [{ station: 'stool-relay', time: 14 }, { station: 'poker-seat', time: 7 }, { station: 'pinball-1', time: 5 }, { station: 'stairs-up', time: 3 }, { do: 'exit' }],
  rae: [{ station: 'pinball-1', time: 5 }, { station: 'stool-relay', time: 7 }, { station: 'bar-front', time: 6 }, { station: 'stool-moonbean', time: 4 }, { do: 'exit' }],
  sam: [{ station: 'bar-taps', time: 5 }, { station: 'bar-register', time: 4 }],
};
let stationsById, actors, clock;
function reset() {
  stationsById = createStations();
  actors = [createActor('taylor', looks.taylor, plans.taylor, .2), createActor('rae', looks.rae, plans.rae, 1.4),
    createActor('sam', looks.sam, plans.sam, 0, { start: { x: 120, y: 226 }, loop: true })];
  clock = 0;
}
reset();

let playing = true, rate = 1, showAnchors = false, scale = 2, last = performance.now();

function frameCount() { return Math.floor(clock * 1000 / 240); }

function render() {
  ctx.drawImage(backdrop, 0, 0);
  const layers = roomLayers(frameCount());
  for (const a of actors) {
    if (hiddenStates.has(a.state)) continue;
    const pose = poseOf(a), surface = a.state === 'using' && a.station.handsSort;
    // Hands on a counter sort with the counter top, the rest of the body sorts by the feet.
    layers.push({ y: a.sortY ?? a.y, actor: true, draw: c => drawPose(c, a.look, pose, a.x, a.y, surface ? 'body' : null) });
    if (surface) layers.push({ y: surface, actor: true, draw: c => drawPose(c, a.look, pose, a.x, a.y, 'hands') });
  }
  layers.sort((a, b) => a.y - b.y || (a.actor ? 1 : 0) - (b.actor ? 1 : 0));
  for (const layer of layers) layer.draw(ctx);
  if (showAnchors) anchors();
}

function outline(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
}
function anchors() {
  for (const o of objects) { outline(...o.collision, '#ff3b30'); for (const e of o.extra || []) outline(...e, '#ff3b30'); for (const s of o.stations) if (s.collision) outline(...s.collision, '#ff9500'); }
  for (const f of fixtures) for (const c of f.collision) outline(...c, '#ff3b30');
  for (const s of stations) {
    ctx.fillStyle = '#00e5ff'; ctx.fillRect(s.approach.x - 1, s.approach.y - 1, 3, 3);
    ctx.fillStyle = '#ffe600'; ctx.fillRect(s.wait.x - 1, s.wait.y - 1, 3, 3);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(s.anchor.x - 2, s.anchor.y, 5, 1); ctx.fillRect(s.anchor.x, s.anchor.y - 2, 1, 5);
    ctx.fillStyle = '#ff2bd6'; for (const h of s.hands) ctx.fillRect(h.x - 1, h.y - 1, 2, 2);
  }
  outline(room.bounds[0], room.bounds[1], room.bounds[2] - room.bounds[0], room.bounds[3] - room.bounds[1], '#7cff6b');
}

function status() {
  $('status').innerHTML = actors.map(a => `<div><b>${a.look.name}</b> <span>${a.state}</span><ol>${a.log.map(l => `<li>${l}</li>`).join('')}</ol></div>`).join('')
    + `<div><b>stations</b><ol>${[...stationsById.values()].filter(s => s.occupant).map(s => `<li>${s.id}: ${s.occupant}</li>`).join('') || '<li>all free</li>'}</ol></div>`;
}

function step(delta) {
  clock += delta;
  setCrowd(actors);
  for (const a of actors) update(a, stationsById, delta, clock);
  if (actors.filter(a => !a.loop).every(a => a.state === 'gone')) {
    actors.restartAt ??= clock + 1.5;
    if (clock > actors.restartAt) reset();
  }
}

function tick(now) {
  const delta = Math.min(.05, (now - last) / 1000); last = now;
  if (playing) { let left = delta * rate; while (left > 0) { const d = Math.min(1 / 60, left); step(d); left -= d; } }
  render(); status();
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

function setScale(value) { scale = value; view.style.width = `${room.width * scale}px`; document.querySelectorAll('[data-scale]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.scale) === scale)); }
setScale(innerWidth < 800 ? 1 : 2);
document.querySelectorAll('[data-scale]').forEach(b => b.onclick = () => setScale(Number(b.dataset.scale)));
$('play').onclick = () => { playing = !playing; $('play').textContent = playing ? 'pause' : 'play'; };
$('step').onclick = () => { playing = false; $('play').textContent = 'play'; step(1 / 10); };
$('restart').onclick = reset;
$('rate').onchange = e => { rate = Number(e.target.value); };
$('anchors').onchange = e => { showAnchors = e.target.checked; };
$('compare').onchange = e => { $('painting').hidden = !e.target.checked; };
window.proof = { get actors() { return actors; }, get clock() { return clock; }, seek(t) { reset(); while (clock < t) step(1 / 60); render(); }, step, render };

// Model sheet: every authored pose for both people at 4x.
const sheetPoses = [
  ['stand d', { kind: 'stand', direction: 'down' }], ['stand l', { kind: 'stand', direction: 'left' }],
  ['stand r', { kind: 'stand', direction: 'right' }], ['stand u', { kind: 'stand', direction: 'up' }],
  ...[0, 1, 2, 3].map(f => [`walk d${f + 1}`, { kind: 'walk', direction: 'down', frame: f }]),
  ...[0, 1, 2, 3].map(f => [`walk l${f + 1}`, { kind: 'walk', direction: 'left', frame: f }]),
  ...[0, 1, 2, 3].map(f => [`walk u${f + 1}`, { kind: 'walk', direction: 'up', frame: f }]),
  ['lower u', { kind: 'lower', direction: 'up' }], ['lower r', { kind: 'lower', direction: 'right' }],
  ['stool 1', { kind: 'seatBack', frame: 0, seat: 8 }], ['stool 2', { kind: 'seatBack', frame: 1, seat: 8 }],
  ['chair 1', { kind: 'seatSide', direction: 'right', frame: 0, seat: 7, surface: 20 }], ['chair 2', { kind: 'seatSide', direction: 'right', frame: 1, seat: 7, surface: 20 }],
  ['pin 1', { kind: 'pinballBack', frame: 0 }], ['pin 2', { kind: 'pinballBack', frame: 1 }],
  ['bar back 1', { kind: 'counterBack', frame: 0 }], ['bar back 2', { kind: 'counterBack', frame: 1 }],
  ['bar front', { kind: 'counterFront', frame: 0 }], ['bar sip', { kind: 'counterFront', frame: 1 }],
];
function sheet() {
  const canvas = $('sheet'), c = canvas.getContext('2d'), cell = 44, tall = 60, cols = 8, rows = Math.ceil(sheetPoses.length / cols);
  canvas.width = cols * cell; canvas.height = rows * tall * Object.keys(looks).length;
  c.fillStyle = '#243b40'; c.fillRect(0, 0, canvas.width, canvas.height);
  Object.values(looks).forEach((look, li) => sheetPoses.forEach(([label, pose], i) => {
    const x = (i % cols) * cell + cell / 2, y = (li * rows + Math.floor(i / cols)) * tall + tall - 4;
    c.fillStyle = '#2f4a50'; c.fillRect(x - cell / 2 + 1, y, cell - 2, 1);
    drawPose(c, look, pose, x, y);
    pixelText(c, label, x, y - tall + 6, '#8fa69a');
  }));
}
sheet();

// Reference check: master's art.js person() is the ac1533b drawing. Draw both and count differing pixels.
function reference() {
  const canvas = $('reference'), c = canvas.getContext('2d'), cell = 40;
  canvas.width = cell * 8; canvas.height = cell;
  c.fillStyle = '#243b40'; c.fillRect(0, 0, canvas.width, canvas.height);
  const results = [];
  ['down', 'left', 'right', 'up'].forEach((dir, i) => {
    const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = 40; a.height = b.height = 56;
    person(a.getContext('2d'), 20, 52, dir, false, 0, false, 1);
    const bc = b.getContext('2d'); bc.translate(20, 52); standing(bc, looks.taylor, dir, 0);
    const pa = a.getContext('2d').getImageData(0, 0, 40, 56).data, pb = bc.getImageData(0, 0, 40, 56).data;
    let diff = 0, shadow = 0;
    for (let p = 0; p < pa.length; p += 4) {
      const same = pa[p] === pb[p] && pa[p + 1] === pb[p + 1] && pa[p + 2] === pb[p + 2] && pa[p + 3] === pb[p + 3];
      if (same) continue;
      if (pa[p + 3] < 255 && pb[p + 3] === 0) shadow++; else diff++;
    }
    results.push(`${dir}: ${diff} body pixels differ, ${shadow} shadow pixels removed`);
    c.drawImage(a, 0, 0, 40, 56, i * cell * 2, -14, 40, 56);
    c.drawImage(b, 0, 0, 40, 56, i * cell * 2 + cell, -14, 40, 56);
  });
  $('reference-result').textContent = results.join(' · ');
}
reference();
