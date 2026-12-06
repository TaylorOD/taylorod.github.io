// Unit tests for the rules engine. One describe block per rule in RULES.md.
// They use a small made up book, so they run anywhere without your copy of the game.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import * as E from "../app/engine.js";

/* ------------------------------------------------------------------ a tiny fake book */
// Prompt n has three entries in 1..10 and one entry after that, like the real layout.
// The sentences are invented for tests. Prompt 12 ends the game.
function fakeBook({ upTo = 12 } = {}) {
  const prompts = [];
  for (let n = 1; n <= upTo; n++) {
    const letters = n <= 10 ? ["a", "b", "c"] : ["a"];
    prompts.push({
      num: n, group: null,
      entries: letters.map((l) => ({
        key: `${n}${l}`, text: n === 12 ? "Test prompt twelve. The game is over." : `Test prompt ${n}${l}. Check a Skill.`,
        gameOver: n === 12,
      })),
    });
  }
  return {
    sets: {
      main: { prompts },
      alternative: { prompts: [{ num: 3, group: null, entries: [{ key: "3a", text: "Alt three. Lose a Resource.", gameOver: false }] }] },
      rainbow: { prompts: [] }, faebrooke: { prompts: [] }, tegu: { prompts: [] },
    },
    starts: [{ key: "A", text: "An alternate start for testing." }],
    endings: [{ key: "A", text: "An alternate ending for testing. The game is over.", gameOver: true }],
  };
}
const B = E.indexBook(fakeBook());

/* A game already in play, with a filled sheet like after creation. */
function playing() {
  const S = E.newState();
  const sh = S.sheet;
  sh.name = "Test";
  sh.memories = [0, 1, 2, 3, 4].map((i) => ({ exps: [`memory ${i + 1}`] }));
  sh.characters = [{ name: "M1", immortal: false }, { name: "M2", immortal: false }, { name: "M3", immortal: false }, { name: "Maker", immortal: true }];
  sh.skills = [{ name: "S1" }, { name: "S2" }, { name: "S3" }];
  sh.resources = [{ name: "R1" }, { name: "R2" }, { name: "R3" }];
  sh.marks = [{ name: "Mark" }];
  S.phase = "play";
  E.land(S, B, 1, null);
  return S;
}
const dice = (d10, d6) => ({ d10, d6 });
function recordAny(S, target) {
  const t = target || E.expTargets(S.sheet)[0]?.value;
  return E.record(S, { exp: "Something happened.", target: t });
}

/* ------------------------------------------------------------------ R1 */
describe("R1 rolling", () => {
  test("moves forward by d10 minus d6", () => {
    const S = playing();
    recordAny(S);
    const r = E.roll(S, B, dice(7, 3));
    assert.equal(r.move, 4);
    assert.equal(S.current.key, "5a");
  });
  test("moves backward on a negative roll", () => {
    const S = playing();
    S.pos = 6; S.current = null;
    E.roll(S, B, dice(2, 5));
    assert.equal(S.pos, 3);
  });
  test("never goes below prompt 1", () => {
    const S = playing();
    recordAny(S);
    const r = E.roll(S, B, dice(1, 6));
    assert.equal(r.move, -5);
    assert.equal(S.pos, 1);
    assert.match(E.rollText(r), /back to 1/);
  });
  test("a zero stays on the same prompt", () => {
    const S = playing();
    S.pos = 4; S.current = null;
    E.roll(S, B, dice(3, 3));
    assert.equal(S.pos, 4);
  });
  test("can't move past the last prompt", () => {
    const S = playing();
    S.pos = 79; S.current = null;
    const big = E.indexBook(fakeBook({ upTo: 80 }));
    E.roll(S, big, dice(10, 1));
    assert.equal(S.pos, 80);
  });
  test("can't roll while a prompt is waiting to be recorded", () => {
    const S = playing();
    assert.equal(E.canRoll(S), false);
    assert.equal(E.roll(S, B, dice(5, 1)), null);
  });
  test("can't roll before the vampire is made", () => {
    const S = E.newState();
    assert.equal(E.canRoll(S), false);
  });
});

