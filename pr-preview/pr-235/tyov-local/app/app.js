/* Thousand Year Old Vampire, local journal: the screen.
   Reads data/book.json (built from your own copy of the book by tools/build_book.py)
   and the page images in data/pages/. Your game is kept in this browser's localStorage.
   Every rule of play is in engine.js. This file only draws the page and passes clicks to it.
   No text from the book is in this file: it all comes from your own files at run time. */
import * as E from "./engine.js";

const { SETS, MEM_EXPS, DIARY_SIZE, TASK_LABEL, promptLabel, setLabel, rollText } = E;
const SAVE_KEY = "tyov-local-game";
const OVR_KEY = "tyov-local-page-overrides";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || (v === false && k !== "checked" && k !== "disabled")) continue;
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k in n && typeof v !== "string") n[k] = v;
    else n.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) n.append(c);
  return n;
};

let BOOK = null;        // book.json
let B = null;           // the book indexed for the engine
let overrides = {};     // mapKey -> [pages]
let S = null;           // game state
let history = [];       // undo snapshots
let view = { page: 1, pages: [], manual: false };
const ui = { diaryFor: null, editMem: null };   // passing UI state, not saved

// For tests and debugging in the browser console.
window.tyov = { E, get S() { return S; }, get B() { return B; }, render: () => renderAll(true) };

/* ------------------------------------------------------------------ state */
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
/* Runs one engine change as a single undo step, then redraws. A failed change leaves no step. */
function change(fn, resetDraft = false) {
  checkpoint();
  const r = fn();
  if (r === false || (r && r.error)) {
    history.pop();
    if (r && r.error) toast(r.error);
    return r;
  }
  persist();
  renderAll(resetDraft);
  return r;
}

/* ------------------------------------------------------------------ book and sheet shortcuts */
const rulePage = (title, fallback) =>
  BOOK.rules?.sections?.find((s) => s.title === title)?.page || fallback || BOOK.rules?.start || 1;
const maxPos = () => E.maxPos(S);
const versionsAt = (pos) => E.versionsAt(B, pos);
const left = (sid, pos) => E.left(S, B, sid, pos);
const sh = () => S.sheet;
const liveSkills = () => E.liveSkills(sh());
const liveResources = () => E.liveResources(sh());
const livingChars = (immortal) => E.livingChars(sh(), immortal);
const mindMemories = () => E.mindMemories(sh());
const diaryOpen = () => E.diaryOpen(sh());
const memText = (i) => E.memText(sh(), i);

/* ------------------------------------------------------------------ actions */
function doRoll() {
  if (!E.canRoll(S)) return;
  view.manual = false;
  change(() => E.roll(S, B), true);
}
function doRecord() {
  const r = change(() => E.record(S, {
    exp: $("exp-draft").value, journal: $("draft").value, noExp: $("no-exp").checked, target: $("exp-target").value,
  }));
  if (r && r.ok) {
    $("draft").value = "";
    $("exp-draft").value = "";
    toast(S.over ? "The game is over." : "Recorded. Roll when you're ready.");
  }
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
  change(() => E.changeVersion(S, B, sid), true);
}
function useEnding(key) {
  view.manual = false;
  change(() => E.useEnding(S, B, key), true);
}
function gotoPrompt(n) {
  view.manual = false;
  change(() => E.goTo(S, B, n), true);
}

