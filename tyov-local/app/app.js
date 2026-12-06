/* Thousand Year Old Vampire, local journal.
   Reads data/book.json (built from your own copy of the book by tools/build_book.py)
   and the page images in data/pages/. Your game is kept in this browser's localStorage.
   Only game mechanics live in this file. Every word of the book shown in the app comes
   from your own files at run time. */
"use strict";

const SAVE_KEY = "tyov-local-game";
const OVR_KEY = "tyov-local-page-overrides";
const MAX_MAIN = 80, MAX_PLAYON = 135;
const MEM_SLOTS = 5, MEM_EXPS = 3, DIARY_SIZE = 4;
const SETS = {
  main: { label: "Main prompts", lo: 1, hi: 80 },
  alternative: { label: "Alternative", lo: 1, hi: 40 },
  rainbow: { label: "Jessie Rainbow", lo: 41, hi: 45 },
  faebrooke: { label: "Bellisario & Faebrooke", lo: 46, hi: 74 },
  tegu: { label: "Jackson Tegu", lo: 74, hi: 135 },
};
const SET_ORDER = Object.keys(SETS);

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false && k !== "checked" && k !== "disabled") continue;
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k in n && typeof v !== "string") n[k] = v;
    else n.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) n.append(c);
  return n;
};

let BOOK = null;        // book.json
let IDX = {};           // IDX[set][num] = prompt
let ORDER = [];         // map keys in book order (for shifting fixes)
let overrides = {};     // mapKey -> [pages]
let S = null;           // game state
let history = [];       // undo snapshots
let view = { page: 1, pages: [], manual: false };
const ui = { diaryFor: null, editMem: null };   // passing UI state, not saved

/* ------------------------------------------------------------------ state */
function blankSheet() {
  return {
    name: "",
    memories: Array(MEM_SLOTS).fill(null),
    diary: null,
    skills: [], resources: [], characters: [], marks: [], forgotten: [],
    slotNotes: [],
  };
}
function newState() {
  return {
    v: 2,
    phase: "create",
    step: 0,
    settings: { shuffle: false, playOn: false, journal: true, start: "" },
    pos: 1,
    current: null,
    used: {},
    choice: {},
    over: false,
    overReason: "",
    draft: "",
    expDraft: "",
    noExp: false,
    tasksDone: {},
    extraTasks: [],
    sinceAged: 0,
    sheet: blankSheet(),
    chronicle: [],
    lastRoll: null,
  };
}
function migrate(g) {
  const s = Object.assign(newState(), g);
  s.settings = Object.assign(newState().settings, g.settings || {});
  s.sheet = Object.assign(blankSheet(), g.sheet || {});
  if (!g.v || g.v < 2) s.phase = "play";
  s.v = 2;
  if (s.sheet.diary && s.sheet.diary.desc == null) s.sheet.diary.desc = "";
  if (!Array.isArray(s.sheet.slotNotes)) s.sheet.slotNotes = [];
  return s;
}
const snap = () => JSON.stringify(S);
function checkpoint() {
  history.push(snap());
  if (history.length > 200) history.shift();
}
function undo() {
  if (!history.length) return toast("Nothing to undo");
  S = JSON.parse(history.pop());
  persist();
  renderAll(true);
  toast("Undone");
}
let saveTimer = null;
function persist(soon) {
  clearTimeout(saveTimer);
  const go = () => localStorage.setItem(SAVE_KEY, snap());
  if (soon) saveTimer = setTimeout(go, 300); else go();
}

/* ------------------------------------------------------------------ book */
function indexBook() {
  IDX = {};
  ORDER = [];
  for (const sid of SET_ORDER) {
    IDX[sid] = {};
    for (const p of BOOK.book.sets[sid]?.prompts || []) {
      IDX[sid][p.num] = p;
      for (const e of p.entries) ORDER.push(`${sid}:${e.key}`);
    }
  }
  for (const s of BOOK.book.starts) ORDER.push(`start:${s.key}`);
  for (const s of BOOK.book.endings) ORDER.push(`end:${s.key}`);
}
const rulePage = (title, fallback) =>
  BOOK.rules?.sections?.find((s) => s.title === title)?.page || fallback || BOOK.rules?.start || 1;
const maxPos = () => (S.settings.playOn ? MAX_PLAYON : MAX_MAIN);
const versionsAt = (pos) => SET_ORDER.filter((sid) => IDX[sid][pos]);
const defaultVersion = (pos) => (IDX.main[pos] ? "main" : "tegu");
const activeVersion = (pos) => S.choice[pos] || defaultVersion(pos);
const usedOf = (sid, pos) => S.used[`${sid}:${pos}`] || 0;
const left = (sid, pos) => (IDX[sid][pos] ? IDX[sid][pos].entries.length - usedOf(sid, pos) : 0);
const isSpent = (pos) => left(activeVersion(pos), pos) <= 0;

function entryFor(sid, pos, roll) {
  const p = IDX[sid][pos];
  const e = p.entries[Math.min(usedOf(sid, pos), p.entries.length - 1)];
  return { kind: "prompt", set: sid, pos, key: e.key, mapKey: `${sid}:${e.key}`, text: e.text, gameOver: e.gameOver, roll };
}
function land(pos, roll) {
  if (!S.choice[pos] && S.settings.shuffle) {
    const open = versionsAt(pos).filter((sid) => left(sid, pos) > 0);
    if (open.length > 1) S.choice[pos] = open[Math.floor(Math.random() * open.length)];
  }
  S.pos = pos;
  S.current = entryFor(activeVersion(pos), pos, roll);
  S.tasksDone = {};
  S.extraTasks = [];
  S.noExp = false;
}
const d = (n) => 1 + Math.floor(Math.random() * n);

/* ------------------------------------------------------------------ sheet helpers */
const sh = () => S.sheet;
const liveSkills = () => sh().skills.filter((x) => !x.lost);
const uncheckedSkills = () => liveSkills().filter((x) => !x.checked);
const liveResources = () => sh().resources.filter((x) => !x.lost);
const livingChars = (immortal) => sh().characters.filter((c) => !c.gone && (immortal == null || !!c.immortal === immortal));
const mindMemories = () => sh().memories.map((m, i) => (m ? i : -1)).filter((i) => i >= 0);
const diaryOpen = () => sh().diary && !sh().diary.lost;

function forgetMemory(i, how) {
  const m = sh().memories[i];
  if (!m) return;
  sh().forgotten.push({ exps: m.exps, how: how || "forgotten" });
  sh().memories[i] = null;
}
function loseSlot(i) {
  const s = sh();
  if (s.memories[i]) forgetMemory(i, "lost with its Memory slot");
  s.memories.splice(i, 1);
  s.slotNotes.splice(i, 1);
}
function addSlot() {
  sh().memories.push(null);
}
function moveToDiary(i, desc) {
  const s = sh(), m = s.memories[i];
  if (!m) return;
  if (!diaryOpen()) {
    s.diary = { desc, lost: false, memories: [] };
    s.resources.push({ name: `Diary: ${desc}`, diary: true });
  }
  s.diary.memories.push(m);
  s.memories[i] = null;
}
function loseDiary() {
  const s = sh();
  if (!diaryOpen()) return;
  s.diary.lost = true;
  for (const m of s.diary.memories) s.forgotten.push({ exps: m.exps, how: "lost with the diary" });
  for (const r of s.resources) if (r.diary && !r.lost) r.lost = true;
}
function loseResource(r) {
  if (r.diary) loseDiary();
  r.lost = true;
}
function endGame(reason) {
  S.over = true;
  S.overReason = reason;
}

