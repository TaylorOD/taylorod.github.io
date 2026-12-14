# town life

Thirty one people live their week in town. Each one has a job or a place in life, a home, the people they see, and a week that's different day to day. The week runs Monday to Sunday and then loops. A clock hour is about 7.5 real seconds in the day and 36 in the evening, so the evenings are long and busy and a walk across town takes most of an afternoon.

Where everything lives in the code:

| File | What's in it |
| --- | --- |
| `cast.js` | The thirty one people: name, job, home, look, walking speed and the clothes they change into |
| `week-plan.js` | Everyone's week, day by day, as outings of stops |
| `week.js` | The places, the list of activities, the walkways and the engine that works out where everyone is at any moment |
| `week-view.js` | Draws each person in the pose and clothes for what they're doing |
| `market.js` | The Saturday market's stalls, up while whoever runs each one is behind it |
| `hellos.js` | What each neighbor says when you say hello, and what they're pictured doing on their sticker |
| `scout-walks.js` | When Leah takes Scout out on the leash |
| `game-day.js` | The Griz game on Saturday night: the flags and the banner on University Avenue, the stadium lights and the crowd in the stand, and what the stadium's card says |
| `game-schedule.js` | Which days are game days, with the kickoff and the final whistle |
| `leah-home.js` | Leah inside the cabin whenever she's home |
| `river-life.js` | The river folk: Gus, Dale, the surfers, Jess, Bo and Cy |
| `proof/cast.html` | The model sheet: everyone in every activity they do |

## the people

### Salad Taylor
Runs Basal, the sandwich and salad place, with his wife Julie. They live upstairs. No relation to the Taylor who walks around town. Handsome, beard, blue shirt, and an apron at work. Basal is shut Mondays, so Monday he takes a coffee out to the bridge in the morning, watches the surfers with Julie in the afternoon and takes her to a movie at the Wilma at night. Tuesday to Saturday he's out front before opening, then in the kitchen. Saturday he runs the shop on his own, since Julie has the market stall. He shuts at six, walks down to the lawn, stands at the bread while she packs it away at a quarter to eight, and at eight they walk off together, up University Avenue to the Griz game. Tuesday, Thursday and Saturday at lunch he walks Walt his order down to the bench. Tuesday evening they watch the river from the bridge, Thursday they play at the arcade, Friday it's the Wilma. Sunday he opens for brunch, has lunch on the river bench with Julie, and watches the surfers from the far bank before dinner.
Sees every day: Julie, Walt, Leah, Wren, Ivy, Sam and Steve when they come in.

### Julie
Runs Basal with Salad Taylor, does the books and the baking. Long brown hair. Sweeps the sidewalk out front every morning before opening, and takes a break out front Wednesday and Friday afternoons. Saturday she takes the bread down to the lawn by the carousel first thing and runs the Basal stall at the market until a quarter to eight in the evening. Salad Taylor comes down as she packs up and they leave together at eight, ahead of the other two stalls, for the Griz game. Goes out with Salad Taylor most evenings: the movies, the bridge at sunset, the arcade, the surfers.
Sees every day: Salad Taylor, Leah, Walt, the regulars. Saturdays: Wren and Hazel at the stalls either side.

### Leah
Taylor's wife. Long curly red hair with a side part and a copper shine, soft brows and a smile, fitted tops tucked into jeans with a belt and brown boots: a teal one, a cream one, and a mustard one for walking Scout. Really nice to everybody. She lives in the cabin on the hill with Taylor and Scout. Most mornings she's out by the door with Scout while Scout goes after her squirrel. Five evenings a week she takes Scout out on the leash, down the trail and off east toward the trailhead and back. Into town most days: coffee at Basal with Julie, the bookshop, SBG, lunch next to Walt on Wednesday, watching the surfers on Saturday and Sunday, a movie at the Wilma on Friday.
Whenever she's home she's inside the cabin: in through the front door, then by the fire with a coffee, in the green armchair with a book, or on the sofa, a while in each, and out the door in time for wherever she's going next. She goes up to bed at midnight and comes down at half past five.
Sees every day: Taylor, Scout, Julie. Often: Walt, Mina, Raven at the box office.