/* ------------------------------------------------------------------ R2 */
describe("R2 entries and spent prompts", () => {
  test("each landing takes the next entry", () => {
    const S = playing();
    assert.equal(S.current.key, "1a");
    recordAny(S);
    E.roll(S, B, dice(3, 3));
    assert.equal(S.current.key, "1b");
    recordAny(S);
    E.roll(S, B, dice(3, 3));
    assert.equal(S.current.key, "1c");
  });
  test("a spent prompt passes you on to the next one", () => {
    const S = playing();
    S.used["main:5"] = 3;
    S.used["main:6"] = 3;
    S.pos = 3; S.current = null;
    const r = E.roll(S, B, dice(3, 1));
    assert.equal(r.landed, 5);
    assert.equal(r.to, 7);
    assert.equal(S.current.key, "7a");
  });
  test("every prompt spent to the end ends the game", () => {
    const S = playing();
    for (let n = 1; n <= 12; n++) S.used[`main:${n}`] = 3;
    S.pos = 5; S.current = null;
    E.roll(S, B, dice(4, 1));
    assert.equal(S.over, true);
    assert.equal(S.current, null);
  });
  test("going to a prompt by hand also skips spent ones", () => {
    const S = playing();
    S.current = null;
    S.used["main:9"] = 3;
    E.goTo(S, B, 9);
    assert.equal(S.current.key, "10a");
    assert.ok(E.goTo(S, B, 999).error);
  });
});

/* ------------------------------------------------------------------ R3 to R6 */
describe("R3 room in your mind", () => {
  test("five slots, three Experiences each", () => {
    const S = E.newState();
    assert.equal(S.sheet.memories.length, 5);
    assert.equal(E.MEM_EXPS, 3);
  });
  test("a Memory with three Experiences takes no more", () => {
    const S = playing();
    S.sheet.memories[0].exps = ["a", "b", "c"];
    assert.ok(!E.expTargets(S.sheet).some((t) => t.memory === 0));
    const r = E.record(S, { exp: "d", target: "m0" });
    assert.ok(r.error);
  });
});

describe("R4 every prompt makes an Experience", () => {
  test("recording needs an Experience", () => {
    const S = playing();
    const r = E.record(S, { exp: "  ", target: "m0" });
    assert.ok(r.error);
    assert.equal(S.chronicle.length, 0);
  });
  test("unless the player marks that the prompt makes none", () => {
    const S = playing();
    const r = E.record(S, { noExp: true, journal: "no experience here" });
    assert.ok(r.ok);
    assert.equal(S.chronicle[0].experience, "");
    assert.equal(S.chronicle[0].text, "no experience here");
  });
});

describe("R5 where an Experience goes", () => {
  test("into a Memory with room", () => {
    const S = playing();
    const r = E.record(S, { exp: "new thing", target: "m2" });
    assert.ok(r.ok);
    assert.deepEqual(S.sheet.memories[2].exps, ["memory 3", "new thing"]);
    assert.equal(S.chronicle[0].memory, 2);
  });
  test("or into an empty slot as a new Memory", () => {
    const S = playing();
    E.forgetMemory(S.sheet, 1);
    const r = E.record(S, { exp: "fresh", target: "new1" });
    assert.ok(r.ok);
    assert.deepEqual(S.sheet.memories[1].exps, ["fresh"]);
  });
  test("a full mind blocks recording until you make room", () => {
    const S = playing();
    for (const m of S.sheet.memories) m.exps = ["a", "b", "c"];
    assert.equal(E.mindFull(S.sheet), true);
    assert.match(E.record(S, { exp: "x", target: "" }).error, /No room/);
    E.forgetMemory(S.sheet, 3);
    assert.equal(S.sheet.forgotten.length, 1);
    assert.ok(E.record(S, { exp: "x", target: "new3" }).ok);
  });
  test("a target that isn't allowed is refused", () => {
    const S = playing();
    assert.ok(E.record(S, { exp: "x", target: "new0" }).error);
  });
});

describe("R6 record before you roll", () => {
  test("recording clears the prompt and lets you roll", () => {
    const S = playing();
    recordAny(S);
    assert.equal(S.current, null);
    assert.equal(E.canRoll(S), true);
    assert.equal(S.used["main:1"], 1);
  });
});

