import { clock, timeAt, weekLength } from './clock.js';
import { personMoment, places } from './week.js';
import { marketStall, marketBoard } from './proof/market-art.js';

// The Saturday market. Three stalls go up on the lawn by the carousel on Saturday morning and
// stay all day, until the light goes: Julie with the bread from Basal, Wren with her prints and
// Hazel with vegetables and cut flowers from her farm. Nothing here moves anyone. The three of
// them and everyone who comes to look round have the market in their own week, in week-plan.js,
// and a stall stands for as long as whoever runs it is behind it: bare while they set up, laid
// out from eight in the morning until the sunset is over at half past nine, bare again while
// they pack up. The bread is the one stall that goes early: Julie starts packing at a quarter
// to eight, when Salad Taylor comes for her, and the two of them walk off at eight.
export const marketDay = 5;
export const marketHours = [8, 21.5];
// the hour the bread stall stops selling, ahead of the other two
export const breadUntil = 19.75;
// Monday first, like everyone's week: the hours it's open, and no market the other six days
export const marketDays = [null, null, null, null, null, marketHours, null];
export const stalls = [
  { kind: 'bread', who: 'julie', place: 'marketBread', x: 527, y: 886, until: breadUntil },
  { kind: 'prints', who: 'wren', place: 'marketPrints', x: 569, y: 886 },
  { kind: 'farm', who: 'hazel', place: 'marketFarm', x: 611, y: 886 },
];
// the places in front of the stalls where people stand to look, and the board on the grass
// where the park path meets the plaza
export const marketSpots = ['marketA', 'marketB', 'marketC', 'marketD', 'marketE', 'marketF'];
export const board = { x: 488, y: 972 };

export function marketOpen(time) {
  const c = clock(time);
  return c.day === marketDay && c.hour >= marketHours[0] && c.hour < marketHours[1];
}
// Whether one stall is laid out: while the market is open, and until its own hour if it has one.
export const stallOpen = (stall, time) => marketOpen(time) && clock(time).hour < (stall.until ?? marketHours[1]);
// The stalls that are up right now, and whether each one is open.
export function marketMoment(time) {
  const up = stalls.filter(s => { const m = personMoment(s.who, time); return !m.moving && !m.inside && m.place === s.place; });
  return { open: marketOpen(time), stalls: up.map(s => ({ ...s, open: stallOpen(s, time) })), board: up.length ? board : null };
}
// The stalls and the board as things to sort and draw with everyone else in town. The people
// are already there: they come from the week.
export function marketActors(ctx, time) {
  const m = marketMoment(time);
  return [
    ...m.stalls.map(s => ({ y: s.y, draw: () => marketStall(ctx, s.x, s.y, s.kind, s.open) })),
    ...(m.board ? [{ y: m.board.y, draw: () => marketBoard(ctx, m.board.x, m.board.y) }] : []),
  ];
}
