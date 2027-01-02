// A ride on the carousel. Each ride you reach for a ring from the dragon as you pass, the way the
// carousel's card tells it, and now and then the ring is the brass one, which wins another ride.
export const brassOdds = 1 / 6;

// Takes a ride and keeps count. `chance` is a roll from 0 to 1, passed in so a ride can be tested.
export function takeRide(progress, chance = Math.random()) {
  progress.rides = (progress.rides || 0) + 1;
  const brass = chance < brassOdds;
  if (brass) progress.brass = (progress.brass || 0) + 1;
  return { brass, rides: progress.rides, brassRings: progress.brass || 0 };
}

const plain = [
  'you reach for a ring from the dragon as you pass. a plain one this time.',
  'the outer horses go quicker than they look. you reach, and the ring is a plain one.',
  'round again, past the dragon. you come away with a plain ring.',
];
// The words for the card after a ride.
export function rideWords(turn) {
  const rings = turn.brassRings === 1 ? '1 brass ring' : `${turn.brassRings} brass rings`;
  return {
    title: turn.brass ? 'the brass ring!' : 'round you go.',
    lead: turn.brass ? 'you reach out as you pass the dragon and come away with the brass ring. that wins another ride.' : plain[turn.rides % plain.length],
    again: turn.brass ? 'take the free ride' : 'ride again',
    tally: `${turn.rides === 1 ? '1 ride' : `${turn.rides} rides`} so far, ${rings}.`,
  };
}
