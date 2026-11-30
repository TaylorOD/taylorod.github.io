import { looks } from './proof/people.js';
import { makeLook, mix, neighborLooks, studentLooks, fisherLook, surferLook, rafterLooks, riderLooks } from './proof/townsfolk.js';

// Everyone who lives in town, thirty of them, each with a name, a job or a place in life, a home
// and the people they see every day. Their whole week is in week.js, and town-life.md tells
// their stories. Each person has a base look and the clothes they change into for some things:
// an apron at work, shorts to run, a jacket at night. The river folk keep their weeks in
// river-life.js, so they're listed here for who they are and drawn there.
const [, walt, mina, pip, lena, ray, june, theo] = neighborLooks;
const [ivy, dev, nora] = studentLooks;
const [fern, rob] = riderLooks;
const [bo, cy] = rafterLooks;

export const cast = [
  // ---------- Basal ----------
  { id: 'salad', name: 'Salad Taylor', speed: .036, home: 'basal', job: 'runs Basal, the sandwich and salad place, with his wife Julie',
    look: makeLook('Salad Taylor', { skin: '#d9a582', hair: '#3a2a22', shirt: '#3d6f8a', legs: '#2e3b52', shoes: '#3a2a22', beard: '#5a4030' }),
    outfits: { work: { apron: '#e9dfc4' }, night: { shirt: '#2f4f62' } } },
  { id: 'julie', name: 'Julie', speed: .034, home: 'basal', job: 'runs Basal with Salad Taylor, does the books and the baking',
    look: makeLook('Julie', { skin: '#efc3a0', hair: '#6a4332', shirt: '#d07a5a', legs: '#3a3a52', shoes: '#f1ead6', long: true }),
    outfits: { work: { apron: '#e9dfc4' }, night: { shirt: '#8a5a6a' } } },
  // ---------- the cabin ----------
  { id: 'leah', name: 'Leah', speed: .035, home: 'cabin', job: 'Taylor\'s wife, works from home some days and around town others',
    look: makeLook('Leah', { skin: '#f2cdb0', hair: '#b8452a', shirt: '#2f7a72', legs: '#2e3b52', shoes: '#7a4a32', curls: true, long: true,
      flowing: true, hairLight: '#d9683a', hairDark: '#8e3220', eyes: 'tall', brows: '#a8503a', lips: '#c4505a', blush: '#efae9c', nose: 'small', fitted: true, build: 'slim' }),
    outfits: { night: { shirt: '#34303f' }, dog: { shirt: '#c98a3a' } } },
  // ---------- the regulars on the paths ----------
  { id: 'steve', name: 'Steve', speed: .09, home: 'west', job: 'bike guy, fixes bikes out of his garage and rides out of town every day',
    look: makeLook('Steve', { skin: '#e2b38f', hair: '#6a5040', shirt: '#7a5a3a', legs: '#5a4030', shoes: '#3a2a22', long: true, glasses: true, build: 'big', beard: '#6a5040' }),
    outfits: {} },
  { id: 'shirley', name: 'Shirley', speed: .032, jog: .046, home: 'wilma', job: 'retired math teacher, jogs the river path every single day',
    look: makeLook('Shirley', { skin: '#efc8ac', hair: '#e8e4dc', shirt: '#c86a9a', legs: '#3a3a52', shoes: '#f4f0e6', build: 'slim' }),
    outfits: { jog: { shirt: '#d65a8a', shoes: '#f4f0e6' }, night: { shirt: '#7a5a8a' } } },
  { id: 'walt', name: 'Walt', speed: .025, home: 'wilma', job: 'retired, sits on the river bench all day and knows everybody',
    look: walt, outfits: {} },
  // ---------- the Wilma ----------
  { id: 'raven', name: 'Raven', speed: .037, home: 'wilma', job: 'works the Wilma box office and concessions at night, studies printmaking at the university by day',
    look: makeLook('Raven', { skin: '#f0dccc', hair: '#151218', hairLight: '#5a3a6a', shirt: '#1e1a22', legs: '#1e1a22', shoes: '#151218', long: true }),
    outfits: { work: { shirt: '#2a1a2a' } } },
  { id: 'dex', name: 'Dex', speed: .036, home: 'east', job: 'runs sound at the Wilma for shows and movie nights',
    look: makeLook('Dex', { skin: '#a87a5a', hair: '#1e1a1c', shirt: '#3a3d46', legs: '#2a2d36', shoes: '#c8453d', beard: '#1e1a1c' }),
    outfits: { work: { shirt: '#22252c' } } },
  // ---------- the arcade ----------
  { id: 'sam', name: 'Sam', speed: .035, home: 'east', job: 'opens the arcade and works the bar until the evening',
    look: { ...looks.sam, apron: null }, outfits: { work: { apron: looks.sam.apron } } },
  { id: 'lou', name: 'Lou', speed: .034, home: 'west', job: 'takes over the arcade bar for the late shift and closes up',
    look: makeLook('Lou', { skin: '#6a4a38', hair: '#1e1a1c', shirt: '#2a2d36', legs: '#3a3f4a', shoes: '#e3ac4f', curls: true }),
    outfits: { work: { apron: '#f3dfb0' } } },
  { id: 'wren', name: 'Wren', speed: .033, home: 'wilma', job: 'illustrator, draws at Basal and on the benches, plays at the arcade most evenings',
    look: makeLook('Wren', { skin: '#e9c2a0', hair: '#7a3a5a', shirt: '#4a7a8a', legs: '#3a3a44', shoes: '#e3ac4f', long: true }), outfits: { night: { shirt: '#2f5560' } } },
  // ---------- the bookshop family ----------
  { id: 'mina', name: 'Mina', speed: .034, home: 'eastRiver', job: 'runs the front of Shakespeare Books', look: mina,
    outfits: { night: { shirt: '#9a4a7a' } } },
  { id: 'ray', name: 'Ray', speed: .036, home: 'eastRiver', job: 'carpenter, works on houses out of town, Mina\'s husband', look: ray,
    outfits: { night: { shirt: '#a85a48' } } },
  { id: 'pip', name: 'Pip', speed: .034, home: 'eastRiver', job: 'Mina and Ray\'s daughter, eight', look: pip, outfits: {} },
  { id: 'theo', name: 'Theo', speed: .034, home: 'eastRiver', job: 'Mina and Ray\'s son, six', look: theo, outfits: {} },
  // ---------- the shops ----------
  { id: 'lena', name: 'Lena', speed: .03, home: 'wilma', job: 'works at SBG, walks her dog Juniper morning and night', look: lena,
    dog: { coat: '#c98548', muzzle: '#f1dfbd', size: .8, ears: 'pointed', long: true }, outfits: { dog: { shirt: '#6a8fb0' } } },
  { id: 'june', name: 'June', speed: .036, jog: .085, home: 'eastLow', job: 'manages Runner\'s Edge and runs the Thursday run club', look: june,
    outfits: { jog: { legs: 'skin', shorts: '#2a2d3a', shoes: '#e8ddbd', shirt: '#4fb072' }, work: { shirt: '#3a7a7c' } } },
  // ---------- students ----------
  { id: 'ivy', name: 'Ivy', speed: .037, jog: .075, home: 'campus', job: 'university student, studies at Basal, runs with June on Thursdays', look: ivy,
    outfits: { jog: { legs: 'skin', shorts: '#2a2d3a', shoes: '#e8ddbd' } } },
  { id: 'dev', name: 'Dev', speed: .038, home: 'campus', job: 'university student, computer science, lives at the arcade', look: dev, outfits: {} },
  { id: 'nora', name: 'Nora', speed: .035, home: 'campus', job: 'university student, wildlife biology, watches the river birds and the surfers', look: nora, outfits: {} },
  // ---------- on bikes ----------
  { id: 'fern', name: 'Fern', speed: .085, home: 'eastLow', job: 'professor at the university, bikes in along the river every day', look: fern, outfits: {} },
  { id: 'rob', name: 'Rob', speed: .085, home: 'west', job: 'nurse at the hospital, Fern\'s partner, bikes to his shifts', look: rob, outfits: {} },
  // ---------- on the river, their weeks are in river-life.js ----------
  { id: 'gus', name: 'Gus', river: true, job: 'retired, fly fishes nearly every day and keeps a cooler of trout', look: fisherLook },
  { id: 'dale', name: 'Dale', river: true, job: 'mail carrier, fishes a few afternoons and lets his go', look: null },
  { id: 'kai', name: 'Kai', river: true, job: 'surfs Brennan\'s Wave most days, works mornings at Runner\'s Edge', look: surferLook },
  { id: 'mia', name: 'Mia', river: true, job: 'surfs the wave some evenings, nursing student', look: null },
  { id: 'leo', name: 'Leo', river: true, job: 'surfs the wave some evenings, bartends across the river', look: null },
  { id: 'jess', name: 'Jess', river: true, job: 'plays the wave in her kayak some mornings, guides with Bo and Cy', look: null },
  { id: 'bo', name: 'Bo', river: true, job: 'raft guide, floats the river every day in summer', look: bo },
  { id: 'cy', name: 'Cy', river: true, job: 'raft guide, Bo\'s sister', look: cy },
];
export const castById = Object.fromEntries(cast.map(p => [p.id, p]));

// What someone is wearing for what they're doing. Every activity names the outfit it calls
// for, and each person has their own version of it, or keeps their usual clothes. A new shirt
// brings its own light and dark shades, the same way makeLook mixes them.
const shirtShades = shirt => ({ shirt, shirtLight: mix(shirt, '#ffffff', .25), shirtHem: mix(shirt, '#ffffff', .5), shirtMid: mix(shirt, '#ffffff', .12), shirtDark: mix(shirt, '#000000', .22),
  sleeve: mix(shirt, '#ffffff', .08), sleeveSide: mix(shirt, '#ffffff', .18), hood: mix(shirt, '#ffffff', .25), hoodDark: mix(shirt, '#000000', .22) });
export function dressed(person, outfit) {
  const swap = outfit && person.outfits?.[outfit];
  if (!swap) return person.look;
  person.dressed ||= {};
  return person.dressed[outfit] ||= { ...person.look, ...swap, ...(swap.shirt ? shirtShades(swap.shirt) : {}) };
}
