# missoula review

reviewed november 28, 2026

## final regression review

this pass checks the approved live version at `ac1533b`, after PRs 140 through 142. the separate character art drafts are outside this review. no game code or approved room design changed in this pass.

1. all 51 tests pass with `node --test eightbit/tests/*.test.mjs`. these include every interaction route, cabinet visitor activity, saved progress, safe squirrel climbs, all six chase trees and elk clearance behind buildings.
2. inspected the actual arcade at 1440 by 1000, 1280 by 720 and a 390 by 844 phone viewport. the front bar runs up from the entrance and turns left. poker is lower and wider, then moved up and widened again without taller legs. the bartender, cabinet players and mountain, space and racing pinballs are present. the central mountain rug is removed, while the poker rug remains.
3. walked through the entrance, opened poker and all seven project cabinets from the room, found the friend beside the pinballs, picked up a delivery at the bar and carried it to the neighbor. used the unlocked stairs both ways. desktop and phone returned to the downstairs landing at 608,456. the phone direction button moved the player and panned the room to the stairs.
4. collected all four friends in a disposable browser context. checked companion selection and collection after reload, then checked the completed collection after another reload. the postcard preview rendered and its PNG downloaded. no existing user saves were used or overwritten.
5. left the town running at normal speed for 371 seconds. periodic screenshots covered sunset, blue hour, night, dawn, daytime and sunset again. inspected river visitors, fishing, the surfer and raft, tree fading, Scout chasing and returning, a squirrel up a tree, and wildlife depth behind the buildings. additional woodland frames sampled about a minute of motion. the full chase routes and all six safe tree destinations are covered by tests, not a claim that every chase frame was watched.

no new regression was found in these scoped checks, and the browser reported no page errors. [desktop arcade](../screenshots/final-review/arcade-desktop.png), [phone arcade](../screenshots/final-review/arcade-phone.png), [night](../screenshots/final-review/cycle-134-night.jpg) and [return to sunset](../screenshots/final-review/cycle-end-sunset.jpg) record the reviewed live version. [cycle observations](../screenshots/final-review/cycle-observations.json) lists the timed screenshots.

audio was not listened to. phone checks used a browser viewport and pointer controls, not a physical phone or physical touch test. route tests cover more destinations than the manual walkthrough. screenshots sample visible frames and do not prove every possible animation frame or screen size is free of clipping.

## the requests so far

this table retains the earlier request audit. the dated final regression review above records the checks repeated on november 28.

| request | current result | checked with |
| --- | --- | --- |
| recognizable downtown with taller Wilma and more buildings | Wilma, university approach, connected storefront block and arcade annex | browser |
| Last Best Arcade, Runner's Edge, Basal, Shakespeare and SBG | signs and place dialogs are present, shop dialogs include websites | browser and source |
| paths on both banks, grass buffer, bridge and carousel access | connected paths with a paved approach to the carousel | walked from the house to the carousel and back toward the arcade, route tests |
| remove town map and old 8 bit branding | no town map control, dedicated 8 bit missoula page | browser and source |
| unique bald player without a hat | bald player with beard, different neighbor appearances | browser |
| neighbor hair and poses | rear hair coverage fixed, pinball hands at controls, poker player behind table | browser |
| people can pass through the player | player does not block neighbor routes | automated test |
| keep the existing tree style and fading | painted woodland tree masks and existing river trees retained | browser and depth tests |
| Scout and squirrel chase | faster movement, changing squirrel direction, six chase trees, squirrel climbs, Scout jumps and sometimes woofs | browser and chase tests |
| Scout has a nub tail | short tail in the sprite | source and browser |
| elk sometimes flee without crossing buildings | intermittent flight, tree ordering and building masks | browser and full route tests |
| joggers and varied dogs with walkers | visitors on both banks with gaps between runners and sniffing pauses | browser and route tests |
| fly fishing, Brennan's Wave, surfer and raft | casting and drifting line, fixed wave and downstream raft | browser and river tests |
| day and night | six minute outdoor cycle, lamps and stars, neighbors go home and return | timed browser passes and daylight tests |
| cozy music and woofs | optional sound toggle, scheduled music and nearby woofs | source and scheduling tests, not an audio listening check |
| house desk and mountain | five screens, gaming pc, L in the window and behind the house | browser |
| arcade games and poker table | project names retained, three pinballs, poker plaque built into the table | browser |
| roof access inside | spiral stairs use the pizza unlock and return to their downstairs landing | completed delivery and walked both ways in browser |
| find the lilgotchi | four discoveries, hints and saved collection | pizza and bookshelf discoveries in browser, all discovery rules tested |
| old portfolio repository | deletion recorded complete in the earlier review | historical record, not checked again in this pass |

## issues fixed in the earlier november 20 pass

1. night lights had stacked rectangular halos. replaced them with small pixel falloffs.
2. nearby labels covered storefronts and the poker table. kept the bottom action button and show object labels only on hover.
3. the daytime overlay had a hard horizontal edge. removed that overlay.
4. a raft crossed the surfer's silhouette. reduced its size and moved it into a separate downstream lane.
5. shorter desktop windows cropped room tops. interior scaling now fits the available height.
6. the sky blend briefly showed both the painted and moving sun near the end of a day. the animated sky now fully covers the painted sky.
7. a resting neighbor sat too high above the bench. lowered the resting pose to match the seated neighbor.

## scope of the earlier review

the first timed pass covered sunset, blue hour, night, dawn, daytime and the return to sunset at normal speed. observations were periodic screenshots across the full cycle, not a frame by frame video review. the second pass caught the double sun near the cycle wrap. a third full cycle after that fix showed no additional clipping or lighting issues in the observed frames.

this is a checked result, not a promise that every possible screen size and animation frame is perfect. phone checks use a 390 by 844 browser viewport, not a physical phone.

the carousel dialog gives its opening date, ring catching and speed with source links. it does not repeat the unverified oldest carousel claim.

the earlier arcade followup aligned all three pinballs, extended the spiral stairs through the ceiling, added a matching rooftop opening and replaced the pizza table with a coin counter. PRs 140 and 141 superseded that furniture layout with the front bar and final lower, wider poker table described above. PR 142 removed only the central mountain rug. the current suite has 51 passing tests.
