// Checks the book data built from your own files (data/book.json).
// It's skipped when the data isn't there, for example on a fresh clone.
// Nothing here contains text from the book: it only counts and compares.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as E from "../app/engine.js";

const file = fileURLToPath(new URL("../data/book.json", import.meta.url));
const have = existsSync(file);
const D = have ? JSON.parse(readFileSync(file, "utf8")) : null;
const opts = { skip: have ? false : "no data/book.json yet (run start.py)" };

// What the book holds, set by set.
const EXPECT = {
  main: { lo: 1, hi: 80, entries: 222 },
  alternative: { lo: 1, hi: 40, entries: 72 },
  rainbow: { lo: 41, hi: 45, entries: 14 },
  faebrooke: { lo: 46, hi: 74, entries: 79 },
  tegu: { lo: 74, hi: 135, entries: 99 },
};
const entries = () => Object.entries(D.book.sets).flatMap(([sid, st]) => st.prompts.flatMap((p) => p.entries.map((e) => ({ sid, p, e }))));

describe("your book data", opts, () => {
  test("every set has every prompt number and the right number of entries", () => {
    for (const [sid, x] of Object.entries(EXPECT)) {
      const ps = D.book.sets[sid].prompts;
      const nums = ps.map((p) => p.num);
      for (let n = x.lo; n <= x.hi; n++) assert.ok(nums.includes(n), `${sid} is missing prompt ${n}`);
      assert.equal(ps.reduce((a, p) => a + p.entries.length, 0), x.entries, `${sid} entry count`);
    }
  });

  test("main prompts 1 to 71 have three entries and 72 to 80 have one", () => {
    for (const p of D.book.sets.main.prompts) assert.equal(p.entries.length, p.num <= 71 ? 3 : 1, `main ${p.num}`);
  });

  test("five alternate starts and five alternate endings", () => {
    assert.deepEqual(D.book.starts.map((s) => s.key), ["A", "B", "C", "D", "E"]);
    assert.deepEqual(D.book.endings.map((s) => s.key), ["A", "B", "C", "D", "E"]);
  });

  test("main prompts 72 to 80 all end the game", () => {
    for (const p of D.book.sets.main.prompts) {
      assert.equal(p.entries[0].gameOver, p.num >= 72, `main ${p.num}`);
    }
  });

  test("no prompt repeats one of its own entries", () => {
    for (const { sid, p } of entries()) {
      const seen = new Set();
      for (const e of p.entries) {
        const k = e.text.replace(/\s+/g, " ").trim();
        assert.ok(!seen.has(k), `${sid} ${p.num}: an entry repeats (${e.key})`);
        seen.add(k);
      }
    }
  });

  test("the text file's copied 22b was replaced from the PDF", () => {
    const p = D.book.sets.main.prompts.find((x) => x.num === 22);
    assert.equal(p.entries[1].fromPdf, true);
    assert.notEqual(p.entries[1].text, p.entries[0].text);
  });

  test("no entry is empty", () => {
    for (const { sid, e } of entries()) assert.ok(e.text.trim().length > 10, `${sid} ${e.key} is empty`);
  });

  test("every entry, start and ending has a page, matched by text", () => {
    if (!D.art.pages) return;
    for (const key of E.indexBook(D.book).order) {
      const m = D.pageMap[key];
      assert.ok(m && m.pages.length, `${key} has no page`);
      assert.equal(m.how, "text", `${key} was only guessed`);
      for (const pg of m.pages) assert.ok(pg >= 1 && pg <= D.art.pages, `${key} page ${pg} out of range`);
    }
  });

  test("pages run in book order within each set", () => {
    if (!D.art.pages) return;
    const order = E.indexBook(D.book).order;
    let last = { set: null, page: 0 };
    for (const key of order) {
      const set = key.split(":")[0];
      const pg = D.pageMap[key].pages[0];
      if (set === last.set) assert.ok(pg >= last.page, `${key} is on page ${pg}, before the entry before it`);
      last = { set, page: pg };
    }
  });

  test("the rules sections were found, in order, before the prompts", () => {
    const secs = D.rules.sections;
    for (const t of ["Memories", "Diary", "Skills", "Resources", "Characters", "Marks", "Vampire Creation", "Playing the Game", "The Game Ends"]) {
      assert.ok(secs.some((s) => s.title === t), `rules section ${t}`);
    }
    for (let i = 1; i < secs.length; i++) assert.ok(secs[i].page >= secs[i - 1].page, `${secs[i].title} out of order`);
    assert.ok(secs.every((s) => s.page < D.pageMap["main:1a"].pages[0]));
  });

  test("reading the prompts never fails, and finds something in most of them", () => {
    const all = entries();
    const withTasks = all.filter(({ e }) => E.detectTasks(e.text).length).length;
    assert.ok(withTasks / all.length > 0.6, `only ${withTasks} of ${all.length} entries had an action found`);
  });

  test("the prompts that change Memory slots are read as slot changes", () => {
    const get = (n, l) => D.book.sets.main.prompts.find((p) => p.num === n).entries.find((e) => e.key === `${n}${l}`);
    const kinds = (e) => E.detectTasks(e.text).map((t) => t.kind);
    assert.ok(kinds(get(22, "c")).includes("loseSlot"));
    assert.ok(!kinds(get(22, "c")).includes("loseMemory"));
    assert.ok(kinds(get(41, "a")).includes("loseSlot"));
    assert.ok(kinds(get(52, "a")).includes("addSlot"));
  });

  test("every keyword is used somewhere, and the busy ones a lot", () => {
    const c = E.tagCounts(E.indexBook(D.book));
    for (const k of E.KEYWORDS) assert.ok(c[k.key] > 0, `${k.label} is never used`);
    for (const k of ["skill", "resource", "character"]) assert.ok(c[k] > 100, `${k} only ${c[k]}`);
    assert.equal(c.end, 9 + D.book.endings.length);
  });

  test("a whole game can be played on the real book with random dice", () => {
    const B = E.indexBook(D.book);
    for (let seed = 1; seed <= 30; seed++) {
      let x = seed;
      const rand = () => ((x = (x * 16807) % 2147483647) / 2147483647);
      const S = E.newState();
      S.phase = "play";
      S.sheet.memories = [0, 1, 2, 3, 4].map(() => ({ exps: ["start"] }));
      S.settings.playOn = seed % 2 === 0;
      E.land(S, B, 1, null);
      let turns = 0;
      while (!S.over && turns < 400) {
        if (E.mindFull(S.sheet)) E.forgetMemory(S.sheet, 0);
        assert.ok(E.record(S, { exp: `turn ${turns}`, target: E.expTargets(S.sheet)[0].value }).ok);
        if (S.over) break;
        E.roll(S, B, E.rollDice(rand));
        turns++;
      }
      assert.ok(S.over, `seed ${seed} never ended`);
      assert.ok(S.chronicle.length > 1);
    }
  });
});