/* ------------------------------------------------------------------ vampire creation */
// The steps follow the book's Vampire Creation section. Its page is shown beside each step.
const STEPS = [
  {
    title: "Who were you?", short: "Who you were",
    missing: () => !(sh().name || "").trim() ? ["Give your vampire a name.", "#create input.wide"]
      : !memText(0) ? ["Write one Experience about their life before.", "#create textarea"] : null,
    hint: "Picture a person from the distant past who will become your vampire. Name them, then write one Experience that sums up their mortal life. It goes in your first Memory.",
    page: () => rulePage("Vampire Creation"),
    ok: () => E.stepReady(S, 0),
    body: () => [
      field("Name", el("input", { class: "wide" }), () => sh().name, (v) => { sh().name = v; renderSheet(); refreshCreateNav(); }),
      memField(0, "Your life before: who, when, where"),
    ],
  },
  {
    title: "The people in your life", short: "People",
    missing: () => more(livingChars(false).length, 3, "mortal", "mortals", "Name, a few words about them"),
    hint: "Make at least three mortals your vampire knows: family, lovers, friends, enemies, mentors. Give each a name and a few words.",
    page: () => rulePage("Vampire Creation"),
    ok: () => E.stepReady(S, 1),
    body: () => [
      count(livingChars(false).length, 3, "mortals"),
      listEditor(sh().characters, { filter: (c) => !c.immortal, make: (name) => ({ name, immortal: false, gone: false }), placeholder: "Name, a few words about them" }),
    ],
  },
  {
    title: "Skills and Resources", short: "Skills and Resources",
    missing: () => more(liveSkills().length, 3, "Skill", "Skills", "A Skill") || more(liveResources().length, 3, "Resource", "Resources", "A Resource"),
    hint: "Three Skills that fit their station in life, and three Resources they own while still mortal. A Resource can be a knife or a fleet.",
    page: () => rulePage("Vampire Creation"),
    ok: () => E.stepReady(S, 2),
    body: () => [
      el("h4", {}, "Skills ", count(liveSkills().length, 3)),
      listEditor(sh().skills, { make: (name) => ({ name }), placeholder: "A Skill" }),
      el("h4", {}, "Resources ", count(liveResources().length, 3)),
      listEditor(sh().resources, { make: (name) => ({ name }), placeholder: "A Resource" }),
    ],
  },
  {
    title: "Three Experiences", short: "Experiences",
    missing: () => { const i = [1, 2, 3].find((m) => !memText(m)); return i ? [`Write Memory ${i + 1}.`, ["#create textarea", i - 1]] : null; },
    hint: "Write three more Experiences, each in its own Memory. Each one should tie two of your traits together, like a person and a thing you own.",
    page: () => rulePage("Vampire Creation"),
    ok: () => E.stepReady(S, 3),
    body: () => [traitChips(), memField(1, "Memory 2"), memField(2, "Memory 3"), memField(3, "Memory 4")],
  },
  {
    title: "The one who made you", short: "Your maker",
    missing: () => more(livingChars(true).length, 1, "maker", "makers", "Name, what they are")
      || more(sh().marks.length, 1, "Mark", "Marks", "A Mark, and how you hide it")
      || (!memText(4) ? ["Write how you were made.", "#create textarea"] : null),
    hint: "Create the Immortal who turned you, a Mark your vampire now bears, and an Experience telling how you became a creature of the night. That Experience fills your fifth Memory.",
    page: () => rulePage("Vampire Creation") + 1,
    ok: () => E.stepReady(S, 4),
    body: () => [
      el("h4", {}, "Your maker ", count(livingChars(true).length, 1)),
      listEditor(sh().characters, { filter: (c) => c.immortal, make: (name) => ({ name, immortal: true, gone: false }), placeholder: "Name, what they are" }),
      el("h4", {}, "Mark ", count(sh().marks.length, 1)),
      listEditor(sh().marks, { make: (name) => ({ name }), placeholder: "A Mark, and how you hide it" }),
      memField(4, "How you were made"),
    ],
  },
  {
    title: "How you'll play", short: "How you'll play",
    missing: () => null,
    hint: "Your vampire is ready: three Skills, three Resources, a Mark, mortals, an Immortal and an Experience in each of five Memories. Pick how to play, then begin at the first prompt.",
    page: () => rulePage("Playing the Game"),
    ok: () => E.stepReady(S, 5),
    body: () => [
      checkField("Journaling game: write a journal entry as well as the Experience for each prompt", "journal"),
      checkField("Shuffle in the alternative and additional prompts the first time you land on a prompt", "shuffle"),
      checkField("Play on to 135 with Jackson Tegu's prompts after 80", "playOn"),
      el("label", { class: "lbl" }, "Start with ", startPicker()),
      el("p", { class: "small", id: "start-preview" }),
    ],
  },
];
function field(label, input, get, set) {
  return el("label", { class: "lbl" }, label, bindText(input, get, set));
}
function memField(i, label) {
  const ta = el("textarea", { class: "wide", rows: 3, placeholder: "I…" });
  return field(label, ta, () => memText(i), (v) => {
    E.setCreationMemory(sh(), i, v);
    renderSheet();
    refreshCreateNav();
  });
}
/* "Add 2 more mortals." and the box to type them in */
function more(have, need, one, many, placeholder) {
  if (have >= need) return null;
  const n = need - have;
  return [`Add ${n} more ${n === 1 ? one : many}.`, `#create input[placeholder="${placeholder}…"]`];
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
    el("div", { class: "steps-row" },
      el("div", { class: "steps" }, STEPS.map((x, i) => el("span", { class: i === S.step ? "on" : i < S.step ? "done" : "", title: x.short }, String(i + 1)))),
      el("span", { class: "step-of" }, `Step ${S.step + 1} of ${STEPS.length}: ${st.short}`),
      S.step === 0 ? el("button", { class: "quiet how-link", onclick: () => $("dlg-welcome").showModal() }, "How this works") : ""),
    el("h2", {}, st.title),
    el("p", { class: "hint" }, st.hint),
    el("div", { class: "create-body" }, st.body()),
    el("div", { class: "actions" },
      el("button", { id: "c-back", disabled: S.step === 0, onclick: () => goStep(-1) }, "Back"),
      el("button", { id: "c-next", class: "primary", onclick: () => (S.step === STEPS.length - 1 ? beginPlay() : goStep(1)) },
        S.step === STEPS.length - 1 ? "Begin the game" : "Next"),
      el("span", { id: "c-missing", class: "missing" })),
  );
  refreshCreateNav();
  maybeWelcome();
}
/* the welcome pops up once, the first time someone starts making a vampire */
const WELCOME_SEEN = "tyov-welcome-seen";
function maybeWelcome() {
  if (S.phase !== "create" || S.step !== 0 || localStorage.getItem(WELCOME_SEEN)) return;
  const d = $("dlg-welcome");
  if (d.open) return;
  localStorage.setItem(WELCOME_SEEN, "1");
  d.showModal();
}
/* Next stays off until the step is done. Says what's missing and marks the box to fill. */
function refreshCreateNav() {
  const b = $("c-next");
  if (!b) return;
  const st = STEPS[S.step];
  b.disabled = !st.ok();
  const miss = b.disabled && st.missing ? st.missing() : null;
  const note = $("c-missing");
  if (note) note.textContent = miss ? miss[0] : "";
  document.querySelectorAll("#create .todo").forEach((x) => x.classList.remove("todo"));
  if (miss) {
    const [sel, n = 0] = [].concat(miss[1]);
    document.querySelectorAll(sel)[n]?.classList.add("todo");
  }
}