### Steve
The bike guy. A bigger guy in brown with long hair, a beard and glasses, and no helmet, ever. Fixes bikes out of his garage on the west side and rides out of town every day, east along the street toward the hills, and back in the afternoon. Tuesday and Friday he stops in at Basal on the way home. Thursday he goes out a second time after dinner. Saturday night he leaves the bike at home and walks up to the Griz game in a maroon vest.
Sees every day: the road. Waves at Fern and Rob, buys lunch from Salad Taylor.

### Shirley
Retired math teacher, older and skinny, white hair, pink windbreaker. Lives in the Wilma apartments. Jogs the river path every single day in her own funny shuffle, elbows out behind her, tiny quick steps. Monday, Wednesday, Friday and Sunday she stops on the way back to talk to Walt. Tuesday she goes round again in the evening. Saturday evening she jogs down to the market instead, is the last one looking round the stalls before dark, and jogs home. Thursday evening she leads the run club, and June and Ivy go at her pace. Friday she sees the movie.
Sees every day: Walt. Thursdays: June and Ivy.

### Walt
Retired, a widower, white beard and a cane. He sits on the river bench all day and most of the night, and he's the one who ordered the pizza. Everybody stops by. His days are his own though: a coffee most mornings, a book some afternoons, and the lunch Salad Taylor brings him on Tuesday, Thursday and Saturday.
Sees every day: Shirley, Salad Taylor with his lunch, Leah, anyone walking the river path.

### Raven
Works the Wilma box office and concessions at night, studies printmaking at the university by day. Goth, all black, pale, long black hair with a purple shine. Class up the hill Monday to Thursday, then on to work. Friday she sketches on the river bench by the Wilma before her shift, Saturday she goes to the market first thing for Wren's prints and then looks in the bookshop window. Every show night she takes a break out front with a coffee, next to Dex. Sunday is her day off: lunch by the river and the arcade at night.
Sees every day: Dex. Sells Leah, Shirley, Julie and Salad Taylor their tickets.

### Dex
Runs sound at the Wilma for the shows and movie nights. Dark hoodie, beard. Works Tuesday to Saturday from the afternoon to after midnight and takes his break out front with Raven. Saturday he walks down to the market before work. He learned sound at Montana State in Bozeman, so on game day he's in Bobcat gold with a blue jacket while the Wilma's crowd is in maroon. Monday he walks in with Sam and plays games all morning. Friday after the show he gets a last game in at the arcade. Sunday he watches the surfers from the far bank.
Sees every day: Raven. Mondays: Sam.

### Sam
Opens the arcade and works the bar until the evening, apron on behind the bar. Tuesday he grabs a coffee and drinks it by the SBG window on the way in, Friday he stops at Basal. Wednesday is his day off and he watches the surfers. Saturday he's off at half past five with Lou on the late shift, so he goes home and then walks up to the Griz game in his number 12 jersey. Sunday he works the whole day and closes early.
Sees every day: Lou at shift change, the arcade regulars.

### Lou
Takes over the arcade bar for the late shift and closes up. Curly black hair. Works Monday to Saturday, and all day Wednesday when Sam's off. Thursday he eats a Basal takeout at the arcade window before his shift. Saturday he looks round the market at midday on his way to his shift. Sunday off, reading on the river bench.
Sees every day: Sam, the arcade regulars, Dev.

### Wren
Illustrator. Plum colored hair, teal shirt. Draws at Basal and on the benches and plays at the arcade most evenings. Monday it's coffee, then sketching next to Walt, then the arcade. Tuesday she draws on the river bench by the Wilma. Saturday she sells her prints at the market all day, at the stall between Julie's and Hazel's, stays on after Julie has gone, and walks home when it packs up at dark. Friday she goes to the movie.
Sees often: Julie, Walt, Lou. Saturdays: Hazel, and Raven who comes for the prints.

