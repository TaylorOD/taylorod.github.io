# 8 bit missoula todos

Updated December 13, 2026. This records the live version through PR 185. The November 28 review further down covers the version through PR 142. The art drafts in PRs 143 through 161 were closed without merging. The grid drawing system in `eightbit/proof/` replaced them.

## open

Checked December 13 against master. There are no open issues, no skipped tests and no to do notes in the game code. All 138 automated tests pass.

Fixes waiting in draft PRs:

[ ] PR 208. The postcard waited on the old 1.7 MB rooftop painting, which the game no longer draws. The postcard now draws straight from the grid roof.
[ ] PR 209. The work history and its three career stories could not be opened from anywhere in the game. They now open from the desk, and the unused bench dialog is gone.
[ ] PR 210. The pizza directions pointed at the wrong bench and at a coin counter that no longer exists. They now say the river bench west of the bridge, and the bar.

Checks only a person can do, carried over from November 28:

[ ] Touch check on a physical iPhone.
[ ] Listen to the music and the Scout woofs.

Art, left for the art pass:

[ ] The say hello spot on the river walk is labeled as a mailbox in the code but is drawn as a trash can.
[ ] The take a photo spots in the arcade and on the roof have nothing drawn at them.

Ideas nobody has decided on. None of these is built:

[ ] Talking to the townspeople. Thirty named people have a week of plans, but only the neighbor on the bench can be talked to.
[ ] Showing the day of the week, or saving the clock. Every visit starts again at Monday sunset.
[ ] Naming the band on the marquee in the Wilma popup.
[ ] A share image for links to the page. The page has no preview image tags.
[ ] Removing the old painted art that still ships. `assets/cabin.png` and `assets/rooftop.png` are unused once PR 208 merges, about 3.6 MB together. `river.js` has no importers.
[ ] The work history lists Home Chef as the current job. Check that it is still right.

## Completed work

| Request | Delivered |
| --- | --- |
| Make the Wilma taller, add a real main street and keep the home road open | Town composition retained, with straightened rooflines in PR 106 |
| Last Best Arcade, real downtown storefront names and no town map | PRs 106, 107 and 110 |
| Keep Taylor unique and improve the people | PRs 105 and 114. Residents, students, runners, fishers and arcade patrons use the shared shaded character style |
| Keep the original type of trees and their fading behavior | PR 111. Detailed layered river trees fade around people and companions |
| Fewer benches with even construction | PR 118. Removed two extras and straightened the carousel bench |
| Smooth walking on tight paths | PR 109. Clear route segments replace small zigzags and movement stops exactly at turns |
| Both river walks, grass beside the upper path and a connected carousel plaza | Preserved. Automated routes cover both banks, the bridge, campus, home and carousel in both directions |
| Make the arcade and house match the town | PR 108. Approved backgrounds installed with matching collision areas and separate moving characters |
| Real poker table, better pinball and real project names | PR 108. Seven named cabinets and the Poker Seater table remain interactive |
| Rooftop preview and implementation | PR 108. Rooftop unlocks after the pizza delivery |
| Shared room palette and rooftop day and night cycle | PR 119. Green and cream interface throughout, with changing rooftop sky |
| Useful river popup | PR 110. Brennan’s Wave popup moved beside the wave |
| Carousel history, rings and speed | PR 110. Volunteer opening in 1995, brass ring reward and nearly 8 mph outer horses. No unsupported oldest claim |
| Runner’s Edge, Basal, Shakespeare Books and SBG Missoula links | PR 110. Reachable storefront popups with official websites |
| Brennan’s Wave with a surfer and passing rafters | PR 112. Animated whitewater and a raft that passes beneath the bridge |
| Actual fly fishing | PR 112. Rod, reel, backcast, forward loop and drifting fly |
| More dogs and occasional joggers | Six dog appearances from PR 105, with existing staggered visitor routes retained |
| Longer Scout chase with safe squirrels | PR 113. Thirty second chase, six tree destinations, visible climbing, jumping and barking animation, then a return home |
| Elk sometimes run away | PR 113. Occasional flight and return, not every chase |
| Safe animation startup | PR 116. First frame clock jitter cannot freeze Scout or the interiors |
| Separate 8 bit missoula project | PR 115. Dedicated /8-bit-missoula/ page and portfolio link, with old mode links redirected |
| Find the lilgotchi game | PR 117. Four distinct discoveries across the town, house, arcade and a neighbor interaction |
| Hints, saved collection and walking companions | PR 117. Found friends unlock as companions, old adopted pets and completed deliveries carry forward |
| Completion reward | PR 117. Missoula postcard with three poses and PNG download, including loading the roof before first use |
| Preserve the project arcade | Project dialogs, previews and demos remain available alongside the hunt |
| Cozy music and occasional Scout woofs | Added after the later sound request. Optional toggle retained. Scheduling tested, audio not listened to in this review |
| Faster Scout and squirrel, nub tail, changing direction and woodland clipping | Implemented with chase and depth tests, visually reviewed through the day cycle |
| Bald player, neighbor hair, passing through the player | PRs 126, 128, 133 and 134 |
| Five monitor desk, gaming pc and L through the window | PR 125 |
| Arcade poses, legs, patio removal and small poker plaque | PRs 127 and 132, with front furniture superseded by the coin counter |
| Arcade roof matches outside, wildlife stays behind buildings, header icon | PRs 129 through 131 |
| Spiral stairs to the roof | PR 135, extended through the ceiling in the latest layout followup |
| Aligned third pinball and front bar | PRs 140 and 141. Three pinballs against the left wall, front bar runs up from the entrance and turns left, delivery interaction preserved |
| Final poker layout and arcade activity | PRs 140 and 141. Poker lowered, widened, then moved up and widened again without taller legs. Animated bartender, cabinet players and rotating visitors. Mountain, space and racing pinballs |
| Remove the central mountain rug | PR 142. Only the central rug removed, poker rug retained |
| Full day visual review | PR 136 fixes lamps, labels, sky, raft clearance, room sizing and bench pose. See the review below |

