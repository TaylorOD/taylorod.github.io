import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const html = await readFile(new URL("../dist/index.html", import.meta.url));
const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const preview = /^\/share\/[a-z0-9-]+\.html$/.test(path);
  const body = preview ? await readFile(new URL("../dist" + path, import.meta.url)) : html;
  res.writeHead(200, { "Content-Type": "text/html" }).end(body);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.ATLAS_CHROMIUM_PATH || undefined,
  });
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
  await tabTo(page.getByRole("button", { name: "Share this page" }));
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  const email = new URL(await dialog.getByRole("link", { name: "Email" }).getAttribute("href"));
  assert.match(email.searchParams.get("body"), /SB 188/);
  assert.match(email.searchParams.get("body"), /HD 65/);
  const social = new URL(await dialog.getByRole("link", {name: "Post to Bluesky"}).getAttribute("href"));
  assert.ok(Array.from(social.searchParams.get("text")).length <= 300);
  await tabTo(dialog.getByRole("button", {name: "Copy link"}));
  await page.keyboard.press("Enter");
  await dialog.getByText("Link copied.", { exact: true }).waitFor();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(copied, /share\/sb-188.html/);
  assert.equal(new URL(copied).searchParams.get("district"), "65");
  await page.keyboard.press("Escape");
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
  // The reported HB 764 regression: the Share action was flush against the
  // record link. Test the actual action boxes, including on wrapped rows.
  for (const [width, height] of [[320, 700], [390, 844], [568, 320], [768, 900], [1440, 1000], [1957, 857]]) {
    const billPage = await context.newPage();
    await billPage.setViewportSize({ width, height });
    await billPage.goto(base + "/#district=65&section=bills");
    for (const select of [
      billPage.getByLabel("100 Montana House districts"),
      billPage.getByLabel("Highest stage reached"),
    ]) {
      const style = await select.evaluate(el => {
        const css = getComputedStyle(el);
        return { image: css.backgroundImage, position: css.backgroundPosition, padding: parseFloat(css.paddingRight) };
      });
      assert.match(style.image, /image\/svg\+xml/);
      assert.match(style.position, /14px/);
      assert.ok(style.padding >= 38, "Dropdown label ended too close to its arrow");
    }
    const bill = billPage.locator("#bill-HB-764");
    await bill.locator("summary").click();
    const group = bill.getByRole("group", { name: "HB 764 measure actions" });
    const trigger = group.getByRole("button", { name: "Share this measure" });
    const record = group.getByRole("link", { name: "Official bill record" });
    const history = group.getByRole("link", { name: "Action history" });
    assert.match(await record.getAttribute("href"), /LC3179/);
    assert.match(await history.getAttribute("href"), /hb-764/);
    const boxes = await Promise.all([trigger, record, history].map(el => el.boundingBox()));
    assert.ok(boxes.every(box => box && box.height >= 44 && box.x >= 0 && box.x + box.width <= width));
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        const sameRow = a.y < b.y + b.height && b.y < a.y + a.height;
        if (sameRow) assert.ok(b.x - (a.x + a.width) >= 10, "Bill actions ran together at " + width);
        else assert.ok(b.y - (a.y + a.height) >= 6, "Wrapped actions ran together at " + width);
      }
    }
    await trigger.focus();
    await billPage.keyboard.press("Enter");
    const measureDialog = billPage.getByRole("dialog", { name: "Share this measure" });
    await measureDialog.waitFor();
    assert.ok(await measureDialog.getByRole("button", {name: "Copy link"}).evaluate(el => el === document.activeElement));
    const box = await measureDialog.boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height);
    const link = new URL(await measureDialog.getByLabel("Page link").inputValue());
    assert.equal(link.pathname, "/share/hb-764.html");
    assert.equal(link.searchParams.get("district"), "65");
    assert.equal(link.searchParams.get("bill"), "HB 764");
    await measureDialog.getByRole("button", { name: "Close", exact: true }).click();
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
    await trigger.click();
    await billPage.goBack();
    await measureDialog.waitFor({ state: "hidden" });
    assert.equal(await bill.getAttribute("open"), null);
    assert.ok(await billPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await billPage.close();
  }
  const highContrast = await browser.newPage({ forcedColors: "active" });
  await highContrast.goto(base);
  for (const select of await highContrast.locator("select").all()) {
    assert.equal(await select.evaluate(el => getComputedStyle(el).appearance), "auto");
    assert.equal(await select.evaluate(el => getComputedStyle(el).backgroundImage), "none");
  }
  await highContrast.close();
  console.log("PASS: HB 764 action spacing and share dialog, both dropdowns, six viewport sizes, and forced colors.");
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
  const copyButton = local.getByRole("button", { name: "Share this page" });
  await copyButton.click();
  await local.getByRole("button", { name: "Copy link", exact: true }).click();
  const fallback = local.getByRole("dialog").getByLabel("Page link");
  assert.match(await fallback.inputValue(), /www.taylordorsett.com\/montana-policy-atlas\/share\/hd-65-transit-all/);
  await local.keyboard.press("Escape");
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
  await page.getByRole("button", { name: "Share this page" }).click();
  await page.getByRole("dialog").getByRole("button", {name:"Copy link"}).click();
  await page.getByText("Link copied.", {exact:true}).waitFor();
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
