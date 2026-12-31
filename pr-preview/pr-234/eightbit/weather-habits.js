// What the weather does to everyone's day. Nobody's week is rewritten for it: work, class, the
// shops, a show, a run, the dog's walk and the ride home all still happen at their hour. What
// the weather calls off is the stops outside that only make sense under a fair sky: a bench, a
// sandwich in the park, a look at the river. Someone whose stop is called off skips it and goes
// on with their outing, or stays where they were if that stop was all of it. Everyone has their
// own way with weather, written out here and in town-life.md.
import { weatherAt, weatherThrough } from './weather.js';

// What each kind of weather calls off for most people.
// Rain empties the benches, the bank and the plaza: nobody sits on a wet bench, eats outside,
// stands at a shop window, lingers at the rail or wanders round the Saturday market. A break out
// front is under the Wilma's marquee or Basal's awning and still happens, and so does the market:
// the three stalls have their canvas over them, and whoever runs one is behind it all day.
// Snow only clears the benches: people still walk about in it, watch the wave and the kids play.
// Wind takes anything made of paper and anything on a plate, and makes the broom pointless.
// Fog hides the river, so nobody stands and watches what they can't see.
// The Griz game is played in all of it and nobody with a seat stays home: a fan skips what the
// weather calls off on the way and still walks up at the hour they would have (week.js).
export const callsOff = {
  rain: ['sit', 'read', 'sketch', 'eat', 'eatStand', 'benchCup', 'cup', 'watchSurf', 'watchRiver', 'window', 'play', 'stand', 'talk', 'sweep', 'porch', 'browse'],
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
  salad: { rain: 'hood', snow: 'hat', hat: '#3d6f8a', still: { rain: ['browse'] },
    words: "Takes Walt his lunch whatever the sky is doing: hood up in the rain, a blue wool hat in the snow. The evenings at the bridge and the wave wait for a night it isn't raining. A wet Saturday he still walks down to the market for Julie." },
  julie: { rain: 'umbrella', snow: 'hat', umbrella: '#d07a5a', hat: '#e9dfc4',
    words: 'Carries a terracotta umbrella. Leaves the broom inside when it rains or blows, and sweeps the snow off the walk in front of Basal first thing. The bread stall goes up on a Saturday whatever is coming down: the bread is under the canvas and so is she.' },
  leah: { rain: 'umbrella', snow: 'hat', umbrella: '#2f7a72', hat: '#f0e6d2',
    words: 'Scout gets her walk in anything, hood up in the rain. Into town under a teal umbrella, a cream wool hat in the snow. Not out by the door on a wet morning.' },
  steve: { rain: null, snow: null,
    words: 'Rides out of town every day there is, wet, white or into the wind. Says there is no bad weather, only bad tires.' },
  shirley: { rain: null, snow: 'hat', hat: '#c86a9a', still: { rain: ['talk', 'browse'] },
    words: 'Has not missed a morning in years and is not going to start for rain. A pink wool hat in the snow. Still stops to say hello to Walt, dripping, and still jogs down to the market on a wet Saturday.' },
  walt: { rain: 'umbrella', snow: 'umbrella', umbrella: '#5a5f6a', still: { rain: ['sit', 'benchCup', 'eat'], snow: ['sit', 'benchCup', 'eat'], wind: ['eat'] },
    words: 'Stays on his bench through all of it under a big gray umbrella, with his coffee and the lunch Salad Taylor brings. The book stays in his coat when it is wet, snowing or windy. The walk home at night and back is under the same umbrella.' },
  raven: { rain: 'umbrella', snow: 'hood', umbrella: '#1e1a22', still: { rain: ['browse'] },
    words: 'A black umbrella, naturally, and her hood up in the snow. Sketches indoors when the paper would get wet or blow away. The break out front with Dex is under the marquee, rain or not. Rain does not keep her from Wren\'s stall on a Saturday: the prints are under canvas.' },
  dex: { rain: 'hood', snow: 'hood',
    words: 'Has never owned an umbrella. Hood up and hands in his pockets.' },
  sam: { rain: 'hood', snow: 'hat', hat: '#c8453d',
    words: 'Hood up for the walk in to open the arcade, a red wool hat in the snow. His Wednesday at the wave waits for a day he can see it.' },
  lou: { rain: 'umbrella', snow: 'hat', umbrella: '#e3ac4f', hat: '#e3ac4f',
    words: 'A yellow umbrella to match the shoes. Skips the bench before his shift when it is wet or snowed on and goes straight in.' },
  wren: { rain: 'hood', snow: 'hat', hat: '#7a3a5a',
    words: 'Draws outside unless the page would get rained on, snowed on or blown away, and then goes straight to the arcade. Likes the fog: she will sit and draw what is left of the street. At the market her prints are clipped down under the canvas, so the stall is up every Saturday.' },
  mina: { rain: 'umbrella', snow: 'hat', umbrella: '#d173ab', hat: '#f1ead6',
    words: 'A pink umbrella. Saturday at the park is off in the rain, and the whole family stays home until it is time to walk up to the Griz game, which they do not miss for rain. In the snow or the wind the kids still get their morning at the plaza, without the picnic.' },
  ray: { rain: null, snow: null,
    words: 'His hat does for rain and snow both. Goes where Mina and the kids go.' },
  pip: { rain: 'hood', snow: 'hat', hat: '#e3ac4f',
    words: 'Raincoat hood up on the walk from school, a yellow wool hat in the snow. A snow day at the plaza is the best day.' },
  theo: { rain: 'hood', snow: 'hat', hat: '#c8453d',
    words: 'Hood up like his sister, a red wool hat in the snow, and every puddle on the way. The bridge waits for a dry day, Friday with Pip and Sunday with his dad.' },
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
    words: 'Bikes in along the river in every kind of weather, and lectures in wet socks. The Sunday afternoon at the wave waits for a dry day she can see it.' },
  rob: { rain: null, snow: null,
    words: 'Rides to his shifts at the hospital whatever is coming down. The shift starts when it starts. Sunday at the wave he goes if Fern goes.' },
  hazel: { rain: null, snow: null,
    words: 'Farms in all of it, so a wet Saturday behind the stall is nothing, and her straw hat does for rain and snow both. The read in the park and the bench by the river wait for a dry day.' },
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
// Behind a market stall they're under its canvas: nothing up in the rain, and only a wool hat
// in the snow, because it's still cold under there.
export function gearFor(id, kind, how = 'walk') {
  if (kind !== 'rain' && kind !== 'snow') return null;
  if (how === 'bike') return null;
  const habit = habitOf(id), gear = habit[kind];
  if (how === 'jog' || how === 'cover') return kind === 'snow' && gear === 'hat' ? gear : null;
  if ((how === 'dog' || how === 'carry') && gear === 'umbrella') return 'hood';
  return gear || null;
}

