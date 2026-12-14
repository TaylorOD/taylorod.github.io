// Direction for new players: the welcome, named steps, what's still missing, and the first turn guide.
import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fresh, addAll, next, makeVampire } from "./helpers.js";

const haveData = existsSync(fileURLToPath(new URL("../data/book.json", import.meta.url)));
test.skip(!haveData, "no data/book.json yet (run start.py)");

test("creation says where you are and what's missing", async ({ page }) => {
  // the welcome pops up the first time, and not again
  await fresh(page, { welcome: true });
  await expect(page.locator("#dlg-welcome")).toBeVisible();
  await page.getByRole("button", { name: "Make my vampire" }).click();
  await expect(page.locator("#dlg-welcome")).toBeHidden();
  await page.reload();
  await expect(page.locator("#create h2")).toHaveText("Who were you?");
  await expect(page.locator("#dlg-welcome")).toBeHidden();
  // but you can open it again
  await page.getByRole("button", { name: "How this works" }).click();
  await expect(page.locator("#dlg-welcome")).toBeVisible();
  await page.getByRole("button", { name: "Make my vampire" }).click();

  await expect(page.locator(".step-of")).toHaveText("Step 1 of 6: Who you were");
  await expect(page.locator("#c-missing")).toHaveText("Give your vampire a name.");
  await expect(page.locator("#create input.wide")).toHaveClass(/todo/);

  await page.locator("#create input.wide").fill("Test Vampire");
  await expect(page.locator("#c-missing")).toHaveText("Write one Experience about their life before.");
  await page.locator("#create textarea").first().fill("I was a test.");
  await expect(page.locator("#c-missing")).toHaveText("");
  await next(page).click();

  await expect(page.getByRole("button", { name: "How this works" })).toHaveCount(0);
  await expect(page.locator(".step-of")).toHaveText("Step 2 of 6: People");
  await expect(page.locator("#c-missing")).toHaveText("Add 3 more mortals.");
  await addAll(page, "Name, a few words about them…", ["Ana, a sister", "Bo, a friend"]);
  await expect(page.locator("#c-missing")).toHaveText("Add 1 more mortal.");
});

test("the first prompt has a guide that goes away", async ({ page }) => {
  await makeVampire(page);
  await expect(page.locator("#guide")).toBeVisible();
  await expect(page.locator("#guide li")).toHaveCount(4);
  await expect(page.locator("#playing")).toHaveClass(/guided/);

  // it goes once the first prompt is recorded
  await page.locator("#tasks .task").first().getByRole("button", { name: "doesn't apply" }).click();
  await page.locator("#exp-draft").fill("I did a thing.");
  await page.locator("#btn-record").click();
  await expect(page.locator("#guide")).toBeHidden();
  await expect(page.locator("#playing")).not.toHaveClass(/guided/);

  // and "Got it" hides it for good, even on a new game
  await makeVampire(page);
  await page.locator("#guide").getByRole("button", { name: "Got it, hide this" }).click();
  await expect(page.locator("#guide")).toBeHidden();
  await makeVampire(page);
  await expect(page.locator("#guide")).toBeHidden();
});