## since the November 28 review

| Change | Delivered |
| --- | --- |
| One grid drawing system for every room | PRs 162, 163, 164, 166 and 170. The arcade, house, rooftop and town are all drawn on the grid |
| Models for every new drawing | PRs 182 and 183. Each drawing has a model sheet, facing both ways |
| Scout | PRs 165, 167 and 168. Stays in front of buildings, redrawn at the tree with the squirrel and the elk, naps on the chair and plays with her ball |
| River life | PRs 169, 171, 172 and 177. A bear by the river, tubers, a curved river and the wave kept inside it |
| Town life | PRs 173, 175 and 181. Hot coco and the birds, paragliders off the L, bigfoot in the trees |
| A week in town | PRs 174, 184 and 185. A seven day week, a plan for every townsperson and a wardrobe for everyone |
| Leah | PRs 176 and 180. Leah at home, then redrawn |
| University Avenue | PR 178 |
| Wilma marquee | PR 179. Bands rotate on the marquee |
| Review notes | PR 153. Updated `docs/missoula-review.md` |

## Verification

The list combines earlier checks with the current pass. See the dated review for exactly what was repeated on November 28.

1. 51 automated tests pass on November 28, including routes, scenery clearance, saved progress, discovery conditions, wildlife phases, cabinet visitor activity and reduced motion.
2. Actual browser checks covered desktop and phone layouts, the arcade, house and rooftop, all four discoveries, hints, companion selection, saved progress after reload and the postcard reward.
3. The carousel round trip was repeated after the town and movement changes. Both arrival and return to main street passed.
4. Each change has its own branch and PR with browser screenshots.
5. Final deployment passed. The live /8-bit-missoula/ page, bookstore link, collection and desktop and phone views were checked after merging.

Phone checks use a browser viewport. A physical iPhone touch check and an audio listening check have not been performed.

## References

Carousel history: https://www.missoulacarousel.org/building-a-community-dream-a-carousel-for-missoula/

Carousel rings: https://www.missoulacarousel.org/visit/

Carousel speed: https://koa.com/campgrounds/missoula/local-area/attractions/

Brennan’s Wave: https://www.missouladowntown.com/caras-park/brennans-wave/

Runner’s Edge: https://runnersedgemt.com/

Basal: https://www.basalhospitality.com/

Shakespeare & Co.: https://www.shakespeareandco.com/

SBG Missoula: https://sbgmissoula.com/

## latest review

[Full request audit and review limits](docs/missoula-review.md). The November 28 review covers the approved live version through PR 142. Earlier carousel checks remain historical evidence.

The front coins and beer bar runs up from the entrance and turns left. The poker table is lower and wider, with its final position moved up. The center mountain rug is gone. The smaller rug under poker remains.

Arcade people now share a larger indoor scale so the player, visitors and regulars fit the cabinets, pinball controls and poker seating. Walking clearance is wider, pinball poses and the poker crop were adjusted, and visitor destinations follow the current furniture layout.

The bar has no lettering and has an animated bartender. Cabinet players and rotating visitors use the current furniture layout. The pinballs against the left wall have mountain, space and racing artwork.

## arcade games and bar

[x] Move the poker table up and widen it without taller legs.
[x] Remove the bar lettering and add an animated bartender.
[x] Give the pinballs mountain, space and racing artwork.
[x] Add cabinet players and rotate visitors among open games.
[x] Check desktop and phone views, navigation and resident activity.
