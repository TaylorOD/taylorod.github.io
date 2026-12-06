/* Thousand Year Old Vampire — local journal.
   Reads data/book.json (built from your own copy of the book by tools/build_book.py)
   and the page images in data/pages/. Your game is kept in this browser's localStorage. */
"use strict";

const SAVE_KEY = "tyov-local-game";
const OVR_KEY = "tyov-local-page-overrides";
const MAX_MAIN = 80, MAX_PLAYON = 135;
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
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k in n && typeof v !== "string") n[k] = v;
    else n.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) n.append(c);
  return n;
};

let BOOK = null;        // book.json
let IDX = {};           // IDX[set][num] = prompt
let ORDER = [];         // map keys in book order (for shifting fixes)
let overrides = {};     // mapKey -> [pages]
let S = null;           // game state
let history = [];       // undo snapshots
let view = { page: 1, pages: [] };

/* ------------------------------------------------------------------ state */
function blankSheet() {
  return {
    name: "",
    memories: [null, null, null, null, null],
    diary: null,
    skills: [], resources: [], characters: [], marks: [], forgotten: [],
  };
}
function newState(opts = {}) {
  return {
    v: 1,
    settings: { shuffle: !!opts.shuffle, playOn: !!opts.playOn },
    pos: 1,
    current: null,
    used: {},
    choice: {},
    over: false,
    draft: "",
    sheet: Object.assign(blankSheet(), { name: opts.name || "" }),
    chronicle: [],
    lastRoll: null,
  };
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
}
const d = (n) => 1 + Math.floor(Math.random() * n);

/* ------------------------------------------------------------------ actions */
function doRoll() {
  if (S.over || S.current) return;
  checkpoint();
  const d10 = d(10), d6 = d(6), move = d10 - d6;
  let target = Math.max(1, S.pos + move);
  const hi = maxPos();
  if (target > hi) target = hi;
  const roll = { d10, d6, move, from: S.pos, landed: target };
  while (target <= hi && isSpent(target)) target++;
  S.lastRoll = roll;
  if (target > hi) {
    S.over = true;
    S.current = null;
    toast("Every prompt is spent. The game is over.");
  } else {
    roll.to = target;
    land(target, roll);
  }
  persist();
  renderAll(true);
}

function doRecord() {
  if (!S.current || S.over) return;
  const draft = $("draft").value;
  if (!draft.trim() && !confirmInline("btn-record", "Record without writing anything?")) return;
  checkpoint();
  const c = S.current;
  if (c.kind === "prompt") S.used[`${c.set}:${c.pos}`] = usedOf(c.set, c.pos) + 1;
  if (c.kind === "start") S.used["main:1"] = Math.max(usedOf("main", 1), 1);
  S.chronicle.push({
    kind: c.kind, set: c.set || null, key: c.key, mapKey: c.mapKey, roll: c.roll || null,
    prompt: c.text, text: draft, at: new Date().toISOString(),
  });
  if (c.gameOver) S.over = true;
  S.current = null;
  S.draft = "";
  $("draft").value = "";
  persist();
  renderAll(false);
  if (S.over) toast("The game is over.");
}

/* Asks for a second click instead of using a blocking dialog. */
const armed = {};
function confirmInline(btnId, msg) {
  if (armed[btnId] && Date.now() - armed[btnId] < 4000) { delete armed[btnId]; return true; }
  armed[btnId] = Date.now();
  toast(msg + " Click again to confirm.");
  return false;
}

function changeVersion(sid) {
  const c = S.current;
  if (!c || c.kind !== "prompt" || sid === c.set) return;
  checkpoint();
  S.choice[c.pos] = sid;
  S.current = entryFor(sid, c.pos, c.roll);
  persist();
  renderAll(true);
}
function useEnding(key) {
  const e = BOOK.book.endings.find((x) => x.key === key);
  if (!e || S.over) return;
  checkpoint();
  S.current = { kind: "ending", key: e.key, mapKey: `end:${e.key}`, text: e.text, gameOver: e.gameOver, replaces: S.current };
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
  if (r.to != null && r.to !== r.landed) s += ` · ${r.landed} spent, on to ${r.to}`;
  return s;
}

