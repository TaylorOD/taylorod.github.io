// What the weather does to everyone's day. Nobody's week is rewritten for it: work, class, the
// shops, a show, a run, the dog's walk and the ride home all still happen at their hour. What
// the weather calls off is the stops outside that only make sense under a fair sky: a bench, a
// sandwich in the park, a look at the river. Someone whose stop is called off skips it and goes
// on with their outing, or stays where they were if that stop was all of it. Everyone has their
// own way with weather, written out here and in town-life.md.
import { weatherAt } from './weather.js';

// What each kind of weather calls off for most people.
// Rain empties the benches, the bank and the plaza: nobody sits on a wet bench, eats outside,
// stands at a shop window or lingers at the rail. A break out front is under the Wilma's marquee
// or Basal's awning and still happens.
// Snow only clears the benches: people still walk about in it, watch the wave and the kids play.
// Wind takes anything made of paper and anything on a plate, and makes the broom pointless.
// Fog hides the river, so nobody stands and watches what they can't see.
export const callsOff = {
  rain: ['sit', 'read', 'sketch', 'eat', 'eatStand', 'benchCup', 'cup', 'watchSurf', 'watchRiver', 'window', 'play', 'stand', 'talk', 'sweep', 'porch'],
  snow: ['sit', 'read', 'sketch', 'eat', 'eatStand', 'benchCup'],
  wind: ['read', 'sketch', 'eat', 'eatStand', 'sweep'],
  fog: ['watchSurf', 'watchRiver'],
};

