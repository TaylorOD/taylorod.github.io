// Lists the prompts a game will meet for a given dice seed, so a run can be planned and then
// played for real in the app with the same dice (see tools/play_run.mjs).
//   node tools/sim.mjs <seed> [--shuffle] [--playon] [--start A]  > runs/NN.prompts.txt
// Reads your own data/book.json. The output holds book text, so keep it in runs/ (git ignores it).
import { readFileSync } from "node:fs";
import * as E from "../app/engine.js";

export function seeded(seed) {
  // mulberry32: small, fast and the same in Node and the browser
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function simulate(book, seed, settings) {
  const B = E.indexBook(book);
  const real = Math.random;
  Math.random = seeded(seed);
  try {
    const S = E.newState();
    Object.assign(S.settings, settings);
    // a sheet good enough to start; the path through the book doesn't depend on it
    S.sheet.name = "sim";
    S.sheet.memories = [0, 1, 2, 3, 4].map(() => ({ exps: ["x"] }));
    S.sheet.characters = [1, 2, 3].map((i) => ({ name: `m${i}` })).concat([{ name: "maker", immortal: true }]);
    S.sheet.skills = [1, 2, 3].map((i) => ({ name: `s${i}` }));
    S.sheet.resources = [1, 2, 3].map((i) => ({ name: `r${i}` }));
    S.sheet.marks = [{ name: "mark" }];
    E.beginPlay(S, B);
    const turns = [];
    while (S.current && turns.length < 200) {
      const c = S.current;
      turns.push({ n: turns.length + 1, key: E.promptLabel(c), set: c.kind === "prompt" ? c.set : c.kind, roll: c.roll ? E.rollText(c.roll) : "", text: c.text, gameOver: c.gameOver, tasks: E.detectTasks(c.text) });
      E.record(S, { noExp: true });
      if (S.over) break;
      E.roll(S, B);
    }
    return { turns, over: S.overReason };
  } finally {
    Math.random = real;
  }
}

if (process.argv[1] && process.argv[1].endsWith("sim.mjs")) {
  const args = process.argv.slice(2);
  const seed = Number(args[0] || 1);
  const settings = { shuffle: args.includes("--shuffle"), playOn: args.includes("--playon"), start: args.includes("--start") ? args[args.indexOf("--start") + 1] : "" };
  const D = JSON.parse(readFileSync(new URL("../data/book.json", import.meta.url), "utf8"));
  const { turns, over } = simulate(D.book, seed, settings);
  console.log(`seed ${seed} ${JSON.stringify(settings)}: ${turns.length} prompts, then: ${over || "an ending was chosen"}`);
  for (const t of turns) {
    console.log(`\n#${t.n} ${t.key} (${t.set})${t.roll ? " " + t.roll : ""}${t.gameOver ? " [ENDS]" : ""}`);
    console.log(t.text);
    if (t.tasks.length) console.log("asks: " + t.tasks.map((x) => x.kind + (x.n > 1 ? "x" + x.n : "")).join(", "));
  }
}
