# Thousand Year Old Vampire: local journal

A personal app for playing Tim Hutchings' *Thousand Year Old Vampire* on your own computer, from your own purchased copy of the book. It reads the prompts from the itch.io text-only file and shows the matching page of the art PDF beside your writing.

The book's text, PDFs and page images never go into git: `data/` and `book/` are ignored, along with every `.pdf` and `.txt` file.

## Start it

```bash
python3 tyov-local/start.py
```

The first run:

1. sets up a private Python environment in `tyov-local/.venv` and installs PyMuPDF (needs internet once),
2. finds the book in `~/Downloads`, including one folder level down,
3. builds `tyov-local/data/`,
4. serves the app at http://127.0.0.1:8765/app/ and opens it.

Later runs skip straight to step 4 and work offline. Press Ctrl+C to stop. The server only listens on 127.0.0.1, so nothing else on the network can reach it.

Your game is saved automatically in the browser. Use **Save** to download a `.json` copy and **Load** to restore one.

## Rebuild the data (for example after re-downloading the book)

```bash
python3 tyov-local/start.py --rebuild
```

If the files aren't in Downloads:

```bash
python3 tyov-local/start.py --rebuild --from /path/to/folder
```

To pick files exactly, or render sharper pages:

```bash
python3 tyov-local/start.py --rebuild --txt FILE.txt --art FILE.pdf --dpi 220
```

Page images are only re-rendered when the PDF or the DPI changes. Add `--force` to re-render anyway.

A rebuild writes a report to `data/inspect.txt`. It lists every PDF found, its page count, whether its text can be extracted, which pages are full art, and which page each prompt set is on. Any prompt that couldn't be matched by text is flagged there as a guess.

## What the build does

- `tools/extract_prompts.py` reads the text-only file. It extracts the main prompts 1–80, the alternative prompts 1–40, the Jessie Rainbow, Bellisario & Faebrooke and Jackson Tegu prompts, and alternate starts A–E and endings A–E. It also handles the book's quirks: the duplicated `4b.` line inside 4a, and the repeated letters at alternative 40 and Faebrooke 74. If the structure doesn't match the book, it stops with an error.
- `tools/build_book.py` checks each PDF. It uses the single pages PDF as the art layout (or the largest one if that is missing), unless you name one with `--art`. It matches each entry to its page by text, including entries that run onto the next page. Every page is rendered to `data/pages/pNNNN.jpg`, so the browser never has to open the PDF itself.

## Fixing a wrong page

Under the page, open **Wrong page?** and use ‹ › to find the right page. Then click **Use this page for …**. Tick **shift the later prompts** to move every later entry in the same set by the same number of pages, which helps when a whole run is off. Fixes are kept in `data/overrides.json` and survive rebuilds. **Reset** undoes a fix.

## Playing

It plays like the book. Every word of the book you see comes from your own files.

**Making a vampire.** A new game walks you through the book's Vampire Creation in six steps, with the book's own pages beside each one: who they were and a first Experience, at least three mortals, three Skills and three Resources, three more Experiences, the Immortal who made you with a Mark and how it happened, then how you want to play. You can't move on until each step is done, so you start with all five Memories filled like the book says.

**Each prompt.** Write a journal entry if you're playing the journaling game, then write the Experience and pick which Memory it goes in. You can't roll until it's recorded. When all five Memories are full you have to forget one or move one into your Diary first.

**What the prompt asks for.** The app reads the prompt and offers the matching actions: check a Skill, lose a Resource, gain a Skill, Resource or Mark, lose a Mark, create a Character (mortal, immortal or your pick), someone dies, every mortal dies, lose a Memory, lose the Diary. A list like "gain a Skill or a Resource" offers each one. `node tools/audit_tasks.mjs` lists entries that mention a game word the reader found nothing for, which is how the misses get found. Some prompts only ask for something in some cases, so each action has a "doesn't apply" button, and "Something else?" adds any action the app missed.

**Running out.** Following the book, with no Skill left to check you lose a Resource instead, and with no Resource to lose you check a Skill instead. If you can't do either, the game ends and you write your vampire's end in the last entry.