### Mina
Runs the front of Shakespeare Books. Married to Ray, mom to Pip and Theo. They live east along the river. Works the counter weekdays, takes a coffee out front on Wednesday, works the Sunday afternoon shift. Friday night is the movies with Ray. Saturday the four of them go round the market, then the kids play at the plaza by the carousel, they eat on the bench and all walk up to the Griz game.
Sees every day: Pip and Theo after school, Ray, Leah.

### Ray
Carpenter, works on houses out of town, Mina's husband. Leaves early every weekday heading east and comes home in the evening. Tuesday night he plays at the arcade, Wednesday he watches the surfers from the far bank on the way home, Friday it's the movies with Mina. Saturday is the market and the park with the family, and the Griz game that night. Sunday he takes a coffee to the bridge and watches the surfers in the evening.

### Pip
Mina and Ray's daughter, eight. After school she walks to the bookshop with her brother and does her homework in the back until Mina's done, then they all walk home. Wednesday they look in the bookshop windows first. Saturdays she goes round the market with everyone and then plays at the plaza by the carousel, and that night it's the Griz game, in a number 8 jersey with a pennant. Sundays she goes to work with her mom.

### Theo
Mina and Ray's son, six. Goes everywhere a step behind Pip, to the Griz game on Saturday night too, in a number 6 jersey with a pennant of his own.

### Lena
Works at SBG. Lives along the river to the west with her dog Juniper, a little red dog with pointy ears. Walks Juniper on the river path every morning and every night, and Juniper goes to work with her. Wednesday is her day off and their long walk across town and back. Sunday lunch on the river bench by the Wilma.
Sees every day: Juniper, and Walt as she passes.

### June
Manages Runner's Edge. Light hair, teal shirt at work, green running top and shorts to run. Runs the lower path every morning before she opens. Thursday she leads the run club from the Wilma lobby, at Shirley's pace. Saturday after she locks up she watches the surfers from the bank and then walks up to the Griz game in a maroon tee. Sunday she watches the surfers.
Sees Thursdays: Shirley and Ivy. Most days: Kai, who works her mornings.

### Ivy
University student. Studies at Basal, reads on the river benches and runs with the club on Thursdays. Saturday she shops at Runner's Edge, has a coffee at Basal and goes round the market in the early evening on her way up the hill to the Griz game. Friday night the movies.

### Dev
University student, computer science. Lives at the arcade. Eats a Basal takeout at the arcade window on Wednesday, shops at SBG on Thursday, stays until closing on Friday. Saturday it's the arcade, then the market at sunset, just after Julie has packed up, on his way to the show at the Wilma.

### Nora
University student, wildlife biology. Watches the river from the bridge in the mornings for the birds, and the surfers in the afternoons, from both banks. Friday the movies. Saturday she's down early to watch the wave through the morning, then stops at the market in the afternoon, watches the river from the bridge at dusk and goes up to the Griz game.

### Fern
Professor at the university, rides in along the lower path every weekday, over the bridge and out west, and home again. Helmet on. Saturday a short ride, and that night she and Rob walk up to the Griz game from either side of town, her in a maroon jacket and him in Bobcat blue. Sunday off.
Partner: Rob.

### Rob
Nurse at the hospital, Fern's partner. Trained as a nurse at Montana State in Bozeman. Rides out to his shifts, nights on Tuesday and Wednesday. Saturday he rides home in the early afternoon and walks in from the west side to the Griz game that night in his blue and gold Bobcat jersey, number 41, the one Bobcat in the stand.

### Hazel
Grows vegetables and cut flowers on a small farm out west of town, off the end of the lower path. Older, long grey hair under a straw hat, a rust plaid shirt, and a green apron at her stall. Saturday is her day in town: she walks in early with the week's picking, sets up the farm stall at the market next to Wren and sells all day, until the light goes, the last one there with Wren, then packs up and walks home in the dusk. She studied crops at Montana State years ago, so her Saturday plaid is Bobcat blue and gold while the rest of the market is in maroon. The rest of the week she comes in when the farm lets her. Tuesday and Friday it's a coffee at Basal, Thursday the bookshop and an hour reading on a park bench, Sunday the surfers from the far bank and a sit by the carousel. Monday and Wednesday she stays on the farm.
Sees Saturdays: Wren and Julie at the stalls, and half the town across her table. Tuesdays and Fridays: Salad Taylor and Julie at Basal. Thursdays: Mina at the bookshop.