/* ------------------------------------------------------------------ what a prompt asks for */
// Reads the prompt's own words for the usual instructions, so the matching tools come up.
const NUM = { a: 1, an: 1, one: 1, another: 1, the: 1, two: 2, three: 3, four: 4 };
const Q = "(a|an|one|two|three|four|another|the)?\\s*";
const PATTERNS = [
  ["checkSkill", new RegExp(`\\bcheck ${Q}(?:of your |unchecked )?skills?\\b`, "g")],
  ["loseSkill", new RegExp(`\\b(?:lose|strike out) ${Q}(?:checked or unchecked |checked |unchecked )?skills?\\b`, "g")],
  ["loseResource", new RegExp(`\\b(?:lose|strike out) ${Q}(?:of your )?resources?\\b`, "g")],
  ["gainResource", new RegExp(`\\b(?:create|gain|take|add|acquire) ${Q}(?:new |stationary |prestigious |additional )*resources?\\b`, "g")],
  ["gainSkill", new RegExp(`\\b(?:create|gain|take|add|learn) ${Q}(?:new )?skills?\\b`, "g")],
  ["newMortal", new RegExp(`\\b(?:create|introduce|add) ${Q}(?:new )?mortals?\\b`, "g")],
  ["newImmortal", new RegExp(`\\b(?:create|introduce|add) ${Q}(?:new )?immortals?\\b`, "g")],
  ["gainMark", new RegExp(`\\b(?:create|gain|take|add|receive) ${Q}(?:new )?marks?\\b`, "g")],
  ["killMortal", new RegExp(`\\b(?:kill|strike out|destroy|murder) ${Q}(?:beloved |friendly |other )*mortals?(?: characters?)?\\b`, "g")],
  ["killChar", new RegExp(`\\b(?:kill|strike out|destroy|lose) ${Q}(?:beloved |friendly |mortal |immortal )*(?:characters?|mortals?)\\b`, "g")],
  ["loseSlot", new RegExp(`\\blose ${Q}memory slots?\\b`, "g")],
  ["addSlot", new RegExp(`\\b(?:create|gain|add) ${Q}(?:additional |extra |new )?memory slots?\\b`, "g")],
  ["loseMemory", new RegExp(`\\b(?:lose|forget|strike out) ${Q}memor(?:y|ies)\\b(?! slot)`, "g")],
  ["loseDiary", /\blose (?:your |the )?diary\b/g],
];
const TASK_LABEL = {
  checkSkill: "Check a Skill", loseSkill: "Lose a Skill", loseResource: "Lose a Resource",
  gainResource: "Gain a Resource", gainSkill: "Gain a Skill", newMortal: "Create a mortal Character",
  newImmortal: "Create an immortal Character", gainMark: "Gain a Mark", killMortal: "A mortal Character dies",
  killChar: "A Character dies or is lost",
  loseMemory: "Lose a Memory", loseDiary: "Lose the Diary",
  loseSlot: "Lose a Memory slot", addSlot: "Gain a Memory slot",
};
function detectTasks(text) {
  const t = text.toLowerCase().replace(/\s+/g, " ");
  const found = new Map();
  for (const [kind, re] of PATTERNS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(t))) {
      const n = NUM[m[1]] || 1;
      found.set(kind, Math.max(found.get(kind) || 0, n));
    }
  }
  if (found.has("killMortal")) found.delete("killChar");
  return [...found].map(([kind, n]) => ({ kind, n }));
}
function currentTasks() {
  if (!S.current) return [];
  const t = detectTasks(S.current.text);
  for (const k of S.extraTasks) {
    const have = t.find((x) => x.kind === k);
    if (have) have.n++; else t.push({ kind: k, n: 1, extra: true });
  }
  return t;
}
function did(kind) {
  S.tasksDone[kind] = (S.tasksDone[kind] || 0) + 1;
}

/* ------------------------------------------------------------------ actions */
function doRoll() {
  if (S.over || S.current || S.phase !== "play") return;
  checkpoint();
  const d10 = d(10), d6 = d(6), move = d10 - d6;
  let target = Math.max(1, S.pos + move);
  const hi = maxPos();
  if (target > hi) target = hi;
  const roll = { d10, d6, move, from: S.pos, landed: target };
  while (target <= hi && isSpent(target)) target++;
  S.lastRoll = roll;
  if (target > hi) {
    endGame("Every prompt is spent.");
    S.current = null;
  } else {
    roll.to = target;
    land(target, roll);
  }
  view.manual = false;
  persist();
  renderAll(true);
}

function expTarget() {
  return $("exp-target").value;
}
function doRecord() {
  if (!S.current) return;
  const exp = $("exp-draft").value.trim();
  const journal = $("draft").value;
  const noExp = $("no-exp").checked;
  const target = expTarget();
  if (!noExp) {
    if (!exp) return toast("Write the Experience first. Every prompt makes one unless it says otherwise.");
    if (!target) return toast("No room for it. Forget a Memory or move one into your Diary first.");
  }
  checkpoint();
  const c = S.current;
  let memNo = null;
  if (!noExp) {
    const s = sh();
    if (target.startsWith("new")) {
      memNo = +target.slice(3);
      s.memories[memNo] = { exps: [exp] };
    } else {
      memNo = +target.slice(1);
      s.memories[memNo].exps.push(exp);
    }
  }
  if (c.kind === "prompt") S.used[`${c.set}:${c.pos}`] = usedOf(c.set, c.pos) + 1;
  if (c.kind === "start") S.used["main:1"] = Math.max(usedOf("main", 1), 1);
  S.chronicle.push({
    kind: c.kind, set: c.set || null, key: c.key, mapKey: c.mapKey, roll: c.roll || null,
    prompt: c.text, text: journal, experience: noExp ? "" : exp, memory: memNo,
    at: new Date().toISOString(),
  });
  if (c.gameOver) endGame("The prompt ended the game.");
  S.sinceAged++;
  S.current = null;
  S.draft = "";
  S.expDraft = "";
  S.noExp = false;
  $("draft").value = "";
  $("exp-draft").value = "";
  persist();
  renderAll(false);
  toast(S.over ? "The game is over." : "Recorded. Roll when you're ready.");
}

/* Asks for a second click instead of using a blocking dialog. */
const armed = {};
function confirmInline(key, msg) {
  if (armed[key] && Date.now() - armed[key] < 4000) { delete armed[key]; return true; }
  armed[key] = Date.now();
  toast(msg + " Click again to confirm.");
  return false;
}

function changeVersion(sid) {
  const c = S.current;
  if (!c || c.kind !== "prompt" || sid === c.set) return;
  checkpoint();
  S.choice[c.pos] = sid;
  S.current = entryFor(sid, c.pos, c.roll);
  S.tasksDone = {};
  persist();
  renderAll(true);
}
function useEnding(key) {
  const e = BOOK.book.endings.find((x) => x.key === key);
  if (!e || (S.over && !S.current)) return;
  checkpoint();
  S.current = { kind: "ending", key: e.key, mapKey: `end:${e.key}`, text: e.text, gameOver: e.gameOver, replaces: S.current };
  S.tasksDone = {};
  view.manual = false;
  persist();
  renderAll(true);
}
function gotoPrompt(n) {
  n = Math.round(Number(n));
  if (!(n >= 1 && n <= maxPos())) return toast(`Choose a prompt from 1 to ${maxPos()}`);
  if (S.over) return toast("The game is over. Undo or start a new game.");
  checkpoint();
  let t = n;
  while (t <= maxPos() && isSpent(t)) t++;
  if (t > maxPos()) { history.pop(); return toast("That prompt and every one after it are spent"); }
  S.lastRoll = null;
  land(t, null);
  view.manual = false;
  persist();
  renderAll(true);
}