**Memory slots.** A few prompts take a slot away, add one, or mark one. Losing a slot forgets whatever was in it. Edit on a Memory lets you write a note on its slot.

**Fixes to the text file.** Your text file repeats 22a as 22b. The build notices entries like that and takes the real text from the PDF, and lists what it fixed in `data/inspect.txt`.

**The Diary.** Use "To diary" on a Memory to start one. You describe it and it goes on your Resources. It holds four Memories, you can only have one, Memories in it can't grow, and losing it (as a Resource or by a prompt) loses everything in it.

**Time.** Every few prompts the app asks whether a mortal has died of old age.

**Memories are fixed.** Experiences show as text once written. Edit is there for mistakes, since the book only lets prompts change Memories.

**Rules.** The Rules menu under the page jumps to any section of the book's rules. The page goes back to your prompt with Back to prompt.

**Moving.** Roll d10 minus d6 and move that many prompts, forward or back, never below prompt 1. A zero keeps you on the same prompt for its next entry, and landing on a spent prompt moves you on to the next unspent one.

**Endings.** A prompt that says the game is over ends it once you record it. On a prompt like that you can choose an alternate ending instead.

**Options.** Shuffle in alternatives, Play on to 135, and the journaling game can be changed any time. An alternate start is picked on the last creation step and played in place of 1a. The Version menu appears on any prompt that has another version, and Move by hand jumps to any prompt or ending.

**Keys.** Left and right arrows turn pages when you're not typing. Ctrl+Z undoes. Click the page to enlarge it, and click again for actual size.

## Tags

The game words in each prompt (Skill, Resource, Character, Mark, Memory, Experience, Diary, Prompt) are in bold, and the prompt's tags show under it, like Skill · check. Click a tag, or the Prompts button, to see every entry with that tag. Pick more tags to narrow it down, or type words to search.

## The look

The page follows the printed book: a withdrawn library volume. The header is the cover, with green bookcloth, marbled paper and a red framed label. The play page has the coral frame of the rules pages, prompt numbers sit in a Greek key medallion, and prompts are set in a narrow hand like the prompt pages. What a prompt asks for is typed on a grey slip, rolls are pencilled in the margin, the record sheet has hand lettered maroon headings, and a finished game gets a WITHDRAWN stamp.

Dark mode follows the photocopied credits page: black grit, pale ink, and the typed notes as pale paper scraps. Pick Light, Dark or Match this computer under Options.

The art in `app/art/` is all drawn fresh as SVG in that spirit (the marbling and cloth are made from noise). Nothing in it is taken from the book. The fonts in `app/fonts/` are EB Garamond, Grenze, MedievalSharp and Reenie Beanie (SIL Open Font License) and Special Elite (Apache License), with their licenses next to them.

## The rules and the code

[RULES.md](RULES.md) lists the rules the app follows, R1 to R16, in plain words. All of them live in `app/engine.js`, which has no page code in it. `app/app.js` only draws the screen and calls the engine. Each rule number shows up in the engine and in the tests, so you can follow a rule from the list to its code and its check.

## Tests

You need Node. Once:

```
npm install
```

Then:

```
npm test
npm run test:browser
```

`npm test` checks the engine against a small made up book, plus your real `data/book.json` if it's there (counts, page matching, and 30 random games played to the end). `npm run test:browser` starts the app and plays it in Edge at desktop and phone sizes: it makes a vampire through the screens, plays turns, ends a game and uses the Diary. Screenshots land in `test-results/`, which git ignores, since they show book pages.

## Playing whole games by script

```
node tools/sim.mjs 7 --shuffle --playon
node tools/play_run.mjs 7
node tools/play_run.mjs runs/plans/mine.mjs
```

`sim.mjs` rolls seeded dice through the engine and lists every prompt that game will land on, with what each one asks for. `play_run.mjs` plays that same game in the real app in Edge with the same dice, clicking what a person would. Give it a seed and it plays with plain default choices, or give it a plan (a module with the vampire, Experiences and picks for each turn) to play a game you wrote. The chronicle, sheet, log and a screenshot go in `runs/`, which git ignores since they hold prompt text.
