// Plays the real app in a browser: makes a vampire through the screens, plays turns,
// and checks the things that broke before (Memory text, finished actions, game over).
// Needs your book data (data/book.json); it's skipped without it.
import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const haveData = existsSync(fileURLToPath(new URL("../data/book.json", import.meta.url)));
test.skip(!haveData, "no data/book.json yet (run start.py)");

async function fresh(page) {
  await page.goto("/app/");
  await page.evaluate(() => localStorage.removeItem("tyov-local-game"));
  await page.reload();
  await expect(page.locator("#create h2")).toHaveText("Who were you?");
}
async function addAll(page, placeholder, values) {
  const box = page.getByPlaceholder(placeholder, { exact: true });
  for (const v of values) {
    await box.fill(v);
    await box.press("Enter");
  }
}
const next = (page) => page.locator("#c-next");

async function makeVampire(page) {
  await fresh(page);
  // the book's creation page is shown beside step 1
  await expect(page.locator("#page-for")).toHaveText(/Rules: Vampire Creation/);
  await expect(next(page)).toBeDisabled();
  await page.locator("#create input.wide").fill("Test Vampire");
  await page.locator("#create textarea").first().fill("I was a test in a past century.");
  await expect(next(page)).toBeEnabled();
  await next(page).click();

  await addAll(page, "Name, a few words about them…", ["Ana, a sister", "Bo, a friend"]);
  await expect(next(page)).toBeDisabled();
  await addAll(page, "Name, a few words about them…", ["Cy, a rival"]);
  await next(page).click();

  await addAll(page, "A Skill…", ["Skill one", "Skill two", "Skill three"]);
  await addAll(page, "A Resource…", ["Thing one", "Thing two", "Thing three"]);
  await next(page).click();

  const tas = page.locator("#create textarea");
  await tas.nth(0).fill("Ana and Skill one.");
  await tas.nth(1).fill("Bo and Thing one.");
  await tas.nth(2).fill("Cy and Thing two.");
  await next(page).click();

  await addAll(page, "Name, what they are…", ["The Maker, a vampire"]);
  await addAll(page, "A Mark, and how you hide it…", ["Cold hands, gloves"]);
  await page.locator("#create textarea").fill("The Maker turned me.");
  await next(page).click();

  await expect(page.locator("#create h2")).toHaveText("How you'll play");
  await next(page).click();
  await expect(page.locator("#prompt-key")).toHaveText("1a");
}

test("make a vampire and play turns", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await makeVampire(page);

  // the sheet shows real Experience text, never "[object …]"
  const mem = page.locator("#memories");
  await expect(mem).toContainText("I was a test in a past century.");
  await expect(mem).not.toContainText("[object");
  await expect(page.locator("#mem-count")).toHaveText("(5, up to 3 Experiences each)");

  // the book page for 1a is shown, with its image loaded
  await expect(page.locator("#page-for")).toHaveText(/^1a/);
  await expect.poll(() => page.locator("#page-img").evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);

  // prompt 1a asks for a mortal to die: only mortals are offered
  const task = page.locator(".task", { hasText: "A mortal Character dies" });
  await expect(task).toBeVisible();
  await expect(task).not.toContainText("The Maker");
  await task.getByRole("button", { name: /Ana/ }).click();
  await expect(page.locator(".task", { hasText: "A mortal Character dies" })).toHaveClass(/finished/);
  // a finished action folds up
  await expect(page.locator(".task.finished .task-body")).toHaveCount(0);

  // can't record without an Experience
  await page.locator("#btn-record").click();
  await expect(page.locator("#toast")).toContainText("Write the Experience first");
  await expect(page.locator("#prompt-key")).toHaveText("1a");

  for (let turn = 0; turn < 6; turn++) {
    if (await page.locator("#mind-full").isVisible()) {
      await page.locator("#mind-full .mem").first().getByRole("button", { name: "Forget" }).dblclick();
    }
    await page.locator("#exp-draft").fill(`Experience number ${turn}.`);
    await page.locator("#btn-record").click();
    if (await page.locator("#over-banner").isVisible()) break;
    await expect(page.locator("#btn-roll")).toBeVisible();
    await page.locator("#btn-roll").click();
    await expect(page.locator("#roll-out")).toContainText("d10");
  }
  await expect(page.locator("#chronicle li")).toHaveCount(await page.evaluate(() => window.tyov.S.chronicle.length));
  await expect(mem).toContainText("Experience number 0.");
  expect(errors).toEqual([]);

  // no sideways scrolling at any width
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.screenshot({ path: test.info().outputPath("playing.png"), fullPage: false });
});

