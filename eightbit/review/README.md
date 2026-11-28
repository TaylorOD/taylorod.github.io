# missoula art review

Open `sheets.html` for all 44 character sheets with every supported direction and action. Open `models.html` for individual animation frames. Open `index.html` to walk through every interaction using the game code. Open `scale.html` for the shared ground line, furniture comparison and measured adult heights. The original scene layouts and trees are the source of truth.

There are 44 model entries. That includes two unused deer entries from the older scene. Player, neighbor, student and dog walker models share the human pose system. Joggers, cyclists, river visitors, companions and wildlife use their actual game renderers. Sleep and happy companion poses share silhouettes between directions. The catalog exposes those existing states instead of inventing animation frames that the game does not use.

The scene links show the main page and exported town, arcade, cabin and rooftop views. Save scene image exports the complete current scene as a PNG, with the same characters, pixel grid and palette as the moving preview. Saved PNGs are snapshots, not replacement backgrounds.

## changes checked

The town keeps its original forest and carousel. People use a shared town scale. The Wilma marquee says LIVE MUSIC, leaving one WILMA sign.

The player and neighbors share explicit front, back and side poses. Walking shoes stay attached to the legs. Carrying keeps the hands on the pizza box. The companion has a clear spawn and more following space indoors.

Adults use the original compact 46 unit body, enlarged uniformly to fit their scene. The renderer retains one world pixel of detail instead of drawing at half resolution. All adults in the arcade share the same depth scale, from 108 world pixels tall at the rear cabinets to about 125 at the foreground bar. This follows the furniture perspective and applies equally to the player and staff.

Cabinet and pinball hands align with the controls. The bartender stands inside the lower part of the L shaped bar, below the long counter and left of the short return. The customer stands outside on the right and faces the bartender across that return. Both heads and shoulders clear the counter. Poker players sit behind the tabletop. The desk interaction uses the chair and keyboard. The pet interaction crouches beside Scout in the actual pet bed. Leashes and the fishing rod attach to the hands.

## validation

Tests cover every route in both directions, each destination from four starting facings, hand reach, counter clearance, staff and customer sides, seat height, foot attachment and every declared model pose. Browser screenshots are required before publishing each review change. The restored art revision was visually reviewed on November 28, 2026. The new scene images are collected in `gallery.html`. Phone checks use viewport emulation.

These are review changes. Source colors and one world pixel of detail preserve the original art. They do not reproduce the hardware restrictions of a specific console. Route and geometry tests do not replace looking at movement and occlusion in the browser.

The current revision is documented in `chunky-art.md`. `contacts.html` shows every arrival and departure using the actual scene renderer. The rejected palette filter has been removed. `scene-scale.md` and its screenshots record the earlier draft, not the current style.