/* ------------------------------------------------------------------ R7, R8 */
describe("R7 keeping a Diary", () => {
  test("the first move starts a Diary, which needs a description and becomes a Resource", () => {
    const S = playing();
    assert.ok(E.moveToDiary(S.sheet, 0, "  ").error);
    assert.ok(E.moveToDiary(S.sheet, 0, "a ledger").ok);
    assert.equal(S.sheet.diary.memories.length, 1);
    assert.equal(S.sheet.memories[0], null);
    assert.ok(S.sheet.resources.some((r) => r.diary && r.name.includes("a ledger")));
  });
  test("it holds four Memories", () => {
    const S = playing();
    for (let i = 0; i < 4; i++) assert.ok(E.moveToDiary(S.sheet, i, "book").ok);
    assert.match(E.moveToDiary(S.sheet, 4).error, /full/);
  });
  test("only one Diary at a time", () => {
    const S = playing();
    E.moveToDiary(S.sheet, 0, "first");
    E.moveToDiary(S.sheet, 1, "second");
    assert.equal(S.sheet.resources.filter((r) => r.diary).length, 1);
    assert.equal(S.sheet.diary.desc, "first");
  });
});

describe("R8 living in the Diary", () => {
  test("a Memory in the Diary can't gain Experiences", () => {
    const S = playing();
    E.moveToDiary(S.sheet, 0, "book");
    assert.ok(!E.expTargets(S.sheet).some((t) => t.value === "m0"));
  });
  test("losing the Diary loses its Memories and its Resource", () => {
    const S = playing();
    E.moveToDiary(S.sheet, 0, "book");
    E.moveToDiary(S.sheet, 1);
    E.loseDiary(S.sheet);
    assert.equal(S.sheet.diary.lost, true);
    assert.equal(S.sheet.forgotten.length, 2);
    assert.ok(S.sheet.resources.find((r) => r.diary).lost);
  });
  test("losing the Diary's Resource is losing the Diary", () => {
    const S = playing();
    E.moveToDiary(S.sheet, 0, "book");
    E.loseResource(S.sheet, S.sheet.resources.find((r) => r.diary));
    assert.equal(S.sheet.diary.lost, true);
    assert.equal(S.sheet.forgotten.length, 1);
  });
  test("after losing it you can start a new one", () => {
    const S = playing();
    E.moveToDiary(S.sheet, 0, "old");
    E.loseDiary(S.sheet);
    assert.ok(E.moveToDiary(S.sheet, 1, "new").ok);
    assert.equal(S.sheet.diary.desc, "new");
  });
});

/* ------------------------------------------------------------------ R9 to R11 */
describe("R9 no Skill to check", () => {
  test("checks a Skill normally", () => {
    const S = playing();
    const o = E.taskOptions(S.sheet, "checkSkill");
    assert.equal(o.mode, "check");
    assert.ok(E.doTask(S, "checkSkill", o.items[0]));
    assert.equal(S.sheet.skills[0].checked, true);
    assert.equal(E.taskDone(S, "checkSkill"), 1);
  });
  test("a Skill can only be checked once", () => {
    const S = playing();
    S.sheet.skills[0].checked = true;
    assert.ok(!E.taskOptions(S.sheet, "checkSkill").items.includes(S.sheet.skills[0]));
    assert.equal(E.doTask(S, "checkSkill", S.sheet.skills[0]), false);
  });
  test("with none unchecked you lose a Resource instead", () => {
    const S = playing();
    S.sheet.skills.forEach((s) => (s.checked = true));
    const o = E.taskOptions(S.sheet, "checkSkill");
    assert.equal(o.mode, "loseResource");
    assert.equal(o.substitute, true);
    E.doTask(S, "checkSkill", o.items[0]);
    assert.equal(S.sheet.resources[0].lost, true);
  });
});

