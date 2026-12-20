# arcade proof area

A small standalone page that proved one art system before any room got rebuilt. Open `/eightbit/proof/` from a static server. The live game now draws the arcade, the house, the rooftop and the town from this system, since PRs 163, 164, 166 and 170.

It began as steps 1 to 3 of the recovery plan in the November 28 handoff. Pick the reference, write the rules, prove one area.

## the reference

Taylor is the ac1533b drawing, the last art merged to master before the shared renderer. Taylor picked it on November 28.

`people.js` reproduces that drawing block for block. The page and `tests/proof.test.mjs` draw master's `person()` next to the proof drawing for every direction and walk frame and compare them pixel by pixel. They match exactly.

The only deliberate change is that the rectangular shadow bar under the feet is gone, because Taylor rejected it.

Nothing else changed. Same bald head, beard with the mouth line, blue tie dye hoodie with the little bison, dark shorts, bare legs and red shoes. Same 46 pixel height with 17 pixel head, short legs and broad torso. No pants change, no taller body.

Rae is a second person built from the exact same blocks with different colors, curly hair and long pants. Any later cast member should start the same way.

## scene rules

1. One grid. The room is 384 by 256 native pixels and is only ever shown at whole number scales. 2x is game size. Every person, prop and decoration is drawn on that grid, so detail matches everywhere.
2. Flat color. Three tones per material, light, base and dark, listed in `tones` in `room.js`. No gradients, no transparency, no painted textures.
3. Projection. Floor y is screen y. Height lifts straight up one pixel per pixel. Real depth is drawn at half size. A table 26 pixels deep on screen is about as deep as it is wide in the world.
4. People stay one size. A person is 46 pixels tall everywhere in this room. Props are sized to that person, never the other way round. Body proportions are never changed to make a contact work.
5. Sizes against the person. Cabinet 58 tall and 34 wide, spaced 36 apart so two seated people fit side by side and a strip of wall shows between marquees. Stool seat 8. Chair seat 7. Poker table top 20. Bar counter 22. Pinball rail 18.
6. Objects own their data. Each prop in `objects` holds its collision, and each of its stations holds an approach spot, wait spot, seat or standing anchor, hand targets and seat collision. The drawing, the walking, the sim and the tests all read the same record.
7. Layers. Things are drawn by the y of their feet. A prop a person sits in splits into a surface layer drawn before the person and a front layer drawn after, so hips sit on the stool and knees go under the table without patches.
8. Hands. A pose draws in two parts. The body sorts by the feet. Hands resting on a surface sort with that surface, so the bar hides a customer's legs but not the hands on its top. No hand is ever drawn twice.
9. Angles. The pinball machines sit at an angle like the painted ones. Each face is texture mapped on whole pixels from art drawn in the machine's own coordinates, so bumpers stay round on the floor and every machine gets its own theme: a racer, a cosmic one and a Montana trout one. Static parts are drawn once and cached, only the lights and the ball redraw. The player uses a three quarter back view, the one pose that is not a straight facing.
10. Stairs. Each tread is a wedge at its own angle round the pole. Far treads draw behind the pole and near ones in front, so a climber passes behind and in front of it.
11. Occupancy. A station is reserved when someone heads for it. Anyone else goes to its wait spot and faces it until it frees up. Nobody is hidden to make room. Staff stations are only for staff. A freed station stays clear for a moment so the next person never walks through the last one. Anyone standing still counts as an obstacle when someone else plans a route, and walkers re-plan twice a second.
12. Variety. Every cabinet in `props.js` has its own top, side art, control layout, coin door lights and animated screen, so the row reads as seven different machines.
13. Text. Signs use a 3 by 5 pixel font on the same grid. I is one pixel wide and M, W and & are wider, so full names fit and read.
14. Models. Anything new that gets drawn gets a model in the same change, every pose, every frame and every way it can face on a model sheet: animals, birds and things in town on `town-models.html`, people on `townsfolk.html` and `cast.html`. The sheet is saved to `docs/screenshots`, listed in the models table below and shown in the PR. `tests/models.test.mjs` fails if a drawing exported from the town's art files isn't on a sheet, or if one that can face either way only has models facing one way.
15. Weeks. Every person in town has a week mapped out day by day, Monday to Sunday, and no one does the same thing every day. The townspeople's weeks are in `week-plan.js`, the river folk's in `river-life.js` and the arcade regulars' in `arcade-room.js`. Anyone new gets a week in the same change. `tests/weeks.test.mjs` fails if someone has no week or the same day all week.
16. Clothes. Everyone has two or three outfits in `wardrobe.js` and the week says which one they wear each day. Running clothes and a dog walking jacket are one of those outfits, and an apron at work goes over whatever they wore in. Nobody changes for the evening. Saturday is game day, and everybody has one more outfit for it, `game` in their wardrobe, worn all that day whatever they're doing: Griz maroon and silver for most, and Bobcat blue and gold for the three who went to Montana State. Tops come as a hoodie, a tee, a flannel, stripes, a quilted vest over the shirt, an open jacket over it, a button up with a collar or a jersey with shoulder bands and a number, drawn over the torso so they read the same in every pose. Taylor is the one in the light blue hoodie, so hardly anyone else wears blue and nobody wears his blue. `tests/wardrobe.test.mjs` checks everyone is seen in two or three outfits a week, the variety of tops, styles and legs, and the blue, and `tests/game-day.test.mjs` checks the game day clothes.

## what the proof shows

Taylor and Rae walk in and both want the relay stool, so Rae waits beside it until Taylor gets up. Taylor then sits at the poker table, plays pinball, climbs the spiral stairs to the roof, comes back down and leaves. Rae plays pinball, the relay cabinet, has a drink at the bar and plays moonbean before leaving. Sam works inside the lower part of the L shaped bar the whole time, below the long counter and left of the short side, moving between the taps and the register. Then the loop restarts.

The page has play, step, speed and scale controls, an anchors overlay, the painted arcade for comparison, the reference check and a model sheet with every pose for all three people.

## people sharing the room

People never walk through each other. Someone standing, waiting or playing is an obstacle when anyone else plans a route, but only their footprint, so others can pass just in front of or behind them. Two walkers who meet sort it out: one stops for a moment and the other goes round. If they are stuck face to face, the one with less right of way steps aside. A player always has the right of way. Nobody gets up onto a spot someone is standing on, and a regular who cannot reach a station for a few seconds skips it and does the next thing.

## in the game

