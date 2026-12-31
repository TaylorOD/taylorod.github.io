// Plays one whole game in the real app in Edge, clicking the same buttons a person would.
// The dice are seeded (the same as tools/sim.mjs), so a plan written from the simulator's
// prompt list lines up with the game. Anything the plan leaves out is played by a plain
// default player, so this also works as a smoke test with no plan at all.
//   node tools/play_run.mjs <plan.mjs | seed> [outdir]
// Writes the chronicle, the sheet and a log into runs/ (git ignores it, it holds book text).
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const PORT = Number(process.env.PORT || 8798);

const arg = process.argv[2] || "1";
const plan = /^\d+$/.test(arg) ? { seed: Number(arg) } : (await import(pathToFileURL(path.resolve(arg)))).default;
const outdir = path.resolve(process.argv[3] || path.join(root, "runs", plan.id || `seed${plan.seed}`));
mkdirSync(outdir, { recursive: true });

const NAMES = ["Wenna", "Old Tomas", "Isaut", "Brother Ciarán", "Marguerite", "Hal the carter", "Josefa", "Pim", "Agathe", "Ruy", "Neve", "Corwin", "Dagny", "Ottoline", "Sab"];
const THINGS = ["a locked chest", "a farm by the river", "a debt owed by a bishop", "a cellar in the old town", "a ledger of names", "a ring of keys", "a ship's share", "a reliquary"];
const SKILLS = ["Patience", "Lying to priests", "Reading old hands", "Climbing walls", "Bargaining", "Going unseen", "Forgery"];
const pool = (list, used) => list.find((x) => !used.has(x)) || list[used.size % list.length] + " " + used.size;

const v = Object.assign({
  name: `Seed ${plan.seed}`,
  first: "I was born, and lived, and it was ordinary.",
  mortals: ["Ana, my sister", "Bertil, a friend from the docks", "Coll, a rival"],
  skills: ["Swimming", "Carpentry", "Haggling"],
  resources: ["My father's knife", "A small boat", "A room above the tannery"],
  exps: ["Ana taught me to swim.", "Bertil and I built the boat.", "Coll wanted my room."],
  maker: "The Stranger, a vampire who came on a ship",
  mark: "My eyes shine in the dark, I keep my hood low",
  made: "The Stranger drank from me on the pier and I woke changed.",
}, plan.vampire || {});
const settings = Object.assign({ shuffle: false, playOn: false, journal: false, start: "" }, plan.settings || {});

const log = [];
const say = (s) => { log.push(s); console.log(s); };