describe("R10 no Resource to lose", () => {
  test("loses a Resource normally", () => {
    const S = playing();
    const o = E.taskOptions(S.sheet, "loseResource");
    assert.equal(o.mode, "loseResource");
    E.doTask(S, "loseResource", o.items[1]);
    assert.equal(S.sheet.resources[1].lost, true);
  });
  test("with none left you check a Skill instead", () => {
    const S = playing();
    S.sheet.resources.forEach((r) => (r.lost = true));
    const o = E.taskOptions(S.sheet, "loseResource");
    assert.equal(o.mode, "check");
    assert.equal(o.substitute, true);
  });
});

describe("R11 the end", () => {
  test("a prompt that says so ends the game once recorded", () => {
    const S = playing();
    S.current = null;
    E.goTo(S, B, 12);
    assert.equal(S.current.gameOver, true);
    assert.equal(S.over, false);
    recordAny(S);
    assert.equal(S.over, true);
    assert.equal(E.canRoll(S), false);
  });
  test("no Skill to check and no Resource to lose ends the game", () => {
    const S = playing();
    S.sheet.skills.forEach((s) => (s.checked = true));
    S.sheet.resources.forEach((r) => (r.lost = true));
    for (const kind of ["checkSkill", "loseResource"]) {
      const o = E.taskOptions(S.sheet, kind);
      assert.equal(o.mode, "gameOver");
    }
    E.doTask(S, "checkSkill");
    assert.equal(S.over, true);
    assert.match(S.overReason, /No Skill/);
  });
  test("having to lose a Skill with none left ends the game", () => {
    const S = playing();
    S.sheet.skills.forEach((s) => (s.lost = true));
    assert.equal(E.taskOptions(S.sheet, "loseSkill").mode, "gameOver");
  });
  test("you still record the final entry after the game ends", () => {
    const S = playing();
    S.sheet.skills = [];
    S.sheet.resources = [];
    E.doTask(S, "checkSkill");
    assert.equal(S.over, true);
    assert.ok(recordAny(S).ok);
    assert.equal(S.chronicle.length, 1);
  });
});

/* ------------------------------------------------------------------ R12 */
describe("R12 Memory slots", () => {
  test("losing a slot forgets what was in it", () => {
    const S = playing();
    E.doTask(S, "loseSlot", 2);
    assert.equal(S.sheet.memories.length, 4);
    assert.equal(S.sheet.forgotten[0].exps[0], "memory 3");
  });
  test("you keep at least one slot", () => {
    const S = playing();
    S.sheet.memories = [null];
    assert.equal(E.taskOptions(S.sheet, "loseSlot").mode, "none");
    assert.equal(E.loseSlot(S.sheet, 0), false);
  });
  test("gaining a slot makes room for a new Memory", () => {
    const S = playing();
    for (const m of S.sheet.memories) m.exps = ["a", "b", "c"];
    E.doTask(S, "addSlot");
    assert.equal(S.sheet.memories.length, 6);
    assert.ok(E.record(S, { exp: "x", target: "new5" }).ok);
  });
  test("slot notes move with their slots", () => {
    const S = playing();
    S.sheet.slotNotes = ["", "hazy", ""];
    E.loseSlot(S.sheet, 0);
    assert.equal(S.sheet.slotNotes[0], "hazy");
  });
});

/* ------------------------------------------------------------------ R13 */
describe("R13 time passes", () => {
  test("asks about old age after four prompts", () => {
    const S = playing();
    for (let i = 0; i < 3; i++) { recordAny(S); E.roll(S, B, dice(2, 1)); }
    assert.equal(E.agingDue(S), false);
    recordAny(S);
    assert.equal(E.agingDue(S), true);
  });
  test("a death resets the count, not yet asks again sooner", () => {
    const S = playing();
    S.sinceAged = 5;
    E.diesOfAge(S, S.sheet.characters[0]);
    assert.equal(S.sinceAged, 0);
    assert.equal(S.sheet.characters[0].how, "died of old age");
    S.sinceAged = 5;
    E.notYet(S);
    assert.equal(E.agingDue(S), false);
    S.sinceAged += 2;
    assert.equal(E.agingDue(S), true);
  });
  test("only mortals age", () => {
    const S = playing();
    S.sheet.characters = [{ name: "Maker", immortal: true }];
    S.sinceAged = 9;
    assert.equal(E.agingDue(S), false);
  });
});

