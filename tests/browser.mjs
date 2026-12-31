import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync, mkdirSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { examples } from "../site/examples.mjs";
import { solve, challenge } from "../site/engine.mjs";

const root = process.env.STATIC_ROOT || "site",
  dest = process.env.CAPTURE || "dist/browser";
mkdirSync(dest, { recursive: true });
const files = readdirSync(root).filter((f) => f !== ".nojekyll");
const server = createServer((req, res) => {
  const file = req.url.slice("/scorecairn/".length) || "index.html";
  if (!req.url.startsWith("/scorecairn/") || !files.includes(file)) return res.writeHead(404).end();
  res.setHeader(
    "Content-Type",
    file.endsWith(".mjs")
      ? "application/javascript"
      : file.endsWith(".css")
        ? "text/css"
        : file.endsWith(".html")
          ? "text/html"
          : "text/plain",
  );
  res.end(readFileSync(root + "/" + file));
});
if (!process.argv[2]) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
}
const url = process.argv[2] || "http://127.0.0.1:" + server.address().port + "/scorecairn/";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
const errors = [];
let scans = 0,
  replays = 0;
try {
  for (const width of [1280, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 720 : 900 },
      isMobile: width !== 1280,
      hasTouch: width !== 1280,
    });
    page.setDefaultTimeout(12000);
    const seen = new Set();
    page.on("console", (m) => {
      if (["warning", "error"].includes(m.type())) errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("requestfailed", (r) => errors.push(r.url()));
    page.on("response", (r) => {
      if (!r.url().startsWith(url) || !r.ok()) return errors.push(r.status() + " " + r.url());
      const name = r.url().slice(url.length) || "index.html";
      if (seen.has(name)) return;
      seen.add(name);
    });
    const locator = (s) => page.locator(s);
    const ready = () => page.waitForSelector("#status[data-state=ready]", { state: "attached" });
    async function scan(label) {
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        label + " overflow " + width,
      );
      const issues = await page.evaluate(async () =>
        (await window.axe.run()).violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target)]),
      );
      if (issues.length) errors.push({ label, width, issues });
      scans++;
    }
    async function capture(name) {
      await page.screenshot({ path: dest + "/" + width + "-" + name + ".png", fullPage: true });
    }
    async function save(name, x) {
      const waiting = page.waitForEvent("download");
      await locator("#download").click();
      const file = dest + "/" + width + "-" + name + ".json";
      await (await waiting).saveAs(file);
      assert.deepEqual(JSON.parse(readFileSync(file)), solve(x));
      execFileSync(process.execPath, ["cli.mjs", "--verify", file]);
      replays++;
    }
    await page.goto(url);
    await ready();
    await page.reload();
    await ready();
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    assert.equal(await locator("html").getAttribute("lang"), "en");

    const check = async (id, x) => assert.equal(await locator("#" + id).innerText(), String(x));
    await check("net", 510);
    await check("orders", 2);
    await capture("default");
    await scan("default");
    await save("city", examples.city);
    await locator("#control").selectOption("6");
    await check("force", 51);
    await locator("#with").press("Enter");
    await check("net", 500);
    await scan("with");
    await locator("#without").press("Space");
    await check("net", 510);
    await locator("#price").fill("51");
    await locator("#apply").press("Enter");
    await ready();
    const edited = structuredClone(examples.city);
    edited.points[5] = 51;
    await check("net", 511);
    await save("edit", edited);
    await scan("repriced");
    await locator("#preset").selectOption("city");
    await ready();
    await locator("#joint summary").press("Enter");
    await locator("#challenge").click();
    await ready();
    await check("radius", 4);
    assert.match(await locator("#oldSet").innerText(), /478/);
    assert.match(await locator("#newSet").innerText(), /480/);
    await scan("joint");
    await capture("joint");
    await locator("#applyChallenge").click();
    await ready();
    await check("net", 480);
    await save("rival", { ...examples.city, points: challenge(examples.city).points });
    await locator("#language").press("Enter");
    assert.match(await locator("html").getAttribute("lang"), /^zh/);
    await locator("#preset").selectOption("tie");
    await ready();
    await check("net", 80);
    await check("orders", 4);
    await check("tie", 50);
    await check("force", 51);
    await locator('#chart g[data-id="2"]').click();
    assert.equal(await locator("#control").inputValue(), "2");
    await save("tie", examples.tie);
    await scan("tie");
    await capture("tie");
    await locator("#preset").selectOption("cutoff");
    await ready();
    await locator("#control").selectOption("4");
    assert(await locator("#with").isDisabled());
    await check("net", 40);
    await save("cutoff", examples.cutoff);
    await scan("cutoff");
    await locator("#editor summary").click();
    const custom = { ...examples.tie, limit: 1, xy: Array(5).fill([500, 500]) };
    await locator("#json").fill(JSON.stringify({ ...custom, limit: 0 }));
    await locator("#load").click();
    assert(await locator("#error").innerText());
    await scan("error");
    await locator("#reset").click();
    assert.deepEqual(JSON.parse(await locator("#json").inputValue()), examples.cutoff);
    await locator("#json").fill(JSON.stringify(custom));
    await locator("#load").press("Enter");
    await ready();
    await check("net", 0);
    await save("custom", custom);
    await scan("empty");
    await locator("#language").click();
    await locator("#guide summary").click();
    await scan("guide");
    // Worker termination can race body reads. Re-fetch all assets separately.
    assert.deepEqual([...seen].sort(), files.filter((f) => f !== "LICENSE").sort());
    // Use the page's own networking stack for same-origin asset checks.
    // A separate Node request client may not have the browser's routing.
    const licence = await locator("footer a").getAttribute("href");
    assert.equal(new URL(licence, url).href, url + "LICENSE");
    for (const file of ["", ...files]) {
      const bytes = await page.evaluate(async (href) => {
        const response = await fetch(href, { cache: "no-store" });
        if (!response.ok) throw Error("Unexpected response " + response.status);
        return Array.from(new Uint8Array(await response.arrayBuffer()));
      }, url + file);
      assert.deepEqual(Buffer.from(bytes), readFileSync(root + "/" + (file || "index.html")), file);
    }
    assert.deepEqual([...seen].sort(), files.sort());
    await page.close();
    console.log({ width, scans, replays, errors });
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ version: browser.version(), scans, replays, files, errors }));
} finally {
  await browser.close();
  server.close();
}