// the app's own server, on a port the tests don't use
const server = spawn("python", ["start.py", "--port", String(PORT), "--no-browser"], { cwd: root, stdio: "ignore" });
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (let i = 0; i < 50; i++) {
    try { await fetch(`http://127.0.0.1:${PORT}/app/`); break; } catch { await new Promise((r) => setTimeout(r, 200)); }
  }
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${m.text()} ${m.location()?.url || ""}`); });
  page.on("requestfailed", (r) => errors.push(`failed ${r.url()} ${r.failure()?.errorText}`));
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  // same PRNG as tools/sim.mjs, set before the app loads
  await page.addInitScript((seed) => {
    let a = seed >>> 0;
    Math.random = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    if (localStorage.getItem("tyov-theme") == null) localStorage.setItem("tyov-theme", "light");
  }, plan.seed);
  await page.goto(`http://127.0.0.1:${PORT}/app/`);
  await page.evaluate(() => localStorage.removeItem("tyov-local-game"));
  await page.reload();
  await page.locator("#create h2").filter({ hasText: "Who were you?" }).waitFor();

  // ---- creation, through the wizard
  const next = page.locator("#c-next");
  const addAll = async (ph, values) => {
    const box = page.getByPlaceholder(ph, { exact: true });
    for (const x of values) { await box.fill(x); await box.press("Enter"); }
  };
  await page.locator("#create input.wide").fill(v.name);
  await page.locator("#create textarea").first().fill(v.first);
  await next.click();
  await addAll("Name, a few words about them…", v.mortals);
  await next.click();
  await addAll("A Skill…", v.skills);
  await addAll("A Resource…", v.resources);
  await next.click();
  const tas = page.locator("#create textarea");
  for (let i = 0; i < 3; i++) await tas.nth(i).fill(v.exps[i]);
  await next.click();
  await addAll("Name, what they are…", [v.maker]);
  await addAll("A Mark, and how you hide it…", [v.mark]);
  await page.locator("#create textarea").fill(v.made);
  await next.click();
  for (const [k, label] of [["journal", "Journaling game"], ["shuffle", "Shuffle in"], ["playOn", "Play on to 135"]]) {
    const box = page.locator("#create label", { hasText: label }).locator("input");
    if ((await box.isChecked()) !== settings[k]) await box.click();
  }
  if (settings.start) await page.locator("#create label", { hasText: "Start with" }).locator("select").selectOption(settings.start);
  await next.click();
  await page.locator("#prompt-key").waitFor();

  const T = () => page.evaluate(() => {
    const { S, E } = window.tyov;
    const c = S.current;
    return {
      key: c ? E.promptLabel(c) : null, text: c?.text, gameOver: !!c?.gameOver, over: S.over, overReason: S.overReason,
      tasks: E.currentTasks(S).map((t) => ({ ...t, done: E.taskDone(S, t.kind), opt: E.taskOptions(S.sheet, t.kind) })).map((t) => ({
        kind: t.kind, n: t.n, done: t.done, mode: t.opt.mode, substitute: !!t.opt.substitute,
        items: (t.opt.items || []).map((x) => (typeof x === "number" ? x : x.name)),
      })),
      aging: E.agingDue(S), since: S.sinceAged, noExp: !!S.noExp,
      mindFull: E.mindFull(S.sheet), diary: E.diaryOpen(S.sheet) ? S.sheet.diary.memories.length : -1,
      mortals: E.livingChars(S.sheet, false).map((c) => c.name),
      memories: S.sheet.memories.map((m) => (m ? m.exps.length : 0)),
    };
  });

  const usedNames = new Set(), usedThings = new Set(), usedSkills = new Set();
  const short = (n) => (n || "").split(/[,;]/)[0].trim().slice(0, 40);
  let turn = 0;
  const sims = plan.expect || null;     // keys from the simulator, to check the dice line up

  while (turn < 220) {
    let t = await T();
    if (!t.key) break;
    turn++;
    const p = (plan.turns && (plan.turns[turn] || plan.turns[t.key])) || {};
    if (sims && sims[turn - 1] && sims[turn - 1] !== t.key) say(`!! turn ${turn}: landed on ${t.key}, the plan expected ${sims[turn - 1]}`);
    say(`\n#${turn} ${t.key}${t.gameOver ? " [ends the game]" : ""}`);
    if (process.env.SHOTS && (plan.shots || []).includes(turn)) await page.locator("#play").screenshot({ path: path.join(outdir, `turn${turn}.png`) });

    // ---- the prompt's changes
    const picks = p.picks || {};
    for (const k of p.extra || []) {
      await page.locator("#tasks .other select").selectOption(k);
      say(`   added by hand: ${k}`);
    }
    for (let guard = 0; guard < 20; guard++) {
      t = await T();
      const open = (k) => t.tasks.findIndex((x) => x.done < x.n && (!k || x.kind === k));
      let i = -1;
      for (const k of p.first || []) if (i < 0) i = open(k);
      if (i < 0) i = open();
      if (i < 0 || t.over) break;
      const task = t.tasks[i];
      const card = page.locator("#tasks .task").nth(i);
      const want = [].concat(picks[task.kind] ?? []);
      const choice = want[task.done];
      if (choice === "skip" || task.mode === "none") {
        say(`   ${task.kind}: doesn't apply${task.mode === "none" ? " (nothing to do)" : ""}`);
        await card.getByRole("button", { name: "doesn't apply" }).click();
        continue;
      }
      if (task.mode === "gameOver") {
        say(`   ${task.kind}: GAME OVER, nothing left`);
        await card.getByRole("button", { name: "End the game here" }).click();
        break;
      }
      if (task.mode === "add") {
        const used = task.kind === "gainSkill" ? usedSkills : /Mortal|Immortal/.test(task.kind) ? usedNames : usedThings;
        const list = task.kind === "gainSkill" ? SKILLS : /Mortal|Immortal/.test(task.kind) ? NAMES : THINGS;
        const text = (choice && choice.name) || choice || pool(list, used);
        used.add(text);
        await card.locator("input").fill(text);
        if (task.kind === "newChar") await card.locator("select").selectOption(choice && choice.immortal ? "1" : "");
        await card.getByRole("button", { name: "Add" }).click();
        say(`   ${task.kind}: + ${text}`);
        continue;
      }
      if (task.mode === "addSlot" || task.mode === "loseDiary") {
        await card.locator(".task-body button").first().click();
        say(`   ${task.kind}`);
        continue;
      }
      // pick from a list: the plan's choice by name, or the first one
      let idx = 0;
      if (choice != null) {
        const j = task.items.findIndex((x) => (typeof x === "number" ? x === choice : x.toLowerCase().startsWith(String(choice).toLowerCase())));
        if (j >= 0) idx = j; else say(`   ?? plan wanted "${choice}" for ${task.kind}, not there, took the first`);
      } else if (task.kind === "killMortal" || task.kind === "killChar") {
        idx = 0;
      }
      const label = task.mode === "killAll" ? task.items.join("; ") : task.items[idx];
      await card.locator(".task-body button").nth(idx).click();
      say(`   ${task.kind}${task.substitute ? " (substituted)" : ""}: ${typeof label === "number" ? "slot " + (label + 1) : label}`);
    }

    t = await T();
    // ---- a mortal dying of old age, when it's due
    if (t.aging && !t.over) {
      const who = plan.aging && plan.aging[turn];
      const btn = who ? page.locator("#aging button", { hasText: short(who) + " dies" }) : null;
      if (btn && await btn.count()) { await btn.click(); say(`   old age: ${who} dies`); }
      else if (!who && t.since >= 12 && t.mortals.length) { await page.locator("#aging button").first().click(); say(`   old age: ${short(t.mortals[0])} dies`); }
      else await page.locator("#aging button", { hasText: "Not yet" }).click();
    }

    // ---- the Experience
    let exp = p.exp || `${t.key}: ${(t.text || "").replace(/\s+/g, " ").slice(0, 70)}…`;
    t = await T();
    if (p.noExp && !t.noExp) await page.locator("#no-exp").check();
    if (t.noExp && p.exp) say(`   ?? the prompt says no Experience, the plan wrote one`);
    if (p.noExp || t.noExp) say(`   no Experience`);
    else {
      t = await T();
      if (t.mindFull) {
        // make room: the plan's choice, else move the oldest into the Diary, else forget it
        const how = p.makeRoom || (t.diary >= 0 && t.diary < 4 ? "diary" : t.diary < 0 ? "diary" : "forget");
        const slot = p.room ?? 0;
        const card = page.locator("#mind-full .mem");
        const c0 = card.nth(slot);
        if (how === "diary") {
          await c0.getByRole("button", { name: "To diary" }).click();
          const desc = page.locator("#mind-full .diary-form input");
          if (await desc.count()) { await desc.fill(plan.diary || "a cheap notebook bound in oilcloth"); await desc.press("Enter"); }
          else await page.locator("#mind-full .diary-form button.primary").click();
          say(`   mind full: Memory ${slot + 1} into the Diary`);
        } else {
          await c0.getByRole("button", { name: "Forget" }).click();
          await c0.getByRole("button", { name: "Forget" }).click();
          say(`   mind full: forgot Memory ${slot + 1}`);
        }
      }
      await page.locator("#exp-draft").fill(exp);
      if (p.target != null) await page.locator("#exp-target").selectOption({ index: 0 }).then(() =>
        page.locator("#exp-target").selectOption(String(p.target).startsWith("new") ? String(p.target) : `m${p.target}`)).catch(() => say(`   ?? memory ${p.target} has no room`));
    }
    if (p.journal) await page.locator("#draft").fill(p.journal);
    await page.locator("#btn-record").click();
    t = await T();
    if (t.key) { say(`!! could not record on ${t.key}: ${await page.locator("#toast").textContent()}`); break; }
    if (t.over) { say(`\nGAME OVER: ${t.overReason}`); break; }
    await page.locator("#btn-roll").click();
    t = await T();
    if (t.over && !t.key) { say(`
GAME OVER: ${t.overReason}`); break; }
  }

  const out = await page.evaluate(() => ({ chron: window.tyov.E.chronicleText(window.tyov.S), state: window.tyov.S }));
  writeFileSync(path.join(outdir, "chronicle.txt"), out.chron);
  writeFileSync(path.join(outdir, "state.json"), JSON.stringify(out.state, null, 2));
  await page.screenshot({ path: path.join(outdir, "end.png"), fullPage: true });
  if (errors.length) say(`\n!! page errors:\n${errors.join("\n")}`);
  say(`\n${turn} prompts played`);
  writeFileSync(path.join(outdir, "log.txt"), log.join("\n"));
} finally {
  await browser.close();
  server.kill();
}
