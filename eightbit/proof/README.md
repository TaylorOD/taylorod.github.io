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
5. Sizes against the person. Cabinet 56 tall and 28 wide. Stool seat 8. Chair seat 7. Poker table top 20. Pinball rail 18. Cabinets are spaced 30 apart so two seated people fit side by side.
6. Objects own their data. Each prop in `objects` holds its collision, approach spot, wait spot, seat anchor, hand targets and seat collision. The drawing, the walking, the sim and the tests all read the same record.
7. Layers. Things are drawn by the y of their feet. A prop a person sits in splits into a surface layer drawn before the person and a front layer drawn after, so hips sit on the stool and knees go under the table without patches. A prop people touch from the side, like pinball, sorts by its back edge.
8. Occupancy. A station is reserved when someone heads for it. Anyone else goes to its wait spot and faces it until it frees up. Nobody is hidden to make room.

## what the proof shows

Taylor and Rae walk in, both want the relay stool, and Rae waits beside it until Taylor gets up. Taylor sits at the poker table, then plays pinball. Rae plays pinball, the relay cabinet, then moonbean. Both walk out and the loop restarts.

The page has play, step, speed and scale controls, an anchors overlay, the painted arcade for comparison, the reference check and a model sheet with every pose for both people.

## known limits

The room keeps the painted arcade layout but swaps the painting for flat pixel art, as Taylor asked. Cabinet labels are short because full names do not fit a 28 pixel marquee at this size.

The pinball machines are side on, not diagonal like the painting.

The bar, stairs, plants and windows are decoration only. Nobody uses them yet.

Seated from behind on a stool, the short legs mean the head stays about where it is when standing. That is the honest result of the compact body.

This has been checked in a desktop and phone sized Chrome viewport. Not on a real phone.