function renderPlay(resetDraft) {
  const c = S.current;
  $("over-banner").hidden = !S.over;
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
    $("prompt-key").textContent = last ? `${last.key} ✓` : "";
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

  // alternate ending offered on a game-ending prompt
  const offerEnd = c && c.kind === "prompt" && c.gameOver;
  $("end-wrap").hidden = !offerEnd;
  fillEndings($("end-pick"), true);
  fillEndings($("end-any"), false);

  $("btn-record").disabled = !c || S.over;
  $("btn-roll").disabled = !!c || S.over;
  $("draft").disabled = !c || S.over;
  $("goto").max = maxPos();
  if (resetDraft) $("draft").value = S.draft || "";
  renderExpTargets();
}
function fillEndings(sel, withBlank) {
  const opts = BOOK.book.endings.map((e) => el("option", { value: e.key }, `${e.key}. ${e.text.slice(0, 60)}…`));
  if (withBlank) opts.unshift(el("option", { value: "" }, "keep this prompt"));
  sel.replaceChildren(...opts);
}
function renderExpTargets() {
  const sel = $("exp-target"), mem = S.sheet.memories;
  const opts = [];
  mem.forEach((m, i) => {
    if (m && m.exps.length < 3) opts.push(el("option", { value: `m${i}` }, `Memory ${i + 1} (${m.exps.length}/3)`));
  });
  const free = mem.findIndex((m) => !m);
  if (free >= 0) opts.push(el("option", { value: `new${free}` }, `a new Memory (slot ${free + 1})`));
  if (!opts.length) opts.push(el("option", { value: "" }, "no room: forget a Memory first"));
  sel.replaceChildren(...opts);
  $("btn-add-exp").disabled = !opts[0].value;
}
function addExperienceFromDraft() {
  const text = $("draft").value.trim() || (S.chronicle.at(-1)?.text || "").trim();
  if (!text) return toast("Write something first");
  const t = $("exp-target").value;
  if (!t) return;
  checkpoint();
  if (t.startsWith("new")) S.sheet.memories[+t.slice(3)] = { exps: [text] };
  else S.sheet.memories[+t.slice(1)].exps.push(text);
  persist();
  renderSheet();
  renderExpTargets();
  toast("Experience added");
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
  return () => { checkpoint(); fn(); persist(); renderSheet(); renderExpTargets(); };
}

function memoryCard(m, i, where) {
  const inDiary = where === "diary";
  const exps = m.exps.map((x, j) => bindText(
    el("textarea", { class: "exp", rows: 2, "aria-label": `Experience ${j + 1}` }),
    () => m.exps[j], (v) => { m.exps[j] = v; }));
  const btns = [];
  if (!inDiary) {
    btns.push(el("button", { onclick: act(() => m.exps.push("")), disabled: m.exps.length >= 3 }, "+ Experience"));
    const diary = S.sheet.diary;
    const canDiary = diary && !diary.lost && diary.memories.length < 4;
    btns.push(el("button", {
      onclick: act(() => { diary.memories.push(m); S.sheet.memories[i] = null; }),
      disabled: !canDiary, title: canDiary ? "Move this Memory into the diary" : "Needs a diary with room",
    }, "To diary"));
    btns.push(el("button", {
      onclick: act(() => { S.sheet.forgotten.push({ exps: m.exps, how: "forgotten" }); S.sheet.memories[i] = null; }),
    }, "Forget"));
  } else if (!S.sheet.diary.lost) {
    const free = S.sheet.memories.findIndex((x) => !x);
    btns.push(el("button", {
      onclick: act(() => { S.sheet.memories[free] = m; S.sheet.diary.memories.splice(i, 1); }),
      disabled: free < 0, title: "Move back to your mind (needs a free Memory slot)",
    }, "Back to mind"));
  }
  return el("div", { class: "mem" },
    el("div", { class: "mem-head" },
      el("span", {}, inDiary ? `Diary entry ${i + 1}` : `Memory ${i + 1} · ${m.exps.length}/3`),
      el("span", { class: "btns" }, btns)),
    exps);
}