/* ------------------------------------------------------------------ vampire creation */
// The steps follow the book's Vampire Creation section. Its page is shown beside each step.
const STEPS = [
  {
    title: "Who were you?",
    hint: "Picture a person from the distant past who will become your vampire. Name them, then write one Experience that sums up their mortal life. It goes in your first Memory.",
    page: () => rulePage("Vampire Creation"),
    ok: () => sh().name.trim() && memText(0),
    body: () => [
      field("Name", el("input", { class: "wide" }), () => sh().name, (v) => { sh().name = v; renderSheet(); refreshCreateNav(); }),
      memField(0, "Your life before: who, when, where"),
    ],
  },
  {
    title: "The people in your life",
    hint: "Make at least three mortals your vampire knows: family, lovers, friends, enemies, mentors. Give each a name and a few words.",
    page: () => rulePage("Vampire Creation"),
    ok: () => livingChars(false).length >= 3,
    body: () => [
      count(livingChars(false).length, 3, "mortals"),
      listEditor(sh().characters, { filter: (c) => !c.immortal, make: (name) => ({ name, immortal: false, gone: false }), placeholder: "Name, a few words about them" }),
    ],
  },
  {
    title: "Skills and Resources",
    hint: "Three Skills that fit their station in life, and three Resources they own while still mortal. A Resource can be a knife or a fleet.",
    page: () => rulePage("Vampire Creation"),
    ok: () => liveSkills().length >= 3 && liveResources().length >= 3,
    body: () => [
      el("h4", {}, "Skills ", count(liveSkills().length, 3)),
      listEditor(sh().skills, { make: (name) => ({ name }), placeholder: "A Skill" }),
      el("h4", {}, "Resources ", count(liveResources().length, 3)),
      listEditor(sh().resources, { make: (name) => ({ name }), placeholder: "A Resource" }),
    ],
  },
  {
    title: "Three Experiences",
    hint: "Write three more Experiences, each in its own Memory. Each one should tie two of your traits together, like a person and a thing you own.",
    page: () => rulePage("Vampire Creation"),
    ok: () => memText(1) && memText(2) && memText(3),
    body: () => [traitChips(), memField(1, "Memory 2"), memField(2, "Memory 3"), memField(3, "Memory 4")],
  },
  {
    title: "The one who made you",
    hint: "Create the Immortal who turned you, a Mark your vampire now bears, and an Experience telling how you became a creature of the night. That Experience fills your fifth Memory.",
    page: () => rulePage("Vampire Creation") + 1,
    ok: () => livingChars(true).length >= 1 && sh().marks.length >= 1 && memText(4),
    body: () => [
      el("h4", {}, "Your maker ", count(livingChars(true).length, 1)),
      listEditor(sh().characters, { filter: (c) => c.immortal, make: (name) => ({ name, immortal: true, gone: false }), placeholder: "Name, what they are" }),
      el("h4", {}, "Mark ", count(sh().marks.length, 1)),
      listEditor(sh().marks, { make: (name) => ({ name }), placeholder: "A Mark, and how you hide it" }),
      memField(4, "How you were made"),
    ],
  },
  {
    title: "How you'll play",
    hint: "Your vampire is ready: three Skills, three Resources, a Mark, mortals, an Immortal and an Experience in each of five Memories. Pick how to play, then begin at the first prompt.",
    page: () => rulePage("Playing the Game"),
    ok: () => true,
    body: () => [
      checkField("Journaling game: write a journal entry as well as the Experience for each prompt", "journal"),
      checkField("Shuffle in the alternative and additional prompts the first time you land on a prompt", "shuffle"),
      checkField("Play on to 135 with Jackson Tegu's prompts after 80", "playOn"),
      el("label", { class: "lbl" }, "Start with ", startPicker()),
      el("p", { class: "small", id: "start-preview" }),
    ],
  },
];
const memText = (i) => (sh().memories[i]?.exps[0] || "").trim();
function field(label, input, get, set) {
  return el("label", { class: "lbl" }, label, bindText(input, get, set));
}
function memField(i, label) {
  const ta = el("textarea", { class: "wide", rows: 3, placeholder: "I…" });
  return field(label, ta, () => memText(i), (v) => {
    sh().memories[i] = v.trim() ? { exps: [v] } : null;
    renderSheet();
    refreshCreateNav();
  });
}
function count(have, need, what) {
  return el("span", { class: have >= need ? "count ok" : "count" }, `${have} of ${need}${what ? " " + what : ""}`);
}
function checkField(label, key) {
  return el("label", { class: "check" }, el("input", {
    type: "checkbox", checked: !!S.settings[key],
    onchange: (e) => { S.settings[key] = e.target.checked; persist(); },
  }), " " + label);
}
function startPicker() {
  const sel = el("select", {
    onchange: (e) => { S.settings.start = e.target.value; persist(); previewStart(); },
  }, el("option", { value: "" }, "Prompt 1"),
  ...BOOK.book.starts.map((s) => el("option", { value: s.key }, `Alternate start ${s.key} (in place of 1a)`)));
  sel.value = S.settings.start || "";
  setTimeout(previewStart);
  return sel;
}
function previewStart() {
  const s = BOOK.book.starts.find((x) => x.key === S.settings.start);
  const p = $("start-preview");
  if (p) p.textContent = s ? s.text : "";
}
function traitChips() {
  const s = sh();
  const names = [...s.characters.map((c) => c.name), ...s.skills.map((x) => x.name), ...s.resources.map((x) => x.name)].filter(Boolean);
  return el("div", { class: "chips" }, names.map((n) => el("span", { class: "chip" }, n)));
}
function listEditor(list, { filter = () => true, make, placeholder }) {
  const rows = [];
  list.forEach((it, i) => {
    if (!filter(it)) return;
    rows.push(el("li", {},
      bindText(el("input", { type: "text", "aria-label": placeholder }), () => it.name, (v) => { it.name = v; renderSheet(); }),
      el("button", { onclick: () => { checkpoint(); list.splice(i, 1); persist(); renderSheet(); renderCreate(); }, "aria-label": "Remove" }, "✕")));
  });
  const add = el("input", { type: "text", placeholder: placeholder + "…" });
  const doAdd = () => {
    const v = add.value.trim();
    if (!v) return;
    checkpoint();
    list.push(make(v));
    persist();
    renderSheet();
    renderCreate();
    document.querySelector(`#create input[placeholder="${CSS.escape(placeholder)}…"]`)?.focus();
  };
  add.addEventListener("keydown", (e) => { if (e.key === "Enter") doAdd(); });
  rows.push(el("li", { class: "add" }, add, el("button", { onclick: doAdd }, "Add")));
  return el("ul", { class: "items" }, rows);
}
function renderCreate() {
  const st = STEPS[S.step];
  const box = $("create");
  box.replaceChildren(
    el("div", { class: "steps" }, STEPS.map((x, i) => el("span", { class: i === S.step ? "on" : i < S.step ? "done" : "" }, String(i + 1)))),
    el("h2", {}, st.title),
    el("p", { class: "hint" }, st.hint),
    el("div", { class: "create-body" }, st.body()),
    el("div", { class: "actions" },
      el("button", { id: "c-back", disabled: S.step === 0, onclick: () => goStep(-1) }, "Back"),
      el("button", { id: "c-next", class: "primary", onclick: () => (S.step === STEPS.length - 1 ? beginPlay() : goStep(1)) },
        S.step === STEPS.length - 1 ? "Begin the game" : "Next")),
  );
  refreshCreateNav();
}
function refreshCreateNav() {
  const b = $("c-next");
  if (b) b.disabled = !STEPS[S.step].ok();
}
function goStep(n) {
  if (n > 0 && !STEPS[S.step].ok()) return;
  S.step = Math.min(Math.max(0, S.step + n), STEPS.length - 1);
  view.manual = false;
  persist();
  renderAll(true);
}
function beginPlay() {
  checkpoint();
  S.phase = "play";
  const startKey = S.settings.start;
  if (startKey) {
    const s = BOOK.book.starts.find((x) => x.key === startKey);
    S.current = { kind: "start", key: s.key, mapKey: `start:${s.key}`, text: s.text, gameOver: false };
    S.tasksDone = {};
  } else {
    land(1, null);
  }
  view.manual = false;
  persist();
  renderAll(true);
}

