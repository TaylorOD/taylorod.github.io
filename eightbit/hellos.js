// What each neighbor is like to say hello to. Everyone has things of their own to say, all of it
// from their story in town-life.md: the first line the first time you meet, then the rest in
// turn, so a hello is never the same twice running. `at` is the thing from their own week they're
// pictured doing on their sticker, and `going` the way they're headed if it's done on the move.
export const hellos = {
  salad: { at: 'deliver', lines: [
    'no relation to you, far as i know. i’m the Taylor who makes the salads.',
    'we’re shut mondays. that’s my morning for a coffee on the bridge.',
    'Walt gets his lunch from me tuesday, thursday and saturday. i walk it down to his bench.'] },
  julie: { at: 'sweep', lines: [
    'i sweep the walk out front every morning before we open. it’s how i see who’s up.',
    'saturdays i take the bread down to the lawn by the carousel and run our stall.',
    'i do the books and the baking at Basal. the baking is the better half.'] },
  leah: { at: 'scout', going: 'right', lines: [
    'hey, you. Scout’s been after her squirrel all morning.',
    'most evenings i take Scout down the trail and off east toward the trailhead. come find us.',
    'movie at the Wilma on friday. don’t forget.'] },
  steve: { at: 'bike', going: 'right', lines: [
    'bikes. i fix them out of my garage on the west side, and i ride out east every day.',
    'no helmet. don’t start.',
    'tuesdays and fridays i stop in at Basal on the way home.'] },
  shirley: { at: 'jog', going: 'right', lines: [
    'i taught math for a long time. now i jog the river path, every single day.',
    'it’s not a shuffle, it’s a pace. the run club keeps to it on thursdays.',
    'most days i stop on the way back and talk to Walt.'] },
  raven: { at: 'sketch', lines: [
    'i’m at the Wilma box office at night. printmaking up the hill by day.',
    'fridays i sketch on the river bench by the Wilma before my shift.',
    'saturdays i’m at the market first thing, for Wren’s prints.'] },
  dex: { at: 'break', lines: [
    'i run sound at the Wilma. if you can hear the show, that’s me.',
    'my break’s out front with Raven and a coffee.',
    'mondays Sam and i play games all morning.'] },
  sam: { at: 'cup', going: 'right', lines: [
    'i open the arcade and work the bar until the evening. Lou takes it from there.',
    'wednesday’s my day off. i watch the surfers.',
    'tuesdays i drink my coffee by the SBG window on the way in.'] },
  lou: { at: 'eatStand', lines: [
    'late shift at the arcade bar. i’m the one who closes up.',
    'sunday’s mine. a book and a river bench.',
    'thursdays it’s a Basal takeout at the arcade window before i start.'] },
  wren: { at: 'vend', lines: [
    'i draw. at Basal, on the benches, anywhere that holds still.',
    'saturdays i sell my prints at the market, at the stall between Julie’s and Hazel’s.',
    'most evenings you’ll find me at the arcade.'] },
  mina: { at: 'eat', lines: [
    'i run the front of Shakespeare Books. Pip and Theo do their homework in the back.',
    'friday night is the movies with Ray.',
    'saturdays we go round the market, then the kids take over the plaza.'] },
  ray: { at: 'cup', lines: [
    'carpenter. i’m out of town on houses all week and home in the evening.',
    'sundays i take a coffee to the bridge.',
    'tuesday night is mine at the arcade.'] },
  pip: { at: 'play', lines: [
    'i’m Pip. i’m eight. Theo is six, he’s my brother.',
    'i do my homework in the back of the bookshop. my mom works there.',
    'the plaza by the carousel is the best place to play.'] },
  theo: { at: 'play', going: 'right', lines: [
    'i’m Theo. i go where Pip goes.',
    'i’m six.',
    'wednesdays we look in the bookshop windows first.'] },
  lena: { at: 'dog', going: 'right', lines: [
    'this is Juniper. Juniper comes to work with me at SBG.',
    'we walk the river path every morning and every night.',
    'wednesday is our long walk, all the way across town and back.'] },
  june: { at: 'jog', going: 'left', lines: [
    'i manage Runner’s Edge. i run the lower path every morning before i open.',
    'run club is thursday, from the Wilma lobby. we go at Shirley’s pace.',
    'sundays i just watch the surfers.'] },
  ivy: { at: 'read', lines: [
    'i’m at the university. i study at Basal and read on the river benches.',
    'thursdays i run with the club. Shirley sets the pace.',
    'friday night is the movies.'] },
  dev: { at: 'eatStand', going: 'left', lines: [
    'computer science, up at the university. mostly i live at the arcade.',
    'wednesdays it’s a Basal takeout at the arcade window.',
    'fridays i stay until they close.'] },
  nora: { at: 'watchRiver', facing: 'left', lines: [
    'wildlife biology. i’m on the bridge in the mornings, for the birds.',
    'afternoons i watch the surfers, from both banks.',
    'saturdays i’m down early and watch the wave all morning.'] },
  fern: { at: 'bike', going: 'left', lines: [
    'i teach up at the university. i ride in along the lower path every weekday.',
    'helmet on. always.',
    'Rob is my partner. you’ll see him riding out to the hospital.'] },
  rob: { at: 'bike', going: 'right', lines: [
    'i’m a nurse at the hospital. i ride out to my shifts.',
    'nights on tuesday and wednesday, so wave if you see me late.',
    'Fern is my partner. we both keep the helmet on.'] },
  hazel: { at: 'vend', lines: [
    'i grow vegetables and cut flowers out west of town. saturday is my day at the market.',
    'tuesdays and fridays i come in for a coffee at Basal.',
    'thursdays it’s the bookshop, then an hour with a book on a park bench.'] },
};

// What someone says on a given turn: turn 0 is the first hello, and the turns after it go round
// the rest of what they have to say.
export function helloLine(id, turn = 0) {
  const lines = hellos[id]?.lines;
  return lines ? lines[Math.max(0, Math.floor(turn)) % lines.length] : null;
}