### The Saturday market
All day Saturday there's a market on the lawn by the carousel, from eight in the morning until the sunset is over at half past nine: Julie with the bread from Basal, Wren with her prints, Hazel with vegetables and flowers. They set up from about seven. Julie is the one who goes early: she packs the bread away at a quarter to eight, when Salad Taylor has come down from Basal for her, and the two of them walk off at eight to the Griz game. Wren and Hazel pack up as it gets dark and are gone by a quarter to ten. People come and go all day. Raven comes first thing, Mina, Ray, Pip and Theo mid morning, Lou at midday on his way to the arcade, Dex in the afternoon before work, Nora after him on her way back from the wave and Ivy in the early evening. At sunset Dev stops on his way to the show and Shirley jogs down, the last one there. The stalls are in `market.js`, and they stand only while whoever runs each one is behind it.

### The river
Their weeks are in `river-life.js`.

**Gus** is retired and fly fishes nearly every day for most of the day at his spot west of the bridge, with a cooler for his trout. **Dale** is a mail carrier who fishes at the bend some afternoons and Sunday mornings and lets his go. **Kai** surfs Brennan's Wave most days and works mornings at Runner's Edge. **Mia**, a nursing student, and **Leo**, who bartends across the river, surf some evenings. **Jess** plays the wave in her kayak some mornings. **Bo** and **Cy** are brother and sister raft guides who float a trip down through town from nine to seven every day.

### Up on the L
Wednesday and Saturday evenings three pilots from the paragliding club hike up above the L, launch one after another around sunset, work the ridge and glide out west over town. Their evenings are in `paragliders.js`.

### Inside the arcade
Rae, Jo and Ash are the arcade regulars, at the cabinets and the pinball on their own hours. Rae comes after work most evenings and stays late Fridays, and has Tuesdays and Sundays off. Jo, a student, comes in the afternoons after class, late on Fridays, and skips Wednesdays and Saturdays. Ash plays evenings, all day Saturday and Sunday afternoon, and never Thursday or Friday. They're all in on Monday nights. When their hours are up they finish their game and walk out the door.

## the activities

Everything anyone does, what it looks like, and what they wear for it. Inside ones take the person through a door or off the edge of town.

| Activity | What it looks like | Clothes |
| --- | --- | --- |
| home, work, shop, coffee, class, games, show, away | Through a door or off the edge of town | An apron at Basal and the arcade, dark work clothes at the Wilma, a nicer shirt for a show |
| stand, talk | Standing, facing whoever they're with |
| window | Facing a shop window |
| sit | On a bench, facing out |
| read, sketch | On a bench with a book or a sketchbook held up |
| cup | Standing with a coffee, carrying it there |
| eat | On a bench with a Basal takeout box on the lap, taking bites, carrying the bag there |
| eatStand | Standing with a sandwich, taking bites |
| deliver | Holding out a Basal bag | Apron |
| watchSurf | Standing on a bank looking at the wave |
| watchRiver | At the bridge rail looking at the water |
| sweep | Sweeping with a broom | Apron |
| break | Out front of work with a coffee | Work clothes |
| vend | Standing behind a stall at the Saturday market | An apron for Julie and Hazel |
| browse | Standing in front of the stalls, looking |
| play | Hopping about at the plaza |
| porch | By the cabin door watching Scout |
| jog | Jogging, arms pumping. Shirley's is a shuffle with her elbows out | Running clothes |
| bike | Riding the grid bike, in the bike lane at the front of the path | A helmet for Fern and Rob, none for Steve |
| dog | Walking a dog on the leash, the dog out in front | Dog walking clothes |
| scout | Leah walking Scout on the leash | Dog walking clothes |
| game | In the stand at the Griz game, through the stadium gate beside Main Hall | Game day clothes, which everybody has on all Saturday, and a pennant for Pip and Theo |