// The river folk look at the sky before they go down to the water, and each has kinds of weather
// they won't go out in. They decide once for a whole session, trip or day at their spot: nobody
// packs up half way, and nobody turns up for the last ten minutes. Written out in town-life.md.
export const riverHabits = {
  gus: { not: ['wind'],
    words: 'Fishes through rain, snow and fog under the same hat, and says the trout bite best in the rain. Wind is the one thing that keeps him home: nobody can put a fly where they want it in a wind.' },
  dale: { not: ['rain', 'snow', 'wind', 'fog'],
    words: 'Out in every kind of weather all week with the mail, so on his own time he only fishes a fair day.' },
  kai: { not: ['fog'],
    words: 'Already wet, so rain, snow and wind are all the same to him. Fog keeps him off the wave: he will not ride what he cannot see coming down the river at him.' },
  mia: { not: ['snow', 'fog'],
    words: 'Surfs in the rain and the wind. Snow is where she draws the line, and fog.' },
  leo: { not: ['fog'],
    words: 'Has surfed in a snowstorm and will tell you about it. Stays on the bank in fog like everyone else.' },
  jess: { not: ['wind', 'fog'],
    words: 'Paddles in rain and snow in her dry top. A wind pushes the kayak off the wave, so a windy morning she stays in, and a foggy one.' },
  raft: { not: ['snow', 'fog'], who: 'Bo and Cy',
    words: 'A trip in the rain is still a trip, and the wind is only harder paddling. They do not put the raft in when it is snowing or when fog is on the river.' },
  tubers: { not: ['rain', 'snow', 'wind', 'fog'], who: 'The tubers',
    words: 'Only float a fair day. Nobody carries an inner tube down to the river in the rain, and a wind blows a tube back up it.' },
};
// Whether someone on the river goes out, for something that would run from one moment to another.
export const onTheRiver = (id, from, to) => !weatherThrough(from, to).some(kind => riverHabits[id]?.not.includes(kind));
