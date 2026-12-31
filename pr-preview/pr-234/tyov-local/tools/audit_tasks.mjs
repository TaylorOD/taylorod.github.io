// Lists prompts whose sentences tell you to change a Skill, Resource, Character, Memory or Mark
// but where the task reader found nothing for that word. For checking the patterns by eye.
//   node tools/audit_tasks.mjs > runs/audit.txt
import { readFileSync } from "node:fs";
import * as E from "../app/engine.js";

const D = JSON.parse(readFileSync(new URL("../data/book.json", import.meta.url), "utf8"));
const B = E.indexBook(D.book);
const VERB = /\b(lose|losing|create|check|gain|take|kill|destroy|strike|cross|remove|erase|forget|add|convert|replace|turn)\b/i;
const WORDS = { skill: /skill/i, resource: /resource/i, character: /character|mortal|immortal/i, memory: /memor/i, mark: /\bmark\b/i, diary: /diary/i };
const KINDS = {
  skill: ["checkSkill", "gainSkill", "loseSkill"], resource: ["gainResource", "loseResource", "loseAnyResource"],
  character: ["newMortal", "newImmortal", "killMortal", "killChar"], memory: ["loseMemory", "loseSlot", "addSlot"], mark: ["gainMark"], diary: ["loseDiary"],
};
let n = 0;
for (const e of E.allEntries(B)) {
  const kinds = new Set(E.detectTasks(e.text).map((t) => t.kind));
  const miss = [];
  for (const s of e.text.replace(/\s+/g, " ").split(/(?<=[.?!])\s+/)) {
    if (!VERB.test(s)) continue;
    for (const [w, re] of Object.entries(WORDS)) if (re.test(s) && !KINDS[w].some((k) => kinds.has(k))) miss.push(`${w}: ${s}`);
  }
  if (miss.length) { n++; console.log(`\n${e.id} [${[...kinds].join(", ")}]\n  ${miss.join("\n  ")}`); }
}
console.log(`\n${n} entries to look at`);
