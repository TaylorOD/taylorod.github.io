// The light and dark looks. Checks that the theme switch works and nothing spills sideways,
// and saves screenshots of the main screens in both looks to test-results/ (which git ignores).
import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { makeVampire } from "./helpers.js";

const haveData = existsSync(fileURLToPath(new URL("../data/book.json", import.meta.url)));
test.skip(!haveData, "no data/book.json yet (run start.py)");

for (const theme of ["light", "dark"]) {
  test(`the ${theme} look`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("tyov-theme", t), theme);
    await makeVampire(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const lum = (c) => c.match(/\d+/g).slice(0, 3).map(Number).reduce((a, b) => a + b, 0) / 3;
    if (theme === "dark") expect(lum(bg)).toBeLessThan(60); else expect(lum(bg)).toBeGreaterThan(180);

    // the play page wears the coral frame
    expect(await page.evaluate(() => getComputedStyle(document.getElementById("play")).borderImageSource)).toContain("frame.svg");
    const shot = (name) => page.screenshot({ path: test.info().outputPath(`${theme}-${name}.png`) });
    await page.evaluate(() => scrollTo(0, 0));
    await shot("prompt");

    await page.locator("#sheet").scrollIntoViewIfNeeded();
    await shot("sheet");

    await page.locator("#btn-index").click();
    await page.locator("#ix-tags .tag-skill").click();
    await shot("prompts");
    await page.keyboard.press("Escape");

    // the end of the game, with its stamp
    await page.evaluate(() => {
      const { S, E } = window.tyov;
      E.endGame(S, "Tested.");
      window.tyov.render();
    });
    await expect(page.locator("#over-banner")).toBeVisible();
    await page.locator("#over-banner").scrollIntoViewIfNeeded();
    await shot("over");

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("the look can be switched in Options and is kept", async ({ page }) => {
  await makeVampire(page);
  await page.locator("#btn-settings").click();
  await page.locator("#opt-theme").selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator("#btn-settings").click();
  await expect(page.locator("#opt-theme")).toHaveValue("dark");
  await page.locator("#opt-theme").selectOption("light");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});