/* ------------------------------------------------------------------ rendering: play */
function promptLabel(c) {
  if (!c) return "";
  if (c.kind === "start") return `Start ${c.key}`;
  if (c.kind === "ending") return `Ending ${c.key}`;
  return c.key;
}
function setLabel(c) {
  if (!c) return "";
  if (c.kind === "start") return "Alternate starting prompt";
  if (c.kind === "ending") return "Alternate ending prompt";
  return SETS[c.set].label;
}
function paragraphs(text) {
  return text.split("\n").map((t) => {
    const p = el("p", {}, t);
    if (t.includes("The game is over.")) p.className = "gameover";
    return p;
  });
}
function rollText(r) {
  if (!r) return "";
  const sign = r.move > 0 ? "+" : r.move < 0 ? "−" : "±";
  let s = `d10 ${r.d10} − d6 ${r.d6} = ${sign}${Math.abs(r.move)}`;
  if (r.move === 0) s += " · stay";
  if (r.move < 0 && r.from + r.move < 1) s += " · back to 1";
  if (r.to != null && r.to !== r.landed) s += ` · ${r.landed} spent, on to ${r.to}`;
  return s;
}

function renderPlay(resetDraft) {
  const creating = S.phase === "create";
  $("create").hidden = !creating;
  $("playing").hidden = creating;
  if (creating) return renderCreate();

  const c = S.current;
  $("over-banner").hidden = !S.over;
  $("over-reason").textContent = (S.overReason ? S.overReason + " " : "")
    + (c ? "Narrate your vampire's end in this last entry, then record it." : "Your chronicle is complete. Copy it as text or save the game to keep it.");
  if (c) {
    $("prompt-key").textContent = promptLabel(c);
    $("prompt-set").textContent = setLabel(c);
    $("prompt-text").replaceChildren(...paragraphs(c.text));
  } else if (S.over) {
    $("prompt-key").textContent = "";
    $("prompt-set").textContent = "";
    $("prompt-text").replaceChildren(el("p", {}, "Your vampire's story has ended."));
  } else {
    const last = S.chronicle[S.chronicle.length - 1];
    $("prompt-key").textContent = last ? `${promptLabel(last)} ✓` : "";
    $("prompt-set").textContent = last ? "Recorded" : "";
    $("prompt-text").replaceChildren(el("p", {}, `Roll to move on from prompt ${S.pos}.`));
  }
  $("roll-out").textContent = c && c.roll ? rollText(c.roll) : "";

  // version picker
  const ver = $("ver");
  const vs = c && c.kind === "prompt" ? versionsAt(c.pos) : [];
  $("ver-wrap").hidden = vs.length < 2;
  ver.replaceChildren(...vs.map((sid) => {
    const n = left(sid, c.pos), all = IDX[sid][c.pos].entries.length;
    const o = el("option", { value: sid }, `${SETS[sid].label} ${c.pos} (${n} of ${all} left)`);
    o.disabled = n <= 0 && sid !== c.set;
    return o;
  }));
  if (c && c.kind === "prompt") ver.value = c.set;

  const offerEnd = c && c.kind === "prompt" && c.gameOver;
  $("end-wrap").hidden = !offerEnd;
  fillEndings($("end-pick"), true);
  fillEndings($("end-any"), false);

  $("write").hidden = !c;
  $("journal-wrap").hidden = !S.settings.journal;
  $("btn-record").disabled = !c;
  $("btn-roll").disabled = !!c || S.over;
  $("btn-roll").hidden = !!c;
  $("btn-record").hidden = !c;
  $("goto").max = maxPos();
  if (resetDraft) {
    $("draft").value = S.draft || "";
    $("exp-draft").value = S.expDraft || "";
  }
  $("no-exp").checked = !!S.noExp;
  renderTasks();
  renderAging();
  renderExpTargets();
}
function fillEndings(sel, withBlank) {
  const opts = BOOK.book.endings.map((e) => el("option", { value: e.key }, `${e.key}. ${e.text.slice(0, 60)}…`));
  if (withBlank) opts.unshift(el("option", { value: "" }, "keep this prompt"));
  sel.replaceChildren(...opts);
}

function renderExpTargets() {
  const sel = $("exp-target"), mem = sh().memories;
  const prev = sel.value;
  const opts = [];
  const free = mem.findIndex((m) => !m);
  if (free >= 0) opts.push(el("option", { value: `new${free}` }, `a new Memory (Memory ${free + 1})`));
  mem.forEach((m, i) => {
    if (m && m.exps.length < MEM_EXPS) {
      const first = (m.exps[0] || "").slice(0, 38);
      opts.push(el("option", { value: `m${i}` }, `Memory ${i + 1} (${m.exps.length}/${MEM_EXPS}): ${first}…`));
    }
  });
  if (!opts.length) opts.push(el("option", { value: "" }, "no room in your mind"));
  sel.replaceChildren(...opts);
  if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
  const noExp = $("no-exp").checked;
  sel.disabled = noExp || !opts[0].value;
  $("exp-draft").disabled = noExp;

  // all five full: the book says strike one out, or keep it by moving it to the Diary
  const full = !opts[0].value && !noExp && S.current;
  const box = $("mind-full");
  box.hidden = !full;
  if (full) {
    box.replaceChildren(
      el("p", {}, "Your mind is full. To make room, forget a Memory and everything in it, or move one into your Diary. ",
        el("button", { class: "quiet", onclick: () => showRule("Memories") }, "Rules")),
      ...mindMemories().map((i) => memoryCard(sh().memories[i], i, "mind", true)));
  }
}