/* ------------------------------------------------------------------ the first prompt guide */
const GUIDE_OFF = "tyov-guide-off";
function renderGuide() {
  const on = S.phase === "play" && !S.over && !!S.current && S.chronicle.length === 0 && !localStorage.getItem(GUIDE_OFF);
  $("playing").classList.toggle("guided", on);
  const box = $("guide");
  box.hidden = !on;
  if (!on) return;
  box.replaceChildren(
    el("p", {}, el("b", {}, "Your first prompt. "), "Every turn goes the same way:"),
    el("ol", {},
      el("li", {}, "Read the prompt and think about what happened to your vampire."),
      el("li", {}, "Do what the grey slip lists. It changes your vampire's sheet."),
      el("li", {}, "Write the Experience: one sentence, in first person, about what happened."),
      el("li", {}, "Press Record, then Roll to move to the next prompt.")),
    el("button", { onclick: () => { localStorage.setItem(GUIDE_OFF, "1"); renderGuide(); } }, "Got it, hide this"));
}
function goStep(n) {
  view.manual = false;
  change(() => (n > 0 ? E.nextStep(S) : E.prevStep(S)), true);
}
function beginPlay() {
  view.manual = false;
  change(() => E.beginPlay(S, B), true);
}

/* ------------------------------------------------------------------ rendering: play */
/* Prompt text with its game words picked out (R17). */
const highlight = (t) => E.keywordPieces(t).map((x) => (x.tag ? el("span", { class: `kw kw-${x.tag}` }, x.text) : x.text));
function paragraphs(text) {
  return text.split("\n").map((t) => {
    const p = el("p", {}, highlight(t));
    if (t.includes("The game is over.")) p.className = "gameover";
    return p;
  });
}
const tagText = (t) => t.label + (t.actions.length ? ` · ${t.actions.join(", ")}` : "");
function tagChips(tags, onPick) {
  return tags.map((t) => el("button", {
    type: "button", class: `tag tag-${t.key}`, title: `Show every prompt tagged ${t.label}`,
    onclick: () => onPick(t.key),
  }, tagText(t)));
}

