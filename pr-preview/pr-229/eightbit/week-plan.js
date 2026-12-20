// Everyone's week. Each day is a few outings. An outing sets off at an hour and is a chain of
// stops: walk to a place, stay some seconds, walk to the next, and so on. The last stop lasts
// until the next outing. A clock hour is only 7.5 real seconds in the day and 36 in the evening,
// so a walk across town takes the best part of an afternoon, and the evenings are long and busy.
//
// [activity, place, seconds there, how they get there] is one stop. The activities and places
// are in week.js. Days are Monday to Sunday, 0 to 6, and hours past midnight are written as 24
// and up and belong to the day before. as(who, ms, outing) walks along a moment behind someone,
// or a moment ahead of them when ms is less than nothing.
const go = (hour, ...chain) => ({ hour, chain });
const as = (who, behind, outing) => ({ ...outing, with: who, behind });

export const weeks = {
  // Salad Taylor and Julie live over Basal. It's shut Mondays. He opens, she bakes and sweeps,
  // he walks Walt his lunch, and most evenings they go out together. Saturdays she has the
  // bread stall at the market and he runs the shop, then shuts at six, walks down to her as she
  // packs up at a quarter to eight, and they leave together at eight.
  salad: [
    [go(7.4, ['cup', 'bridge1', 14], ['home', 'basal']), go(17.4, ['watchSurf', 'bank1150', 26], ['home', 'basal']), go(21, ['show', 'wilma', 45], ['home', 'basal'])],
    [go(6.2, ['break', 'basalFront', 6], ['work', 'basal']), go(12.4, ['deliver', 'waltSide', 6], ['work', 'basal']), go(20.4, ['watchRiver', 'bridge1', 20], ['home', 'basal'])],
    [go(6.1, ['break', 'basalFront', 7], ['work', 'basal'])],
    [go(6.3, ['break', 'basalFront', 6], ['work', 'basal']), go(12.6, ['deliver', 'waltSide', 6], ['work', 'basal']), go(20.6, ['games', 'arcade', 40], ['home', 'basal'])],
    [go(6.2, ['break', 'basalFront', 6], ['work', 'basal']), go(20.4, ['show', 'wilma', 45], ['home', 'basal'])],
    [go(6.4, ['break', 'basalFront', 6], ['work', 'basal']), go(12.2, ['deliver', 'waltSide', 6], ['work', 'basal']), go(18, ['browse', 'marketA']), go(20, ['game', 'stadium', 65.9], ['home', 'basal'])],
    [go(7.5, ['work', 'basal']), go(11.5, ['eat', 'bench2a', 16], ['home', 'basal']), go(18, ['watchSurf', 'low1346', 26], ['home', 'basal'])],
  ],
  julie: [
    [as('salad', 1000, go(7.4, ['cup', 'bridge2', 14], ['home', 'basal'])), as('salad', 1000, go(17.4, ['watchSurf', 'bank1180', 26], ['home', 'basal'])), as('salad', 1000, go(21, ['show', 'wilma', 45], ['home', 'basal']))],
    [go(6.6, ['sweep', 'basalSweep', 8], ['work', 'basal']), as('salad', 1000, go(20.4, ['watchRiver', 'bridge2', 20], ['home', 'basal']))],
    [go(6.6, ['sweep', 'basalSweep', 8], ['work', 'basal']), go(14.5, ['break', 'basalFront', 8], ['work', 'basal'])],
    [go(6.6, ['sweep', 'basalSweep', 8], ['work', 'basal']), as('salad', 1000, go(20.6, ['games', 'arcade', 40], ['home', 'basal']))],
    [go(6.7, ['sweep', 'basalSweep', 8], ['work', 'basal']), go(14.2, ['break', 'basalFront', 8], ['work', 'basal']), as('salad', 1000, go(20.4, ['show', 'wilma', 45], ['home', 'basal']))],
    [go(5.6, ['vend', 'marketBread']), as('salad', 1000, go(20, ['game', 'stadium', 65.9], ['home', 'basal']))],
    [go(7.5, ['work', 'basal']), as('salad', 1000, go(11.5, ['eat', 'bench2b', 16], ['home', 'basal'])), as('salad', 1000, go(18, ['watchSurf', 'low1374', 26], ['home', 'basal']))],
  ],
  // Leah, by the door with Scout most mornings, into town most days, Scout's walk most evenings
  // (those come from scout-walks.js), and a movie on Fridays.
  leah: [
    [go(6.4, ['porch', 'porch', 10], ['home', 'cabin']), go(9, ['coffee', 'basal', 12], ['shop', 'books', 10], ['home', 'cabin'])],
    [go(6.6, ['porch', 'porch', 10], ['home', 'cabin']), go(10, ['shop', 'sbg', 12], ['home', 'cabin'])],
    [go(6.3, ['porch', 'porch', 10], ['home', 'cabin']), go(8.6, ['eat', 'bench1b', 22], ['home', 'cabin']), go(21, ['porch', 'porch', 14], ['home', 'cabin'])],
    [go(6.5, ['porch', 'porch', 10], ['home', 'cabin']), go(9.5, ['coffee', 'basal', 12], ['home', 'cabin'])],
    [go(6.4, ['porch', 'porch', 10], ['home', 'cabin']), go(10.5, ['shop', 'books', 14], ['window', 'winBooks2', 8], ['home', 'cabin']), go(21, ['show', 'wilma', 40], ['home', 'cabin'])],
    [go(7, ['porch', 'porch', 10], ['home', 'cabin']), go(10.6, ['watchSurf', 'bank1150', 22], ['home', 'cabin'])],
    [go(7.2, ['porch', 'porch', 10], ['home', 'cabin']), go(9.5, ['watchSurf', 'bank1390', 22], ['home', 'cabin'])],
  ],
  // Steve rides out of town every day, east along the street toward the hills, and back in the
  // afternoon. Some days he stops in at Basal on the way home.
  steve: [
    [go(7.5, ['bike', 'east']), go(15, ['bike', 'west'])],
    [go(7, ['bike', 'east']), go(14.5, ['bike', 'basal', 10], ['bike', 'west'])],
    [go(8.2, ['bike', 'east']), go(16, ['bike', 'west'])],
    [go(6.8, ['bike', 'east']), go(13.8, ['bike', 'west']), go(20.5, ['bike', 'east']), go(22, ['bike', 'west'])],
    [go(7.6, ['bike', 'east']), go(15.4, ['bike', 'basal', 12], ['bike', 'west'])],
    [go(6.5, ['bike', 'east']), go(17, ['bike', 'west']), go(20.315, ['game', 'stadium', 65.1], ['home', 'west'])],
    [go(9.5, ['bike', 'east']), go(16.4, ['bike', 'west'])],
  ],
  // Shirley does her shuffle up the river path and back every morning, and stops to talk to Walt
  // some days. Thursday evening she leads the run club, and everyone goes at her pace.
  // Walt is on his bench on the river path from before it's light until late in the evening.
  // Everyone stops by, and he's the one waiting on the pizza from the arcade. His days are his
  // own: a coffee most mornings, a book some afternoons, and the lunch Salad Taylor brings him on
  // Tuesday, Thursday and Saturday. Late at night he walks home to the Wilma with his cane, the
  // long way round by the bridge, for a few hours in his own bed, and walks back again before
  // dawn. The last outing of each day is that walk, and its hour is past eleven every night so
  // he's on the bench all evening. It's slow: about 48 seconds each way, so he's off the bench
  // for under two minutes of the six a day lasts.
  walt: [
    [go(7, ['benchCup', 'bench1a', 30], ['sit', 'bench1a']), go(14, ['read', 'bench1a', 40], ['sit', 'bench1a']), go(24.4, ['home', 'wilma', 10], ['sit', 'bench1a'])],
    [go(7.5, ['sit', 'bench1a']), go(12.8, ['eat', 'bench1a', 25], ['sit', 'bench1a']), go(23.2, ['home', 'wilma', 12], ['sit', 'bench1a'])],
    [go(6.5, ['benchCup', 'bench1a', 20], ['sit', 'bench1a']), go(16, ['read', 'bench1a', 30], ['sit', 'bench1a']), go(23.3, ['home', 'wilma', 14], ['sit', 'bench1a'])],
    [go(7, ['sit', 'bench1a']), go(13, ['eat', 'bench1a', 25], ['read', 'bench1a', 30], ['sit', 'bench1a']), go(23.6, ['home', 'wilma', 14], ['sit', 'bench1a'])],
    [go(8, ['benchCup', 'bench1a', 30], ['sit', 'bench1a']), go(21, ['read', 'bench1a', 60], ['sit', 'bench1a']), go(24.2, ['home', 'wilma', 12], ['sit', 'bench1a'])],
    [go(9, ['read', 'bench1a', 18], ['sit', 'bench1a']), go(12.6, ['eat', 'bench1a', 25], ['sit', 'bench1a']), go(23.4, ['home', 'wilma', 16], ['sit', 'bench1a'])],
    [go(7.6, ['benchCup', 'bench1a', 25], ['read', 'bench1a', 50], ['sit', 'bench1a']), go(23.1, ['home', 'wilma', 14], ['sit', 'bench1a'])],
  ],
  shirley: [
    [go(6.6, ['jog', 'turnEast', 2], ['talk', 'waltSide', 10, 'jog'], ['home', 'wilma'])],
    [go(6.4, ['jog', 'turnEast', 2], ['home', 'wilma', 0, 'jog']), go(20.4, ['jog', 'turnEast', 2], ['home', 'wilma', 0, 'jog'])],
    [go(6.8, ['jog', 'turnEast', 2], ['talk', 'waltSide', 12, 'jog'], ['home', 'wilma'])],
    [go(6.5, ['jog', 'turnEast', 2], ['home', 'wilma', 0, 'jog']), go(17.6, ['jog', 'turnEast3', 4], ['jog', 'wilmaFront', 6], ['home', 'wilma'])],
    [go(6.6, ['jog', 'turnEast', 2], ['talk', 'waltSide', 8, 'jog'], ['home', 'wilma']), go(20.6, ['show', 'wilma'])],
    [go(7.2, ['jog', 'turnEast', 2], ['home', 'wilma', 0, 'jog']), go(19.6, ['browse', 'marketD', 21, 'jog'], ['home', 'wilma', 0, 'jog'])],
    [go(7.6, ['jog', 'turnEast', 2], ['talk', 'waltSide', 10, 'jog'], ['home', 'wilma'])],
  ],
  // June opens Runner's Edge after a run on the lower path. Thursdays the run club meets in the
  // Wilma lobby.
  june: [
    [go(6.3, ['jog', 'turnEastLow', 2], ['work', 'runners', 0, 'jog']), go(18.5, ['home', 'eastLow'])],
    [go(6.2, ['jog', 'westLow', 6], ['work', 'runners', 0, 'jog']), go(18, ['home', 'eastLow'])],
    [go(6.4, ['jog', 'turnEastLow', 2], ['work', 'runners', 0, 'jog']), go(18.4, ['home', 'eastLow'])],
    [go(6.6, ['work', 'runners']), go(15.6, ['stand', 'wilma']), as('shirley', 900, go(17.6, ['jog', 'turnEast2', 4], ['jog', 'wilmaFront2', 6], ['home', 'eastLow']))],
    [go(6.3, ['jog', 'turnEastLow', 2], ['work', 'runners', 0, 'jog']), go(18.2, ['home', 'eastLow'])],
    [go(8, ['jog', 'westLow', 8], ['work', 'runners', 0, 'jog']), go(17, ['watchSurf', 'bank1180', 18.6], ['game', 'stadium', 65.6], ['home', 'eastLow'])],
    [go(9, ['watchSurf', 'low1374', 16], ['home', 'eastLow'])],
  ],
  // Raven takes classes up the hill in the day and works the Wilma box office at night, with a
  // break out front with Dex.
  raven: [
    [go(9, ['class', 'campus', 30], ['home', 'wilma'])],
    [go(9.5, ['class', 'campus', 30], ['work', 'wilma']), go(21.4, ['break', 'wilmaFront', 10], ['work', 'wilma'])],
    [go(9, ['class', 'campus', 30], ['work', 'wilma']), go(21.2, ['break', 'wilmaFront', 10], ['work', 'wilma'])],
    [go(10, ['class', 'campus', 30], ['work', 'wilma']), go(21.6, ['break', 'wilmaFront', 10], ['work', 'wilma'])],
    [go(11, ['sketch', 'bench0b', 20], ['work', 'wilma']), go(21.3, ['break', 'wilmaFront', 10], ['work', 'wilma'])],
    [go(5.5, ['browse', 'marketB', 10], ['window', 'winBooks', 8], ['work', 'wilma']), go(21.5, ['break', 'wilmaFront', 10], ['work', 'wilma'])],
    [go(10, ['eat', 'bench0a', 16], ['home', 'wilma']), go(20.5, ['games', 'arcade', 40], ['home', 'wilma'])],
  ],
  // Dex walks in with Sam on his Monday off and plays the morning away.
  dex: [
    [as('sam', 1100, go(10, ['games', 'arcade', 30], ['home', 'east']))],
    [go(15, ['work', 'wilma']), go(21.4, ['break', 'wilmaFront2', 10], ['work', 'wilma']), go(24.2, ['home', 'east'])],
    [go(14.5, ['work', 'wilma']), go(21.2, ['break', 'wilmaFront2', 10], ['work', 'wilma']), go(24.2, ['home', 'east'])],
    [go(15, ['work', 'wilma']), go(21.6, ['break', 'wilmaFront2', 10], ['work', 'wilma']), go(24.2, ['home', 'east'])],
    [go(14.5, ['work', 'wilma']), go(21.3, ['break', 'wilmaFront2', 10], ['work', 'wilma']), go(24.4, ['games', 'arcade', 20], ['home', 'east'])],
    [go(9.3, ['browse', 'marketA', 11], ['work', 'wilma']), go(21.5, ['break', 'wilmaFront2', 10], ['work', 'wilma']), go(25.2, ['home', 'east'])],
    [go(16.6, ['watchSurf', 'low1402', 18], ['home', 'east'])],
  ],
  // Sam opens the arcade and works the bar into the evening, Lou takes the late shift and
  // closes. Sam's day off is Wednesday, Lou's is Sunday, when Sam closes early.
  sam: [
    [go(10, ['work', 'arcade']), go(18, ['home', 'east'])],
    [go(9.4, ['cup', 'winSbg2', 8], ['work', 'arcade']), go(18, ['home', 'east'])],
    [go(15.6, ['watchSurf', 'bank1180', 24], ['home', 'east'])],
    [go(10.2, ['work', 'arcade']), go(18, ['home', 'east'])],
    [go(9.2, ['coffee', 'basal', 10], ['work', 'arcade']), go(18.2, ['home', 'east'])],
    [go(10, ['work', 'arcade']), go(17.6, ['home', 'east']), go(19.735, ['game', 'stadium', 66.6], ['home', 'east'])],
    [go(11.4, ['work', 'arcade']), go(22, ['home', 'east'])],
  ],
  lou: [
    [go(15.6, ['work', 'arcade']), go(26, ['home', 'west'])],
    [go(15.8, ['work', 'arcade']), go(26, ['home', 'west'])],
    [go(11, ['work', 'arcade']), go(26, ['home', 'west'])],
    [go(15.4, ['eatStand', 'winArcade', 8], ['work', 'arcade']), go(26.2, ['home', 'west'])],
    [go(15.6, ['work', 'arcade']), go(26.5, ['home', 'west'])],
    [go(6.4, ['browse', 'marketA', 10], ['work', 'arcade']), go(26.5, ['home', 'west'])],
    [go(12.5, ['read', 'bench0a', 24], ['home', 'west'])],
  ],
  // Wren draws at Basal and on the benches, and plays at the arcade most evenings. Saturdays
  // she sells her prints at the market, all day.
  wren: [
    [go(9, ['coffee', 'basal', 14], ['sketch', 'bench1b', 24], ['games', 'arcade', 50], ['home', 'wilma'])],
    [go(10, ['sketch', 'bench0b', 24], ['games', 'arcade', 50], ['home', 'wilma'])],
    [go(11, ['coffee', 'basal', 14], ['window', 'winRunners', 8], ['home', 'wilma'])],
    [go(9.5, ['sketch', 'bench2b', 24], ['games', 'arcade', 30], ['home', 'wilma'])],
    [go(10, ['coffee', 'basal', 14], ['home', 'wilma']), go(20.5, ['show', 'wilma'])],
    [go(4.5, ['vend', 'marketPrints']), go(21.75, ['home', 'wilma'])],
    [go(10.5, ['eat', 'bench1b', 16], ['games', 'arcade', 50], ['home', 'wilma'])],
  ],
  // Mina runs the bookshop counter. Ray leaves early for jobs out of town. After school the kids
  // walk to the bookshop and do their homework in the back until Mina's done. Fridays they stop
  // on the bridge first, because Theo has to look for fish, and Pip waits. Saturdays the four
  // of them go round the market and then to the park. Sunday Pip goes to work with Mina and
  // Theo has the day with Ray: the bridge early, with Ray's coffee, and the surfers before bed.
  mina: [
    [go(8.5, ['work', 'books']), go(18, ['home', 'eastRiver'])],
    [go(8.6, ['work', 'books']), go(18.2, ['home', 'eastRiver'])],
    [go(8.4, ['work', 'books']), go(15.5, ['cup', 'winBooks', 8], ['work', 'books']), go(18, ['home', 'eastRiver'])],
    [go(8.5, ['work', 'books']), go(18.4, ['home', 'eastRiver'])],
    [go(8.6, ['work', 'books']), go(18, ['home', 'eastRiver']), go(20.4, ['show', 'wilma', 40], ['home', 'eastRiver'])],
    [go(6.3, ['browse', 'marketD', 12], ['play', 'plaza2', 26], ['eat', 'bench3b', 22], ['game', 'stadium', 74.1], ['home', 'eastRiver'])],
    [go(11, ['work', 'books']), go(16.5, ['home', 'eastRiver'])],
  ],
  ray: [
    [go(6.2, ['away', 'east']), go(18.6, ['home', 'eastRiver'])],
    [go(6.1, ['away', 'east']), go(18.4, ['home', 'eastRiver']), go(20.4, ['games', 'arcade', 40], ['home', 'eastRiver'])],
    [go(6.2, ['away', 'east']), go(18.6, ['watchSurf', 'low1374', 24], ['home', 'eastRiver'])],
    [go(6.3, ['away', 'east']), go(18.8, ['home', 'eastRiver'])],
    [go(6.2, ['away', 'east']), go(17, ['home', 'eastRiver']), as('mina', 1000, go(20.4, ['show', 'wilma', 40], ['home', 'eastRiver']))],
    [as('mina', 1000, go(6.3, ['browse', 'marketB', 12], ['stand', 'plaza1', 26], ['eat', 'bench3a', 22], ['game', 'stadium', 74.1], ['home', 'eastRiver']))],
    [go(6.8, ['cup', 'bridge1', 14], ['home', 'eastRiver']), go(18.2, ['watchSurf', 'bank1390', 22], ['home', 'eastRiver'])],
  ],
  pip: [
    [go(14.4, ['shop', 'books']), as('mina', 1000, go(18, ['home', 'eastRiver']))],
    [go(14.6, ['shop', 'books']), as('mina', 1000, go(18.2, ['home', 'eastRiver']))],
    [go(13.4, ['window', 'winBooks2', 8], ['shop', 'books']), as('mina', 1000, go(18, ['home', 'eastRiver']))],
    [go(14.5, ['shop', 'books']), as('mina', 1000, go(18.4, ['home', 'eastRiver']))],
    [go(13, ['watchRiver', 'bridge2', 6], ['shop', 'books']), as('mina', 1000, go(18, ['home', 'eastRiver']))],
    [as('mina', 1800, go(6.3, ['browse', 'marketE', 12], ['play', 'plaza3', 26], ['eatStand', 'plaza3', 22], ['game', 'stadium', 74.1], ['home', 'eastRiver']))],
    [as('mina', 1000, go(11, ['shop', 'books'])), as('mina', 1000, go(16.5, ['home', 'eastRiver']))],
  ],
  theo: [
    [as('pip', 1000, go(14.4, ['shop', 'books'])), as('mina', 2000, go(18, ['home', 'eastRiver']))],
    [as('pip', 1000, go(14.6, ['shop', 'books'])), as('mina', 2000, go(18.2, ['home', 'eastRiver']))],
    [as('pip', 1000, go(13.4, ['window', 'winBooks3', 8], ['shop', 'books'])), as('mina', 2000, go(18, ['home', 'eastRiver']))],
    [as('pip', 1000, go(14.5, ['shop', 'books'])), as('mina', 2000, go(18.4, ['home', 'eastRiver']))],
    [as('pip', 1000, go(13, ['watchRiver', 'bridge1', 6], ['shop', 'books'])), as('mina', 2000, go(18, ['home', 'eastRiver']))],
    [as('mina', 2800, go(6.3, ['browse', 'marketF', 12], ['play', 'plaza4', 26], ['eatStand', 'plaza4', 22], ['game', 'stadium', 74.1], ['home', 'eastRiver']))],
    [as('ray', 1000, go(6.8, ['watchRiver', 'bridge2', 14], ['home', 'eastRiver'])), as('ray', 1000, go(18.2, ['watchSurf', 'bank1416', 22], ['home', 'eastRiver']))],
  ],
  // Lena lives along the river to the west and walks Juniper on the river path morning and
  // night. Juniper goes to work with her at SBG. Wednesday is her day off and a long walk.
  lena: [
    [go(6.4, ['dog', 'bank250', 8], ['home', 'westRiver', 0, 'dog']), go(9.8, ['work', 'sbg', 0, 'dog']), go(17.4, ['home', 'westRiver', 0, 'dog']), go(20.4, ['dog', 'bridge2', 10], ['home', 'westRiver', 0, 'dog'])],
    [go(6.4, ['dog', 'bank250', 8], ['home', 'westRiver', 0, 'dog']), go(9.8, ['work', 'sbg', 0, 'dog']), go(17.2, ['home', 'westRiver', 0, 'dog']), go(20.8, ['dog', 'bank1020', 10], ['home', 'westRiver', 0, 'dog'])],
    [go(7, ['dog', 'eastRiver', 20], ['home', 'westRiver', 0, 'dog'])],
    [go(6.5, ['dog', 'bank250', 8], ['home', 'westRiver', 0, 'dog']), go(9.8, ['work', 'sbg', 0, 'dog']), go(17.6, ['home', 'westRiver', 0, 'dog']), go(20.6, ['dog', 'bridge2', 10], ['home', 'westRiver', 0, 'dog'])],
    [go(6.4, ['dog', 'bank250', 8], ['home', 'westRiver', 0, 'dog']), go(9.8, ['work', 'sbg', 0, 'dog']), go(17.4, ['home', 'westRiver', 0, 'dog']), go(21.2, ['dog', 'bank1020', 10], ['home', 'westRiver', 0, 'dog'])],
    [go(6.8, ['dog', 'bank250', 8], ['home', 'westRiver', 0, 'dog']), go(11.2, ['work', 'sbg', 0, 'dog']), go(17.2, ['home', 'westRiver', 0, 'dog']), go(20.4, ['dog', 'bridge2', 10], ['home', 'westRiver', 0, 'dog'])],
    [go(8, ['dog', 'bank250', 8], ['home', 'westRiver', 0, 'dog']), go(12.4, ['eat', 'bench0a', 16], ['home', 'westRiver', 0, 'dog']), go(20.6, ['dog', 'bridge2', 10], ['home', 'westRiver', 0, 'dog'])],
  ],
  // Three students from up the hill. Ivy studies at Basal and runs with the club, Dev lives at
  // the arcade, Nora watches the river birds and the surfers.
  ivy: [
    [go(12.6, ['coffee', 'basal', 14], ['class', 'campus'])],
    [go(9, ['coffee', 'basal', 12], ['read', 'bench1b', 18], ['class', 'campus'])],
    [go(12.6, ['shop', 'books', 12], ['class', 'campus'])],
    [go(15.4, ['stand', 'wilma']), as('shirley', 1800, go(17.6, ['jog', 'turnEast', 4], ['jog', 'wilmaFront3', 6], ['class', 'campus']))],
    [go(13, ['eat', 'bench1b', 14], ['class', 'campus']), go(20.3, ['show', 'wilma', 40], ['class', 'campus'])],
    [go(9.8, ['shop', 'runners', 10], ['coffee', 'basal', 14], ['browse', 'marketE', 21.8], ['game', 'stadium', 67.6], ['class', 'campus'])],
    [go(11.5, ['read', 'bench2a', 20], ['class', 'campus'])],
  ],
  dev: [
    [go(14, ['games', 'arcade', 40], ['class', 'campus'])],
    [go(16.5, ['games', 'arcade', 45], ['class', 'campus'])],
    [go(14.5, ['eatStand', 'winArcade2', 10], ['games', 'arcade', 30], ['class', 'campus'])],
    [go(15, ['shop', 'sbg', 10], ['games', 'arcade', 40], ['class', 'campus'])],
    [go(15, ['games', 'arcade', 60], ['class', 'campus'])],
    [go(10.3, ['games', 'arcade', 30], ['browse', 'marketC', 16], ['show', 'wilma', 40], ['class', 'campus'])],
    [go(13, ['games', 'arcade', 30], ['class', 'campus'])],
  ],
  nora: [
    [go(7, ['watchRiver', 'bridge2', 12], ['class', 'campus']), go(16.4, ['watchSurf', 'low1374', 18], ['class', 'campus'])],
    [go(17, ['watchSurf', 'bank1020', 24], ['class', 'campus'])],
    [go(7.2, ['watchRiver', 'bridge1', 12], ['class', 'campus']), go(16.8, ['watchSurf', 'bank1390', 20], ['class', 'campus'])],
    [go(16.4, ['watchSurf', 'low1346', 18], ['class', 'campus'])],
    [go(16.2, ['watchSurf', 'bank1150', 22], ['show', 'wilma', 40], ['class', 'campus'])],
    [go(6.3, ['watchSurf', 'low1346', 20], ['browse', 'marketC', 10], ['watchRiver', 'bridge1', 24.8], ['game', 'stadium', 59.6], ['class', 'campus'])],
    [go(8.2, ['watchRiver', 'bridge2', 10], ['watchSurf', 'bank1150', 20], ['class', 'campus'])],
  ],
  // Fern and Rob live together out the east end of the lower path. Tuesday to Friday she rides in
  // along it and over the bridge, takes the bike in at Basal with her for a coffee, and walks up
  // the avenue to teach with the helmet still on. Coming home she walks down, picks the bike up
  // at Basal and rides back. Monday she marks papers at home and rides out west in the afternoon.
  // Rob rides over the bridge and east along the street to the hospital: days on Monday and
  // Friday, nights on Tuesday and Wednesday, Saturday morning. Thursday he sleeps the nights off
  // and rides in to meet her at Basal, timed so they ride home one behind the other. Friday he
  // stops at the arcade after his shift. Saturday night they walk up to the game together, Rob a
  // step ahead, and Sunday is brunch at Basal by bike, while Salad Taylor and Julie are still in,
  // and the wave from the far bank in the afternoon.
  fern: [
    [go(15.4, ['bike', 'westLow']), go(18.2, ['bike', 'eastLow'])],
    [go(6.6, ['coffee', 'basal', 8, 'bike'], ['class', 'campus']), go(15.6, ['coffee', 'basal', 3], ['bike', 'eastLow'])],
    [go(7, ['coffee', 'basal', 10, 'bike'], ['class', 'campus']), go(13.6, ['shop', 'books', 10], ['coffee', 'basal', 3], ['bike', 'eastLow'])],
    [go(7.4, ['coffee', 'basal', 8, 'bike'], ['class', 'campus']), go(14.8, ['coffee', 'basal', 14], ['bike', 'eastLow'])],
    [go(7.2, ['coffee', 'basal', 8, 'bike'], ['class', 'campus']), go(13.4, ['coffee', 'basal', 3], ['bike', 'eastLow'])],
    [go(10, ['bike', 'west']), go(13, ['bike', 'eastLow']), go(19.561, ['game', 'stadium', 65.6], ['home', 'eastLow'])],
    [go(7.6, ['coffee', 'basal', 14, 'bike'], ['bike', 'eastLow']), go(15.2, ['watchSurf', 'low1374', 16], ['home', 'eastLow'])],
  ],
  rob: [
    [go(6.4, ['bike', 'east']), go(19, ['bike', 'eastLow'])],
    [go(15.6, ['coffee', 'basal', 10, 'bike'], ['bike', 'east']), go(30, ['bike', 'eastLow'])],
    [go(18.2, ['bike', 'east']), go(30, ['bike', 'eastLow'])],
    [go(15.4, ['coffee', 'basal', 17.33, 'bike'], ['bike', 'eastLow'])],
    [go(6.4, ['bike', 'east']), go(18.6, ['games', 'arcade', 30, 'bike'], ['bike', 'eastLow'])],
    [go(6.6, ['bike', 'east']), go(13, ['bike', 'eastLow']), as('fern', -1000, go(19.561, ['game', 'stadium', 65.6], ['home', 'eastLow']))],
    [as('fern', 800, go(7.6, ['coffee', 'basal', 14, 'bike'], ['bike', 'eastLow'])), as('fern', 1000, go(15.2, ['watchSurf', 'low1402', 16], ['home', 'eastLow']))],
  ],
  // Hazel grows vegetables and cut flowers out west of town and walks in along the lower path.
  // Tuesday and Friday she brings Basal its order and stays for a coffee, Thursday it's the
  // bookshop and a read in the park, Saturday she's in before sunrise to set up her stall at the
  // market, Sunday she watches the surfers. Monday and Wednesday she's on the farm.
  hazel: [
    [],
    [go(7.5, ['coffee', 'basal', 12], ['home', 'westLow'])],
    [],
    [go(7, ['shop', 'books', 8], ['read', 'bench3a', 14], ['home', 'westLow'])],
    [go(7.2, ['coffee', 'basal', 14], ['home', 'westLow'])],
    [go(5.25, ['vend', 'marketFarm']), go(21.75, ['home', 'westLow'])],
    [go(7, ['watchSurf', 'low640', 20], ['sit', 'bench3b', 16], ['home', 'westLow'])],
  ],
};