function renderAging() {
  const box = $("aging");
  const mortals = livingChars(false);
  const show = S.phase === "play" && !S.over && S.sinceAged >= 4 && mortals.length > 0;
  box.hidden = !show;
  if (!show) return;
  box.replaceChildren(
    el("p", {}, `${S.sinceAged} prompts have passed since a mortal last died of old age. Has someone?`),
    el("div", { class: "btnrow" },
      mortals.map((c) => el("button", {
        onclick: () => { checkpoint(); c.gone = true; c.how = "died of old age"; S.sinceAged = 0; persist(); renderAll(false); },
      }, `${shortName(c.name)} dies`)),
      el("button", { class: "quiet", onclick: () => { checkpoint(); S.sinceAged = 2; persist(); renderAging(); } }, "Not yet")));
}
const shortName = (n) => (n || "").split(/[,;]/)[0].trim().slice(0, 40) || "(unnamed)";

/* The tools for each instruction. Substitutions follow the book: no Skill to check means
   losing a Resource, no Resource to lose means checking a Skill, and having neither ends the game. */
function renderTasks() {
  const box = $("tasks");
  if (!S.current || S.phase !== "play" || S.over) return box.replaceChildren();
  const tasks = currentTasks();
  const all = Object.keys(TASK_LABEL);
  box.replaceChildren(
    el("div", { class: "box tasks" },
      el("div", { class: "tasks-head" }, tasks.length ? "This prompt changes your vampire:" : "Change your vampire as the prompt says:"),
      tasks.map(taskCard),
      el("label", { class: "small other" }, "Something else? ",
        el("select", {
          onchange: (e) => { if (!e.target.value) return; checkpoint(); S.extraTasks.push(e.target.value); persist(); renderTasks(); },
        }, el("option", { value: "" }, "pick a change…"), all.map((k) => el("option", { value: k }, TASK_LABEL[k]))))));
}
function taskCard(t) {
  const done = S.tasksDone[t.kind] || 0;
  const finished = done >= t.n;
  const head = el("div", { class: "task-head" },
    el("span", { class: finished ? "tick on" : "tick" }, finished ? "✓" : "•"),
    el("b", {}, TASK_LABEL[t.kind] + (t.n > 1 ? ` ×${t.n}` : "")),
    done ? el("span", { class: "small" }, ` done ${done}`) : null,
    finished ? null : el("button", {
      class: "quiet skip", title: "For prompts that only ask for this in some cases",
      onclick: () => { checkpoint(); S.tasksDone[t.kind] = t.n; persist(); renderTasks(); },
    }, "doesn't apply"));
  return el("div", { class: "task" + (finished ? " finished" : "") }, head, finished ? null : el("div", { class: "task-body" }, taskBody(t.kind)));
}
function doTask(kind, fn) {
  return () => { checkpoint(); fn(); did(kind); persist(); renderAll(false); };
}
function gameOverButton(why) {
  return [
    el("p", { class: "bad" }, why + " The game is over. ", el("button", { class: "quiet", onclick: () => showRule("The Game Ends", 24) }, "Rules")),
    el("button", { class: "primary", onclick: () => { checkpoint(); endGame(why); persist(); renderAll(false); } }, "End the game here"),
  ];
}
function choices(items, label, fn) {
  return el("div", { class: "btnrow" }, items.map((it) => el("button", { onclick: fn(it) }, label(it))));
}
function adder(kind, placeholder, make) {
  const inp = el("input", { type: "text", placeholder });
  const go = () => {
    const v = inp.value.trim();
    if (!v) return;
    doTask(kind, () => make(v))();
  };
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  return el("div", { class: "adder" }, inp, el("button", { onclick: go }, "Add"));
}
function taskBody(kind) {
  const s = sh();
  switch (kind) {
    case "checkSkill": {
      const sk = uncheckedSkills();
      if (sk.length) return choices(sk, (x) => `☐ ${x.name}`, (x) => doTask(kind, () => { x.checked = true; }));
      const rs = liveResources();
      if (rs.length) return [
        el("p", { class: "bad" }, "No unchecked Skills left, so you lose a Resource instead. Things have gone very badly: narrate the worst outcome."),
        choices(rs, (x) => `✕ ${x.name}`, (x) => doTask(kind, () => loseResource(x)))];
      return gameOverButton("No Skill to check and no Resource to lose.");
    }
    case "loseResource": {
      const rs = liveResources();
      if (rs.length) return choices(rs, (x) => `✕ ${x.name}`, (x) => doTask(kind, () => loseResource(x)));
      const sk = uncheckedSkills();
      if (sk.length) return [
        el("p", { class: "bad" }, "No Resources left, so you check a Skill instead. Things have gone very badly: narrate the worst outcome."),
        choices(sk, (x) => `☐ ${x.name}`, (x) => doTask(kind, () => { x.checked = true; }))];
      return gameOverButton("No Resource to lose and no Skill to check.");
    }
    case "loseSkill": {
      const sk = liveSkills();
      if (sk.length) return choices(sk, (x) => `✕ ${x.name}${x.checked ? " ✓" : ""}`, (x) => doTask(kind, () => { x.lost = true; }));
      return gameOverButton("No Skill to lose.");
    }
    case "gainSkill": return adder(kind, "New Skill", (v) => s.skills.push({ name: v }));
    case "gainResource": return adder(kind, "New Resource", (v) => s.resources.push({ name: v }));
    case "gainMark": return adder(kind, "New Mark", (v) => s.marks.push({ name: v }));
    case "newMortal": return adder(kind, "Name, a few words", (v) => s.characters.push({ name: v, immortal: false, gone: false }));
    case "newImmortal": return adder(kind, "Name, what they are", (v) => s.characters.push({ name: v, immortal: true, gone: false }));
    case "killMortal":
    case "killChar": {
      const cs = livingChars(kind === "killMortal" ? false : null);
      if (!cs.length) return el("p", { class: "small" }, "No living Characters. Create one first if the prompt needs someone.");
      return choices(cs, (c) => `✕ ${shortName(c.name)}${c.immortal ? " (immortal)" : ""}`, (c) => doTask(kind, () => { c.gone = true; c.how = "struck out"; }));
    }
    case "loseMemory": {
      const ms = mindMemories();
      if (!ms.length) return el("p", { class: "small" }, "No Memories left in your mind.");
      return choices(ms, (i) => `Forget Memory ${i + 1}`, (i) => doTask(kind, () => forgetMemory(i, "lost to a prompt")));
    }
    case "loseSlot": {
      const n = s.memories.length;
      if (n <= 1) return el("p", { class: "small" }, "Only one Memory slot left.");
      return choices([...Array(n).keys()],
        (i) => (s.memories[i] ? `Remove slot ${i + 1} (forgets Memory ${i + 1})` : `Remove empty slot ${i + 1}`),
        (i) => doTask(kind, () => loseSlot(i)));
    }
    case "addSlot":
      return el("button", { onclick: doTask(kind, addSlot) }, `Add a Memory slot (you'll have ${s.memories.length + 1})`);
    case "loseDiary":
      if (!diaryOpen()) return el("p", { class: "small" }, "You have no Diary right now.");
      return el("button", { onclick: doTask(kind, loseDiary) }, `Lose the Diary and its ${s.diary.memories.length} Memories`);
  }
  return null;
}

/* ------------------------------------------------------------------ rendering: sheet */
let pendingSnap = null;
function bindText(input, get, set) {
  input.value = get() || "";
  input.addEventListener("focus", () => { pendingSnap = snap(); });
  input.addEventListener("input", () => {
    if (pendingSnap) { history.push(pendingSnap); pendingSnap = null; }
    set(input.value);
    persist(true);
  });
  return input;
}
function act(fn) {
  return () => { checkpoint(); fn(); persist(); renderSheet(); renderExpTargets(); renderTasks(); };
}