The real arcade uses this room through `../arcade-room.js`. Points in `../scenes.js` come from the station records at two world pixels per native pixel. Clicking a cabinet walks Taylor to its stool. Taylor sits down, then the project opens. Closing it gets Taylor up again. The bar and the stairs work the same way. If a regular has the seat they wrap up and Taylor waits beside it.

## the house

`house.js` is the house on the same grid. It keeps the painted house's layout: the A frame with the big window and the L on the mountain, the green bookshelf, the stone fireplace, the desk with five monitors, the green armchair under the floor lamp, the grey sofa on the rug, the plants and Scout's bed. Furniture is sized against Taylor instead of the painting, so it is a little smaller than in the painting.

The desk has a chair Taylor sits in from behind with hands on the keyboard. The bookshelf has a reaching pose with the hand sliding along the spines. The dog bed has a kneeling pose with the hand on Scout's head. `dog.js` draws Scout asleep, awake, walking side on, toward and away from the camera, and watching a tree. The town chase uses the same drawings, so Scout looks the same at home and outside. Scout keeps the town's day, so Scout is on the bed exactly when the town says Scout is home, and walks to and from the front door in between.

Leah is home whenever her week has her in through the cabin door. `leah-home.js` walks her in the front door, then gives her a while in each of her places: standing at the fire with a coffee, reading in the green armchair, and on the sofa seen from behind. She starts somewhere different depending on when she got home, and walks out the door in time to be wherever the week has her next. Her places are clear of the desk, the bookshelf and Scout's bed, so Taylor can still use all three. She's upstairs asleep from midnight to half past five. `tests/leah-home.test.mjs` checks she's only in when the week has her home, that she only comes and goes at the door or at bedtime, never jumps, uses all three places, and stays out of Taylor's way.

## Scout at home

While Scout is home she does one of three things each visit: naps on her bed, hops up and naps on the big green chair, or plays with her yellow and red ball first. Playing is a play bow, a nudge that sends the ball rolling, a chase, and again, then she carries it back by her bed and lies down. Heading for her bed calls her over, so she's there with her head up when Taylor kneels. `house-room.js` runs her, on the same day as the town chase. When Leah is home the green chair is hers, so Scout naps on her bed instead, and the ball only rolls where it can't reach Leah by the fire.

## the rooftop

`roof.js` is the arcade's roof deck with its brick parapet, rail, planters, bench, pizza table and the spiral stair hatch, and behind the parapet the town as it looks from up there. The view isn't a drawing of its own. It's painted from `town.js`, the same drawings the street uses, so it's the same town: the far range, Mount Sentinel with the M and its trail, the forest, the Wilma with its blade sign, Main Hall, the stadium beside it, and the top of University Avenue with its first houses showing over the shop roofs. A pixel on the roof is two of the street's, so `paintTownLayer` in `town.js` paints the far side of town onto a stand-in canvas that keeps every other pixel each way, in two layers: the ranges and the forest, then the campus and everything round it, which stands a little higher against the mountain than it does from the street since the roof looks down on it. What's too fine to read at half size is drawn again by hand in its place: the trail, the clock on the tower, the letters on the blade sign, the avenue's houses and lamps, and the stadium's signs, which have room for GRIZ. The view runs on down behind the deck, so the woods by the Wilma and the building next door show past the roof's side walls. It's worked out the first time the roof is painted and kept as runs of flat color. The sky is left clear in the backdrop and the town clock paints it, so the roof goes through sunset, night and dawn with the town. Taylor leans on the wall with both hands on the coping for the view, and steps down into the hatch to leave. Coming up from the arcade, Taylor rises out of the hatch onto the deck. A camera on a tripod marks the photo spot on the deck, and the same camera marks the one by the arcade door. The postcard draws this same roof without the camera, since it's the picture the camera takes.

## the town

`town.js` is main street on the grid, one native pixel to one world pixel, the same pixel the people, Scout and the wildlife already use outside. It traces the approved town painting piece for piece and keeps every place where it was: the far range, Mount Sentinel with the M and its switchback trail, the L across the valley, the forest band, the Wilma with its blade sign and marquee, University Avenue up to Main Hall with its houses, lamps and trees, Runner's Edge, Basal, Shakespeare Books and SBG Missoula, the arcade with its roof deck, the A frame on the hill with the gravel path, the sidewalk, the river walk with its benches, bins and lamps, the river, the wooden footbridge over it, and the park with the carousel, the plaza and its trees.

Everything is flat color on whole pixels, three tones per material picked from the painting. Shop signs use a 5 by 7 letter on the same grid, and the big signs use it at double size. The town is drawn once and kept, so only the sky, the people and the animals redraw, and the Wilma's marquee when the day changes.

### the Wilma's marquee

The marquee over the Wilma's doors has a band up every day instead of the name. `wilma-bands.js` lists the bands that played the Wilma over the last five years, newest first, from the shows people logged on setlist.fm and a few Logjam Presents announced there. It's one headliner a show and each band once, spelled with the letters the sign font has. Each day in town the next band goes up, down the whole list and round again, and it changes at midnight. A name goes on one line when it fits and on two when it doesn't, split between words where the longer line comes out shortest. Nothing in the backdrop stands in front of the marquee, so the town just repaints it on the kept backdrop when the band changes. `tests/wilma.test.mjs` checks every name fits in letters the font has, a new band goes up each day and only at midnight, and repainting never draws outside the marquee.

### university avenue

The street up to Main Hall is University Avenue, drawn in one perspective with its vanishing point just above Main Hall's door. `avenue` in `town.js` holds it, and `avenueScale(y)` is how big anything is at that y, full size at the bottom of the avenue. The lots are all the same real length, so they get closer together toward the top, the way they would.

The middle is paved with no center line, since it's the walk up to campus and not a road. The two sides are mirror images. A lamp stands on each curb at every lot line, in pairs, and a street tree stands in each sidewalk between them, never in the road. Five houses line each side, one to a lot, set back the same distance behind the sidewalk with a front walk out to it and a low hedge along the sidewalk, open at each walk. They face the street like every building in town, each a little smaller and higher than the one before, so the avenue climbs to Main Hall. Big trees stand in the back yards past the houses. At the bottom the avenue is framed by Runner's Edge on the right and a brick building as tall as it on the left, which runs in under the Wilma's blade sign so the sign hangs in front of it, with a shop on the corner. Each corner building runs back along the sidewalk to the first house as a lower wing, two floors with a flat roof, its side facing the avenue and its roof seen from above like the rest of the avenue. So there's no lawn between the corners and the houses, the sidewalk runs right up to the walls, and the two sides match.