function renderSheet() {
  const sh = S.sheet;
  const name = $("vamp-name");
  name.value = sh.name || "";

  $("memories").replaceChildren(...sh.memories.map((m, i) => m ? memoryCard(m, i, "mind") :
    el("div", { class: "mem empty" }, el("span", {}, `Memory ${i + 1} · empty`),
      el("button", { onclick: act(() => { sh.memories[i] = { exps: [""] }; }) }, "New memory"))));

  const dbox = $("diary");
  if (!sh.diary) {
    dbox.replaceChildren(el("button", { onclick: act(() => { sh.diary = { lost: false, memories: [] }; }) }, "Create a diary"));
  } else {
    dbox.replaceChildren(el("div", { class: "diary-box" + (sh.diary.lost ? " lost" : "") },
      el("div", { class: "mem-head" },
        el("span", {}, sh.diary.lost ? "The diary is lost" : `${sh.diary.memories.length}/4 Memories`),
        el("span", { class: "btns" }, sh.diary.lost
          ? el("button", { onclick: act(() => { sh.diary = null; }) }, "Start a new diary")
          : el("button", {
            onclick: act(() => {
              sh.diary.lost = true;
              for (const m of sh.diary.memories) sh.forgotten.push({ exps: m.exps, how: "lost with the diary" });
            }),
          }, "Lose diary"))),
      sh.diary.memories.map((m, i) => memoryCard(m, i, "diary"))));
  }

  renderItems("skills", sh.skills, "checked", "checked", "New skill");
  renderItems("resources", sh.resources, "lost", "lost", "New resource");
  renderItems("characters", sh.characters, "gone", "gone", "New character", true);
  renderItems("marks", sh.marks, null, null, "New mark");

  $("forgotten").replaceChildren(...(sh.forgotten.length ? sh.forgotten.map((f) =>
    el("li", {}, f.exps.filter(Boolean).join(" / ") || "(empty memory)", el("span", { class: "small" }, ` — ${f.how}`)))
    : [el("li", { class: "small" }, "Nothing forgotten yet.")]));
  $("chron-count").textContent = S.chronicle.length ? `(${S.chronicle.length})` : "";
}