function memoryCard(m, i, where, compact) {
  const inDiary = where === "diary";
  const key = `${where}${i}`;
  const editing = ui.editMem === key;
  const exps = m.exps.map((x, j) => editing
    ? bindText(el("textarea", { class: "exp", rows: 2, "aria-label": `Experience ${j + 1}` }), () => m.exps[j], (v) => { m.exps[j] = v; })
    : el("p", { class: "exp-text" }, x || "…"));
  const btns = [];
  if (!inDiary) {
    btns.push(el("button", {
      onclick: () => { ui.diaryFor = ui.diaryFor === i ? null : i; renderSheet(); renderExpTargets(); },
      disabled: diaryOpen() && sh().diary.memories.length >= DIARY_SIZE,
      title: diaryOpen() ? "Write this Memory into your Diary" : "Start a Diary with this Memory",
    }, "To diary"));
    btns.push(el("button", {
      onclick: () => { if (confirmInline(`forget${i}`, `Forget Memory ${i + 1} and every Experience in it?`)) act(() => forgetMemory(i))(); },
    }, "Forget"));
  }
  if (!compact) {
    btns.push(el("button", {
      class: "quiet", title: "The book says Memories only change when a prompt tells you to",
      onclick: () => { ui.editMem = editing ? null : key; renderSheet(); },
    }, editing ? "Done" : "Edit"));
  }
  const note = inDiary ? "" : (sh().slotNotes[i] || "");
  const kids = [
    el("div", { class: "mem-head" },
      el("span", {}, inDiary ? `Diary ${i + 1}` : `Memory ${i + 1} · ${m.exps.length}/${MEM_EXPS}`,
        note && !editing ? el("span", { class: "slot-note" }, note) : null),
      el("span", { class: "btns" }, btns)),
    exps,
  ];
  if (!inDiary && editing) {
    kids.push(el("label", { class: "small slot-edit" }, "Slot note (for prompts that mark a slot) ",
      bindText(el("input", { type: "text", placeholder: "hazy, vast…" }), () => sh().slotNotes[i], (v) => { sh().slotNotes[i] = v; })));
  }
  if (!inDiary && ui.diaryFor === i) kids.push(diaryForm(i));
  return el("div", { class: "mem" }, kids);
}
function diaryForm(i) {
  if (diaryOpen()) {
    return el("div", { class: "diary-form" },
      el("button", { class: "primary", onclick: () => { ui.diaryFor = null; act(() => moveToDiary(i))(); } }, "Write it into the Diary"),
      el("span", { class: "small" }, " It can't gain Experiences once it's in there."));
  }
  const inp = el("input", { type: "text", placeholder: "What is your Diary? (a leather book, painted pots…)" });
  const go = () => {
    const v = inp.value.trim();
    if (!v) return toast("Describe the Diary first");
    ui.diaryFor = null;
    act(() => moveToDiary(i, v))();
  };
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  return el("div", { class: "diary-form" },
    el("p", { class: "small" }, "A Diary holds up to four Memories and counts as a Resource, so it can be lost. You can only have one at a time."),
    inp, el("button", { class: "primary", onclick: go }, "Start the Diary"));
}

function renderSheet() {
  const s = sh();
  const name = $("vamp-name");
  if (document.activeElement !== name) name.value = s.name || "";

  $("memories").replaceChildren(...s.memories.map((m, i) => m ? memoryCard(m, i, "mind") :
    el("div", { class: "mem empty" }, el("span", {}, `Memory ${i + 1} · empty`,
      s.slotNotes[i] ? el("span", { class: "slot-note" }, s.slotNotes[i]) : null))));
  $("mem-count").textContent = `(${s.memories.length}, up to ${MEM_EXPS} Experiences each)`;

  const dbox = $("diary");
  if (!s.diary) {
    dbox.replaceChildren(el("p", { class: "small" }, "No Diary. Use “To diary” on a Memory to start one."));
  } else {
    dbox.replaceChildren(el("div", { class: "diary-box" + (s.diary.lost ? " lost" : "") },
      el("div", { class: "mem-head" },
        el("span", {}, (s.diary.desc ? s.diary.desc + " · " : "") + (s.diary.lost ? "lost" : `${s.diary.memories.length}/${DIARY_SIZE} Memories`)),
        s.diary.lost ? null : el("span", { class: "btns" }, el("button", {
          onclick: () => { if (confirmInline("losediary", "Lose the Diary and every Memory in it?")) act(loseDiary)(); },
        }, "Lose diary"))),
      s.diary.memories.map((m, i) => memoryCard(m, i, "diary"))));
  }

  renderItems("skills", s.skills, "New skill");
  renderItems("resources", s.resources, "New resource");
  renderItems("characters", s.characters, "New character", true);
  renderItems("marks", s.marks, "New mark");

  $("forgotten").replaceChildren(...(s.forgotten.length ? s.forgotten.map((f) =>
    el("li", {}, f.exps.filter(Boolean).join(" / ") || "(empty memory)", el("span", { class: "small" }, ` (${f.how})`)))
    : [el("li", { class: "small" }, "Nothing forgotten yet.")]));
  $("chron-count").textContent = S.chronicle.length ? `(${S.chronicle.length})` : "";
}

function renderItems(id, list, placeholder, isChar) {
  const kind = id;
  const rows = list.map((it, i) => {
    const off = it.lost || it.gone;
    const li = el("li", { class: off ? "off" : "" });
    if (kind === "skills") {
      li.append(el("label", { title: "Checked: you've used it. A Skill is only checked once." }, el("input", {
        type: "checkbox", checked: !!it.checked, disabled: !!it.lost, onchange: act(() => { it.checked = !it.checked; }),
      })));
    }
    li.append(bindText(el("input", { type: "text", "aria-label": placeholder.replace("New ", "") }),
      () => it.name, (v) => { it.name = v; }));
    if (isChar) {
      li.append(el("select", {
        "aria-label": "Mortal or immortal",
        onchange: (ev) => { checkpoint(); it.immortal = ev.target.value === "immortal"; persist(); },
      }, el("option", { value: "mortal", selected: !it.immortal }, "mortal"),
      el("option", { value: "immortal", selected: !!it.immortal }, "immortal")));
    }
    if (kind === "skills" || kind === "resources") {
      li.append(el("label", {}, el("input", {
        type: "checkbox", checked: !!it.lost,
        onchange: act(() => { if (!it.lost && it.diary) loseDiary(); it.lost = !it.lost; }),
      }), "lost"));
    }
    if (isChar) {
      li.append(el("label", {}, el("input", {
        type: "checkbox", checked: !!it.gone, onchange: act(() => { it.gone = !it.gone; if (it.gone && !it.immortal) S.sinceAged = 0; }),
      }), "gone"));
    }
    li.append(el("button", { onclick: act(() => list.splice(i, 1)), title: "Remove (for mistakes; use lost or gone in play)", "aria-label": "Remove" }, "✕"));
    return li;
  });
  const add = el("input", { type: "text", placeholder: `${placeholder}…` });
  const doAdd = () => {
    if (!add.value.trim()) return;
    checkpoint();
    list.push(isChar ? { name: add.value.trim(), immortal: false, gone: false } : { name: add.value.trim() });
    persist();
    renderSheet();
    renderTasks();
    $(id).querySelector("li.add input").focus();
  };
  add.addEventListener("keydown", (e) => { if (e.key === "Enter") doAdd(); });
  rows.push(el("li", { class: "add" }, add, el("button", { onclick: doAdd }, "Add")));
  $(id).replaceChildren(...rows);
}