### what stands where

Everything in town that stands up is a record with the box it covers and the y of its foot: every tree in `townTrees`, every building in `townBuildings` and every lamp, bench, bin and planter in `townThings`. The flat ground is drawn first, far to near. Then everything that stands up is drawn back to front by its foot, so a tree behind a building is covered by it and a tree in front of one covers it.

Buildings record their windows, doors, signs, awnings, lamps, planters and furniture as they draw, with the building that owns them.

Anything someone can stand behind is a prop. Props are sorted every frame with the people, Scout, the squirrel and the elk instead of being painted once. That's the trees on the river walk, in the park, along the avenue and on the hill, and every lamp, bench, bin and planter. A tree fades while someone is behind it, so nobody is lost from view. The shops, the arcade and the cabin are drawn again over anything standing behind them, so an elk or a pine behind the arcade is covered by it.

The squirrel on a trunk sorts just in front of its tree. The elk sort by their own feet and graze in a clearing with no pine in front of them. Two hill pines stand a little further up the slope than painted to make that clearing.

### the river

`river-shape.js` is the Clark Fork's shape: a smooth curve that comes in a little high on the west, bends down past the fisherman, eases back toward the middle, runs level under the bridge, and bends once more at the east end. The banks, the stones at the water's edge, the lower path, the edge of the park, the walkable lower path, the joggers' line, the raft, the tubers and the bear all read it.

`park-shape.js` is the park path's shape, done the same way: one smooth curve with a width, down from the lower path, round the tree and into the open side of the carousel's plaza. The gravel, the ground the player can walk on and the line the neighbors walk all read it. The plaza's bench sits against its back wall, and the path's bench is on the near verge facing the path and the river, so it's drawn from behind.

The bridge runs from the front edge of the river path to the back edge of the lower path, so both paths pass its ends. It's a wooden footbridge. The deck is planks laid end to end from one bank to the other, with a sill where each end meets its path, so both ends are built the same. A handrail runs down each side at hand height, lifted straight up like everything with height, on a post every few steps and a stouter post at each corner. A stone footing sits under each corner of the span where the deck leaves the bank, and the water just east of the deck is in its shade, since the deck stands clear of the river. The stone walk down from the sidewalk is as wide as the deck and in line with it. Every post sorts with the people, so someone on the river path passes behind the two at the top.

`../town-layout.js` is where Taylor's feet can go. The footing on the bridge stops half a person short of each rail, the plaza's footing is traced from the same shape its paving is painted from, and the foot of every lamp, bench, bin, planter and post is solid. The one patch of grass anyone walks on is the market lawn, the corner between the plaza and the park path, up to the front of the three stalls. `tests/footing.test.mjs` checks all of it a pixel at a time.

`clock.js` is the town's week. A day is the six minute light cycle, mapped so sunset is 8 pm, dawn is 6 and daytime runs 7 to 7. A first visit starts Monday at sunset and the week is 42 minutes long. The game saves where the week had got to, so the next visit picks up from there, and `day-line.js` puts the day and the part of the day in the place label.

### Brennan's Wave

The wave is east of the bridge now. Glassy lines of current run into it from upstream, the green face eases up out of the river, lighter the higher it climbs, and a pile of white water tumbles back over the lip with a line of shade where the two meet. Churned water slides out behind the pile and breaks into streaks of foam that thin out downstream to the west. `drawWave` in `river-life.js` draws it a pixel at a time as a shape with height, far side first, so the far end stands up out of the calm water and it reads as a hump. The foam rolls and the streaks drift, and nothing in it is a straight edge. It's the biggest thing on the river: it runs most of the way across the channel, the pile stands a third as tall as a surfer, and the face is longer than a board. It's longest across the middle and tapers at both ends, with a strip of calm water between it and each bank. Whoever rides it is drawn up on the face, not down at the waterline.

A rider stands side on to the board, looking upstream: feet wide apart, knees bent out over them and the hips low, leaning forward into the wave, the front arm out ahead and a little down and the back arm up and out behind. Four frames shift their balance: level, sinking into the knees as the arms tip, level, and up a touch the other way. It's the `surf` pose in `people.js`, so anyone can be drawn in it.

On a session a few surfers take turns. Kai rides every day, Mia and Leo some. One rides on the face facing upstream, the others wait in a line on the far bank just downstream of it with their boards, and when a ride ends the rider paddles in to the back of the line and the next one paddles out. Jess plays in her kayak some mornings and one Sunday afternoon. Nobody's on it late at night. `waveSessions` in `river-life.js` lists every session of the week.

Tubers float over the lip when nobody is riding, and go round the far end when someone is. The raft passes in front of anyone on the wave, through the low wash at its near end.

### the fly fishers

Gus is retired and fishes nearly every day, most of the day, at his spot west of the bridge with a blue cooler beside him. He walks in along the lower path in the morning and back out in the evening, a little later or earlier depending on the day. Every half minute or so he gets a strike: the rod bends and the line goes taut, he lifts the trout out, then kneels to lay it in the cooler. Dale comes Tuesday, Thursday and Saturday afternoons and Sunday morning, fishes at the bend, and lets his go.

### tubers

Now and then a group of one to five floats down the river in inner tubes, and some trips nobody comes. Each tuber sits down in the hole of the tube with their arms out along the rim and their feet over the front, built from the same blocks as everyone else. `tuberLooks` in `townsfolk.js` holds the eight of them, in swim tops and tees, some with hats or shades, and `tubeColors` the six tubes.

They float a tube and their arms apart from each other, clear of the raft's lane by the near bank. Beside the raft they draw into single file as far over as they go round the wave, so the heads of the raft's crew never cover a tube. The raft keeps to the near side with a few pixels of open water between it and the bank the whole way down, bends included, and its crew sit inside it, so nothing of them shows below its near side. The trips are timed so they never pass the fisherman's stretch while the bear is in the water. Everything on the river is drawn back to front by how far out it is.

### the raft

Bo and Cy's raft is an inflatable twice as long as an inner tube: the far tube, the floor with a thwart across it, the fat near tube with its grab line, and both ends turned up out of the water. Bo sits up front and Cy behind, side on and facing downstream, in it from the waist up. Each has a paddle with a yellow blade, and they pull turn about through a stroke of four frames: the catch out ahead, the pull, the finish back by the hip, and the blade lifted flat and swung forward again. `people.js` has where the grip and the blade are in each frame and `drawRaft` in `river-life.js` draws the paddles from that, over the near tube and down to the water in front of it. Both paddles are on the near side so both can be seen. The raft and its crew stand 29 pixels above its line on the water, which is why the tubers and Taylor's tube go that much further over beside it.

