import { mix } from './proof/townsfolk.js';
import { clock } from './clock.js';

// Everyone's clothes. Each person has two or three outfits and the week says which one they wear
// each day, Monday first. Running clothes and a dog walking jacket are one of those outfits, put on
// for the run or the walk. An apron at work goes over whatever they wore in. Nobody changes for
// the evening. Taylor is the one in the light blue hoodie, so hardly anyone else wears blue.
// The one exception to all of that is game day: whoever goes to the Griz game on Saturday night
// has a top in maroon and silver of their own, `game`, and puts it on to go.
//
// An outfit is a top, legs and shoes and a style: a hoodie, a tee, a flannel, stripes, a vest over
// the top, an open jacket over it or a button up with a collar. 'skin' legs are shorts.
const o = (style, shirt, legs, shoes, extra = {}) => ({ style, shirt, legs, shoes, ...extra });
const jeans = '#2e3b52', black = '#26262a', charcoal = '#3a3a40', khaki = '#a8946a', brown = '#5a4030', olive = '#4f5a3e',
  grey = '#5a5a60', cream = '#d8ccb0', darkBrown = '#3a2e28', plumDark = '#3a2a36', rustPants = '#7a4a32';
// Griz colors
const maroon = '#7a2436', maroonDark = '#5c1a29', maroonLight = '#96384a', silver = '#c9cbc8', white = '#f1ece0';