// What people put up or on when they're out in it.
// rain: an umbrella, a hood, or nothing at all. snow: a wool hat, a hood, or their own hat.
// Wind and fog are walked through as they are.
// `still` is what they keep doing in a kind of weather that sends most people in, and `not` is
// what they give up that most people wouldn't. `umbrella` and `hat` are the colors of theirs.
export const habits = {
  salad: { rain: 'hood', snow: 'hat', hat: '#3d6f8a',
    words: "Takes Walt his lunch whatever the sky is doing: hood up in the rain, a blue wool hat in the snow. The evenings at the bridge and the wave wait for a night it isn't raining." },
  julie: { rain: 'umbrella', snow: 'hat', umbrella: '#d07a5a', hat: '#e9dfc4',
    words: 'Carries a terracotta umbrella. Leaves the broom inside when it rains or blows, and sweeps the snow off the walk in front of Basal first thing.' },
  leah: { rain: 'umbrella', snow: 'hat', umbrella: '#2f7a72', hat: '#f0e6d2',
    words: 'Scout gets her walk in anything, hood up in the rain. Into town under a teal umbrella, a cream wool hat in the snow. Not out by the door on a wet morning.' },
  steve: { rain: null, snow: null,
    words: 'Rides out of town every day there is, wet, white or into the wind. Says there is no bad weather, only bad tires.' },
  shirley: { rain: null, snow: 'hat', hat: '#c86a9a', still: { rain: ['talk'] },
    words: 'Has not missed a morning in years and is not going to start for rain. A pink wool hat in the snow. Still stops to say hello to Walt, dripping.' },
  walt: { rain: 'umbrella', snow: 'umbrella', umbrella: '#5a5f6a', still: { rain: ['sit', 'benchCup', 'eat'], snow: ['sit', 'benchCup', 'eat'], wind: ['eat'] },
    words: 'Stays on his bench through all of it under a big gray umbrella, with his coffee and the lunch Salad Taylor brings. The book stays in his coat when it is wet, snowing or windy.' },
  raven: { rain: 'umbrella', snow: 'hood', umbrella: '#1e1a22',
    words: 'A black umbrella, naturally, and her hood up in the snow. Sketches indoors when the paper would get wet or blow away. The break out front with Dex is under the marquee, rain or not.' },
  dex: { rain: 'hood', snow: 'hood',
    words: 'Has never owned an umbrella. Hood up and hands in his pockets.' },
  sam: { rain: 'hood', snow: 'hat', hat: '#c8453d',
    words: 'Hood up for the walk in to open the arcade, a red wool hat in the snow. His Wednesday at the wave waits for a day he can see it.' },
  lou: { rain: 'umbrella', snow: 'hat', umbrella: '#e3ac4f', hat: '#e3ac4f',
    words: 'A yellow umbrella to match the shoes. Skips the bench before his shift when it is wet or snowed on and goes straight in.' },
  wren: { rain: 'hood', snow: 'hat', hat: '#7a3a5a', still: { fog: ['watchSurf'] },
    words: 'Draws outside unless the page would get rained on, snowed on or blown away, and then goes straight to the arcade. Likes the fog: she will stand and draw what is left of the river.' },
  mina: { rain: 'umbrella', snow: 'hat', umbrella: '#d173ab', hat: '#f1ead6',
    words: 'A pink umbrella. Saturday at the park is off in the rain, and the whole family stays home. In the snow or the wind the kids still get their morning at the plaza, without the picnic.' },
  ray: { rain: null, snow: null,
    words: 'His hat does for rain and snow both. Goes where Mina and the kids go.' },
  pip: { rain: 'hood', snow: 'hat', hat: '#e3ac4f',
    words: 'Raincoat hood up on the walk from school, a yellow wool hat in the snow. A snow day at the plaza is the best day.' },
  theo: { rain: 'hood', snow: 'hat', hat: '#c8453d',
    words: 'Hood up like his sister, a red wool hat in the snow, and every puddle on the way.' },
  lena: { rain: 'hood', snow: 'hat', hat: '#a583c4',
    words: 'Juniper has to go out morning and night whatever it is doing, so Lena goes too: hood up in the rain, a lilac wool hat in the snow. Lunch on the bench waits for a dry Sunday.' },
  june: { rain: null, snow: 'hat', hat: '#5a9b9e',
    words: 'Runs in everything and sells the shoes for it. The Thursday run club goes out in any weather, at Shirley\'s pace.' },
  ivy: { rain: 'umbrella', snow: 'hat', umbrella: '#773f50', hat: '#773f50',
    words: 'A maroon umbrella between campus and Basal. Reads inside when the bench is wet, snowy or the pages would blow. Runs with the club regardless.' },
  dev: { rain: 'hood', snow: 'hood',
    words: 'Hoodie up, head down, straight to the arcade. Eats inside when it is wet or windy.' },
  nora: { rain: 'hood', snow: 'hood', still: { rain: ['watchRiver', 'watchSurf'] },
    words: 'A wildlife biologist does not stay in for rain: hood up at the rail and on the bank, counting what is on the water. Fog is the one thing that sends her to class early, because there is nothing to count.' },
  fern: { rain: null, snow: null,
    words: 'Bikes in along the river in every kind of weather, and lectures in wet socks.' },
  rob: { rain: null, snow: null,
    words: 'Rides to his shifts at the hospital whatever is coming down. The shift starts when it starts.' },
};
// Someone new in town, until they have a line of their own: a hood in the rain, a hat in the snow.
export const anyone = { rain: 'hood', snow: 'hat', hat: '#8a6a4a', words: 'Hood up in the rain and a wool hat in the snow, like most of town.' };
export const habitOf = id => habits[id] || anyone;

// Whether a kind of weather calls off something someone was going to do.
export function calledOff(id, act, kind) {
  const habit = habitOf(id);
  if (habit.not?.[kind]?.includes(act)) return true;
  if (habit.still?.[kind]?.includes(act)) return false;
  return !!callsOff[kind]?.includes(act);
}
// Whether the weather calls off a stop that would start at a moment and last a while. People
// look at the sky before they sit down: if it's coming in before they'd be done, they don't.
export function calledOffAt(id, act, time, stay = 0, sky = weatherAt) {
  return [0, .5, 1].some(k => calledOff(id, act, sky(time + stay * k).kind));
}
// What someone has up or on in a kind of weather, for how they're getting about. Nobody holds an
// umbrella on a run, on a bike, with a leash in their hand or with their hands full: runners and
// riders go without, and a dog walker or someone carrying a coffee puts a hood up instead.
export function gearFor(id, kind, how = 'walk') {
  if (kind !== 'rain' && kind !== 'snow') return null;
  if (how === 'bike') return null;
  const habit = habitOf(id), gear = habit[kind];
  if (how === 'jog') return kind === 'snow' && gear === 'hat' ? gear : null;
  if ((how === 'dog' || how === 'carry') && gear === 'umbrella') return 'hood';
  return gear || null;
}