/* ------------------------------------------------------------------ R14, R15 */
describe("R14 alternate endings", () => {
  test("replaces the current prompt and ends the game when recorded", () => {
    const S = playing();
    S.current = null;
    E.goTo(S, B, 12);
    assert.ok(E.useEnding(S, B, "A"));
    assert.equal(S.current.kind, "ending");
    recordAny(S);
    assert.equal(S.over, true);
  });
});

describe("R15 versions and shuffle", () => {
  test("a prompt with another version can be switched", () => {
    const S = playing();
    S.current = null;
    E.goTo(S, B, 3);
    assert.deepEqual(E.versionsAt(B, 3), ["main", "alternative"]);
    assert.ok(E.changeVersion(S, B, "alternative"));
    assert.equal(S.current.mapKey, "alternative:3a");
  });
  test("shuffle picks a version on the first landing and keeps it", () => {
    const S = playing();
    S.settings.shuffle = true;
    S.current = null;
    E.land(S, B, 3, null, () => 0.99);
    assert.equal(S.current.set, "alternative");
    E.land(S, B, 3, null, () => 0);
    assert.equal(S.current.set, "alternative");
  });
});

/* ------------------------------------------------------------------ R16 */
describe("R16 making a vampire", () => {
  test("each step needs its parts before moving on", () => {
    const S = E.newState();
    const sh = S.sheet;
    assert.equal(E.nextStep(S), false);
    sh.name = "V";
    E.setCreationMemory(sh, 0, "I was born.");
    assert.ok(E.nextStep(S));

    sh.characters.push({ name: "a" }, { name: "b" });
    assert.equal(E.nextStep(S), false);
    sh.characters.push({ name: "c" });
    assert.ok(E.nextStep(S));

    sh.skills.push({ name: "s1" }, { name: "s2" }, { name: "s3" });
    sh.resources.push({ name: "r1" }, { name: "r2" });
    assert.equal(E.nextStep(S), false);
    sh.resources.push({ name: "r3" });
    assert.ok(E.nextStep(S));

    E.setCreationMemory(sh, 1, "one");
    E.setCreationMemory(sh, 2, "two");
    assert.equal(E.nextStep(S), false);
    E.setCreationMemory(sh, 3, "three");
    assert.ok(E.nextStep(S));

    sh.characters.push({ name: "maker", immortal: true });
    sh.marks.push({ name: "mark" });
    assert.equal(E.nextStep(S), false);
    E.setCreationMemory(sh, 4, "made");
    assert.ok(E.nextStep(S));
    assert.equal(S.step, 5);

    assert.ok(E.beginPlay(S, B).ok);
    assert.equal(S.phase, "play");
    assert.equal(S.current.key, "1a");
    assert.equal(sh.memories.filter(Boolean).length, 5);
  });
  test("an emptied Memory counts as not done", () => {
    const S = E.newState();
    E.setCreationMemory(S.sheet, 0, "x");
    E.setCreationMemory(S.sheet, 0, "   ");
    assert.equal(S.sheet.memories[0], null);
  });
  test("can't begin play before the vampire is made", () => {
    const S = E.newState();
    assert.ok(E.beginPlay(S, B).error);
    assert.equal(S.phase, "create");
  });
  test("an alternate start is played in place of 1a", () => {
    const S = playing();
    S.phase = "create";
    S.settings.start = "A";
    E.beginPlay(S, B);
    assert.equal(S.current.kind, "start");
    recordAny(S);
    assert.equal(S.used["main:1"], 1);
  });
});

