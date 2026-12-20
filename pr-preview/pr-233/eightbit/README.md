# 8 bit missoula

A small explorable Missoula at `/8-bit-missoula/`. The portfolio links to it as its own project. Old `?mode=8bit` bookmarks redirect here.

Find four lilgotchi around town and inside the house and arcade. Some are hiding in the scenery. One needs a pizza delivered to a neighbor: Walt, who is on his bench by the river all day and all evening. Late at night he walks home to the Wilma for a few hours. Then there's a note from him on the bench, so the pizza can be left there at any hour, or handed to him on the path. Tap the found counter for hints. Found friends become walking companions, and finding everyone unlocks a Missoula postcard.

A sticker book fills along the way. Walking up to a place, opening a machine, finding a lilgotchi, saying hello to a neighbor, catching a show at the Wilma, riding the carousel and catching its brass ring each leave a sticker, and the sticker counter beside the found counter opens the book. Every sticker is one of the game's own models with a white cut edge, so nothing is drawn twice. Each neighbor's sticker shows them at their own thing from their week: Julie sweeping, Steve on his bike, Hazel behind her stall. A hello is different with each of them too: everyone has lines of their own in `hellos.js`, the first for the first meeting and the rest in turn, so no two hellos running are the same. A new thing to find gets its sticker by adding one line to `stickers.js` and a picture in `sticker-art.js`.

Click a place to walk there, or use WASD and the arrow keys. E or Enter interacts. Phone visitors have direction buttons. The project menu opens the portfolio projects without walking.

The arcade has seven project cabinets, pinball and a Poker Seater table. It is drawn with the proof system: Taylor sits on the stool before a project opens, stands at the bar, climbs the spiral stairs, and waits a turn when a regular is on the seat. Sam opens the bar, Lou takes the late shift, and three regulars come in on their own hours each day. The house is drawn on the same grid, following the painted house piece for piece. Taylor sits at the desk, reaches for the bookshelf and kneels to pet Scout, who sleeps on the bed and heads out the front door on the same schedule as the squirrel chases in town. Leah is there whenever her week has her home, by the fire, in the armchair or on the sofa. Main street is drawn on the same pixels too: the mountains and the M, the Wilma, University Avenue lined with houses up to Main Hall, the four shops, the arcade, the cabin on the hill, the river walk and the carousel park, traced piece by piece from the painted town. Everyone outside is built from the same blocks as Taylor at the same size, the two kids from the same blocks at a child's size, and everyone gets smaller walking up the avenue toward campus. Thirty people live a whole week in town, each with a name, a job, the people they see and a different day every day: Salad Taylor and Julie run Basal, Steve rides out of town on his bike, Shirley shuffles up the river path, Raven and Dex work the Wilma, Leah walks Scout, and the rest. The Wilma's marquee puts up a different band every day, from the bands that played there over the last five years. They go into the shops, Basal, the arcade and the Wilma, eat takeout on the benches and watch the surfers. Their stories are in `town-life.md`. Wednesday and Saturday evenings a few paragliders launch from above the L, work the ridge and glide out over town in the sunset. Keep an eye on the pines on the hill, because once a day something big walks through them. Hot Coco, an orange cat, goes round town every day chasing birds she never catches, and the birds of the Clark Fork go about their day: ospreys fishing from their nest, a heron on the bank, ducks, magpies on the roofs and more. Deliver the pizza from the arcade to unlock the rooftop. The rooftop is on the grid too: Taylor leans on the wall for the view and climbs in and out through the spiral stair hatch, and the postcard is drawn from the same roof. The view from up there is the street's own town at half size, the Wilma, Main Hall, the stadium and the M over the shop roofs. Existing optional sound stays off until enabled. No new audio was added.

## main files