In the evening anyone with a jacket puts it on.

## game day

The Griz play at home every Saturday night, all year, kickoff at a quarter past nine and the final whistle at a quarter to eleven. The schedule is in `game-schedule.js`. The flags go up on the lamp posts along University Avenue at eight that morning with a GO GRIZ banner across the bottom of the avenue, and come down once the last fan is home.

Washington-Grizzly Stadium stands next door to Main Hall, under Mount Sentinel: a bowl with a stand of seats, a press box and four light towers. A walk runs across the campus lawn from the top of the avenue to its gate. Tapping the stadium, or the button on the university's card, opens a card that says what's going on there: an ordinary day, the flags up, the crowd arriving, the game with who's in the stand, or everyone on the way home. From just before the game until the stand has emptied the towers and the press box are lit and the stand is full.

Everybody in town has game day clothes of their own in `wardrobe.js` and wears them all Saturday, from five in the morning until five on Sunday morning, whatever they're doing: at the market, at the arcade, behind a counter with the apron over the top. Only a run and a dog walk keep their own clothes. Most are in Griz maroon and silver, no two alike: jerseys with a number for Sam, Lou, Ash, Leo, Pip and Theo, and jackets, plaids, stripes, vests, collars and tees for the rest. Pip and Theo carry a pennant. Three went to Montana State and wear Bobcat blue and gold instead: Rob, who trained as a nurse there, Dex, who learned sound there, and Hazel, who studied crops there. The Taylor who walks around town keeps the light blue hoodie.

Nobody is made up for the crowd. Thirteen people go, each with the game in their own Saturday in `week-plan.js`, after whatever else their Saturday holds. Everyone else keeps their Saturday: Wren and Hazel at their stalls until dark, Lou, Dex and Raven at work.

| Who | Their Saturday before the game |
| --- | --- |
| Salad Taylor and Julie | He shuts Basal at six and walks down to the market, she packs up the bread at a quarter to eight, and they leave the lawn together at eight |
| Steve | Back from his ride at five, walks in from the west side |
| Sam | Off at half past five, home first, Lou has the late shift |
| Mina, Ray, Pip and Theo | Round the market mid morning, the plaza by the carousel and a meal on the bench, then up the avenue, the first ones there |
| June | Locks up Runner's Edge and watches the surfers first |
| Ivy | Shopping, a coffee and the market in the early evening |
| Nora | The wave in the morning, the market in the afternoon, then the bridge at dusk |
| Fern and Rob | Home from their rides in the early afternoon, and they walk, from either side of town, helmets left at home with the bikes |

Everyone is through the gate before kickoff and comes out after the whistle. On the way there and back the crowd takes the whole of the avenue, four lanes up and four down, and the gate walk three thin rows.

## where people go

Doors: the Wilma, Runner's Edge, Basal, Shakespeare Books, SBG, the arcade, the cabin, the university up University Avenue and the stadium gate beside it. Ways out of town: both ends of the sidewalk, the river path and the lower path. Spots: the shop windows, out front of Basal and the Wilma, the river benches including Walt's, the park benches, the grass bank above the water, the bridge rail, the far bank by the wave, the plaza, behind and in front of the three market stalls, the cabin door and the ends of the river path where joggers turn round.

People keep to the walkways: the sidewalk, the river path, the lower path, the bridge, University Avenue, the cabin trail, the walk across the campus lawn to the stadium gate and the park path, with two short ways off the park path to the front of the market stalls. Each walkway has two lanes. On the sidewalk they're either side of the middle. On the river path and the lower path both lanes keep to the front, clear of the benches and the surfers waiting their turn. Bikes have their own lane at the front edge. Two people walking the same way close together step aside to pass or walk alongside.
