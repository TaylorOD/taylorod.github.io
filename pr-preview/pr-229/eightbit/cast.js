import { looks } from './proof/people.js';
import { wearing } from './wardrobe.js';
import { makeLook, neighborLooks, studentLooks, fisherLook, surferLook, rafterLooks, riderLooks } from './proof/townsfolk.js';

// Everyone who lives in town, thirty one of them, each with a name, a job or a place in life, a home
// and the people they see every day. Their whole week is in week-plan.js, and town-life.md tells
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
    outfits: { work: { apron: '#e9dfc4' } } },
  { id: 'julie', name: 'Julie', speed: .034, home: 'basal', job: 'runs Basal with Salad Taylor, does the books and the baking',
    look: makeLook('Julie', { skin: '#efc3a0', hair: '#6a4332', shirt: '#d07a5a', legs: '#3a3a52', shoes: '#f1ead6', long: true }),
    outfits: { work: { apron: '#e9dfc4' } } },
  // ---------- the cabin ----------
  { id: 'leah', name: 'Leah', speed: .035, home: 'cabin', job: 'Taylor\'s wife, works from home some days and around town others',
    look: makeLook('Leah', { skin: '#f2cdb0', hair: '#b8452a', shirt: '#2f7a72', legs: '#2e3b52', shoes: '#7a4a32', curls: true, long: true,
      flowing: true, hairLight: '#d9683a', hairDark: '#8e3220', eyes: 'tall', brows: '#a8503a', lips: '#c4505a', blush: '#efae9c', nose: 'small', fitted: true, build: 'slim' }),
    outfits: {} },
  // ---------- the regulars on the paths ----------
  { id: 'steve', name: 'Steve', speed: .09, walk: .03, home: 'west', job: 'bike guy, fixes bikes out of his garage and rides out of town every day',
    look: makeLook('Steve', { skin: '#e2b38f', hair: '#6a5040', shirt: '#7a5a3a', legs: '#5a4030', shoes: '#3a2a22', long: true, glasses: true, build: 'big', beard: '#6a5040' }),
    outfits: {} },
  { id: 'shirley', name: 'Shirley', speed: .032, jog: .046, home: 'wilma', job: 'retired math teacher, jogs the river path every single day',
    look: makeLook('Shirley', { skin: '#efc8ac', hair: '#e8e4dc', shirt: '#c86a9a', legs: '#3a3a52', shoes: '#f4f0e6', build: 'slim' }),
    outfits: {} },
  { id: 'walt', name: 'Walt', speed: .025, home: 'wilma', job: 'retired, sits on the river bench all day and all evening and knows everybody',
    look: walt, outfits: {} },
  // ---------- the Wilma ----------
  { id: 'raven', name: 'Raven', speed: .037, home: 'wilma', job: 'works the Wilma box office and concessions at night, studies printmaking at the university by day',
    look: makeLook('Raven', { skin: '#f0dccc', hair: '#151218', hairLight: '#5a3a6a', shirt: '#1e1a22', legs: '#1e1a22', shoes: '#151218', long: true }),
    outfits: {} },
  { id: 'dex', name: 'Dex', speed: .036, home: 'east', job: 'runs sound at the Wilma for shows and movie nights',
    look: makeLook('Dex', { skin: '#a87a5a', hair: '#1e1a1c', shirt: '#3a3d46', legs: '#2a2d36', shoes: '#c8453d', beard: '#1e1a1c' }),
    outfits: {} },
  // ---------- the arcade ----------
  { id: 'sam', name: 'Sam', speed: .035, home: 'east', job: 'opens the arcade and works the bar until the evening',
    look: { ...looks.sam, apron: null }, outfits: { work: { apron: looks.sam.apron } } },
  { id: 'lou', name: 'Lou', speed: .034, home: 'west', job: 'takes over the arcade bar for the late shift and closes up',
    look: makeLook('Lou', { skin: '#6a4a38', hair: '#1e1a1c', shirt: '#2a2d36', legs: '#3a3f4a', shoes: '#e3ac4f', curls: true }),
    outfits: { work: { apron: '#f3dfb0' } } },
  { id: 'wren', name: 'Wren', speed: .033, home: 'wilma', job: 'illustrator, draws at Basal and on the benches, plays at the arcade most evenings',
    look: makeLook('Wren', { skin: '#e9c2a0', hair: '#7a3a5a', shirt: '#4a7a8a', legs: '#3a3a44', shoes: '#e3ac4f', long: true }), outfits: {} },
  // ---------- the bookshop family ----------
  { id: 'mina', name: 'Mina', speed: .034, home: 'eastRiver', job: 'runs the front of Shakespeare Books', look: mina,
    outfits: {} },
  { id: 'ray', name: 'Ray', speed: .036, home: 'eastRiver', job: 'carpenter, works on houses out of town, Mina\'s husband', look: ray,
    outfits: {} },
  { id: 'pip', name: 'Pip', speed: .034, home: 'eastRiver', job: 'Mina and Ray\'s daughter, eight', look: pip, outfits: {} },
  { id: 'theo', name: 'Theo', speed: .034, home: 'eastRiver', job: 'Mina and Ray\'s son, six, likes the river better than homework', look: theo, outfits: {} },
  // ---------- the shops ----------
  { id: 'lena', name: 'Lena', speed: .03, home: 'wilma', job: 'works at SBG, walks her dog Juniper morning and night', look: lena,
    dog: { coat: '#c98548', muzzle: '#f1dfbd', size: .8, ears: 'pointed', long: true }, outfits: {} },
  { id: 'june', name: 'June', speed: .036, jog: .085, home: 'eastLow', job: 'manages Runner\'s Edge and runs the Thursday run club', look: june,
    outfits: {} },
  // ---------- students ----------
  { id: 'ivy', name: 'Ivy', speed: .037, jog: .075, home: 'campus', job: 'university student, English, reads on the river benches and runs with the club on Thursdays', look: ivy,
    outfits: {} },
  { id: 'dev', name: 'Dev', speed: .038, home: 'campus', job: 'university student, computer science, lives at the arcade', look: dev, outfits: {} },
  { id: 'nora', name: 'Nora', speed: .035, home: 'campus', job: 'university student, wildlife biology, watches the river birds and the surfers', look: nora, outfits: {} },
  // ---------- on bikes ----------
  { id: 'fern', name: 'Fern', speed: .085, walk: .034, home: 'eastLow', job: 'professor of botany at the university, bikes in along the river and walks up the avenue to teach', look: fern, outfits: {} },
  { id: 'rob', name: 'Rob', speed: .085, walk: .036, home: 'eastLow', job: 'nurse at the hospital, Fern\'s partner, bikes to his shifts, nights midweek', look: rob, outfits: {} },
  // ---------- the Saturday market ----------
  { id: 'hazel', name: 'Hazel', speed: .034, home: 'westLow', job: 'grows vegetables and cut flowers out west of town, sells them at the Saturday market',
    look: makeLook('Hazel', { skin: '#d9a57e', hair: '#9a8a78', shirt: '#a8503a', legs: '#5a4030', shoes: '#4a3a2e', hat: '#dcc48a', hatBand: '#8a4a3a', long: true }),
    outfits: { work: { apron: '#6b8a52' } } },
  // ---------- on the river, their weeks are in river-life.js ----------
  { id: 'gus', name: 'Gus', river: true, job: 'retired, fly fishes nearly every day and keeps a cooler of trout', look: fisherLook },
  { id: 'dale', name: 'Dale', river: true, job: 'mail carrier, fishes a few afternoons and lets his go', look: null },
  { id: 'kai', name: 'Kai', river: true, job: 'surfs Brennan\'s Wave every day, works weekdays at Runner\'s Edge between the morning wave and the evening one', look: surferLook },
  { id: 'mia', name: 'Mia', river: true, job: 'nursing student, surfs the wave after class and on weekend mornings', look: null },
  { id: 'leo', name: 'Leo', river: true, job: 'bartends across the river on the late shift, surfs the wave until dark first', look: null },
  { id: 'jess', name: 'Jess', river: true, job: 'raft guide on the trips upriver, plays the wave in her kayak on her own time', look: null },
  { id: 'bo', name: 'Bo', river: true, job: 'raft guide, floats the raft down through town six days a week with his sister Cy', look: bo },
  { id: 'cy', name: 'Cy', river: true, job: 'raft guide, Bo\'s sister, at the back of the raft, Wednesdays off', look: cy },
];
export const castById = Object.fromEntries(cast.map(p => [p.id, p]));

// What someone is wearing at a moment of the week for what they're doing. The day's outfit comes
// from their wardrobe in wardrobe.js, or their running clothes or dog walking jacket for those, and
// an apron at work goes over whatever they wore in.
export function dressed(person, outfit, time = 0) {
  const apron = outfit === 'work' && person.outfits?.work?.apron;
  return wearing(person.id, person.look, time, outfit, apron ? { apron } : null);
}