/* ------------------------------------------------------------------ browsing prompts by tag */
const browse = { tags: [], words: "" };
const SHOW_MAX = 60;
function entryLabel(e) {
  if (e.sid === "start") return `Alternate start ${e.key}`;
  if (e.sid === "end") return `Alternate ending ${e.key}`;
  return `${SETS[e.sid].label} ${e.key}`;
}
function openBrowse(tag) {
  browse.tags = tag ? [tag] : [];
  browse.words = "";
  $("ix-words").value = "";
  renderBrowse();
  if (!$("dlg-index").open) $("dlg-index").showModal();
}
function toggleBrowseTag(key) {
  browse.tags = browse.tags.includes(key) ? browse.tags.filter((k) => k !== key) : [...browse.tags, key];
  renderBrowse();
}
function renderBrowse() {
  const counts = E.tagCounts(B);
  const all = [...E.KEYWORDS, E.END_TAG];
  $("ix-tags").replaceChildren(...all.map((k) => el("button", {
    type: "button", class: `tag tag-${k.key}`, "aria-pressed": String(browse.tags.includes(k.key)),
    onclick: () => toggleBrowseTag(k.key),
  }, `${k.label} `, el("span", { class: "n" }, String(counts[k.key] || 0)))));
  const found = E.findByTags(B, browse.tags, browse.words);
  $("ix-count").textContent = (browse.tags.length || browse.words
    ? `${found.length} of ${E.allEntries(B).length} entries.`
    : `All ${found.length} entries. Pick tags to narrow them down.`)
    + (found.length > SHOW_MAX ? ` Showing the first ${SHOW_MAX}.` : "");
  $("ix-list").replaceChildren(...found.slice(0, SHOW_MAX).map((e) => el("li", {},
    el("div", { class: "ix-head" },
      el("b", {}, entryLabel(e)),
      hasArt() && pagesFor(e.id).length ? el("button", { type: "button", class: "quiet", onclick: () => showEntryPage(e.id) }, "See page") : null),
    el("div", { class: "chips tags" }, tagChips(e.tags, (k) => { if (!browse.tags.includes(k)) toggleBrowseTag(k); })),
    el("div", { class: "ix-text" }, paragraphs(e.text)))));
}
function showEntryPage(id) {
  const pages = pagesFor(id);
  if (!pages.length) return;
  view.pages = pages;
  view.page = pages[0];
  view.manual = true;
  $("dlg-index").close();
  renderViewer();
  if (window.innerWidth < 820) $("viewer").scrollIntoView({ behavior: "smooth" });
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
    $("prompt-tags").replaceChildren(...tagChips(E.tagsFor(c.text, c.gameOver), openBrowse));
  } else if (S.over) {
    $("prompt-key").textContent = "";
    $("prompt-set").textContent = "";
    $("prompt-text").replaceChildren(el("p", {}, "Your vampire's story has ended."));
    $("prompt-tags").replaceChildren();
  } else {
    const last = S.chronicle[S.chronicle.length - 1];
    $("prompt-key").textContent = last ? `${promptLabel(last)} ✓` : "";
    $("prompt-set").textContent = last ? "Recorded" : "";
    $("prompt-text").replaceChildren(el("p", {}, `Roll to move on from prompt ${S.pos}.`));
    $("prompt-tags").replaceChildren();
  }
  $("roll-out").textContent = c && c.roll ? rollText(c.roll) : "";

  // version picker
  const ver = $("ver");
  const vs = c && c.kind === "prompt" ? versionsAt(c.pos) : [];
  $("ver-wrap").hidden = vs.length < 2;
  ver.replaceChildren(...vs.map((sid) => {
    const n = left(sid, c.pos), all = B.idx[sid][c.pos].entries.length;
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
  renderGuide();
}
function fillEndings(sel, withBlank) {
  const opts = BOOK.book.endings.map((e) => el("option", { value: e.key }, `${e.key}. ${e.text.slice(0, 60)}…`));
  if (withBlank) opts.unshift(el("option", { value: "" }, "keep this prompt"));
  sel.replaceChildren(...opts);
}

function renderExpTargets() {
  const sel = $("exp-target"), mem = sh().memories;
  const prev = sel.value;
  const opts = E.expTargets(sh()).map((t) => el("option", { value: t.value }, t.isNew
    ? `a new Memory (Memory ${t.memory + 1})`
    : `Memory ${t.memory + 1} (${mem[t.memory].exps.length}/${MEM_EXPS}): ${(mem[t.memory].exps[0] || "").slice(0, 38)}…`));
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
  const show = E.agingDue(S);
  box.hidden = !show;
  if (!show) return;
  box.replaceChildren(
    el("p", {}, `${S.sinceAged} prompts have passed since a mortal last died of old age. Has someone?`),
    el("div", { class: "btnrow" },
      mortals.map((c) => el("button", {
        onclick: () => change(() => E.diesOfAge(S, c)),
      }, `${shortName(c.name)} dies`)),
      el("button", { class: "quiet", onclick: () => change(() => E.notYet(S)) }, "Not yet")));
}
const shortName = (n) => (n || "").split(/[,;]/)[0].trim().slice(0, 40) || "(unnamed)";

/* The tools for each instruction. Substitutions follow the book: no Skill to check means
   losing a Resource, no Resource to lose means checking a Skill, and having neither ends the game. */
function renderTasks() {
  const box = $("tasks");
  if (!S.current || S.phase !== "play" || S.over) return box.replaceChildren();
  const tasks = E.currentTasks(S);
  const all = Object.keys(TASK_LABEL);
  box.replaceChildren(
    el("div", { class: "box tasks" },
      el("div", { class: "tasks-head" }, tasks.length ? "This prompt changes your vampire:" : "Change your vampire as the prompt says:"),
      tasks.map(taskCard),
      el("label", { class: "small other" }, "Something else? ",
        el("select", {
          onchange: (e) => { if (e.target.value) change(() => E.addExtraTask(S, e.target.value)); },
        }, el("option", { value: "" }, "pick a change…"), all.map((k) => el("option", { value: k }, TASK_LABEL[k]))))));
}
function taskCard(t) {
  const done = E.taskDone(S, t.kind);
  const finished = done >= t.n;
  const head = el("div", { class: "task-head" },
    el("span", { class: finished ? "tick on" : "tick" }, finished ? "✓" : "•"),
    el("b", {}, TASK_LABEL[t.kind] + (t.n > 1 ? ` ×${t.n}` : "")),
    done ? el("span", { class: "small" }, ` done ${done}`) : null,
    finished ? null : el("button", {
      class: "quiet skip", title: "For prompts that only ask for this in some cases",
      onclick: () => change(() => E.skipTask(S, t.kind, t.n)),
    }, "doesn't apply"));
  return el("div", { class: "task" + (finished ? " finished" : "") }, head, finished ? null : el("div", { class: "task-body" }, taskBody(t.kind)));
}
const runTask = (kind, pick) => () => change(() => E.doTask(S, kind, pick));
function choices(items, label, kind) {
  return el("div", { class: "btnrow" }, items.map((it) => el("button", { onclick: runTask(kind, it) }, label(it))));
}
function adder(kind, placeholder) {
  const inp = el("input", { type: "text", placeholder });
  const go = () => { if (inp.value.trim()) runTask(kind, inp.value)(); };
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  return el("div", { class: "adder" }, inp, el("button", { onclick: go }, "Add"));
}
/* "Create a Character" without saying which kind: the player picks. */
function charAdder() {
  const inp = el("input", { type: "text", placeholder: ADD_HINT.newChar });
  const kind = el("select", { "aria-label": "Mortal or immortal" }, el("option", { value: "" }, "mortal"), el("option", { value: "1" }, "immortal"));
  const go = () => { if (inp.value.trim()) runTask("newChar", { name: inp.value, immortal: !!kind.value })(); };
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  return el("div", { class: "adder" }, inp, kind, el("button", { onclick: go }, "Add"));
}
const ADD_HINT = {
  gainSkill: "New Skill", gainResource: "New Resource", gainMark: "New Mark",
  newMortal: "Name, a few words", newImmortal: "Name, what they are", newChar: "Name, a few words",
};
/* Draws whatever the engine says a task can be right now, substitutions and game over included. */
function taskBody(kind) {
  const s = sh();
  const o = E.taskOptions(s, kind);
  const sub = (text) => el("p", { class: "bad" }, text);
  switch (o.mode) {
    case "check":
      return [o.substitute ? sub("No Resources left, so you check a Skill instead. Things have gone very badly: narrate the worst outcome.") : null,
        choices(o.items, (x) => `☐ ${x.name}`, kind)];
    case "loseResource":
      return [o.substitute ? sub("No unchecked Skills left, so you lose a Resource instead. Things have gone very badly: narrate the worst outcome.") : null,
        choices(o.items, (x) => `✕ ${x.name}`, kind)];
    case "loseSkill":
      return choices(o.items, (x) => `✕ ${x.name}${x.checked ? " ✓" : ""}`, kind);
    case "gameOver":
      return [
        el("p", { class: "bad" }, o.reason + " The game is over. ", el("button", { class: "quiet", onclick: () => showRule("The Game Ends", 24) }, "Rules")),
        el("button", { class: "primary", onclick: runTask(kind) }, "End the game here"),
      ];
    case "add": return kind === "newChar" ? charAdder() : adder(kind, ADD_HINT[kind]);
    case "loseMark": return choices(o.items, (x) => `✕ ${x.name}`, kind);
    case "revive": return choices(o.items, (c) => `${shortName(c.name)} comes back`, kind);
    case "convert": return choices(o.items, (c) => `${shortName(c.name)} becomes immortal`, kind);
    case "regain": return choices(o.items, (i) => `Remember: ${(s.forgotten[i].exps[0] || "…").slice(0, 50)}`, kind);
    case "killAll": return el("button", { onclick: runTask(kind) }, `Strike out all ${o.items.length}: ${o.items.map((c) => shortName(c.name)).join(", ")}`);
    case "kill": return choices(o.items, (c) => `✕ ${shortName(c.name)}${c.immortal ? " (immortal)" : ""}`, kind);
    case "forget": return choices(o.items, (i) => `Forget Memory ${i + 1}`, kind);
    case "loseSlot":
      return choices(o.items, (i) => (s.memories[i] ? `Remove slot ${i + 1} (forgets Memory ${i + 1})` : `Remove empty slot ${i + 1}`), kind);
    case "addSlot": return el("button", { onclick: runTask(kind) }, `Add a Memory slot (you'll have ${s.memories.length + 1})`);
    case "loseDiary": return el("button", { onclick: runTask(kind) }, `Lose the Diary and its ${s.diary.memories.length} Memories`);
    default: return o.reason ? el("p", { class: "small" }, o.reason) : null;
  }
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
      onclick: () => { if (confirmInline(`forget${i}`, `Forget Memory ${i + 1} and every Experience in it?`)) change(() => E.forgetMemory(sh(), i)); },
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
      el("button", { class: "primary", onclick: () => { ui.diaryFor = null; change(() => E.moveToDiary(sh(), i)); } }, "Write it into the Diary"),
      el("span", { class: "small" }, " It can't gain Experiences once it's in there."));
  }
  const inp = el("input", { type: "text", placeholder: "What is your Diary? (a leather book, painted pots…)" });
  const go = () => {
    const r = change(() => E.moveToDiary(sh(), i, inp.value));
    if (r && r.ok) { ui.diaryFor = null; renderAll(false); }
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
          onclick: () => { if (confirmInline("losediary", "Lose the Diary and every Memory in it?")) change(() => E.loseDiary(sh())); },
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
        onchange: act(() => { if (!it.lost) E.loseResource(sh(), it); else it.lost = false; }),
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
    el("div", { class: "c-head" }, `${promptLabel(c)} · ${setLabel(c)}`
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
    const i = B.order.indexOf(key);
    for (const k of B.order.slice(i + 1)) {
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
async function copyText() {
  const t = E.chronicleText(S);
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
    S = E.migrate(g);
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
  S = E.newState();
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
/* Light or dark look. Kept apart from the game, since it's about this screen, not your vampire. */
function applyTheme() {
  let t = localStorage.getItem("tyov-theme") || "auto";
  if (t === "auto") t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = t;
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
    $("opt-theme").value = localStorage.getItem("tyov-theme") || "auto";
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
  $("opt-theme").onchange = (e) => { localStorage.setItem("tyov-theme", e.target.value); applyTheme(); };
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
  $("ver").onchange = (e) => changeVersion(e.target.value);
  $("end-pick").onchange = (e) => { if (e.target.value) useEnding(e.target.value); };
  $("btn-end-any").onclick = () => useEnding($("end-any").value);
  $("btn-goto").onclick = () => gotoPrompt($("goto").value);
  $("goto").addEventListener("keydown", (e) => { if (e.key === "Enter") gotoPrompt($("goto").value); });
  $("draft").addEventListener("input", (e) => { S.draft = e.target.value; persist(true); });
  $("exp-draft").addEventListener("input", (e) => { S.expDraft = e.target.value; persist(true); });
  $("no-exp").onchange = (e) => { S.noExp = e.target.checked; persist(); renderExpTargets(); };
  bindText($("vamp-name"), () => S?.sheet.name, (v) => { S.sheet.name = v; });
  $("btn-index").onclick = () => openBrowse(null);
  $("ix-words").addEventListener("input", (e) => { browse.words = e.target.value; renderBrowse(); });
  $("ix-clear").onclick = () => { browse.tags = []; browse.words = ""; $("ix-words").value = ""; renderBrowse(); };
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
  B = E.indexBook(BOOK.book);
  fillRulesPicker();
  try {
    const r = await fetch("../data/overrides.json", { cache: "no-store" });
    if (r.ok) overrides = await r.json();
  } catch { /* none yet */ }
  try { Object.assign(overrides, JSON.parse(localStorage.getItem(OVR_KEY) || "null") || {}); } catch { /* ignore */ }

  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch { saved = null; }
  S = saved ? E.migrate(saved) : E.newState();
  $("loading").hidden = true;
  $("game").hidden = false;
  persist();
  renderAll(true);
}
boot();
