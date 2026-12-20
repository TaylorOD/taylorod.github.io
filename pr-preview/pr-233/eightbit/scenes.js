import { townPaths, townObstacles, insidePolygon } from './town-layout.js';
import { house, houseStations, houseObstacles } from './proof/house.js';
import { roof, roofStations, roofObstacles } from './proof/roof.js';
import { room as arcadeRoom, objects as arcadeObjects, stations as arcadeStations, obstacles as arcadeObstacles } from './proof/room.js';
// Coordinates are world pixels. Every interaction has a clear, reachable approach point.
const point = (id, label, x, y, action, extra = {}) => ({ id, label, x, y, action, ...extra });
const arcadeObject = id => arcadeObjects.find(o => o.id === id);
const roofStation = (id, label, station, action, hit) => {
  const s = roofStations.find(item => item.id === station);
  return point(id, label, s.approach.x * 2, s.approach.y * 2, action, { station, hit: hit.map(v => v * 2) });
};
const houseStation = (id, label, station, action, hit) => {
  const s = houseStations.find(item => item.id === station);
  return point(id, label, s.approach.x * 2, s.approach.y * 2, action, { station, hit: hit.map(v => v * 2) });
};
// A point that hands the visitor to a station: walk to its approach, then the station takes over.
const stationPoint = (id, label, station, action, hit) => {
  const s = arcadeStations.find(item => item.id === station);
  return point(id, label, s.approach.x * 2, s.approach.y * 2, action, { station, hit: hit.map(v => v * 2) });
};
export const scenes = {
  town: {
    name: 'main street', subtitle: 'missoula, montana · sunset', width: 1536, height: 1024,
    spawn: { x: 896, y: 576 }, bounds: [0, 240, 1536, 1000], grid: 8,
    paths: townPaths, obstacles: townObstacles,
    points: [
      point('hidden-original','look behind the tree',336,656,'find:original',{hit:[322,626,28,30]}),
      point('carousel', 'the carousel', 424, 944, 'carousel', { hit: [172,812,222,145] }),
      point('wilma', 'outside the Wilma', 144, 576, 'wilma', { hit: [52,174,211,386] }),
      point('arcade', 'enter the arcade', 1304, 576, 'room:arcade', { sign: 'LAST BEST ARCADE', hint: 'eight projects. one room.', hit: [1154,410,280,150] }),
      point('cabin', 'visit the cabin', 1416, 264, 'room:cabin', { sign: 'HOME BASE', hit: [1356,92,122,162] }),
      point('mailbox', 'say hello', 1392, 304, 'contact', { hit: [1410,264,28,40] }),
      point('bench', 'talk to the neighbor', 560, 656, 'delivery', { hit: [520,605,80,42] }),
      point('river', "Brennan's Wave", 600, 800, 'river', {hit:[490,707,160,65]}),
      point('float', 'float the river', 1440, 800, 'float', {hit:[1422,802,37,50]}),
      ...[['runners',"Runner's Edge",608],['basal','Basal',744],['shakespeare','Shakespeare Books',904],['sbg','SBG Missoula',1072]].map(([id,label,x]) => point(id,label,x,576,`place:${id}`,{hit:[x-64,434,128,122]})),
      point('campus', 'the university', 432, 304, 'campus', { hit: [337,158,166,132] }),
      // the stadium is looked at from the top of the avenue: only the neighbors walk on to the gate
      point('stadium', 'the stadium', 432, 304, 'stadium', { hit: [548,196,158,92] }),
    ],
  },
  // The arcade is the proof room at two world pixels per native pixel. Every point comes
  // from the object that owns it, so the walk target, the seat and the art cannot disagree.
  arcade: {
    name: 'last best arcade', subtitle: 'quarters in. real world out.', width: 768, height: 512, scale: 2,
    spawn: { x: arcadeRoom.door.x * 2, y: arcadeRoom.door.y * 2 - 20 }, bounds: arcadeRoom.bounds.map(v => v * 2), grid: 8,
    obstacles: arcadeObstacles().map(r => r.map(v => v * 2)),
    points: [
      ...[['lilgotchi','meet lilgotchi'],['snowcrust','play snowcrust'],['relay','try relay'],['fight','fight terminal'],['sweat','mr game and sweat'],['moonbean','moonbean coffee'],['reachoutt','reachoutt']]
        .map(([id,label]) => { const o = arcadeObject(`cabinet-${id}`); return stationPoint(id, label, `stool-${id}`, `project:${id}`, [o.x - 17, 56, 34, 76]); }),
      point('hidden-cypunk','look beside the pinball',72,472,'find:cypunk',{hit:[22,444,40,32]}),
      stationPoint('poker', 'poker seater', 'poker-seat', 'project:poker', [228, 150, 82, 40]),
      stationPoint('pizza', 'coins and beer', 'bar-front', 'coins', [72, 170, 114, 46]),
      point('photo','take a photo',480,452,'photo',{hit:[462,388,82,84]}),
      stationPoint('roof', 'stairs to the rooftop', 'stairs-up', 'roof', [324, 8, 56, 240]),
      point('exit','back to main street',arcadeRoom.door.x * 2,arcadeRoom.door.y * 2,'room:town',{hit:[376,480,80,32]}),
    ],
  },
  // The house is drawn on the same grid as the arcade, at two world pixels per native pixel.
  cabin: {
    name: 'home base', subtitle: 'a few things beyond the keyboard', width: 768, height: 512, scale: 2,
    spawn: { x: house.door.x * 2, y: house.door.y * 2 - 12 }, bounds: house.bounds.map(v => v * 2), grid: 8,
    obstacles: houseObstacles().map(r => r.map(v => v * 2)),
    points: [
      houseStation('about', 'a bit about taylor', 'desk-chair', 'about', [294, 126, 76, 72]),
      houseStation('pets', 'visit Scout and your companions', 'dog-bed', 'pets', [124, 136, 34, 24]),
      houseStation('books', 'on the bookshelf', 'bookshelf', 'books', [142, 82, 90, 70]),
      point('exit','back to main street',house.door.x * 2,house.door.y * 2,'room:town',{hit:[324,430,120,82]}),
    ],
  },
  // The rooftop is drawn on the same grid too, at two world pixels per native pixel.
  rooftop: {
    name: 'above it all', subtitle: 'a sunset over missoula', width: 768, height: 512, scale: 2,
    spawn: { x: roof.door.x * 2 - 16, y: roof.door.y * 2 }, bounds: roof.bounds.map(v => v * 2), grid: 8,
    obstacles: roofObstacles().map(r => r.map(v => v * 2)),
    points: [
      roofStation('view', 'enjoy the view', 'view', 'view', [100, 30, 184, 104]),
      point('photo','take a photo',400,360,'photo',{hit:[380,296,118,84]}),
      roofStation('exit', 'back to the arcade', 'stairs-down', 'room:arcade', [322, 156, 48, 42]),
    ],
  },
};