/* ------------------------------------------------------------------ reading prompts */
describe("reading what a prompt asks for", () => {
  const kinds = (t) => E.detectTasks(t).map((x) => x.kind).sort();
  test("common instructions", () => {
    assert.deepEqual(kinds("Check a Skill."), ["checkSkill"]);
    assert.deepEqual(kinds("Lose a Resource. Gain a Skill."), ["gainSkill", "loseResource"]);
    assert.deepEqual(kinds("Create a mortal Character."), ["newMortal"]);
    assert.deepEqual(kinds("Create an immortal Character."), ["newImmortal"]);
    assert.deepEqual(kinds("Take a Mark."), ["gainMark"]);
    assert.deepEqual(kinds("Lose your Diary."), ["loseDiary"]);
  });
  test("a Resource with a word or two in front still counts", () => {
    assert.deepEqual(kinds("Gain a scavenged Resource, lose a Resource."), ["gainResource", "loseResource"]);
    assert.deepEqual(kinds("Gain a new treasure Resource."), ["gainResource"]);
  });
  test("strikeout as one word, and that or this in front", () => {
    assert.deepEqual(kinds("Convert it; strikeout that Memory."), ["loseMemory"]);
    assert.deepEqual(kinds("Strike out that Character."), ["killChar"]);
  });
  test("a few words before mortal or immortal, and counts up to six", () => {
    assert.deepEqual(E.detectTasks("Create a new enemy immortal Character."), [{ kind: "newImmortal", n: 1 }]);
    assert.deepEqual(E.detectTasks("Create five mortal Characters."), [{ kind: "newMortal", n: 5 }]);
  });
  test("losing any or all Resources only takes what you have", () => {
    assert.deepEqual(kinds("Lose any stationary Resources."), ["loseAnyResource"]);
    assert.deepEqual(kinds("Lose all Resources."), ["loseAnyResource"]);
    assert.deepEqual(kinds("Lose all three Resources."), ["loseResource"]);
    const S = playing();
    S.sheet.resources.forEach((r) => (r.lost = true));
    assert.equal(E.taskOptions(S.sheet, "loseAnyResource").mode, "none");
    assert.equal(E.taskOptions(S.sheet, "loseResource").substitute, true);
  });
  test("counts", () => {
    assert.deepEqual(E.detectTasks("Lose two Resources."), [{ kind: "loseResource", n: 2 }]);
  });
  // these came from playing whole games and auditing every entry in the book
  test("wordier ways of saying the same thing", () => {
    assert.deepEqual(kinds("Create a Keeper of the Gate Resource."), ["gainResource"]);
    assert.deepEqual(kinds("Take the mill as a stationary Resource."), ["gainResource"]);
    assert.deepEqual(kinds("Create a suitable modern Skill."), ["gainSkill"]);
    assert.deepEqual(kinds("Lose an unchecked self-taught Skill."), ["loseSkill"]);
    assert.deepEqual(kinds("Lose a happy Memory or destroy a Resource."), ["loseMemory", "loseResource"]);
    assert.deepEqual(kinds("Erase your oldest Memory."), ["loseMemory"]);
    assert.deepEqual(kinds("Lose a Resource or gain an ugly Mark."), ["gainMark", "loseResource"]);
  });
  test("lists of things to gain count each one", () => {
    assert.deepEqual(kinds("Gain one Skill, Mark, or Resource."), ["gainMark", "gainResource", "gainSkill"]);
    assert.deepEqual(kinds("Gain a Skill and a Resource."), ["gainResource", "gainSkill"]);
    assert.deepEqual(kinds("Create either a Character or Resource for the hound."), ["gainResource", "newChar"]);
  });
  test("a Character of either kind, all mortals at once, and losing a Mark", () => {
    assert.deepEqual(E.detectTasks("Create two new Characters."), [{ kind: "newChar", n: 2 }]);
    assert.deepEqual(kinds("Create a mortal Character."), ["newMortal"]);
    assert.deepEqual(kinds("Strikeout all mortal Characters."), ["killAllMortals"]);
    assert.deepEqual(kinds("Strikeout any mortal Characters."), ["killAllMortals"]);
    assert.deepEqual(kinds("With a hot knife you remove a Mark."), ["loseMark"]);
    const S = playing();
    const mortals = E.livingChars(S.sheet, false).length;
    assert.ok(mortals > 1);
    assert.equal(E.doTask(S, "killAllMortals"), true);
    assert.equal(E.livingChars(S.sheet, false).length, 0);
    assert.equal(E.taskOptions(S.sheet, "killAllMortals").mode, "none");
    assert.equal(E.doTask(S, "newChar", { name: "Vey", immortal: true }), true);
    assert.equal(E.doTask(S, "newChar", "Ott"), true);
    assert.deepEqual(S.sheet.characters.slice(-2).map((c) => !!c.immortal), [true, false]);
    const mark = S.sheet.marks[0];
    assert.equal(E.doTask(S, "loseMark", mark), true);
    assert.equal(mark.lost, true);
  });
  test("a mortal made immortal is the same person, not a new one", () => {
    assert.deepEqual(kinds("Convert a trusted mortal Character into a rival immortal."), ["convertChar"]);
    assert.deepEqual(kinds("Create an immortal Character from a living mortal. Check a Skill."), ["checkSkill", "convertChar"]);
    const S = playing();
    const c = E.livingChars(S.sheet, false)[0];
    const before = S.sheet.characters.length;
    assert.equal(E.doTask(S, "convertChar", c), true);
    assert.equal(c.immortal, true);
    assert.equal(S.sheet.characters.length, before);
  });
  test("someone struck out can come back, the latest first", () => {
    assert.deepEqual(kinds("Bring back the most recently struck out Character."), ["reviveChar"]);
    assert.deepEqual(kinds("The house burns. A Character is killed."), ["killChar"]);
    assert.deepEqual(E.detectTasks("Strike out two or more mortal Characters in the flood."), [{ kind: "killMortal", n: 2 }]);
    assert.deepEqual(kinds("Hide your past by converting an old Memory to a new Skill."), ["gainSkill", "loseMemory"]);
    const S = playing();
    assert.equal(E.taskOptions(S.sheet, "reviveChar").mode, "none");
    const [a, b] = E.livingChars(S.sheet, false);
    E.doTask(S, "killMortal", a);
    E.doTask(S, "killMortal", b);
    const o = E.taskOptions(S.sheet, "reviveChar");
    assert.equal(o.items[0], b);
    assert.equal(E.doTask(S, "reviveChar", b), true);
    assert.equal(b.gone, false);
  });
  test("getting back a lost Memory needs an empty slot", () => {
    assert.deepEqual(kinds("Lose a Resource and gain back one lost Memory."), ["loseResource", "regainMemory"]);
    assert.deepEqual(E.detectTasks("Regain two Memories from the burned letters."), [{ kind: "regainMemory", n: 2 }]);
    const S = playing();
    assert.equal(E.taskOptions(S.sheet, "regainMemory").mode, "none");
    const first = S.sheet.memories[0].exps[0];
    E.forgetMemory(S.sheet, 0);
    assert.equal(E.taskOptions(S.sheet, "regainMemory").mode, "regain");
    assert.equal(E.doTask(S, "regainMemory", 0), true);
    assert.equal(S.sheet.memories[0].exps[0], first);
    assert.equal(S.sheet.forgotten.length, 0);
  });
  test("a prompt that says to skip the Experience starts with it skipped", () => {
    assert.equal(E.skipsExperience("Rename the town. Do not create an Experience for it."), true);
    assert.equal(E.skipsExperience("Nothing changes. Do not create a new Experience."), true);
    assert.equal(E.skipsExperience("Record an Experience about it."), false);
  });
  test("things that only sound like instructions", () => {
    assert.deepEqual(kinds("Strikeout three verbs from the Memories in your Diary."), []);
    assert.deepEqual(kinds("From now on, only gain quiet Skills."), []);
    assert.deepEqual(kinds("Until you are able to remove this Mark, walk backwards."), []);
    assert.deepEqual(kinds("Lose the Diary and all Memories in it."), ["loseDiary"]);
  });
  test("killing a mortal is not killing any Character", () => {
    assert.deepEqual(kinds("Kill a mortal Character."), ["killMortal"]);
    assert.deepEqual(kinds("Strike out a Character."), ["killChar"]);
  });
  test("a Memory slot is not a Memory", () => {
    assert.deepEqual(kinds("Lose a Memory slot."), ["loseSlot"]);
    assert.deepEqual(kinds("Lose a Memory."), ["loseMemory"]);
    assert.deepEqual(kinds("Create an additional Memory slot."), ["addSlot"]);
  });
  test("an action added by hand stacks on what was found", () => {
    const S = playing();
    E.addExtraTask(S, "checkSkill");
    assert.equal(E.currentTasks(S).find((t) => t.kind === "checkSkill").n, 2);
    assert.equal(E.addExtraTask(S, "notAThing"), false);
  });
  test("doesn't apply marks a task done", () => {
    const S = playing();
    E.skipTask(S, "checkSkill", 1);
    assert.equal(E.taskDone(S, "checkSkill"), 1);
  });
});