| File | Responsibility |
| --- | --- |
| `boot.js` | Old bookmark redirects |
| `portfolio.js` | Dialogs, navigation, collection and quests |
| `content.js` | Project content and validated saved progress |
| `hunt.js` | Discovery rules and old save migration |
| `hunt-art.js` | Hidden friends drawn separately from backgrounds |
| `stickers.js` | The sticker book: every sticker, the spot or saved progress that earns it, and what is in the book |
| `sticker-art.js` | Each sticker's picture, cut from the game's own models with a white edge |
| `hellos.js` | What each neighbor says when you say hello, and the thing from their week they're pictured doing on their sticker |
| `sticker-book.js` | The sticker counter, the book's pages and the note when a sticker lands |
| `world.js` | Movement, camera and scene rendering |
| `scenes.js` | Rooms, collision areas and reachable interactions |
| `town-view.js` | The town drawn from `proof/town.js`, depth and outdoor activity |
| `room-life.js` | Shared base for rooms drawn on the grid: stations, regulars and the player's moves |
| `house-room.js` | The house drawn from `proof/house.js` |
| `roof-room.js` | The rooftop drawn from `proof/roof.js`, with the town clock's sky and the town's weather |
| `arcade-room.js` | The arcade drawn from `proof/` at 2x, its regulars and the player's own station moves |
| `cast.js` | The thirty one people in town: who they are and their looks |
| `wardrobe.js` | Everyone's two or three outfits and which one they wear each day, and what each of them wears on game day |
| `week-plan.js` | Everyone's week, day by day |
| `week.js` | Places, activities, walkways and where everyone is at any moment |
| `week-view.js` | Draws everyone in the pose and clothes for what they're doing |
| `market.js` | The Saturday market: which stalls are up, and when they're laid out, from the week of whoever runs each one |
| `scout-walks.js` | When Leah walks Scout |
| `game-day.js` | The Griz game on Saturday night: the flags and banner on University Avenue, the stadium's lights and crowd and what its card says, drawn by `proof/game-day-art.js`. The schedule is in `game-schedule.js`, and who goes is in their own week |
| `leah-home.js` | Leah inside the cabin whenever she's home |
| `town-life.md` | Everyone's story, the list of activities and the places |
| `scout.js` | Long squirrel chases, safe tree endings and occasional elk flight |
| `river-life.js` | Fly casting, surfing, rafting, tubers and the bear |
| `river-float.js` | Floating the river in a tube, from the rack at the east end of the lower path down to the carousel. The rack is drawn by `proof/float-art.js`. Everyone in a tube floats in a swimsuit, Taylor in trunks, and in winter in a beanie too |
| `paragliders.js` | Paragliders off the L hill at sunset, Wednesday and Saturday |
| `bigfoot.js` | Bigfoot crossing the hill through the pines once a day, drawn by `proof/bigfoot-art.js` |
| `birds.js` | Hot Coco's rounds and the birds: ospreys, the heron, mallards, magpies, chickadees, robins, swallows, geese and the eagle |
| `daylight.js` | Six minute outdoor clock |
| `seasons.js` | Which season it is in Missoula today, and what it does to the sky |
| `weather.js` | The forecast by the town's clock: rain, snow, wind and valley fog |
| `weather-habits.js` | What the weather calls off, and what each person does about it |
| `weather-view.js` | Draws the weather over the town and the umbrellas, hoods and hats on people |
| `night.js` | Which lights are on after dark, when the carousel runs and how quiet the music gets |
| `companions.js` | Real lilgotchi sprites and recorded footstep following |
| `proof/` | The art system: people, props, the arcade room and the people sim, see its README |

The clock moves through sunset, blue hour, night, dawn and daytime. It continues between rooms and pauses with dialogs or hidden tabs. Reduced motion holds a warm sunset and still wildlife poses.

The town follows the real calendar, read in Missoula's time zone: snow from November 15, spring green from March 15, smoke haze from June 21 and fall color from September 15. Add `?season=winter`, `spring`, `summer` or `fall` to the address to see one any day. The rooftop and the views through the windows don't change yet.

The town has weather, by its own clock: rain from spring to fall, snow in winter, wind any time of year and the fog of a valley inversion on fall and winter mornings. Every week has each kind its season gets, on days that change week to week, and the first evening of a first visit has a short spell of it. The place label says the weather after the day. Add `?weather=rain`, `snow`, `wind`, `fog` or `clear` to the address to hold one. Nobody's week is rewritten for it: people skip the stops outside that the weather spoils and carry on, each in their own way, written out in `town-life.md`. The river folk each have weather they won't go out in, the rain leaves rings on the river, and the rooftop and the cabin's windows show the same weather as the street.

After dark the town's lights follow the people in it. Nobody's week changes. A shop is lit while someone's in it for work or a visit and dark once it's empty. The cabin is lit while Leah is home and up, the rooms over Basal while Salad Taylor or Julie are, and Wren's, Raven's, Shirley's and Walt's windows in the Wilma while each of them is, Walt's only for a while late at night, once he's walked home from his bench. The neighbors nobody's met keep hours of their own, so most windows are lit at nine, a few at three and none at five. The Wilma's marquee burns from doors until midnight. The carousel runs from 9 in the morning until half past 10 at night, then its bulbs go off, the horses park and its card offers no ride until morning. Every lamp throws a pool of light, there are more stars with the Big Dipper among them, and the music drops to under half from ten o'clock and comes back with the light. Reduced motion holds the lights at the same sunset as the sky. The rooftop and the house keep their own evening look.

Progress stays in local storage with a fallback when storage is unavailable. Old adopted companions and completed pizza deliveries become discoveries. Project visit stamps remain saved separately from the hunt.

The source photos used for the house and Scout are private and are not published.

## checking changes

Serve the repository with a static server. Run `node --test eightbit/tests/*.test.mjs` and `git diff --check`.

Every person in town has a week mapped out day by day and doesn't do the same thing every day. Anyone new gets a week in the same change, in `week-plan.js`, `river-life.js` or `arcade-room.js`, and `tests/weeks.test.mjs` checks everyone has one.

Everyone who walks about town has their own way with the weather, in `weather-habits.js` and in words in `town-life.md`. Anyone new gets one in the same change, and `tests/weather.test.mjs` checks it.

Everyone wears two or three outfits a week, from their own wardrobe in `wardrobe.js`, and hardly anyone wears blue since that's Taylor's color. Anyone new gets a wardrobe in the same change, and `tests/wardrobe.test.mjs` checks it.

Anything new that gets drawn gets a model in the same change, every pose, frame and direction on a model sheet: animals, birds and things in town on `proof/town-models.html`, people on `proof/townsfolk.html` and `proof/cast.html`. Save the sheet to `docs/screenshots`, list it in the models table in `proof/README.md` and put it in the PR. `tests/models.test.mjs` fails if a drawing from the town's art files isn't on a sheet, or only faces one way there when it can turn round.

Look at the changed areas in a browser at desktop and phone widths before pushing. Check walking routes, interactions, collection hints, saved progress, the pizza delivery, rooftop lock, postcard and links. Keep screenshots in each PR.

Phone checks use a Chrome viewport. A physical iPhone touch check remains separate.
