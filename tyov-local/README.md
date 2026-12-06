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

- **Moving:** roll d10 − d6. You never go below prompt 1. A zero keeps you on the same prompt for its next entry, and landing on a spent prompt moves you on to the next unspent one.
- **Prompts and endings:** a prompt that says "The game is over." ends the game once you record it. On a prompt like that you can choose an alternate ending instead.
- **Options and New game:** set **Shuffle in alternatives** and **Play on to 135**, and on a new game pick an alternate start, which is played in place of 1a.
- **Version:** this dropdown appears on any prompt that has an alternative or an additional version.
- **Move by hand:** jump to any prompt or use any alternate ending.
- **Keys:** ← → turn pages when you're not typing. Ctrl+Z (⌘Z on a Mac) undoes. Click the page to enlarge it, and click again for actual size.
