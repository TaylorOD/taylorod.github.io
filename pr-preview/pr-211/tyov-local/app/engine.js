/* Thousand Year Old Vampire rules engine.
   Every rule of play lives here, as plain functions on a plain state object, with no page code.
   The screen (app.js) calls these, and tests/engine.test.js checks each rule on its own.
   Rule numbers (R1, R2…) match RULES.md. No text from the book is in this file: prompts come
   from your own book data at run time. */

/* ------------------------------------------------------------------ constants */
export const MAX_MAIN = 80;
export const MAX_PLAYON = 135;
export const MEM_SLOTS = 5;       // R3
export const MEM_EXPS = 3;        // R3
export const DIARY_SIZE = 4;      // R7
export const AGING_EVERY = 4;     // R13
export const SETS = {
  main: { label: "Main prompts", lo: 1, hi: 80 },
  alternative: { label: "Alternative", lo: 1, hi: 40 },
  rainbow: { label: "Jessie Rainbow", lo: 41, hi: 45 },
  faebrooke: { label: "Bellisario & Faebrooke", lo: 46, hi: 74 },
  tegu: { label: "Jackson Tegu", lo: 74, hi: 135 },
};
export const SET_ORDER = Object.keys(SETS);

/* ------------------------------------------------------------------ state */
export function blankSheet() {
  return {
    name: "",
    memories: Array(MEM_SLOTS).fill(null),
    diary: null,
    skills: [], resources: [], characters: [], marks: [], forgotten: [],
    slotNotes: [],
  };
}
export function newState() {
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
/* Old saves (from before creation and rules) load as games already in play. */
export function migrate(g) {
  const s = Object.assign(newState(), g);
  s.settings = Object.assign(newState().settings, g.settings || {});
  s.sheet = Object.assign(blankSheet(), g.sheet || {});
  if (!g.v || g.v < 2) s.phase = "play";
  s.v = 2;
  if (s.sheet.diary && s.sheet.diary.desc == null) s.sheet.diary.desc = "";
  if (!Array.isArray(s.sheet.slotNotes)) s.sheet.slotNotes = [];
  for (const k of ["skills", "resources", "characters", "marks", "forgotten"]) if (!Array.isArray(s.sheet[k])) s.sheet[k] = [];
  return s;
}

/* ------------------------------------------------------------------ the book */
/* book is the "book" part of data/book.json. Returns lookups the rules need. */
export function indexBook(book) {
  const idx = {};
  const order = [];
  for (const sid of SET_ORDER) {
    idx[sid] = {};
    for (const p of book.sets[sid]?.prompts || []) {
      idx[sid][p.num] = p;
      for (const e of p.entries) order.push(`${sid}:${e.key}`);
    }
  }
  for (const s of book.starts || []) order.push(`start:${s.key}`);
  for (const s of book.endings || []) order.push(`end:${s.key}`);
  return { idx, order, starts: book.starts || [], endings: book.endings || [] };
}

/* ------------------------------------------------------------------ R1, R2: moving through prompts */
export const maxPos = (S) => (S.settings.playOn ? MAX_PLAYON : MAX_MAIN);
export const versionsAt = (B, pos) => SET_ORDER.filter((sid) => B.idx[sid][pos]);
export const defaultVersion = (B, pos) => (B.idx.main[pos] ? "main" : "tegu");
export const activeVersion = (S, B, pos) => S.choice[pos] || defaultVersion(B, pos);
export const usedOf = (S, sid, pos) => S.used[`${sid}:${pos}`] || 0;
export const left = (S, B, sid, pos) => (B.idx[sid][pos] ? B.idx[sid][pos].entries.length - usedOf(S, sid, pos) : 0);
export const isSpent = (S, B, pos) => left(S, B, activeVersion(S, B, pos), pos) <= 0;

export function entryFor(S, B, sid, pos, roll) {
  const p = B.idx[sid][pos];
  const e = p.entries[Math.min(usedOf(S, sid, pos), p.entries.length - 1)];
  return { kind: "prompt", set: sid, pos, key: e.key, mapKey: `${sid}:${e.key}`, text: e.text, gameOver: !!e.gameOver, roll: roll || null };
}

/* Puts the player on a prompt (its next unused entry). With shuffle on, the first landing on a
   prompt that has other versions picks one of them at random (R15). */
export function land(S, B, pos, roll, rand = Math.random) {
  if (!S.choice[pos] && S.settings.shuffle) {
    const open = versionsAt(B, pos).filter((sid) => left(S, B, sid, pos) > 0);
    if (open.length > 1) S.choice[pos] = open[Math.floor(rand() * open.length)];
  }
  S.pos = pos;
  S.current = entryFor(S, B, activeVersion(S, B, pos), pos, roll);
  S.tasksDone = {};
  S.extraTasks = [];
  S.noExp = skipsExperience(S.current.text);
}
/* Prompts that tell you not to write an Experience for them. */
export const skipsExperience = (text) => /\bdo not (?:create|write down|write|record) an? (?:new )?experience\b/i.test(text.replace(/\s+/g, " "));

/* R1: roll d10 minus d6 and move that many prompts, never below 1.
   R2: a spent prompt passes you on to the next one that isn't. */
export function rollDice(rand = Math.random) {
  return { d10: 1 + Math.floor(rand() * 10), d6: 1 + Math.floor(rand() * 6) };
}
export function canRoll(S) {
  return S.phase === "play" && !S.over && !S.current;
}
export function roll(S, B, dice = rollDice()) {
  if (!canRoll(S)) return null;
  const { d10, d6 } = dice;
  const move = d10 - d6;
  const hi = maxPos(S);
  let target = Math.min(Math.max(1, S.pos + move), hi);
  const r = { d10, d6, move, from: S.pos, landed: target };
  while (target <= hi && isSpent(S, B, target)) target++;
  S.lastRoll = r;
  if (target > hi) {
    endGame(S, "Every prompt is spent.");
    S.current = null;
  } else {
    r.to = target;
    land(S, B, target, r);
  }
  return r;
}
/* Jump to a prompt by hand (the book's "go to prompt" instructions). */
export function goTo(S, B, n) {
  n = Math.round(Number(n));
  if (!(n >= 1 && n <= maxPos(S))) return { error: `Choose a prompt from 1 to ${maxPos(S)}` };
  if (S.over) return { error: "The game is over." };
  let t = n;
  while (t <= maxPos(S) && isSpent(S, B, t)) t++;
  if (t > maxPos(S)) return { error: "That prompt and every one after it are spent" };
  S.lastRoll = null;
  land(S, B, t, null);
  return { ok: true, pos: t };
}
export function changeVersion(S, B, sid) {
  const c = S.current;
  if (!c || c.kind !== "prompt" || sid === c.set || !B.idx[sid][c.pos]) return false;
  S.choice[c.pos] = sid;
  S.current = entryFor(S, B, sid, c.pos, c.roll);
  S.tasksDone = {};
  return true;
}
/* R14: an alternate ending can be played in place of a game ending prompt. */
export function useEnding(S, B, key) {
  const e = B.endings.find((x) => x.key === key);
  if (!e || (S.over && !S.current)) return false;
  S.current = { kind: "ending", key: e.key, mapKey: `end:${e.key}`, text: e.text, gameOver: !!e.gameOver };
  S.tasksDone = {};
  S.extraTasks = [];
  return true;
}

/* ------------------------------------------------------------------ sheet views */
export const liveSkills = (sh) => sh.skills.filter((x) => !x.lost);
export const uncheckedSkills = (sh) => liveSkills(sh).filter((x) => !x.checked);
export const liveResources = (sh) => sh.resources.filter((x) => !x.lost);
export const livingChars = (sh, immortal) => sh.characters.filter((c) => !c.gone && (immortal == null || !!c.immortal === immortal));
export const mindMemories = (sh) => sh.memories.map((m, i) => (m ? i : -1)).filter((i) => i >= 0);
export const diaryOpen = (sh) => !!(sh.diary && !sh.diary.lost);
export const memText = (sh, i) => (sh.memories[i]?.exps[0] || "").trim();

/* ------------------------------------------------------------------ R3 to R6: Experiences and Memories */
/* Where a new Experience may go: an empty slot, or a Memory in your mind with room (R3).
   A Memory in the Diary can't take more (R8). */
export function expTargets(sh) {
  const out = [];
  const free = sh.memories.findIndex((m) => !m);
  if (free >= 0) out.push({ value: `new${free}`, memory: free, isNew: true });
  sh.memories.forEach((m, i) => {
    if (m && m.exps.length < MEM_EXPS) out.push({ value: `m${i}`, memory: i, isNew: false });
  });
  return out;
}
export const mindFull = (sh) => expTargets(sh).length === 0;

/* R4: every prompt makes an Experience unless the player says it doesn't.
   R5: it goes into a Memory that has room. R6: recording happens before the next roll. */
export function record(S, { exp = "", journal = "", noExp = false, target = "", now = new Date() } = {}) {
  const c = S.current;
  if (!c) return { error: "There is no prompt to record." };
  exp = exp.trim();
  const sh = S.sheet;
  let memNo = null;
  if (!noExp) {
    if (!exp) return { error: "Write the Experience first. Every prompt makes one unless it says otherwise." };
    const t = expTargets(sh).find((x) => x.value === target);
    if (!t) {
      return { error: mindFull(sh) ? "No room for it. Forget a Memory or move one into your Diary first." : "Pick a Memory with room for it." };
    }
    memNo = t.memory;
    if (t.isNew) sh.memories[memNo] = { exps: [exp] };
    else sh.memories[memNo].exps.push(exp);
  }
  if (c.kind === "prompt") S.used[`${c.set}:${c.pos}`] = usedOf(S, c.set, c.pos) + 1;
  if (c.kind === "start") S.used["main:1"] = Math.max(usedOf(S, "main", 1), 1);
  S.chronicle.push({
    kind: c.kind, set: c.set || null, key: c.key, mapKey: c.mapKey, roll: c.roll || null,
    prompt: c.text, text: journal, experience: noExp ? "" : exp, memory: memNo,
    at: now.toISOString(),
  });
  if (c.gameOver) endGame(S, "The prompt ended the game.");   // R11
  S.sinceAged++;
  S.current = null;
  S.draft = "";
  S.expDraft = "";
  S.noExp = false;
  return { ok: true, memory: memNo };
}

export function forgetMemory(sh, i, how = "forgotten") {
  const m = sh.memories[i];
  if (!m) return false;
  sh.forgotten.push({ exps: m.exps, how });
  sh.memories[i] = null;
  return true;
}

/* ------------------------------------------------------------------ R7, R8: the Diary */
/* Moving a Memory to the Diary starts one when you have none (it needs a description and
   is added to your Resources). It holds four Memories, and you only ever have one. */
export function moveToDiary(sh, i, desc = "") {
  const m = sh.memories[i];
  if (!m) return { error: "That slot is empty." };
  if (!diaryOpen(sh)) {
    desc = desc.trim();
    if (!desc) return { error: "Describe the Diary first" };
    sh.diary = { desc, lost: false, memories: [] };
    sh.resources.push({ name: `Diary: ${desc}`, diary: true });
  } else if (sh.diary.memories.length >= DIARY_SIZE) {
    return { error: "The Diary is full." };
  }
  sh.diary.memories.push(m);
  sh.memories[i] = null;
  return { ok: true };
}
/* R8: losing the Diary loses every Memory in it, and its Resource. */
export function loseDiary(sh) {
  if (!diaryOpen(sh)) return false;
  sh.diary.lost = true;
  for (const m of sh.diary.memories) sh.forgotten.push({ exps: m.exps, how: "lost with the diary" });
  for (const r of sh.resources) if (r.diary && !r.lost) r.lost = true;
  return true;
}
/* Losing the Diary's Resource is losing the Diary. */
export function loseResource(sh, r) {
  if (r.diary) loseDiary(sh);
  r.lost = true;
}

/* ------------------------------------------------------------------ R12: Memory slots */
export function loseSlot(sh, i) {
  if (sh.memories.length <= 1 || i < 0 || i >= sh.memories.length) return false;
  if (sh.memories[i]) forgetMemory(sh, i, "lost with its Memory slot");
  sh.memories.splice(i, 1);
  sh.slotNotes.splice(i, 1);
  return true;
}
export function addSlot(sh) {
  sh.memories.push(null);
}

/* ------------------------------------------------------------------ R9 to R11: skills, resources, the end */
export function endGame(S, reason) {
  S.over = true;
  S.overReason = reason;
}

/* What a prompt asks for. Prompts are plain sentences, so this reads their wording.
   It can miss a phrasing it hasn't seen, which is why players can add any action by hand. */
const NUM = { a: 1, an: 1, one: 1, another: 1, the: 1, that: 1, this: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const Q = "(?:(a|an|one|two|three|four|five|six|another|the|that|this)\\b\\s*)?";
const PATTERNS = [
  ["checkSkill", new RegExp(`\\bcheck ${Q}(?:of your |unchecked )?skills?\\b`, "g")],
  ["loseSkill", new RegExp(`\\b(?:lose|strike ?out|remove) ${Q}(?:checked or unchecked |checked |unchecked )?(?:[a-z]+-[a-z]+ )?skills?\\b`, "g")],
  ["loseResource", new RegExp(`\\b(?:lose|strike ?out|destroy) (?:all (?=two |three |four ))?${Q}(?!any |all )(?:of your )?(?:[a-z]+ )?resources?\\b`, "g")],
  ["loseAnyResource", /\b(?:lose|strike ?out|convert) (?:any|all)(?: of your)? (?!two |three |four )(?:[a-z]+ )?resources\b/g],
  ["gainResource", new RegExp(`\\b(?:create|gain|take|add|acquire) ${Q}(?:[a-z]+ ){0,4}resources?\\b|\\b(?:create|gain|take|record)\\b[a-z' ]{0,30}? as an? (?:[a-z]+ )?resource\\b|\\bto a new resource\\b`, "g")],
  ["gainSkill", new RegExp(`(?<!only )\\b(?:create|gain|take|add|learn) ${Q}(?:(?!based\\b|on\\b)[a-z,]+ ){0,3}skills?\\b|\\bconvert(?:ing)? (?:an? |one )?(?:old )?memory (?:in)?to an? (?:new )?skill`, "g")],
  ["newMortal", new RegExp(`\\b(?:create|introduce|add) ${Q}(?:[a-z]+ ){0,2}mortals?\\b`, "g")],
  ["newImmortal", new RegExp(`\\b(?:create|introduce|add) ${Q}(?:[a-z]+ ){0,2}immortals?\\b`, "g")],
  ["newChar", new RegExp(`\\b(?:create|introduce|add) ${Q}(?:new |single |another |enemy |criminal |friendly |different )*characters?\\b`, "g")],
  ["convertChar", /\b(?:convert|change|turn) (?:a |an |the |one )?(?:[a-z]+ ){0,2}mortals?(?: characters?)? into an? (?:[a-z]+ )?immortal\b|\bimmortal characters? from an? (?:existing |living )?mortal\b/g],
  ["regainMemory", new RegExp(`\\b(?:regain|get back|gain back) ${Q}(?:of your )?(?:[a-z]+ ){0,2}memor(?:y|ies)\\b`, "g")],
  ["gainMark", new RegExp(`\\b(?:create|gain|take|add|receive)(?: or modify)? ${Q}(?:[a-z]+ ){0,3}marks?\\b`, "g")],
  ["loseMark", new RegExp(`(?<!able to )\\b(?:remove|strike ?out|lose) ${Q}marks?\\b`, "g")],
  ["killAllMortals", /\b(?:strike ?out|cross off|kill) (?:all|any) (?:living |other )*mortal(?:s| characters)\b/g],
  ["killMortal", new RegExp(`\\b(?:kill|strike ?out|destroy|murder|remove) ${Q}(?:or more )?(?:beloved |friendly |other )*mortals?(?: characters?)?\\b`, "g")],
  ["killChar", new RegExp(`\\b(?:kill|strike ?out|destroy|lose)(?: or maim)? (?:any )?${Q}(?:beloved |friendly |mortal |immortal )*(?:characters?|mortals?)\\b|\\ba character is killed\\b`, "g")],
  ["reviveChar", /\b(?:bring back|unstrike) (?:the )?(?:most recently )?(?:struck out |dead )?(?:mortal )?characters?\b/g],
  ["loseSlot", new RegExp(`\\blose ${Q}memory slots?\\b`, "g")],
  ["addSlot", new RegExp(`\\b(?:create|gain|add) ${Q}(?:additional |extra |new )?memory slots?\\b`, "g")],
  ["loseMemory", new RegExp(`\\b(?:lose|forget|strike ?out|erase) (?:completely )?${Q}(?:your )?(?:(?!diary\\b|resource\\b|skill\\b|from\\b|in\\b|of\\b|the\\b|a\\b)[a-z]+ ){0,3}memor(?:y|ies)\\b(?! slot)|\\bcompletely erase ${Q}memory\\b|\\bconvert(?:ing)? (?:an? |one )?(?:old )?memory (?:in)?to an? (?:new )?skill`, "g")],
  ["loseDiary", /\blose (?:your |the )?diary\b/g],
];
/* A list of things to gain, joined by "and" or "or": every noun in the list counts. */
const LIST = /\b(?:create|gain|take) (?:either )?(?:a |an |one )?(skill|resource|mark|character)s?((?:,? (?:or |and )?(?:a |an )?(?:skill|resource|mark|character)s?\b)+)/g;
const LIST_KIND = { skill: "gainSkill", resource: "gainResource", mark: "gainMark", character: "newChar" };
export const TASK_LABEL = {
  checkSkill: "Check a Skill", loseSkill: "Lose a Skill", loseResource: "Lose a Resource", loseAnyResource: "Lose any of these Resources you have",
  gainResource: "Gain a Resource", gainSkill: "Gain a Skill", newMortal: "Create a mortal Character",
  newImmortal: "Create an immortal Character", newChar: "Create a Character", gainMark: "Gain a Mark", loseMark: "Lose a Mark",
  killMortal: "A mortal Character dies", killAllMortals: "Every mortal Character dies",
  convertChar: "A mortal becomes immortal", reviveChar: "Someone struck out comes back", regainMemory: "Get back a lost Memory",
  killChar: "A Character dies or is lost",
  loseMemory: "Lose a Memory", loseDiary: "Lose the Diary",
  loseSlot: "Lose a Memory slot", addSlot: "Gain a Memory slot",
};
export function detectTasks(text) {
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
  LIST.lastIndex = 0;
  let m;
  while ((m = LIST.exec(t))) {
    for (const w of (m[1] + m[2]).match(/skill|resource|mark|character/g)) {
      const k = LIST_KIND[w];
      if (!found.has(k)) found.set(k, 1);
    }
  }
  if (found.has("killMortal") || found.has("killAllMortals")) found.delete("killChar");
  if (found.has("convertChar")) found.delete("newImmortal");
  if (found.has("killAllMortals")) found.delete("killMortal");
  return [...found].map(([kind, n]) => ({ kind, n }));
}
/* ------------------------------------------------------------------ R17: keywords and tags
   The book writes its game words with a capital letter: Skill, Resource, Character, Mark,
   Memory, Experience, Diary and Prompt. Every entry is tagged with the ones it uses, and each
   tag carries what the entry does with it (check, lose, gain and so on). */
export const KEYWORDS = [
  { key: "skill", label: "Skill", re: /\bSkills?\b/ },
  { key: "resource", label: "Resource", re: /\bResources?\b/ },
  { key: "character", label: "Character", re: /\bCharacters?\b|\b[Ii]?[Mm]ortals?\b/ },
  { key: "mark", label: "Mark", re: /\bMarks?\b/ },
  { key: "memory", label: "Memory", re: /\bMemor(?:y|ies)\b/ },
  { key: "experience", label: "Experience", re: /\bExperiences?\b/ },
  { key: "diary", label: "Diary", re: /\bDiary\b|\bDiaries\b/ },
  { key: "prompt", label: "Prompt", re: /\bPrompts?\b/ },
];
export const END_TAG = { key: "end", label: "Game ends" };
const TASK_TAG = {
  checkSkill: ["skill", "check"], loseSkill: ["skill", "lose"], gainSkill: ["skill", "gain"],
  loseResource: ["resource", "lose"], loseAnyResource: ["resource", "lose"], gainResource: ["resource", "gain"],
  newMortal: ["character", "new mortal"], newImmortal: ["character", "new immortal"], newChar: ["character", "new"],
  killAllMortals: ["character", "all mortals die"], loseMark: ["mark", "lose"],
  convertChar: ["character", "made immortal"], reviveChar: ["character", "comes back"], regainMemory: ["memory", "regain"],
  killMortal: ["character", "a mortal dies"], killChar: ["character", "one dies or is lost"],
  gainMark: ["mark", "gain"], loseMemory: ["memory", "lose"], loseSlot: ["memory", "lose a slot"],
  addSlot: ["memory", "gain a slot"], loseDiary: ["diary", "lose"],
};
export function tagsFor(text, gameOver = false) {
  const tags = KEYWORDS.filter((k) => k.re.test(text)).map((k) => ({ key: k.key, label: k.label, actions: [] }));
  for (const { kind } of detectTasks(text)) {
    const [key, action] = TASK_TAG[kind];
    let t = tags.find((x) => x.key === key);
    if (!t) tags.push((t = { key, label: KEYWORDS.find((k) => k.key === key).label, actions: [] }));
    if (!t.actions.includes(action)) t.actions.push(action);
  }
  tags.sort((a, b) => KEYWORDS.findIndex((k) => k.key === a.key) - KEYWORDS.findIndex((k) => k.key === b.key));
  if (gameOver || /The game is over\./.test(text)) tags.push({ ...END_TAG, actions: [] });
  return tags;
}
/* Splits text into plain pieces and keyword pieces, so a page can highlight the keywords. */
const ANY_KEYWORD = new RegExp(KEYWORDS.map((k) => `(?:${k.re.source})`).join("|"), "g");
export function keywordPieces(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(ANY_KEYWORD)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: m[0], tag: KEYWORDS.find((k) => new RegExp(`^(?:${k.re.source})$`).test(m[0])).key });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
/* Every entry in the book with its tags, in book order, for browsing by tag. */
export function allEntries(B) {
  if (B._all) return B._all;
  const out = [];
  for (const sid of SET_ORDER) {
    for (const p of Object.values(B.idx[sid])) {
      for (const e of p.entries) {
        out.push({ id: `${sid}:${e.key}`, sid, num: p.num, key: e.key, text: e.text, gameOver: !!e.gameOver, tags: tagsFor(e.text, e.gameOver) });
      }
    }
  }
  for (const [kind, list] of [["start", B.starts], ["end", B.endings]]) {
    for (const s of list) out.push({ id: `${kind}:${s.key}`, sid: kind, num: null, key: s.key, text: s.text, gameOver: !!s.gameOver, tags: tagsFor(s.text, s.gameOver) });
  }
  Object.defineProperty(B, "_all", { value: out, enumerable: false });
  return out;
}
/* Entries that have every tag asked for (and every action, when one is given as "skill:check"). */
export function findByTags(B, wanted, words = "") {
  const w = words.trim().toLowerCase();
  return allEntries(B).filter((e) => wanted.every((want) => {
    const [key, action] = want.split(":");
    const t = e.tags.find((x) => x.key === key);
    return t && (!action || t.actions.includes(action));
  }) && (!w || e.text.toLowerCase().includes(w)));
}
export function tagCounts(B) {
  const c = {};
  for (const e of allEntries(B)) for (const t of e.tags) c[t.key] = (c[t.key] || 0) + 1;
  return c;
}

export function currentTasks(S) {
  if (!S.current) return [];
  const t = detectTasks(S.current.text);
  for (const k of S.extraTasks) {
    const have = t.find((x) => x.kind === k);
    if (have) have.n++; else t.push({ kind: k, n: 1, extra: true });
  }
  return t;
}
export const taskDone = (S, kind) => S.tasksDone[kind] || 0;
export function addExtraTask(S, kind) {
  if (!TASK_LABEL[kind]) return false;
  S.extraTasks.push(kind);
  return true;
}
export function skipTask(S, kind, n) {
  S.tasksDone[kind] = n;
}

/* How a task can be carried out right now. This is where the book's substitutions live:
   R9: no unchecked Skill to check means losing a Resource instead.
   R10: no Resource to lose means checking a Skill instead.
   R11: if neither can be done (or a Skill must be lost and there is none) the game ends.
   Returns { mode, items, substitute } where mode is the action the player picks from. */
export function taskOptions(sh, kind) {
  switch (kind) {
    case "checkSkill": {
      if (uncheckedSkills(sh).length) return { mode: "check", items: uncheckedSkills(sh) };
      if (liveResources(sh).length) return { mode: "loseResource", items: liveResources(sh), substitute: true };
      return { mode: "gameOver", reason: "No Skill to check and no Resource to lose." };
    }
    case "loseResource": {
      if (liveResources(sh).length) return { mode: "loseResource", items: liveResources(sh) };
      if (uncheckedSkills(sh).length) return { mode: "check", items: uncheckedSkills(sh), substitute: true };
      return { mode: "gameOver", reason: "No Resource to lose and no Skill to check." };
    }
    case "loseAnyResource":
      // "Lose any stationary Resources" only takes what you have, so having none is fine (not R10)
      return liveResources(sh).length ? { mode: "loseResource", items: liveResources(sh), any: true } : { mode: "none", reason: "No Resources, so there's nothing to lose." };
    case "loseSkill":
      if (liveSkills(sh).length) return { mode: "loseSkill", items: liveSkills(sh) };
      return { mode: "gameOver", reason: "No Skill to lose." };
    case "gainSkill": case "gainResource": case "gainMark": case "newMortal": case "newImmortal": case "newChar":
      return { mode: "add" };
    case "loseMark": {
      const ms = sh.marks.filter((x) => !x.lost);
      return ms.length ? { mode: "loseMark", items: ms } : { mode: "none", reason: "You have no Marks." };
    }
    case "convertChar": {
      const cs = livingChars(sh, false);
      return cs.length ? { mode: "convert", items: cs } : { mode: "none", reason: "No living mortals. Create one first if the prompt needs someone." };
    }
    case "reviveChar": {
      // most recently struck out first
      const cs = sh.characters.filter((c) => c.gone).reverse();
      return cs.length ? { mode: "revive", items: cs } : { mode: "none", reason: "Nobody has been struck out." };
    }
    case "regainMemory": {
      if (!sh.forgotten.length) return { mode: "none", reason: "You haven't lost any Memories." };
      if (!sh.memories.some((m) => !m)) return { mode: "none", reason: "No empty Memory slot. Forget one or move one into the Diary first." };
      return { mode: "regain", items: [...sh.forgotten.keys()] };
    }
    case "killAllMortals": {
      const cs = livingChars(sh, false);
      return cs.length ? { mode: "killAll", items: cs } : { mode: "none", reason: "No living mortals." };
    }
    case "killMortal": case "killChar": {
      const cs = livingChars(sh, kind === "killMortal" ? false : null);
      return cs.length ? { mode: "kill", items: cs } : { mode: "none", reason: "No living Characters. Create one first if the prompt needs someone." };
    }
    case "loseMemory": {
      const ms = mindMemories(sh);
      return ms.length ? { mode: "forget", items: ms } : { mode: "none", reason: "No Memories left in your mind." };
    }
    case "loseSlot":
      return sh.memories.length > 1 ? { mode: "loseSlot", items: [...sh.memories.keys()] } : { mode: "none", reason: "Only one Memory slot left." };
    case "addSlot":
      return { mode: "addSlot" };
    case "loseDiary":
      return diaryOpen(sh) ? { mode: "loseDiary" } : { mode: "none", reason: "You have no Diary right now." };
  }
  return { mode: "none" };
}

/* Carries out one pick for a task and counts it as done. `pick` is an item from taskOptions,
   text for "add" tasks, or nothing for loseDiary / addSlot. */
export function doTask(S, kind, pick) {
  const sh = S.sheet;
  const o = taskOptions(sh, kind);
  switch (o.mode) {
    case "check": if (!o.items.includes(pick)) return false; pick.checked = true; break;
    case "loseResource": if (!o.items.includes(pick)) return false; loseResource(sh, pick); break;
    case "loseSkill": if (!o.items.includes(pick)) return false; pick.lost = true; break;
    case "kill": if (!o.items.includes(pick)) return false; pick.gone = true; pick.how = "struck out"; break;
    case "revive": if (!o.items.includes(pick)) return false; pick.gone = false; delete pick.how; break;
    case "convert": if (!o.items.includes(pick)) return false; pick.immortal = true; break;
    case "regain": {
      if (!o.items.includes(pick)) return false;
      const [m] = sh.forgotten.splice(pick, 1);
      sh.memories[sh.memories.findIndex((x) => !x)] = { exps: m.exps };
      break;
    }
    case "killAll": for (const c of o.items) { c.gone = true; c.how = "struck out"; } break;
    case "loseMark": if (!o.items.includes(pick)) return false; pick.lost = true; break;
    case "forget": if (!o.items.includes(pick)) return false; forgetMemory(sh, pick, "lost to a prompt"); break;
    case "loseSlot": if (!loseSlot(sh, pick)) return false; break;
    case "addSlot": addSlot(sh); break;
    case "loseDiary": loseDiary(sh); break;
    case "add": {
      const v = String((pick && pick.name) || pick || "").trim();
      if (!v) return false;
      if (kind === "gainSkill") sh.skills.push({ name: v });
      else if (kind === "gainResource") sh.resources.push({ name: v });
      else if (kind === "gainMark") sh.marks.push({ name: v });
      else sh.characters.push({ name: v, immortal: kind === "newImmortal" || (kind === "newChar" && !!pick.immortal), gone: false });
      break;
    }
    case "gameOver": endGame(S, o.reason); break;
    default: return false;
  }
  S.tasksDone[kind] = (S.tasksDone[kind] || 0) + 1;
  return true;
}

/* ------------------------------------------------------------------ R13: time passes */
export const agingDue = (S) => S.phase === "play" && !S.over && S.sinceAged >= AGING_EVERY && livingChars(S.sheet, false).length > 0;
export function diesOfAge(S, c) {
  c.gone = true;
  c.how = "died of old age";
  S.sinceAged = 0;
}
export function notYet(S) {
  S.sinceAged = AGING_EVERY - 2;
}

/* ------------------------------------------------------------------ R16: making a vampire */
/* The six creation steps, as checks. The screen supplies the words and fields for each. */
export const CREATION = [
  (sh) => !!(sh.name.trim() && memText(sh, 0)),                                        // who they were + first Memory
  (sh) => livingChars(sh, false).length >= 3,                                          // three mortals
  (sh) => liveSkills(sh).length >= 3 && liveResources(sh).length >= 3,                 // three Skills, three Resources
  (sh) => !!(memText(sh, 1) && memText(sh, 2) && memText(sh, 3)),                      // three more Experiences
  (sh) => livingChars(sh, true).length >= 1 && sh.marks.length >= 1 && !!memText(sh, 4), // maker, Mark, how it happened
  () => true,                                                                          // how to play
];
export const stepReady = (S, i = S.step) => CREATION[i](S.sheet);
export function setCreationMemory(sh, i, text) {
  sh.memories[i] = text.trim() ? { exps: [text] } : null;
}
export function nextStep(S) {
  if (!stepReady(S)) return false;
  S.step = Math.min(S.step + 1, CREATION.length - 1);
  return true;
}
export function prevStep(S) {
  S.step = Math.max(0, S.step - 1);
}
/* Starts play once every step is done, at prompt 1 or an alternate start in place of 1a. */
export function beginPlay(S, B) {
  if (!CREATION.every((ok) => ok(S.sheet))) return { error: "Finish making your vampire first." };
  S.phase = "play";
  const startKey = S.settings.start;
  if (startKey) {
    const s = B.starts.find((x) => x.key === startKey);
    if (!s) return { error: "Unknown alternate start" };
    S.current = { kind: "start", key: s.key, mapKey: `start:${s.key}`, text: s.text, gameOver: false };
    S.tasksDone = {};
    S.extraTasks = [];
  } else {
    land(S, B, 1, null);
  }
  return { ok: true };
}

/* ------------------------------------------------------------------ text export */
export function promptLabel(c) {
  if (!c) return "";
  if (c.kind === "start") return `Start ${c.key}`;
  if (c.kind === "ending") return `Ending ${c.key}`;
  return c.key;
}
export function setLabel(c) {
  if (!c) return "";
  if (c.kind === "start") return "Alternate starting prompt";
  if (c.kind === "ending") return "Alternate ending prompt";
  return SETS[c.set]?.label || c.set;
}
export function rollText(r) {
  if (!r) return "";
  const sign = r.move > 0 ? "+" : r.move < 0 ? "−" : "±";
  let s = `d10 ${r.d10} − d6 ${r.d6} = ${sign}${Math.abs(r.move)}`;
  if (r.move === 0) s += " · stay";
  if (r.move < 0 && r.from + r.move < 1) s += " · back to 1";
  if (r.to != null && r.to !== r.landed) s += ` · ${r.landed} spent, on to ${r.to}`;
  return s;
}
export function chronicleText(S) {
  const s = S.sheet, out = [];
  out.push(`THOUSAND YEAR OLD VAMPIRE${s.name ? ": " + s.name : ""}`, "");
  for (const c of S.chronicle) {
    out.push(`== ${promptLabel(c)} (${setLabel(c)})${c.roll ? " · " + rollText(c.roll) : ""}`);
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
