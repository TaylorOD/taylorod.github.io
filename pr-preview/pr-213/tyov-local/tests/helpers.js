// Shared steps for the browser tests.
import { expect } from "@playwright/test";

export async function fresh(page, { welcome = false } = {}) {
  await page.goto("/app/");
  await page.evaluate((welcome) => {
    localStorage.removeItem("tyov-local-game");
    // the welcome pops up for new players, so skip it unless a test wants it
    if (welcome) localStorage.removeItem("tyov-welcome-seen"); else localStorage.setItem("tyov-welcome-seen", "1");
  }, welcome);
  await page.reload();
  await expect(page.locator("#create h2")).toHaveText("Who were you?");
}
export async function addAll(page, placeholder, values) {
  const box = page.getByPlaceholder(placeholder, { exact: true });
  for (const v of values) {
    await box.fill(v);
    await box.press("Enter");
  }
}
export const next = (page) => page.locator("#c-next");

export async function makeVampire(page) {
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