export const wardrobes = {
  // ---------- Basal ----------
  salad: { clothes: [o('plaid', '#a8442f', charcoal, '#3a2a22'), o('tee', '#6b7a3a', brown, '#3a2a22'), o('collar', '#e6dcc4', charcoal, '#3a2a22')], days: [0, 1, 1, 2, 0, 1, 2], game: o('plaid', maroon, charcoal, '#3a2a22', { check: maroonDark }) },
  julie: { clothes: [o('stripes', '#d07a5a', darkBrown, '#f1ead6', { stripe: '#f4ece0' }), o('tee', '#8a5a6a', charcoal, '#f1ead6'), o('collar', '#d4a23a', brown, '#f1ead6')], days: [1, 0, 2, 0, 1, 2, 1], game: o('stripes', maroon, darkBrown, '#f1ead6', { stripe: silver }) },
  // ---------- the cabin ----------
  leah: { clothes: [o(null, '#2f7a72', jeans, '#7a4a32'), o(null, '#e8dcc0', '#3a3030', '#7a4a32'), o(null, '#c98a3a', jeans, '#7a4a32')], days: [0, 1, 0, 1, 1, 0, 1], dog: 2 },
  // ---------- the regulars on the paths ----------
  steve: { clothes: [o('vest', '#7a5a3a', brown, '#3a2a22', { vest: '#c8642f' }), o('tee', '#4f5a3e', charcoal, '#3a2a22'), o('plaid', '#9e3b2f', brown, '#3a2a22')], days: [0, 1, 2, 0, 1, 2, 0], game: o('vest', '#7a5a3a', brown, '#3a2a22', { vest: maroon }) },
  shirley: { clothes: [o('tee', '#c86a9a', plumDark, '#f4f0e6'), o('tee', '#d65a8a', 'skin', '#f4f0e6', { shorts: '#2a2a30' }), o('jacket', '#efe4c8', '#4a4a50', '#f4f0e6', { jacket: '#7a5a8a' })], days: [0, 2, 0, 2, 0, 2, 0], jog: 1 },
  walt: { clothes: [o('jacket', '#efe4c8', '#5a5f6a', '#4a3a2e', { jacket: '#8a6a4a' }), o('collar', '#6a7a5a', '#5a5f6a', '#4a3a2e'), o('tee', '#a85a48', brown, '#4a3a2e')], days: [0, 1, 2, 0, 1, 2, 0] },
  // ---------- the Wilma ----------
  raven: { clothes: [o('tee', '#1e1a22', '#1e1a22', '#151218'), o('stripes', '#3a2030', '#1e1a22', '#151218', { stripe: '#7a5a6a' }), o('collar', '#2a1a2a', '#1e1a22', '#151218', { collar: '#5a4a5a' })], days: [0, 1, 0, 1, 1, 0, 1], work: 2 },
  dex: { clothes: [o('tee', '#3a3d46', '#2a2d36', '#c8453d'), o('jacket', '#7a7a7e', '#2a2d36', '#c8453d', { jacket: '#5a3a2a' }), o('tee', '#22252c', '#2a2d36', '#c8453d')], days: [0, 1, 0, 1, 0, 1, 1], work: 2 },
  // ---------- the arcade ----------
  sam: { clothes: [o('tee', '#2f5a46', '#3a2f2a', '#1f2632'), o('plaid', '#8a3a3a', '#3a2f2a', '#1f2632'), o('collar', '#d4a23a', '#3a2f2a', '#1f2632')], days: [0, 1, 2, 0, 1, 2, 0], game: o('hoodie', maroon, '#3a2f2a', '#1f2632') },
  lou: { clothes: [o('tee', '#2a2d36', '#3a3f4a', '#e3ac4f'), o('collar', '#6a3a5e', '#3a3f4a', '#e3ac4f'), o('tee', '#b5562f', charcoal, '#e3ac4f')], days: [0, 1, 2, 0, 1, 2, 0] },
  wren: { clothes: [o('stripes', '#e8c84a', '#3a3a44', '#e3ac4f', { stripe: '#f4ecd0' }), o('tee', '#5e2a3a', '#3a3a44', '#e3ac4f'), o('jacket', '#efe4c8', '#3a3a44', '#e3ac4f', { jacket: '#4a7a5a' })], days: [0, 1, 2, 0, 1, 2, 1] },
  rae: { clothes: [o('hoodie', '#e1ad49', '#2e3b52', '#f1ead6'), o('stripes', '#6a3a5e', '#2e3b52', '#f1ead6', { stripe: '#c8a0b8' }), o('tee', '#2f5a3a', charcoal, '#f1ead6')], days: [0, 1, 2, 0, 1, 2, 0] },
  jo: { clothes: [o('hoodie', '#8a5fb0', '#4a6a8f', '#f2f0e6'), o('tee', '#e8c84a', '#4a3a3a', '#f2f0e6'), o('collar', '#c85a72', charcoal, '#f2f0e6')], days: [0, 1, 2, 0, 1, 2, 0] },
  ash: { clothes: [o('hoodie', '#c8453d', '#2a2d3a', '#e3ac4f'), o('plaid', '#3a3a40', '#2a2d3a', '#e3ac4f', { check: '#7a2e2e' }), o('tee', '#6b7a3a', brown, '#e3ac4f')], days: [0, 1, 2, 0, 1, 2, 0] },
  // ---------- the bookshop family ----------
  mina: { clothes: [o('collar', '#d173ab', charcoal, '#f1ead6'), o('jacket', '#efe4c8', charcoal, '#f1ead6', { jacket: '#6a3a5e' }), o('tee', '#e07a5f', brown, '#f1ead6')], days: [0, 1, 2, 0, 1, 2, 1], game: o('collar', maroon, charcoal, '#f1ead6') },
  ray: { clothes: [o('tee', '#f08168', '#3a4a3a', '#f1ead6'), o('plaid', '#9e3b2f', khaki, '#5a4030'), o('vest', '#e8dcc0', olive, '#5a4030', { vest: '#c08a2e' })], days: [1, 2, 1, 0, 2, 0, 0], game: o('vest', silver, olive, '#5a4030', { vest: maroon }) },
  pip: { clothes: [o('tee', '#789a71', '#6a4a5a', '#e3ac4f'), o('stripes', '#e07fa0', '#6a4a5a', '#e3ac4f', { stripe: '#fbeef0' }), o('hoodie', '#e8b84a', charcoal, '#e3ac4f')], days: [0, 1, 2, 0, 1, 2, 1], game: o('hoodie', maroonLight, '#6a4a5a', '#e3ac4f', { pennant: true }) },
  theo: { clothes: [o('tee', '#b8ba74', '#3a4a3a', '#c8453d'), o('hoodie', '#d64a3a', charcoal, '#c8453d'), o('stripes', '#5a8a4a', '#3a4a3a', '#c8453d', { stripe: '#e8e0c8' })], days: [0, 1, 2, 0, 1, 2, 0], game: o('stripes', silver, '#3a4a3a', '#c8453d', { stripe: maroon, pennant: true }) },
  // ---------- the shops ----------
  lena: { clothes: [o('tee', '#a8607a', '#2a2d3a', '#c8453d'), o('jacket', '#efe4c8', '#2a2d3a', '#c8453d', { jacket: '#3f5a3a' }), o('hoodie', '#d8ccb0', grey, '#c8453d')], days: [0, 2, 0, 2, 0, 2, 2], dog: 1 },
  june: { clothes: [o('tee', '#c8642f', '#4a3a5a', '#2a2d36'), o('tee', '#4fb072', 'skin', '#e8ddbd', { shorts: '#2a2d3a' }), o('vest', '#efe4c8', '#4a3a5a', '#2a2d36', { vest: '#7a2e3a' })], days: [0, 2, 0, 2, 0, 2, 2], jog: 1, work: 0, game: o('tee', maroon, '#4a3a5a', '#2a2d36') },
  // ---------- students ----------
  ivy: { clothes: [o('hoodie', '#773f50', '#3a3030', '#2a2d36'), o('stripes', '#d8a05a', '#3a3030', '#2a2d36', { stripe: '#f4ecd0' }), o('tee', '#e07a5f', 'skin', '#e8ddbd', { shorts: '#2a2d3a' })], days: [0, 1, 0, 1, 1, 0, 1], jog: 2, game: o('hoodie', silver, '#3a3030', '#2a2d36') },
  dev: { clothes: [o('hoodie', '#c1b16f', '#3a3a44', '#2a2d36'), o('tee', '#3a3a40', '#3a3a44', '#c8453d'), o('plaid', '#5a6e3a', brown, '#2a2d36')], days: [0, 1, 2, 0, 1, 2, 0] },
  nora: { clothes: [o('collar', '#5a7a9a', '#4a3a3a', '#2a2d36'), o('vest', '#e8dcc0', '#4a3a3a', '#2a2d36', { vest: '#6b7a3a' }), o('tee', '#c08a2e', olive, '#2a2d36')], days: [1, 2, 0, 1, 2, 1, 2], game: o('stripes', white, '#4a3a3a', '#2a2d36', { stripe: maroon }) },
  // ---------- on bikes ----------
  fern: { clothes: [o('jacket', '#efe4c8', '#344353', '#2a2d36', { jacket: '#ddaf64' }), o('collar', '#9a4a3a', '#344353', '#2a2d36'), o('stripes', '#e8dcc0', brown, '#2a2d36', { stripe: '#9a4a3a' })], days: [0, 1, 2, 0, 1, 2, 0], game: o('jacket', silver, '#344353', '#2a2d36', { jacket: maroon }) },
  rob: { clothes: [o('tee', '#9b6584', '#344353', '#2a2d36'), o('tee', '#3f7f8a', '#3f7f8a', '#f1ead6'), o('jacket', '#efe4c8', charcoal, '#2a2d36', { jacket: '#5a4030' })], days: [1, 1, 0, 1, 1, 2, 2], game: o('tee', maroonLight, charcoal, '#2a2d36') },
  // ---------- on the river ----------
  gus: { clothes: [o('plaid', '#b46f44', '#4f5a3e', '#4a3a2e'), o('vest', '#c8b48a', '#4f5a3e', '#4a3a2e', { vest: '#4f5a3e' }), o('tee', '#8a5a3a', brown, '#4a3a2e')], days: [0, 1, 2, 0, 1, 2, 0] },
  dale: { clothes: [o('collar', '#5f7a5a', '#4a4a3a', '#4a3a2e'), o('tee', '#a8946a', '#4a4a3a', '#4a3a2e')], days: [0, 1, 0, 1, 0, 1, 0] },
  kai: { clothes: [o('tee', '#b85e48', '#344b53', '#c89c76'), o('tee', '#2a2a30', '#2a2a30', '#c89c76')], days: [0, 1, 0, 1, 0, 1, 1] },
  mia: { clothes: [o('tee', '#c85a72', '#2a2d3a', '#2a2d36'), o('tee', '#2a2a30', '#2a2a30', '#2a2d36')], days: [0, 1, 0, 1, 1, 0, 1] },
  leo: { clothes: [o('tee', '#4a4a52', '#2a2d3a', '#2a2d36'), o('tee', '#d4a23a', '#2a2d3a', '#2a2d36')], days: [0, 1, 1, 0, 1, 0, 1] },
  jess: { clothes: [o('tee', '#e2483d', '#2a2d3a', '#2a2d36'), o('tee', '#f2c230', '#2a2d3a', '#2a2d36')], days: [0, 1, 0, 1, 0, 1, 0] },
  bo: { clothes: [o('tee', '#d5a34a', '#344b53', '#2a2d36'), o('tee', '#c8642f', '#344b53', '#2a2d36')], days: [0, 1, 0, 1, 0, 1, 0] },
  cy: { clothes: [o('tee', '#d5a34a', '#344b53', '#2a2d36'), o('tee', '#7a2e3a', '#344b53', '#2a2d36')], days: [1, 0, 1, 0, 1, 0, 1] },
};