function renderChronicle() {
  $("chronicle").replaceChildren(...S.chronicle.map((c) => el("li", {},
    el("div", { class: "c-head" }, `${promptLabel(c)} · ${c.kind === "prompt" ? SETS[c.set].label : setLabel(c)}`
      + (c.roll ? ` · ${rollText(c.roll)}` : "")),
    el("div", { class: "c-prompt" }, c.prompt),
    c.experience ? el("div", { class: "c-exp" }, c.experience, el("span", { class: "small" }, c.memory != null ? ` (Memory ${c.memory + 1})` : "")) : null,
    c.text ? el("div", { class: "c-text" }, c.text) : null)));
}

/* ------------------------------------------------------------------ page viewer */
const hasArt = () => BOOK && BOOK.art && BOOK.art.pages > 0;
const pageSrc = (n) => `../data/pages/p${String(n).padStart(4, "0")}.jpg`;
function pagesFor(mapKey) {
  if (!mapKey) return [];
  return overrides[mapKey] || BOOK.pageMap[mapKey]?.pages || [];
}
function viewKey() {
  if (S.phase === "create") return null;
  if (S.current) return S.current.mapKey;
  return S.chronicle.at(-1)?.mapKey || "main:1a";
}
function syncViewToPrompt() {
  if (view.manual) return;
  if (S.phase === "create") {
    const p = STEPS[S.step].page();
    view.pages = [p];
  } else {
    view.pages = pagesFor(viewKey());
  }
  view.page = view.pages[0] || 1;
}
function showRule(title, fallback) {
  view.page = rulePage(title, fallback);
  view.manual = true;
  renderViewer();
  if (window.innerWidth < 820) $("viewer").scrollIntoView({ behavior: "smooth" });
}
function ruleAt(page) {
  const secs = BOOK.rules?.sections || [];
  if (!BOOK.rules || page < BOOK.rules.start || page >= BOOK.rules.end) return null;
  let t = null;
  for (const s of secs) if (s.page <= page) t = s.title;
  return t;
}
function renderViewer() {
  $("viewer").classList.toggle("no-art", !hasArt());
  if (!hasArt()) {
    $("page-label").textContent = "No art PDF was found when the data was built.";
    $("page-for").textContent = "";
    return;
  }
  const total = BOOK.art.pages;
  view.page = Math.min(Math.max(1, view.page), total);
  const img = $("page-img");
  if (img.dataset.page !== String(view.page)) {
    img.src = pageSrc(view.page);
    img.dataset.page = view.page;
    for (const n of [view.page - 1, view.page + 1]) if (n >= 1 && n <= total) new Image().src = pageSrc(n);
  }
  const key = viewKey();
  const rule = ruleAt(view.page);
  $("page-label").textContent = `Page ${view.page} of ${total}` + (BOOK.art.artPages.includes(view.page) ? " · art" : "");
  const rp = $("rules-pick");
  rp.value = rule ? String(rulePage(rule)) : "";
  if (!key) {
    $("page-for").textContent = rule ? `Rules: ${rule}` : "";
    $("page-back").disabled = view.pages.includes(view.page);
    $("fix").hidden = true;
  } else {
    $("fix").hidden = false;
    const label = key.replace(/^[a-z]+:/, "");
    const on = view.pages.includes(view.page);
    const how = overrides[key] ? "fixed by you" : BOOK.pageMap[key]?.how === "guess" ? "best guess" : "";
    $("page-for").textContent = on
      ? `${label}` + (view.pages.length > 1 ? ` (${view.pages.indexOf(view.page) + 1} of ${view.pages.length})` : "") + (how ? ` · ${how}` : "")
      : rule ? `Rules: ${rule}` : `${label} is on p. ${view.pages.join(", ") || "?"}`;
    $("page-back").disabled = on && view.page === view.pages[0];
    $("fix-key").textContent = label;
    $("fix-reset").disabled = !overrides[key];
    $("fix-note").textContent = BOOK.art.hasText
      ? "Pages were matched to prompts by their text."
      : "This PDF has no text layer, so pages were placed by order. Fix any that are off.";
  }
  $("page-back").textContent = S.phase === "create" ? "Back to this step" : "Back to prompt";
  $("page-prev").disabled = view.page <= 1;
  $("page-next").disabled = view.page >= total;
  if (!$("lightbox").hidden) renderLightbox();
}
function fillRulesPicker() {
  const secs = BOOK.rules?.sections || [];
  $("rules-pick").replaceChildren(el("option", { value: "" }, "jump to…"),
    ...secs.map((s) => el("option", { value: String(s.page) }, s.title)));
  $("rules-pick").closest("label").hidden = !secs.length || !hasArt();
}
function step(n) {
  if (!hasArt()) return;
  view.page = Math.min(Math.max(1, view.page + n), BOOK.art.pages);
  view.manual = true;
  renderViewer();
}
function fixPage() {
  const key = viewKey();
  if (!key) return;
  const old = pagesFor(key);
  const delta = view.page - (old[0] || view.page);
  overrides[key] = [view.page];
  let shifted = 0;
  if ($("fix-shift").checked && delta) {
    const sid = key.split(":")[0];
    const i = ORDER.indexOf(key);
    for (const k of ORDER.slice(i + 1)) {
      if (k.split(":")[0] !== sid) continue;
      overrides[k] = pagesFor(k).map((p) => Math.min(Math.max(1, p + delta), BOOK.art.pages));
      shifted++;
    }
  }
  saveOverrides();
  view.pages = pagesFor(key);
  view.manual = false;
  renderViewer();
  toast(`Page ${view.page} set for ${key.replace(/^[a-z]+:/, "")}` + (shifted ? `, ${shifted} later entries shifted` : ""));
}
function resetFix() {
  delete overrides[viewKey()];
  saveOverrides();
  view.manual = false;
  syncViewToPrompt();
  renderViewer();
}
async function saveOverrides() {
  localStorage.setItem(OVR_KEY, JSON.stringify(overrides));
  try {
    const r = await fetch("/api/overrides", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(overrides),
    });
    if (!r.ok) throw new Error(r.status);
  } catch {
    toast("Saved in this browser only (couldn't reach start.py's server)");
  }
}

function openLightbox() {
  if (!hasArt()) return;
  $("lightbox").hidden = false;
  renderLightbox();
  $("lb-close").focus();
}
function renderLightbox() {
  $("lb-img").src = pageSrc(view.page);
  $("lb-label").textContent = `Page ${view.page} of ${BOOK.art.pages}`;
  $("lb-zoom").textContent = $("lightbox").classList.contains("actual") ? "Fit to screen" : "Actual size";
}
function closeLightbox() {
  $("lightbox").hidden = true;
  $("lightbox").classList.remove("actual");
}
function toggleZoom() {
  $("lightbox").classList.toggle("actual");
  renderLightbox();
}