function renderItems(id, list, flag, flagLabel, placeholder, isChar) {
  const rows = list.map((it, i) => {
    const li = el("li", { class: flag && it[flag] && flag !== "checked" ? "off" : "" });
    if (flag === "checked") {
      li.append(el("label", { title: "Checked" }, el("input", {
        type: "checkbox", checked: !!it.checked, onchange: act(() => { it.checked = !it.checked; }),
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
    if (flag && flag !== "checked") {
      li.append(el("label", {}, el("input", {
        type: "checkbox", checked: !!it[flag], onchange: act(() => { it[flag] = !it[flag]; }),
      }), flagLabel));
    }
    li.append(el("button", { onclick: act(() => list.splice(i, 1)), title: "Remove", "aria-label": "Remove" }, "✕"));
    return li;
  });
  const add = el("input", { type: "text", placeholder: `${placeholder}…` });
  const doAdd = () => {
    if (!add.value.trim()) return;
    checkpoint();
    list.push(isChar ? { name: add.value.trim(), immortal: false, gone: false } : { name: add.value.trim() });
    persist();
    renderSheet();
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
    el("div", { class: "c-text" }, c.text || "—"))));
}

/* ------------------------------------------------------------------ page viewer */
const hasArt = () => BOOK && BOOK.art && BOOK.art.pages > 0;
const pageSrc = (n) => `../data/pages/p${String(n).padStart(4, "0")}.jpg`;
function pagesFor(mapKey) {
  if (!mapKey) return [];
  return overrides[mapKey] || BOOK.pageMap[mapKey]?.pages || [];
}
function viewKey() {
  if (S.current) return S.current.mapKey;
  return S.chronicle.at(-1)?.mapKey || "main:1a";
}
function syncViewToPrompt() {
  view.pages = pagesFor(viewKey());
  view.page = view.pages[0] || 1;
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
    // warm the neighbours
    for (const n of [view.page - 1, view.page + 1]) if (n >= 1 && n <= total) new Image().src = pageSrc(n);
  }
  const key = viewKey();
  const label = key.replace(/^[a-z]+:/, "");
  const on = view.pages.includes(view.page);
  const how = overrides[key] ? "fixed by you" : BOOK.pageMap[key]?.how === "guess" ? "best guess" : "";
  $("page-label").textContent = `Page ${view.page} of ${total}` + (BOOK.art.artPages.includes(view.page) ? " · art" : "");
  $("page-for").textContent = on
    ? `${label}` + (view.pages.length > 1 ? ` (${view.pages.indexOf(view.page) + 1} of ${view.pages.length})` : "") + (how ? ` · ${how}` : "")
    : `${label} is on p. ${view.pages.join(", ") || "?"}`;
  $("page-back").disabled = on && view.page === view.pages[0];
  $("page-prev").disabled = view.page <= 1;
  $("page-next").disabled = view.page >= total;
  $("fix-key").textContent = label;
  $("fix-reset").disabled = !overrides[key];
  $("fix-note").textContent = BOOK.art.hasText
    ? "Pages were matched to prompts by their text."
    : "This PDF has no text layer, so pages were placed by order. Fix any that are off.";
  if (!$("lightbox").hidden) renderLightbox();
}
function step(n) {
  if (!hasArt()) return;
  view.page = Math.min(Math.max(1, view.page + n), BOOK.art.pages);
  renderViewer();
}
function fixPage() {
  const key = viewKey();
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
  renderViewer();
  toast(`Page ${view.page} set for ${key.replace(/^[a-z]+:/, "")}` + (shifted ? `, ${shifted} later entries shifted` : ""));
}
function resetFix() {
  delete overrides[viewKey()];
  saveOverrides();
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
  const sh = S.sheet, out = [];
  out.push(`THOUSAND YEAR OLD VAMPIRE${sh.name ? " — " + sh.name : ""}`, "");
  for (const c of S.chronicle) {
    out.push(`== ${promptLabel(c)} (${c.kind === "prompt" ? SETS[c.set].label : setLabel(c)})${c.roll ? " · " + rollText(c.roll) : ""}`);
    out.push(c.prompt, "", c.text || "—", "");
  }
  out.push("== MEMORIES");
  sh.memories.forEach((m, i) => { if (m) out.push(`${i + 1}. ${m.exps.filter(Boolean).join(" / ")}`); });
  if (sh.diary) {
    out.push("", `== DIARY${sh.diary.lost ? " (lost)" : ""}`);
    sh.diary.memories.forEach((m) => out.push(`- ${m.exps.filter(Boolean).join(" / ")}`));
  }
  const list = (title, arr, f) => { if (arr.length) out.push("", `== ${title}`, ...arr.map(f)); };
  list("SKILLS", sh.skills, (s) => `- ${s.name}${s.checked ? " [checked]" : ""}`);
  list("RESOURCES", sh.resources, (s) => `- ${s.name}${s.lost ? " [lost]" : ""}`);
  list("CHARACTERS", sh.characters, (s) => `- ${s.name} (${s.immortal ? "immortal" : "mortal"})${s.gone ? " [gone]" : ""}`);
  list("MARKS", sh.marks, (s) => `- ${s.name}`);
  list("FORGOTTEN", sh.forgotten, (f) => `- ${f.exps.filter(Boolean).join(" / ")} (${f.how})`);
  return out.join("\n");
}
async function copyText() {
  const t = chronicleText();
  try {
    await navigator.clipboard.writeText(t);
    toast("Chronicle copied");
  } catch {
    const ta = el("textarea", {}, t);
    document.body.append(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    toast("Chronicle copied");
  }
}
function saveFile() {
  const blob = new Blob([JSON.stringify({ app: "tyov-local", savedAt: new Date().toISOString(), game: S }, null, 1)], { type: "application/json" });
  const a = el("a", { href: URL.createObjectURL(blob), download: `tyov-${(S.sheet.name || "vampire").replace(/[^\w-]+/g, "_")}-${new Date().toISOString().slice(0, 10)}.json` });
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
    S = Object.assign(newState(), g);
    S.sheet = Object.assign(blankSheet(), g.sheet);
    persist();
    renderAll(true);
    toast("Game loaded");
  } catch (e) {
    toast("Couldn't load that file: " + e.message);
  }
}

/* ------------------------------------------------------------------ new game & options */
function openNew() {
  const sel = $("new-start");
  sel.replaceChildren(el("option", { value: "" }, "Prompt 1"),
    ...BOOK.book.starts.map((s) => el("option", { value: s.key }, `Alternate start ${s.key} (in place of 1a)`)));
  $("new-name").value = "";
  $("new-shuffle").checked = S?.settings.shuffle || false;
  $("new-playon").checked = S?.settings.playOn || false;
  $("new-start-text").textContent = "";
  $("dlg-new").returnValue = "";
  $("dlg-new").showModal();
}
function beginNew() {
  if (S && S.chronicle.length) checkpoint();
  S = newState({ name: $("new-name").value.trim(), shuffle: $("new-shuffle").checked, playOn: $("new-playon").checked });
  const startKey = $("new-start").value;
  if (startKey) {
    const s = BOOK.book.starts.find((x) => x.key === startKey);
    S.current = { kind: "start", key: s.key, mapKey: `start:${s.key}`, text: s.text, gameOver: false };
  } else {
    land(1, null);
  }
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
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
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
  $("new-start").onchange = () => {
    const s = BOOK.book.starts.find((x) => x.key === $("new-start").value);
    $("new-start-text").textContent = s ? s.text : "";
  };
  $("btn-settings").onclick = () => {
    $("opt-shuffle").checked = S.settings.shuffle;
    $("opt-playon").checked = S.settings.playOn;
    $("data-info").textContent = `Book data built ${BOOK.built.replace("T", " ")} from ${BOOK.text}`
      + (BOOK.art.file ? ` and ${BOOK.art.file} (${BOOK.art.pages} pages).` : ". No art PDF.");
    $("dlg-settings").showModal();
  };
  $("dlg-settings").addEventListener("close", () => {
    const sh = $("opt-shuffle").checked, po = $("opt-playon").checked;
    if (sh === S.settings.shuffle && po === S.settings.playOn) return;
    checkpoint();
    S.settings.shuffle = sh;
    S.settings.playOn = po;
    persist();
    renderPlay(false);
  });
  $("ver").onchange = (e) => changeVersion(e.target.value);
  $("end-pick").onchange = (e) => { if (e.target.value) useEnding(e.target.value); };
  $("btn-end-any").onclick = () => useEnding($("end-any").value);
  $("btn-goto").onclick = () => gotoPrompt($("goto").value);
  $("goto").addEventListener("keydown", (e) => { if (e.key === "Enter") gotoPrompt($("goto").value); });
  $("btn-add-exp").onclick = addExperienceFromDraft;
  $("draft").addEventListener("input", (e) => { S.draft = e.target.value; persist(true); });
  bindText($("vamp-name"), () => S?.sheet.name, (v) => { S.sheet.name = v; });

  $("page-prev").onclick = () => step(-1);
  $("page-next").onclick = () => step(1);
  $("page-back").onclick = () => { syncViewToPrompt(); renderViewer(); };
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
  try {
    const r = await fetch("../data/overrides.json", { cache: "no-store" });
    if (r.ok) overrides = await r.json();
  } catch { /* none yet */ }
  try { Object.assign(overrides, JSON.parse(localStorage.getItem(OVR_KEY) || "{}")); } catch { /* ignore */ }

  try { S = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch { S = null; }
  if (S) S.sheet = Object.assign(blankSheet(), S.sheet);
  $("loading").hidden = true;
  $("game").hidden = false;
  if (!S) {
    S = newState();
    land(1, null);
    persist();
    renderAll(true);
    openNew();
  } else {
    renderAll(true);
  }
}
boot();
