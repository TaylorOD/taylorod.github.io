# arcade proof area

A small standalone page that proves one art system before any room gets rebuilt. Open `/eightbit/proof/` from a static server. Nothing in the live game uses it yet.

This is step 1 to 3 of the recovery plan in the November 28 handoff. Pick the reference, write the rules, prove one area.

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

## Scout at home

While Scout is home she does one of three things each visit: naps on her bed, hops up and naps on the big green chair, or plays with her yellow and red ball first. Playing is a play bow, a nudge that sends the ball rolling, a chase, and again, then she carries it back by her bed and lies down. Heading for her bed calls her over, so she's there with her head up when Taylor kneels. `house-room.js` runs her, on the same day as the town chase.

## wildlife

`critters.js` draws the squirrel and the elk on the same grid. The squirrel eats on the ground until Scout bursts out, runs just ahead of her, climbs the trunk, scolds from up there while she has her paws on the tree, comes down head first once she heads home, has a snack at the foot of the tree and darts back up into the branches. The elk graze and look up now and then. On some of Scout's trips they throw their heads up, gallop off until they're behind the arcade building, and later walk back. There's a bull with antlers and a cow.

## known limits

The stairs rise past where the ceiling would really be at the front of the room. The painting does the same and the proof keeps it so the room still reads the same.

Seated from behind on a stool, the short legs mean the head stays about where it is when standing. That is the honest result of the compact body.

Town visitors who walk into the arcade still count as inside, but the room shows its own regulars instead of drawing them.

This has been checked in a desktop and phone sized Chrome viewport. Not on a real phone.