/* ------------------------------------------------------------------ text export, save, load */
function chronicleText() {
  const s = sh(), out = [];
  out.push(`THOUSAND YEAR OLD VAMPIRE${s.name ? ": " + s.name : ""}`, "");
  for (const c of S.chronicle) {
    out.push(`== ${promptLabel(c)} (${c.kind === "prompt" ? SETS[c.set].label : setLabel(c)})${c.roll ? " · " + rollText(c.roll) : ""}`);
    out.push(c.prompt, "");
    if (c.experience) out.push(`Experience: ${c.experience}`, "");
    if (c.text) out.push(c.text, "");
  }
  out.push("== MEMORIES");
  s.memories.forEach((m, i) => { if (m) out.push(`${i + 1}. ${m.exps.filter(Boolean).join(" / ")}`); });
  if (s.diary) {
    out.push("", `== DIARY${s.diary.desc ? ": " + s.diary.desc : ""}${s.diary.lost ? " (lost)" : ""}`);
    s.diary.memories.forEach((m) => out.push(`* ${m.exps.filter(Boolean).join(" / ")}`));
  }
  const list = (title, arr, f) => { if (arr.length) out.push("", `== ${title}`, ...arr.map(f)); };
  list("SKILLS", s.skills, (x) => `* ${x.name}${x.checked ? " [checked]" : ""}${x.lost ? " [lost]" : ""}`);
  list("RESOURCES", s.resources, (x) => `* ${x.name}${x.lost ? " [lost]" : ""}`);
  list("CHARACTERS", s.characters, (x) => `* ${x.name} (${x.immortal ? "immortal" : "mortal"})${x.gone ? ` [${x.how || "gone"}]` : ""}`);
  list("MARKS", s.marks, (x) => `* ${x.name}`);
  list("FORGOTTEN", s.forgotten, (f) => `* ${f.exps.filter(Boolean).join(" / ")} (${f.how})`);
  return out.join("\n");
}
async function copyText() {
  const t = chronicleText();
  try {
    await navigator.clipboard.writeText(t);
  } catch {
    const ta = el("textarea", {}, t);
    document.body.append(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast("Chronicle copied");
}
function saveFile() {
  const blob = new Blob([JSON.stringify({ app: "tyov-local", savedAt: new Date().toISOString(), game: S }, null, 1)], { type: "application/json" });
  const a = el("a", { href: URL.createObjectURL(blob), download: `tyov-${(sh().name || "vampire").replace(/[^\w-]+/g, "_")}-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
async function loadFile(file) {
  try {
    const j = JSON.parse(await file.text());
    const g = j.game || j;
    if (!g || !g.sheet || !Array.isArray(g.chronicle)) throw new Error("not a save file");
    checkpoint();
    S = migrate(g);
    view.manual = false;
    persist();
    renderAll(true);
    toast("Game loaded");
  } catch (e) {
    toast("Couldn't load that file: " + e.message);
  }
}

/* ------------------------------------------------------------------ new game & options */
function openNew() {
  $("dlg-new").returnValue = "";
  $("dlg-new").showModal();
}
function beginNew() {
  if (S && S.chronicle.length) checkpoint();
  S = newState();
  view.manual = false;
  persist();
  renderAll(true);
}

/* ------------------------------------------------------------------ misc */
let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
}
function renderAll(resetDraft) {
  renderPlay(resetDraft);
  renderSheet();
  renderChronicle();
  syncViewToPrompt();
  renderViewer();
}
const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);

function wire() {
  $("btn-roll").onclick = doRoll;
  $("btn-record").onclick = doRecord;
  $("btn-undo").onclick = undo;
  $("btn-copy").onclick = copyText;
  $("btn-save").onclick = saveFile;
  $("file-load").onchange = (e) => { if (e.target.files[0]) loadFile(e.target.files[0]); e.target.value = ""; };
  $("btn-new").onclick = openNew;
  $("dlg-new").addEventListener("close", () => { if ($("dlg-new").returnValue === "go") beginNew(); });
  $("btn-settings").onclick = () => {
    $("opt-shuffle").checked = S.settings.shuffle;
    $("opt-playon").checked = S.settings.playOn;
    $("opt-journal").checked = S.settings.journal;
    $("data-info").textContent = `Book data built ${BOOK.built.replace("T", " ")} from ${BOOK.text}`
      + (BOOK.art.file ? ` and ${BOOK.art.file} (${BOOK.art.pages} pages).` : ". No art PDF.");
    $("dlg-settings").showModal();
  };
  $("dlg-settings").addEventListener("close", () => {
    const next = { shuffle: $("opt-shuffle").checked, playOn: $("opt-playon").checked, journal: $("opt-journal").checked };
    if (Object.keys(next).every((k) => next[k] === S.settings[k])) return;
    checkpoint();
    Object.assign(S.settings, next);
    persist();
    renderPlay(false);
  });
  $("ver").onchange = (e) => changeVersion(e.target.value);
  $("end-pick").onchange = (e) => { if (e.target.value) useEnding(e.target.value); };
  $("btn-end-any").onclick = () => useEnding($("end-any").value);
  $("btn-goto").onclick = () => gotoPrompt($("goto").value);
  $("goto").addEventListener("keydown", (e) => { if (e.key === "Enter") gotoPrompt($("goto").value); });
  $("draft").addEventListener("input", (e) => { S.draft = e.target.value; persist(true); });
  $("exp-draft").addEventListener("input", (e) => { S.expDraft = e.target.value; persist(true); });
  $("no-exp").onchange = (e) => { S.noExp = e.target.checked; persist(); renderExpTargets(); };
  bindText($("vamp-name"), () => S?.sheet.name, (v) => { S.sheet.name = v; });
  $("rules-pick").onchange = (e) => { if (e.target.value) { view.page = +e.target.value; view.manual = true; renderViewer(); } };

  $("page-prev").onclick = () => step(-1);
  $("page-next").onclick = () => step(1);
  $("page-back").onclick = () => { view.manual = false; syncViewToPrompt(); renderViewer(); };
  $("page-img").onclick = openLightbox;
  $("fix-set").onclick = fixPage;
  $("fix-reset").onclick = resetFix;
  $("lb-prev").onclick = () => step(-1);
  $("lb-next").onclick = () => step(1);
  $("lb-close").onclick = closeLightbox;
  $("lb-zoom").onclick = toggleZoom;
  $("lb-img").onclick = toggleZoom;

  for (const b of document.querySelectorAll(".tabs button")) {
    b.onclick = () => {
      for (const o of document.querySelectorAll(".tabs button")) {
        o.setAttribute("aria-selected", o === b);
        $(o.dataset.tab).hidden = o !== b;
      }
    };
  }
  document.addEventListener("keydown", (e) => {
    const lb = !$("lightbox").hidden;
    if (lb && e.key === "Escape") return closeLightbox();
    if (typing(e) && !lb) return;
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else if ((e.ctrlKey || e.metaKey) && e.key === "z") { e.preventDefault(); undo(); }
  });
}

async function boot() {
  wire();
  try {
    const r = await fetch("../data/book.json", { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    BOOK = await r.json();
  } catch {
    $("loading").hidden = true;
    $("nodata").hidden = false;
    return;
  }
  indexBook();
  fillRulesPicker();
  try {
    const r = await fetch("../data/overrides.json", { cache: "no-store" });
    if (r.ok) overrides = await r.json();
  } catch { /* none yet */ }
  try { Object.assign(overrides, JSON.parse(localStorage.getItem(OVR_KEY) || "null") || {}); } catch { /* ignore */ }

  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch { saved = null; }
  S = saved ? migrate(saved) : newState();
  $("loading").hidden = true;
  $("game").hidden = false;
  persist();
  renderAll(true);
}
boot();