test("running out of Skills and Resources ends the game", async ({ page }) => {
  await makeVampire(page);
  // set up the worst case through the engine, then use the screen
  await page.evaluate(() => {
    const { S, E, B } = window.tyov;
    S.sheet.skills.forEach((s) => (s.checked = true));
    S.sheet.resources.forEach((r) => (r.lost = true));
    S.current = null;
    E.goTo(S, B, 1);
    E.addExtraTask(S, "checkSkill");
    window.tyov.render();
  });
  const task = page.locator(".task", { hasText: "Check a Skill" });
  await expect(task).toContainText("No Skill to check and no Resource to lose");
  await task.getByRole("button", { name: "End the game here" }).click();
  await expect(page.locator("#over-banner")).toBeVisible();
  // the action panel goes away, but the last entry can still be written
  await expect(page.locator("#tasks .task")).toHaveCount(0);
  await page.locator("#exp-draft").fill("My end.");
  await page.locator("#btn-record").click();
  await expect(page.locator("#over-banner")).toContainText("Your chronicle is complete");
  await expect(page.locator("#btn-roll")).toBeDisabled();
});

test("the Diary keeps Memories and loses them together", async ({ page }) => {
  await makeVampire(page);
  const first = page.locator("#memories .mem").first();
  await first.getByRole("button", { name: "To diary" }).click();
  await first.getByPlaceholder(/What is your Diary/).fill("a test notebook");
  await first.getByRole("button", { name: "Start the Diary" }).click();
  await expect(page.locator("#diary")).toContainText("a test notebook · 1/4 Memories");
  await expect(page.locator("#resources")).toContainText("");
  expect(await page.evaluate(() => window.tyov.S.sheet.resources.some((r) => r.diary))).toBe(true);
  await page.locator("#diary").getByRole("button", { name: "Lose diary" }).dblclick();
  await expect(page.locator("#diary")).toContainText("lost");
  await expect(page.locator("#forgotten")).toContainText("lost with the diary");
});

test("prompts are tagged by their game words and can be browsed by tag", async ({ page }) => {
  await makeVampire(page);
  // 1a's game words are picked out, and its tags show under it
  await expect(page.locator("#prompt-text .kw").first()).toBeVisible();
  const tags = page.locator("#prompt-tags .tag");
  await expect(tags.first()).toBeVisible();
  await expect(page.locator("#prompt-tags")).toContainText("Character");

  // clicking a tag opens the browser filtered to it
  await page.locator("#prompt-tags .tag-character").click();
  const dlg = page.locator("#dlg-index");
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('#ix-tags .tag-character[aria-pressed="true"]')).toHaveCount(1);
  const count = async () => Number((await page.locator("#ix-count").textContent()).match(/\d+/)[0]);
  const characters = await count();
  expect(characters).toBeGreaterThan(100);

  // a second tag narrows it down
  await dlg.locator("#ix-tags .tag-mark").click();
  const both = await count();
  expect(both).toBeLessThan(characters);
  expect(both).toBeGreaterThan(0);
  for (const li of await page.locator("#ix-list > li").all()) {
    await expect(li.locator(".tags")).toContainText("Character");
    await expect(li.locator(".tags")).toContainText("Mark");
  }

  // see the page of a result
  await page.locator("#ix-list > li").first().getByRole("button", { name: "See page" }).click();
  await expect(dlg).toBeHidden();
  await expect.poll(() => page.locator("#page-img").evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
});