`tests/river-life.test.mjs` checks over a whole week: the group sizes, that tubers never touch each other, the raft or the bear, that anyone on the wave is always nearer than a tuber passing it, that tubers both go over and round the wave, that the raft passes in front of riders and stays on the water clear of the near bank with its crew inside it, the turns and the line on the bank, Jess and nobody at night, and that Gus fishes every day and lands fish while Dale sometimes fishes too. It also checks the raft's length against a tube, that both of the crew and both paddles show and the paddles move in every frame, and, over eight weeks since the two only meet some weeks, that a tuber passing the raft stays clear of the crew's heads and off the far bank.

### the float

Taylor can float the river. A rack of tubes with a TUBES sign stands on the grass at the east end of the lower path, drawn by `float-art.js`, and `river-float.js` runs the float: the top tube comes off the rack, goes on the water straight across from it and drifts west with the current, past Brennan's Wave, under the bridge and along the river walk to the take-out by the carousel, a little over half a minute left alone. Up and down steer across the river, left paddles on, right trails a hand, and a tap on the water steers there. The interact button, or a tap on the tube or the near bank, hops out onto the lower path straight across from the tube, anywhere but under the bridge. The pet keeps pace along the path. The float keeps clear of everyone else on the river the way the other tubers do: round the far side of the wave while someone is riding it or paddling out and over the lip when it's free, wide of Dale's line while he fishes, on the far side of the raft, and a tube apart from the other tubes, waiting a turn or paddling on where there's only room for one. Taylor is drawn with everything else afloat, so the raft, the tubers and the bridge sort with the tube the same as with each other. With reduced motion the river holds still and the float still runs. `tests/river-float.test.mjs` checks the rack's spot, the controls, hopping out, a full trip in the game, and that floats started all through the week never touch a tube, a surfer, the raft or a fishing line.

Everyone in a tube floats in a swimsuit. Each of the eight tubers has a cut of their own in `townsfolk.js` (`swim`: trunks, a one piece, a two piece, or a sun shirt over trunks) and Taylor floats in blue trunks (`floatLook` in `river-float.js`), back in the hoodie on dry land. `people.js` draws the suit in the tube pose for any look with `swim` set, in the look's `suit` color or else its shirt color.

The float runs at any hour and all year. In winter everyone in a tube wears a beanie, Taylor in Griz maroon with a silver cuff and each of the other tubers in a color of their own, and any sun hat stays home. The beanie is drawn by `people.js` for any look with `beanie` set, `winterLook` in `river-life.js` gives a tuber theirs, and the town view calls it winter when `seasons.js` says the season is, so `?season=winter` on the address shows them any day. The same test checks the beanies: on in winter, off otherwise, on top of the head and a different color for everyone.

### Hot Coco

Hot Coco is an orange tabby with a white chest and socks who goes round the whole town once a day. She washes on the arcade step, sits outside the shops, stalks a magpie on the sidewalk, sits at the end of the bridge, goes down to the park after a robin, naps by the carousel or out on the park lawn, stalks another magpie in the grass between the pines, sits up on the Wilma bench watching the street, and comes back. Each day of the week has its own round in `rounds` in `birds.js`, so her chases come at different times of day. She's up from six in the morning to half past nine at night and sleeps on the arcade step, which is where every round starts and ends, so she never jumps from one place to another.

Every chase goes the same way. The bird flies down and feeds while she's coming along. She creeps up low for three seconds, and half a second before she springs the bird takes off. She lands where it was, sits up and watches it on a roof, the lamp by the arcade or a treetop, and after a while it flies off over town. She never catches one. Her walks keep to the bottom edge of the sidewalk, the east side of the bridge and the grass edge of the lower path, clear of the spots where people stop and stand, and wherever she stops no tree in front of her covers her.

### the birds

Everything here lives around Missoula and the Clark Fork.

* Ospreys: a pair nest on a pole on the near bank west of the bridge, like the nests on poles along the river in town. One sits the nest. The other flies out east, hovers past the bridge, dives, comes up with a fish and brings it home.
* Great blue heron: stands at the water's edge by the rocks, still as a post, striking now and then. When the bear comes down to the river it flies off over town and comes back once the bear has gone.
* Mallards: a drake and a hen paddle along the near edge west of the bridge, the hen a couple of seconds behind, easing in toward the bank as tubers float by.
* Black billed magpies: two go round the rooftops, one along the Wilma, Main Hall, Runner's Edge and Basal, one along the shops and the arcade, sitting a while on each.
* Black capped chickadees: two work along the trees on the river walk.
* American robins: two feed on the grass strip and fly up into a tree now and then, and straight away whenever Coco comes close.
* Northern rough winged swallows: come down out of the sky in the evening to skim the water and climb away at dark.
* Canada geese: a skein crosses high over town a couple of times a day, heading west.
* Bald eagle: once a day turns slow circles high over the river and drifts off.

The birds keep daylight hours, six in the morning to nine at night. Their own clock in `birdTime` only runs in those hours, and their rounds are whole fractions of the day, so at nightfall each one is sitting still where it was at dawn and roosts there until morning. Everything is worked out from the time alone, so the same moment always looks the same. On the ground and in the river birds sort with people by their feet, perched birds sort just after what they sit on, and anything in the air is drawn over the town.

`tests/birds.test.mjs` checks over a whole week: Coco and every bird on whole pixels in flat colors, every round fitting the day, Coco never jumping, never in the river, a building, a trunk or a prop, never in someone standing at a stopping spot and never under a tree in front of her when she stops, every chased bird off the ground before she springs and never touched, chased birds arriving and leaving through the sky and never two in one spot, no bird ever popping from place to place, the birds sitting still all night, perches on real crowns, roofs, the lamp and the nest, robins up before Coco gets close, the ospreys diving over open water clear of the bridge and the wave and always bringing the fish home, the heron away for the bear, the ducks easing aside for tubers, and the swallows only in the evening.

### the town's week

Thirty one people live in town and every one of them has a set week, a little different every day. `cast.js` has who they are, `week-plan.js` their week, and `week.js` the places, the list of activities and the engine that works out where each of them is at any moment from the time alone. `town-life.md` tells each of their stories, who they see every day, and lists every activity with what it looks like and what they wear for it.