/* ------------------------------------------------------------------ saves */
describe("saves", () => {
  test("old saves load as games in play with every field", () => {
    const old = { sheet: { memories: [{ exps: ["x"] }], skills: [] }, chronicle: [], used: {} };
    const S = E.migrate(old);
    assert.equal(S.phase, "play");
    assert.deepEqual(S.sheet.slotNotes, []);
    assert.deepEqual(S.sheet.marks, []);
  });
  test("a game survives a round trip through JSON", () => {
    const S = playing();
    recordAny(S);
    const back = E.migrate(JSON.parse(JSON.stringify(S)));
    assert.deepEqual(back, S);
  });
  test("the text export includes Experiences and the sheet", () => {
    const S = playing();
    E.record(S, { exp: "A line to find.", target: "m0", journal: "Journal words." });
    const t = E.chronicleText(S);
    assert.match(t, /Experience: A line to find\./);
    assert.match(t, /Journal words\./);
    assert.match(t, /== SKILLS/);
  });
});

/* ------------------------------------------------------------------ R17: keywords and tags */
describe("R17 keywords and tags", () => {
  const keys = (t) => E.tagsFor(t).map((x) => x.key);
  test("each capitalized game word becomes a tag, in a fixed order", () => {
    assert.deepEqual(keys("A Memory of a Mark, a Skill and a Character."), ["skill", "character", "mark", "memory"]);
    assert.deepEqual(keys("Write it in your Diary as an Experience. Skip the next Prompt."), ["experience", "diary", "prompt"]);
  });
  test("plain words in lower case are not game words", () => {
    assert.deepEqual(keys("You remember a skill you once had and the marks on the wall."), []);
  });
  test("mortal and immortal count as Character", () => {
    assert.deepEqual(keys("Create an immortal."), ["character"]);
  });
  test("a tag says what the entry does with it", () => {
    const t = E.tagsFor("Gain a scavenged Resource, lose a Resource. Check a Skill.");
    assert.deepEqual(t.find((x) => x.key === "resource").actions.sort(), ["gain", "lose"]);
    assert.deepEqual(t.find((x) => x.key === "skill").actions, ["check"]);
  });
  test("entries that end the game get the end tag", () => {
    assert.ok(keys("The game is over.").includes("end"));
    assert.ok(E.tagsFor("Something.", true).some((x) => x.key === "end"));
  });
  test("keyword pieces put the text back together exactly", () => {
    const text = "Lose a Resource and check a Skill, then forget a Memory.";
    const pieces = E.keywordPieces(text);
    assert.equal(pieces.map((p) => p.text).join(""), text);
    assert.deepEqual(pieces.filter((p) => p.tag).map((p) => p.tag), ["resource", "skill", "memory"]);
  });
  test("finding entries by tag, by action and by words", () => {
    assert.equal(E.allEntries(B).length, 10 * 3 + 2 + 1 + 1 + 1);
    assert.equal(E.findByTags(B, ["skill"]).length, 31);
    assert.equal(E.findByTags(B, ["skill:check"]).length, 31);
    assert.equal(E.findByTags(B, ["skill:lose"]).length, 0);
    assert.deepEqual(E.findByTags(B, ["resource:lose"]).map((e) => e.id), ["alternative:3a"]);
    assert.deepEqual(E.findByTags(B, ["end"]).map((e) => e.id), ["main:12a", "end:A"]);
    assert.deepEqual(E.findByTags(B, [], "prompt 7b").map((e) => e.id), ["main:7b"]);
    assert.equal(E.tagCounts(B).skill, 31);
  });
});
