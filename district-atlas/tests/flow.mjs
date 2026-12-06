import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const html = await readFile(new URL("../dist/index.html", import.meta.url));
const server = http.createServer((_req, res) =>
  res.writeHead(200, { "Content-Type": "text/html" }).end(html),
);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch();
  const base = "http://127.0.0.1:" + server.address().port;
  const context = await browser.newContext({
    viewport: { width: 360, height: 780 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base);
  const heading = page.getByRole("heading", { level: 1 });
  assert.equal(await heading.innerText(), "House District 100");
  assert.match(await page.locator(".chart").innerText(), /11.6%/);
  async function tabTo(locator) {
    for (let n = 0; n < 60; n++) {
      if (await locator.evaluate((el) => el === document.activeElement)) return;
      await page.keyboard.press("Tab");
    }
    assert.fail("Keyboard could not reach " + locator);
  }
  await page.keyboard.press("Tab");
  assert.equal(
    await page.locator(":focus").innerText(),
    "Skip to district brief",
  );
  await page.keyboard.press("Enter");
  assert.equal(
    await heading.evaluate((el) => el === document.activeElement),
    true,
  );
  await tabTo(page.getByLabel("100 Montana House districts"));
  await page.keyboard.press("Home");
  for (let i = 1; i < 65; i++) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page
    .getByRole("heading", { name: "House District 65", exact: true })
    .waitFor();
  assert.match(await page.locator(".chart").innerText(), /3.0%/);
  assert.match(await page.locator(".map img").getAttribute("alt"), /65/);
  await tabTo(page.getByRole("button", { name: "Review transit bills" }));
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(":focus").innerText(), "Related bills");
  await tabTo(
    page.getByRole("button", { name: "Energy affordability", exact: true }),
  );
  await page.keyboard.press("Space");
  assert.equal(await page.locator(".bill").count(), 2);
  assert.deepEqual(await page.locator(".bill-id").allInnerTexts(), [
    "SB 188",
    "HB 670",
  ]);
  const stage = page.getByLabel("Highest stage reached");
  await tabTo(stage);
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.getByRole("heading", { name: "No matching measures" }).waitFor();
  await tabTo(page.getByRole("button", { name: "Show all stages" }));
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(".bill").count(), 2);
  assert.ok(await stage.evaluate((el) => el === document.activeElement));
  await tabTo(page.locator(".bill summary").first());
  await page.keyboard.press("Enter");
  assert.ok(
    await page
      .getByText("Both chambers approved subscriber credits", { exact: false })
      .isVisible(),
  );
  await tabTo(page.getByRole("button", { name: "Copy view" }));
  await page.keyboard.press("Enter");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(copied, page.url());
  const sharedPage = await browser.newPage({
    viewport: { width: 320, height: 700 },
  });
  await sharedPage.goto(copied);
  await sharedPage.locator("#bill-SB-188[open]").waitFor();
  assert.ok(
    await sharedPage
      .getByRole("link", { name: /Find my district by address/ })
      .count(),
  );
  assert.equal(await sharedPage.locator("h1").innerText(), "House District 65");
  assert.equal(
    await sharedPage
      .getByRole("button", { name: "Energy affordability", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(await sharedPage.locator(".bill").count(), 2);
  await sharedPage.getByLabel("Highest stage reached").selectOption("passed");
  assert.deepEqual(await sharedPage.locator(".bill-id").allInnerTexts(), [
    "SB 188",
  ]);
  await sharedPage.reload();
  assert.equal(
    await sharedPage.getByLabel("Highest stage reached").inputValue(),
    "passed",
  );
  await sharedPage.locator("#district-picker").selectOption("100");
  assert.deepEqual(await sharedPage.locator(".bill-id").allInnerTexts(), [
    "SB 188",
  ]);
  await sharedPage.goBack();
  await sharedPage
    .getByRole("heading", { name: "House District 65", exact: true })
    .waitFor();
  await sharedPage.goForward();
  await sharedPage
    .getByRole("heading", { name: "House District 100", exact: true })
    .waitFor();
  assert.ok(
    await sharedPage.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await sharedPage.goto(
    base + "/#district=invalid&priority=__proto__&stage=bad",
  );
  assert.equal(
    await sharedPage.locator("h1").innerText(),
    "House District 100",
  );
  assert.equal(await sharedPage.locator(".bill").count(), 4);
  await sharedPage
    .getByRole("button", { name: "Transit", exact: true })
    .click();
  assert.deepEqual(await sharedPage.locator(".bill-id").allInnerTexts(), [
    "HB 764",
    "SJ 19",
  ]);
  const local = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const requests = [];
  local.on("request", (req) => requests.push(req.url()));
  await local.goto(new URL("../dist/index.html", import.meta.url).href);
  await local.locator("#district-picker").selectOption("65");
  await local.getByRole("button", { name: "Transit", exact: true }).click();
  await local.reload();
  assert.equal(await local.locator("h1").innerText(), "House District 65");
  assert.equal(await local.locator(".bill").count(), 2);
  assert.ok(
    requests.every((url) => !/^https?:/.test(url)),
    "Standalone demo requested network resources",
  );
  await local.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    }),
  );
  const copyButton = local.getByRole("button", { name: "Copy view" });
  await copyButton.click();
  const fallback = local.getByLabel("Copy this view’s URL");
  assert.equal(await fallback.inputValue(), local.url());
  await local.keyboard.press("Tab");
  await local.keyboard.press("Enter");
  assert.ok(await copyButton.evaluate((el) => el === document.activeElement));
  assert.equal(await page.locator("#district-picker option").count(), 100);
  for (let i = 1; i <= 100; i++) {
    await page.locator("#district-picker").selectOption(String(i));
    assert.equal(await heading.innerText(), "House District " + i);
    assert.ok(
      await page
        .locator(".map img")
        .evaluate((im) => im.complete && im.naturalWidth > 0),
    );
    assert.doesNotMatch(
      await page.locator(".cards").innerText(),
      /NaN|undefined/,
    );
  }
  await page.getByRole("link", { name: /Montana data-center guide/ }).click();
  for (const scope of ["Statewide briefing", "Project review"]) {
    await page.getByRole("button", { name: scope, exact: true }).click();
    for (const issue of [
      "Electricity costs",
      "Water & cooling",
      "Local siting",
    ]) {
      await page.getByRole("button", { name: issue, exact: true }).click();
      assert.ok(await page.locator(".guide-record a").isVisible());
    }
  }
  await page.getByRole("button", { name: "Copy guide link" }).click();
  await sharedPage.goto(
    await page.evaluate(() => navigator.clipboard.readText()),
  );
  assert.equal(
    await sharedPage
      .getByRole("button", { name: "Project review" })
      .getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    await sharedPage
      .getByRole("button", { name: "Local siting" })
      .getAttribute("aria-pressed"),
    "true",
  );
  assert.ok(
    await sharedPage.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await sharedPage.getByRole("link", { name: "← District briefs" }).click();
  assert.equal(
    await sharedPage.locator("h1").innerText(),
    "House District 100",
  );
  console.log(
    "PASS: all 100 district briefs, maps, six Montana guide paths and shared guide restoration.",
  );
  const preview = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  await preview.goto(base);
  assert.equal(await preview.locator("h1").innerText(), "Montana Policy Atlas");
  assert.equal(await preview.locator(".reading details").count(), 100);
  const districtPreview = preview
    .locator(".reading details")
    .filter({
      has: preview.locator("summary", { hasText: "HD 100 · Missoula" }),
    });
  await districtPreview.locator("summary").click();
  assert.match(await districtPreview.innerText(), /11.6%/);
  assert.equal(await preview.locator("#reading-guide + article a").count(), 1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: district switching, both priorities, stage filters, empty recovery, keyboard-only narrow flow, clipboard share, fresh-link restoration, history, 320px overflow, invalid URLs, offline HTML.",
  );
} finally {
  await browser?.close();
  server.close();
}