A day is a few outings. An outing sets off at an hour and is a chain of stops: walk to a place, stay a while, walk to the next. The clock's daytime goes by fast, about 7.5 real seconds an hour, and the evening slowly, 36 seconds an hour, so most of the walking and visiting is in the evening. Doors take people inside: the Wilma, Basal, the shops, the arcade, the cabin and the university. The ends of the paths take them out of town.

People keep to the walkways: the sidewalk, the river path, the lower path, the bridge, University Avenue, the cabin trail and the park path, each a line through the middle of the walkway. Each walkway has two lanes, one each way, and everyone has their own place within a lane. On the river path and the lower path both lanes are toward the front, clear of the benches and the surfers waiting their turn. Bikes keep to the front edge. Two people walking the same way close together step a little aside to pass or walk alongside. Places hang off the walkways: the shop windows, out front of Basal and the Wilma, the benches, the grass bank above the river, the bridge rail, the far bank by the wave, the plaza and the cabin door.

Walt is on his bench all day and all evening, since he's waiting on the pizza, and his days differ: a coffee most mornings, a book some afternoons and the lunch Salad Taylor brings him three days a week. Late at night he walks home to the Wilma for a few hours and back before dawn, and while the bench is empty the pizza can be left there with his note. Leah's walks with Scout follow Scout's own cycles, so on those evenings Scout is out with Leah on the leash instead of after the squirrel. Sam is behind the arcade bar while he's on and Lou the rest of the time. Rae, Jo and Ash come to the arcade on their own hours each day with days off, walk out the door when their hours are up and come back in through it. Bo and Cy run the raft on their own hours each day with Wednesday off. The tubers put in on their days, more at the weekend, none on Tuesday and never in the middle of the night.

`tests/week.test.mjs` checks over the whole week, and several weeks for Leah: thirty one people each with a job and a look, Steve, Shirley and Leah as asked for, every week with at least three different days and no two days of the town alike, every walk over before the next thing starts, nobody standing where someone else is and nobody on top of anyone for more than a moment, everyone on the walkways and only vanishing at a door or the edge of town, no jumps, visitors in every shop, Basal and the Wilma, takeout eaten in at least five places, surf watchers on both banks while someone's riding, Steve and Shirley out every day, the run club at Shirley's pace, Scout with Leah on her walks and nowhere else, the bartenders' shifts, and the clothes for each activity.

### the saturday market

Saturday morning three stalls go up on the lawn by the carousel and stay until dark: Julie with the bread from Basal, Wren with her prints and Hazel with vegetables and cut flowers from her farm. Nobody is added for the day. The three of them and everyone who comes to look round have the market in their own week in `week-plan.js`, as the `vend` and `browse` activities, and `market.js` only works out the stalls from that: a stall stands while whoever runs it is behind it, bare with its crates while they set up from about seven, laid out from eight in the morning until the sunset ends at half past nine, bare again while they pack up, and gone once they walk off at a quarter to ten. The bread stall has its own hour in `market.js` and goes first: it's bare from a quarter to eight in the evening while Julie packs, and gone at eight when she and Salad Taylor leave. The stalls and the board are drawn by `proof/market-art.js` and sorted with everyone else, so whoever runs a stall stands behind its table and shoppers stand in front.

`tests/market.test.mjs` checks over the whole week that the stalls are only up on Saturday and only with someone behind them, that the prints and the farm stall are laid out through the whole day and the whole sunset and shut as the blue hour starts, that the bread is laid out with them until a quarter to eight and gone just after eight, that Salad Taylor is in front of it while Julie packs and the two of them leave together, that nobody stands in front of the bread once it has gone, that everyone who comes is there while a stall is up and still gets to work, the show or wherever they go next, that there's somebody looking round for most of the day, with no quiet spell longer than sixteen seconds and people there morning, afternoon, evening and at sunset, and that nobody at the market stands where a stall is drawn.

### the paragliders

Missoula's free flyers use both hills. Mount Sentinel, behind the M, is the old hang gliding site, and in season hang gliders can drive up. Mount Jumbo, the L hill, has a launch you can only hike to, so it's mainly paragliders up there. So the gliders around the L are paragliders.

`paragliders.js` has them. Wednesday and Saturday evenings, just before sunset, three pilots launch one after another from the slope above the L. Each lays out the wing and pulls it up overhead, takes off, and works the ridge in front of the L back and forth in their own height band, so nobody flies through anybody. Then they glide out west across the valley over town in the last light, slowly losing height but always above the rooftops, and off the edge. Each wing is a curved row of cells in two colors with a dark leading edge, the lines run down to the pilot in the harness, and banking drops one wing tip. They're drawn over everything, under the evening light.

`tests/paragliders.test.mjs` checks the two evenings and the hours, that every pilot launches standing above the L and leaves off the west edge, that wings never come within a wing of each other, that they stay over the rooftops and the cabin roof and never jump, and that they're on the pixel grid in flat colors.