// A look in an outfit: the person's own skin, hair and the rest with the outfit's clothes, the
// shades of the top mixed the way makeLook mixes them. A jacket brings its own sleeves.
export function dress(base, outfit) {
  const { shirt, legs, jacket } = outfit, arms = jacket || shirt;
  return {
    ...base, ...outfit, style: outfit.style === 'hoodie' ? undefined : outfit.style ?? base.style,
    shirtLight: mix(shirt, '#ffffff', .25), shirtHem: mix(shirt, '#ffffff', .5), shirtMid: mix(shirt, '#ffffff', .12), shirtDark: mix(shirt, '#000000', .22),
    sleeve: mix(arms, '#ffffff', .08), sleeveSide: mix(arms, '#ffffff', .18), hood: mix(shirt, '#ffffff', .25), hoodDark: mix(shirt, '#000000', .22),
    shorts: legs === 'skin' ? outfit.shorts || mix(shirt, '#000000', .45) : legs, shoes: outfit.shoes || base.shoes,
  };
}

// Which outfit someone has on: the run or the dog walk calls for its own, work for theirs if they
// have one, otherwise the day's.
export function outfitIndex(id, day, activity = null) {
  const w = wardrobes[id];
  if (!w) return null;
  return activity && typeof w[activity] === 'number' ? w[activity] : w.days[day];
}
// The top someone wears to the game, if they have one.
export const gameOutfit = id => wardrobes[id]?.game || null;
const looksCache = new Map();
export function wearing(id, base, time, activity = null, extra = null) {
  if (activity === 'game' && gameOutfit(id)) {
    const key = `${id}:game`;
    if (!looksCache.has(key) || looksCache.get(key).base !== base) looksCache.set(key, { base, look: dress(base, gameOutfit(id)) });
    return looksCache.get(key).look;
  }
  const i = outfitIndex(id, clock(time).day, activity);
  if (i === null) return extra ? { ...base, ...extra } : base;
  const key = `${id}:${i}:${extra ? JSON.stringify(extra) : ''}`;
  if (!looksCache.has(key) || looksCache.get(key).base !== base) looksCache.set(key, { base, look: { ...dress(base, wardrobes[id].clothes[i]), ...extra } });
  return looksCache.get(key).look;
}
