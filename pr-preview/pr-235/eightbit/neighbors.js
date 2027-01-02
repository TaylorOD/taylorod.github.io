import { townWeek, townsfolk, activities, timeline } from './week.js';
import { castById } from './cast.js';
import { weekLength } from './clock.js';
import { helloLine } from './hellos.js';

// Saying hello to the people in town. Anyone out on the paths can be greeted when you walk up to
// them: something of their own to say, who they are, what they're doing right now and what's next
// in their week, all read from the same week everyone is drawn from. Walt has his own
// conversation, the one about the pizza, so he isn't one of them.
export const neighbors = townsfolk.filter(person => person.id !== 'walt');
export const helloReach = 46;

// Walt is on his bench all day and all evening, and the bench is where his conversation is in
// the scene. Late at night he walks home to the Wilma for a few hours and back before dawn. On
// that walk he can be talked to like anyone else on the path, and it's the same conversation.
// While he's away there's a note from him on the bench, so the pizza can be left there at any hour.
const waltNow = time => townWeek(time).find(m => m.id === 'walt');
const onHisBench = m => !m.inside && !m.moving && m.place === 'bench1a';
export const waltOnBench = time => onHisBench(waltNow(time));
// Whether talking at the bench, or to whoever is beside the visitor, is talking to Walt himself.
export function waltIsHere(player, time) {
  const m = waltNow(time);
  return onHisBench(m) || (!m.inside && Math.hypot(m.x - player.x, m.y - player.y) < helloReach);
}

// The neighbor close enough to say hello to, shaped like the things in a scene you walk up to.
export function neighborNear(player, time) {
  let best = null, gap = helloReach;
  for (const m of townWeek(time)) {
    // on his bench Walt is the bench's own point in the scene
    if (m.inside || (m.id === 'walt' && onHisBench(m))) continue;
    const d = Math.hypot(m.x - player.x, m.y - player.y);
    if (d < gap) { gap = d; best = m; }
  }
  if (best?.id === 'walt') return { id: 'walt', label: 'talk to Walt', x: best.x, y: best.y, action: 'delivery' };
  return best ? { id: `hello:${best.id}`, label: `say hello to ${best.person.name}`, x: best.x, y: best.y, action: `hello:${best.id}` } : null;
}

// Getting somewhere is its own thing to be doing, and a few activities read better as a phrase.
const onTheMove = { jog: 'out for a run', bike: 'riding by', dog: 'walking the dog', scout: 'walking Scout', walk: 'walking' };
const phrases = { cup: 'having a coffee', benchCup: 'having a coffee on a bench', break: 'on a break out front', eatStand: 'eating Basal takeout', jog: 'out for a run', bike: 'riding by' };
const saying = act => phrases[act] || activities[act].label;

// Who someone is, what they're doing at a moment of the week and the next different thing they do.
export function neighborStory(id, time) {
  const person = castById[id], m = townWeek(time).find(one => one.id === id);
  if (!person || !m) return null;
  const now = m.inside ? saying(m.act) : m.moving ? onTheMove[m.moving] || 'walking' : saying(m.act);
  // the steps from here on: the one they're walking to first, then the rest of this week and the next
  const week = Math.floor(time / weekLength), line = [...timeline(id, week), ...timeline(id, week + 1)];
  const at = line.indexOf(m.step), ahead = at < 0 ? line : line.slice(m.moving ? at : at + 1);
  const next = ahead.map(step => saying(step.act)).find(words => words !== now && !Object.values(onTheMove).includes(words));
  return { name: person.name, about: person.job, now, next: next || saying('home') };
}

// The words for the dialog, and how many of the neighbors have been met so far. `turn` is which
// hello this is with them: they say something of their own, and something else the next time.
export function helloWords(id, time, met = [], turn = 0) {
  const story = neighborStory(id, time);
  if (!story) return null;
  const count = neighbors.filter(person => met.includes(person.id)).length;
  return { ...story, count, says: helloLine(id, turn), line: `right now: ${story.now}. next: ${story.next}.`, tally: `neighbors met: ${count} of ${neighbors.length}.` };
}