Sources for where people fly: [Sport Flying in the Big Sky, Distinctly Montana](https://www.distinctlymontana.com/sport-flying-big-sky), [Hang Gliders Offer Chance to Fly Off Mt. Sentinel](https://kyssfm.com/hang-gliders-offer-chance-to-fly-off-mt-sentinel/), [Paragliders fly over Missoula, KPAX](https://www.kpax.com/news/missoula-county/2019/06/09/paragliders-fly-over-missoula/).

### the seasons

The town is painted once, the way it looks in spring. The other three seasons dress it. `seasons.js` in the game folder knows the calendar: the month and day it is in Missoula, so the town turns on the same day for everyone, and `?season=` on the address to look at one. `seasons-art.js` knows what each looks like.

| Season | From | What changes |
| --- | --- | --- |
| spring | March 15 | Nothing. This is the town as painted |
| summer | June 21 | Wildfire haze over the far ranges and in the sky, with fewer stars at night. No snow left on the peaks. Mount Sentinel and Mount Jumbo cure to gold and the leaves go a deeper green |
| fall | September 15 | Every leaf tree turns gold, amber or red, with one in seven still turning, and drops leaves round its foot. Some of the conifers on the far slopes are larch and go gold. The hills and the meadow are tan |
| winter | November 15 | Snow on the ground, the hills and the lawns. The walks, the avenue and the bridge are shoveled. Leaf trees are bare, pines carry snow on every bough, and snow lies along the top of every roof, awning, lamp, bench and bin. Ice along the river's edge, and a pale sky |

A season does three things, all through `dressTown` in `town.js`, which knows nothing about seasons:

1. `paint` swaps colors as the ground is painted. Each material that changes has three tones for the season, in `seasonTones`, swapped color for color, so the art itself isn't drawn twice. No tone it swaps is shared with another material, and `tests/seasons.test.mjs` checks that.
2. `tree` draws each tree the season's way: `seasonTree`, with `bareTree` for a leaf tree in winter. A bare tree's limbs stay inside the crown it has in leaf, so it sorts and fades the same.
3. `stand`, in winter only, finds the outline of each building and thing as it draws and lays snow along the top of it, deeper on a flat roof than a point and as thick down a slope as on the flat. The snow never goes outside the thing's own outline.

The weather can dress the town the same way: `dressTown` takes any record with `paint`, `tree` and `stand`. The night doesn't dress the town. It works on the town as it's already painted, see below. Anything that draws a standing thing itself, the way the town view draws the front of the carousel every frame, draws it through `dressed`. The sky leans toward a season's color through `airLight` in `seasons.js`, which takes any tint, so the weather can use it too.

Not done yet: the rooftop and the house's windows still look out on spring.

### the weather

`weather.js` in the game folder is the forecast. It works the week's weather out from the town's clock alone, so the same moment of the same week always has the same sky and no two weeks run alike. Each week of a season gets each of that season's kinds once or twice, a spell to a day, and a spell comes in and clears over a few seconds. `?weather=` on the address holds one kind to look at.

| Weather | When | What it looks like |
| --- | --- | --- |
| rain | spring to fall. In summer it's an afternoon thunderstorm | The sky goes gray under layers of cloud and the sun dims to a pale disc. The town darkens a little. Slanted streaks come down out of the east, with small splashes on the ground |
| snow | winter | A paler gray sky and cloud. Flakes come down slowly and sway, single ones far off and bigger ones near, each with a gray pixel under it so it shows against the snow on the ground |
| wind | all year, in the afternoon | Out of the Hellgate canyon, east to west, in gusts: long pale streaks across the town, and whatever is loose going with them. Blossom in spring, cottonwood fluff in summer, leaves in fall and snow off the roofs in winter |
| fog | fall and winter, before dawn until mid morning | An inversion: the fog lies in the valley level as a lake, in flat bands like the sky's, thickest over the trees and the roofs and never more than half, so the town still shows through it. The peaks, the M, the L and the cabin stand above it under a clear sky |

`weather-art.js` draws all of it, and `weather-view.js` puts it into the town: the cloud goes on after the sky and before the mountains, and what falls and blows and the fog go over everything once everyone's drawn, under the night's lighting. Nothing in the painted town is redrawn for the weather. Everything that falls is worked out from the time alone, so a moment always looks the same, and with reduced motion it holds still.

What people put up or on is drawn over them where every pose keeps the head: `umbrella`, `hood` and `woolHat`. On Pip and Theo a hood or a wool hat is fitted to the child's head the way the head itself is, through `sizedFor` in `people.js`, and Pip's pigtails go inside her hood. An umbrella is held up in the hand that would carry a coffee, in its owner's color. Who has what, and what the weather does to everyone's day, is in `weather-habits.js` and in words in `town-life.md`. The paragliders don't fly in anything but a fair sky.

`tests/weather.test.mjs` checks the forecast gives every season its kinds each week and the same week twice, that the weather only ever drops a stop outside and never the last stop of an outing, that people who walk together still do, that everyone has a habit written down, and that all the drawing is on whole pixels in flat colors. It also checks who is on the river under each kind, that the Saturday market stays up and only the rain thins out who comes to look, and the roof's and the cabin's hooks.

The river has its own part in it. `rainRings` puts the rings the rain leaves on the water, under everyone on it. The river folk each have kinds of weather they won't go out in, in `riverHabits` in `weather-habits.js`: `river-life.js` asks once for a whole session at the wave, a whole day's fishing or a whole trip down the river, so nobody packs up half way.

The rooms that show the outdoors get the same weather through three hooks on a room, `sky`, `over` and `wear`, which `room-life.js` calls with the town's weather for the moment. Up on the roof the cloud comes over the sky behind the mountains, what falls and blows goes over the deck and everyone on it, Taylor's hood or wool hat goes on, and fog is `mist`: flat bands over the valley floor with the peaks standing out of it. The cabin is painted with its windows and the woods round the A-frame left clear (`paintHouse(ctx, { outside: false })`), and `houseOutside` goes on behind it every frame with the weather over it, so the rain falls past the glass and not into the room.

The arcade's two small windows get it too: `paintRoom(ctx, { outside: false })` leaves both panes clear, `roomOutside` paints the pines behind them, and the weather is drawn clipped to `roomWindows`.

Not done yet: nothing in the painted town gets wet or bends in the wind.

### the night

The clock in `daylight.js` already took the town through sunset, blue hour, night and dawn by laying a dark blue over it. `night.js` in the game folder says which lights are on at any moment, and `night-art.js` draws them. Nobody's week changes for it: the lights follow the people.

| Light | When it's on |
| --- | --- |
| A shop's ground floor, the Wilma's lobby and the arcade with its sign | While anyone is inside for work or a visit: `floorLit` |
| The cabin | While Leah is home and up. She goes to bed at midnight and gets up at half past five, as her story says |
| The three windows over Basal | While Salad Taylor or Julie is home and up. Once Basal shuts at half past nine, whoever is still in the building has gone upstairs |
| Wren's, Raven's, Shirley's and Walt's windows in the Wilma | While each is home and up: `bedtimes` has everyone's hours. Walt's is dark all evening, since he's out on his bench, and lit for a while when he gets in late at night |
| Every other window: the Wilma's other apartments, the rooms over the shops, the houses up the avenue and Main Hall | Hours of its own from `neighborLit`, the same every week and a quarter of an hour either way from night to night. About one in five is out for the evening, one in twelve stays up half the night, and three in ten are up before dawn |
| The Wilma's marquee and blade sign | From doors at eight until midnight |
| The carousel | From 9 in the morning until half past 10 at night: `carouselHours`. Shut, its bulbs and the cupola's lamp are off, the horses stand parked, and its card offers no ride |
| The lamps, the arcade's two wall lamps and Main Hall's clock | All night |

Someone who comes home after their bedtime keeps a light on for about half an hour before turning in.

How it's drawn:

1. Nothing is painted twice. Each building is drawn once more off screen and every window opening is read off it: the pixels inside the window that aren't its rim or a flower box. A dark window is those pixels in three tones of night glass. A lit one is the window as painted, with any cool pane swapped for warm glass, left out of the dark. So it holds in every season, snow on the sills included.
2. The dark is one flat blue, the same one as before, with every glow cut out of it as flat shapes on whole pixels: `townGlows`. A lamp is its lantern, two rings round it and three on the ground at its foot. Lit fronts on the street throw one pool of light over the sidewalk between them, and the open carousel lights the plaza.
3. Everyone who moves is drawn on a sheet of their own after dark, `nightStage`, and the dark goes over that sheet without the windows cut out of it. So someone walking past a lit window is a dark figure against it, and someone under a lamp is lit by it. The buildings people walk behind rub them out of that sheet in their turn, through `nightFront`. By day the sheet is the town itself and everything draws exactly as it did.
4. `nightStars` adds a full sky to the stars the dusk already had: faint ones in three tones, ten that twinkle, the Big Dipper over the north end of town and a shooting star about every half minute. They keep clear of the moon and the clouds, thin out in summer's haze with the rest, and hold still for reduced motion.
5. `lampsOnWater` puts each river walk lamp in the water below it.
6. The weather goes with it. The clouds are drawn over the stars. Rain, snow, wind and fog are drawn on the people's sheet after everyone on it, so the dark goes over them too and the lamps and windows glow through. The river and everyone on it, tubers and Taylor's tube included, are drawn on the town, so they dim with it.

`hush` in `night.js` turns the music down to under half between ten and half past eleven and back up between half past five and seven. Reduced motion holds the lights at the same sunset the sky is held at, and leaves the music alone.

`tests/night.test.mjs` checks over a whole week: the carousel's hours, that every window is counted once however often its building is drawn, that the whole town is dark at half past four and mostly lit at nine, that the cabin, the shops, the rooms over Basal and the Wilma's windows are only lit with the right person in, that Walt's is dark until he gets in late at night, the marquee's hours, the neighbors' share of lit windows through the night, every glow, star and reflection on whole pixels in flat colors, that the shut carousel is the same drawing with only its bulbs changed, that the music keeps its tune, and that by day nothing is drawn differently.

Not done yet: the rooftop and the house's windows keep their own evening look, and nobody carries a light.

### the checks

`tests/town.test.mjs` proves these rules against the real drawing:

* every window, door, sign and awning stays inside its own building
* nothing on a facade overlaps anything else, and no furniture stands in a doorway
* no tree, building or thing painted once can stand in front of any spot a person can walk, at their size up the avenue, or anywhere Scout, the squirrel, the elk or the bear goes
* no prop is ever drawn over something standing in front of it, or over the bear and the river folk
* no tree grows out of a building
* the elk graze with no pine in front of them

`tests/depth.test.mjs` checks every tree someone can walk behind fades for them, and only then. `tests/week.test.mjs` checks the town's week, below.

### the models

`town-models.html` draws every model in town on its own tile, and anything new goes on it in the same change (scene rule 14). Anything that can turn round is drawn both ways, every tile facing right and then every tile facing left. It's saved as these sheets:

| Sheet | What's on it |
| --- | --- |
| `docs/screenshots/town-models-buildings.png` | Main Hall, the stadium next door to it, the ten houses along University Avenue, the corner building by the Wilma with its wing, the side and wing of Runner's Edge along the avenue, Runner's Edge, Basal, Shakespeare Books, SBG Missoula, the arcade, the Wilma and the cabin |
| `docs/screenshots/town-models-trees.png` | Every tree that isn't in the far forest rows, labeled with its id, whether it's a prop and whether the squirrel can climb it, then the far, middle and near pines at three sizes |
| `docs/screenshots/town-models-things.png` | The lamps on the river walk and in the park, the street lamps at every size up the avenue, the benches and the one seen from behind, the bin, the black mailbox by the path up to the cabin, the planter, the flower pot, the camera on its tripod at the two photo spots, the carousel with its horses, the brass ring from its dragon, the footbridge on its stretch of river with its deck, footings, rails and posts, and the town as the arcade roof sees it |
| `docs/screenshots/town-models-animals.png` | Everything that can turn round is here facing right and then facing left. The bear walking, coming toward and going away in four frames, and standing, rearing, pouncing and with its fish in the water. The bull and the cow grazing, alert, running and walking. The squirrel eating, alert, running, climbing up and down and perched. Scout walking, toward and away, watching, paws up, asleep, awake on her bed, in a play bow and her ball. All six dogs on the leash |
| `docs/screenshots/town-models-river.png` | Gus casting, hooked, landing a trout and putting it in his cooler, walking in, Dale casting, the cooler shut and open, Brennan's Wave, Kai, Mia and Leo riding in all four frames of their stance, Jess in her kayak, paddling in, waiting a turn, the raft with Bo and Cy through the four frames of a stroke, all eight tubers in their swimsuits and all six tube colors, the tube rack at the put-in full and with Taylor's tube out, Taylor floating in trunks, and Taylor and all eight tubers in their winter beanies |
| `docs/screenshots/town-models-birds.png` | Everything here faces right and then left. Hot Coco walking, sitting, washing, watching, stalking, pouncing and asleep, then every bird in every pose and wing beat: the robin, magpie, chickadee, osprey with its fish, heron, goose, mallards, eagle and swallow, and the ospreys' nest pole |
| `docs/screenshots/town-models-bigfoot.png` | Bigfoot walking right and left in all four frames and stopped to look at you both ways, at four times so the fur and the faces show |
| `docs/screenshots/town-models-seasons.png` | Summer, fall and winter one after another: the colors each one swaps with spring's above its own, its leaf trees and pines, the far, middle and near forest trees with the fall larch among them, and the park by the carousel wearing it. Then winter's bare trees before the snow, and the snow on Main Hall, two shops, the cabin, a lamp, a bench, the bin and a planter |
| `docs/screenshots/town-models-weather.png` | The umbrella alone and in each owner's color, facing right and then left, and each owner walking under theirs both ways and going away. Walt on his bench under his in the rain and the snow. The hood from the front, both sides and behind, and the wool hat, then on Dex and Sam from every side, Leah with Scout, and Pip in her hood and Theo in his wool hat from every side, both fitted to a child's head. Everyone in town in the rain and in the snow. The cloud that comes over with rain and with snow, rain and snow falling on the walk, the wind in each season with what it carries, and the fog in the valley, against the cabin's hill and down on the walk |
| `docs/screenshots/town-models-market.png` | The Saturday market: the bread, prints and farm stalls laid out, each one bare for setting up and packing away, and the board |
| `docs/screenshots/town-models-night.png` | The night's colors, then seven corners of town as the game draws them at a quarter past ten on a Friday and at one on a Wednesday morning: the Wilma, the avenue, Main Street, the arcade, the cabin, the river walk and the carousel. Then a house, Basal, the Wilma and the cabin with every window dark and every window lit, every glow by the carousel and along Main Street as the shapes cut from the dark, the Big Dipper, a shooting star, the stars keeping clear of the moon, summer's haze, a lamp on the water at both beats and the carousel shut |
| `docs/screenshots/town-models-game-day.png` | Game day: the pennant both ways at every size up the avenue in both frames, the flag on a lamp post of every size on either side, the GO GRIZ banner between its two posts, the stadium's light racks on each height of pole dark and lit, the outline of its bowl, its upper deck empty and full, the glass box, the row of glass under the deck and the big screen dark and lit, and the stadium on game night |
| `docs/screenshots/wardrobe-styles.png` | Every style of top in every pose, from `wardrobe.html`: the flannel, tee, button up, stripes, Leah's fitted top, the vest, the jacket, the jersey and the hoodie, standing, walking, from behind, both sides, on a bench and a chair, kneeling, at the pinball and the bar, reaching a shelf, jogging, riding, surfing and paddling |
| `docs/screenshots/wardrobe-outfits.png` | Everyone in each of their outfits from the front, both sides and the back, with everybody's game day clothes in the last four columns |
| `docs/screenshots/town-models-cast.png` | Everyone in town, from `cast.html`: standing, walking both ways and from behind, then every activity they do in their week in the clothes they wear for it. Everybody is there in their game day clothes too, and whoever goes to the Griz game is on the walk up as well |
| `docs/screenshots/townsfolk.png` | Every person in town in every pose, from `townsfolk.html`, the surfing stance and paddling in the raft among them, and Pip and Theo child sized in all of them |

`town.html` shows the painting next to the grid town, cropped and zoomed to any area, for checking them side by side.

`townsfolk.js` builds everyone who lives in town from the same blocks as Taylor: the neighbors, the students, the joggers and dog walkers, the cyclists, the fisherman, the surfer and the rafters. Each look starts from a skin, hair, shirt, legs and shoes. New features are added to the blocks instead of changing the body: long hair, pigtails, a sun hat, a bike helmet, a cane, glasses, and a bigger or slimmer build. New poses are sitting on a bench, riding a bike, surfing, paddling a kayak and paddling a raft, jogging, Shirley's shuffle, and a side view holding a rod or a leash. People can hold a coffee, a Basal bag, a book, a sandwich or a broom, and eat on a bench with the takeout box on their lap. Dogs on the leash and the bikes are drawn on the grid too. `townsfolk.html` is the model sheet with every person in every pose.

Pip and Theo are children, and a child is the same blocks with rows and columns of pixels left out (`childFits` in `people.js`), so every pose and everything they wear comes out child sized without a second drawing: a head a little smaller than a grown up's but big for the body under it, a short body, narrow shoulders, thin arms and short legs. `kid` on a look is how old they are. Pip, at eight, stands 31 pixels where a grown up stands 46, and Theo, at six, 28. The rows left out are picked so the eyes, the mouth and each foot keep their shape, and a child's legs and arms swing by moving whole, one pixel a step, so nothing stretches. What can't lose a row keeps its own size: the number and bands of a jersey and the stripes of a top are drawn whole on the smaller torso, and a cup, a book or a bite to eat is the same size in a small hand. A pennant goes in the fitted hand, through `fitPoint`. Pip wears her hair in pigtails with yellow ties, so she doesn't pass for Sam. `tests/town.test.mjs` checks the heights, that a child's head is nearly as wide as the shoulders, the walk and the pigtails.

Walking up University Avenue toward campus people get smaller with distance, by the same `avenueScale` as the lamps and houses beside them. They are drawn at full size off screen and copied down with nearest neighbor, so every pixel stays a hard square of color. Nobody outside has a shadow bar anymore, and the companion pet's pixels land one to one on the town grid.

## wildlife

`critters.js` draws the squirrel and the elk on the same grid. The squirrel eats on the ground until Scout bursts out, runs just ahead of her, climbs the trunk, scolds from up there while she has her paws on the tree, comes down head first once she heads home, has a snack at the foot of the tree and darts back up into the branches. The elk graze and look up now and then. On some of Scout's trips they throw their heads up, gallop off until they're behind the arcade building, and later walk back. There's a bull with antlers and a cow.

The bear is a black bear and drawn like one: near black fur with a tan muzzle, a round rump as the highest point, no shoulder hump, a straight face, and round ears set well apart. Its body is built from rounded outlines a column or a row at a time, so the back, the belly and the skull curve. Walking, its legs swing forward as they lift. In the river it stands with its head down, rears up tall and narrow on its hind legs with its front paws hanging, drops with its head and front legs into the water, and comes up with the fish.

Every couple of minutes a black bear comes along the far bank of the river from the woods to the west, wades in near where the fisherman's fly lands, rears up and pounces at the water until it catches a fish, then wades out and goes back. The fisherman stops casting and holds still while it's there.

Once a day in town, at a different time in the daylight each day, Bigfoot crosses the hill below the cabin. `bigfoot.js` has him step out of the pines at the east edge of town, cross the grass, stop short of the trail to turn and look straight at you like in the old film, then walk on into the pines past the trail and vanish. Every other day he goes the other way. The hill pines sort with him, so they stand in front of him at both ends, and he only fades in or out while they cover him. The elk lift their heads while he's out. `bigfoot-art.js` draws him pixel by pixel instead of from blocks: a slightly slouched body shaped row by row with shaggy fur down the back, limbs drawn as tapered segments lit from the upper left, the near arm catching more sun than the body and throwing a shadow on it, the far arm and leg a shade darker, and a tall narrow head that comes to a point at the back like in the old film, with both faces drawn by hand, the side with a heavy brow and the look with a glint in his eyes. Each frame is worked out once and kept. `tests/bigfoot.test.mjs` checks he's out once a day and only in the daylight, stops once to look, turns round every other day, never shows up or disappears in the open, and that his drawing fits the little canvas he fades on.

## known limits

The stairs rise past where the ceiling would really be at the front of the room. The painting does the same and the proof keeps it so the room still reads the same.

Seated from behind on a stool, the short legs mean the head stays about where it is when standing. That is the honest result of the compact body.

Town visitors who walk into the arcade still count as inside, but the room shows its own regulars instead of drawing them.

The town keeps the old painting at `assets/town.png` only as the reference for the side by side page. The game no longer loads it.

This has been checked in a desktop and phone sized Chrome viewport. Not on a real phone.