export function isWalkable(scene, x, y, radius = 7 * (scene.scale || 1)) {
  const [left, top, right, bottom] = scene.bounds;
  if (x < left + radius || y < top + radius || x > right - radius || y > bottom - radius) return false;
  if (scene.paths && ![[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius]].every(([dx,dy]) => scene.paths.some(p => insidePolygon(x+dx,y+dy,p)))) return false;
  return !scene.obstacles.some(([ox, oy, w, h]) => x > ox - radius && x < ox + w + radius && y > oy - radius && y < oy + h + radius);
}

// A small grid search keeps click destinations from walking through buildings or furniture.
export function findPath(scene, from, to) {
  const cell = scene.grid || 16;
  const start = [Math.round(from.x / cell), Math.round(from.y / cell)];
  const end = [Math.round(to.x / cell), Math.round(to.y / cell)];
  if (!isWalkable(scene, end[0] * cell, end[1] * cell)) return [];
  const key = ([x, y]) => `${x},${y}`;
  const queue = [start];
  const parents = new Map([[key(start), null]]);
  let cursor = 0;
  while (cursor < queue.length) {
    const current = queue[cursor++];
    if (key(current) === key(end)) {
      const path = [];
      let node = current;
      while (parents.get(key(node))) { path.unshift({ x: node[0] * cell, y: node[1] * cell }); node = parents.get(key(node)); }
      // The search ends on the nearest cell. Finish on the exact spot, which is clear by now.
      const last = path.at(-1) || from;
      if ((last.x !== to.x || last.y !== to.y) && isWalkable(scene, to.x, to.y)) path.push({ x: to.x, y: to.y });
      return path;
    }
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const next = [current[0] + dx, current[1] + dy];
      const clear = [0, .25, .5, .75, 1].every(t => isWalkable(scene,
        (current[0] + dx * t) * cell, (current[1] + dy * t) * cell));
      if (!parents.has(key(next)) && clear) { parents.set(key(next), current); queue.push(next); }
    }
  }
  return [];
}

// Keep only turns that scenery requires. Sample the whole segment, including the
// actor's radius, so smoothing cannot cut across riverbanks or furniture.
export function findSmoothPath(scene, from, to) {
  const route = findPath(scene, from, to);
  const result = [];
  let anchor = from, start = 0;
  while (start < route.length) {
    let end = start;
    for (let i = start + 1; i < route.length; i++) {
      const target = route[i], steps = Math.ceil(Math.hypot(target.x-anchor.x,target.y-anchor.y) / .5);
      let clear = true;
      for (let n = 0; n <= steps; n++) {
        if (!isWalkable(scene, anchor.x+(target.x-anchor.x)*n/steps, anchor.y+(target.y-anchor.y)*n/steps, 7.5 * (scene.scale || 1))) { clear = false; break; }
      }
      if (!clear) break;
      end = i;
    }
    anchor = route[end]; result.push(anchor); start = end + 1;
  }
  return result;
}
