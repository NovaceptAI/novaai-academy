// Checks the built page as a search engine first receives it, then checks that
// the browser takes over the same markup without errors. Run after a build.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const url = "https://academy.novaceptai.com/";
const html = await readFile("dist/index.html", "utf8");
const text = html
  .slice(html.indexOf('<div id="root">'))
  .replace(/<!--.*?-->/g, "")
  .replace(/<[^>]+>/g, " ")
  .replace(/\s+/g, " ");
for (const phrase of [
  "AI Explorers",
  "AI Builders",
  "AI Innovators",
  "AI for Teams",
  "For companies: training built around your team’s work.",
  "From ₹25,000 for a half day",
  "School Computer Tuition",
  "Technical Manager at Bounteous x Accolite",
  "Mandakini Apartments, Alaknanda",
])
  assert.ok(text.includes(phrase), `Missing from the HTML: ${phrase}`);
for (const tag of ["title", "description", "og:title", "og:description"]) {
  const value =
    tag === "title"
      ? html.match(/<title>([^<]+)/)[1]
      : html.match(new RegExp(`"${tag}" content="([^"]+)`))[1];
  assert.match(value, /companies/i, tag);
}
assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
const schema = JSON.parse(
  html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1],
);
assert.ok(schema["@type"].includes("LocalBusiness"));
assert.equal(schema.makesOffer.length, 4);
assert.ok(!/review|rating/i.test(JSON.stringify(schema)));
assert.ok(
  (await readFile("dist/robots.txt", "utf8")).includes(`${url}sitemap.xml`),
);
assert.ok(
  (await readFile("dist/sitemap.xml", "utf8")).includes(`<loc>${url}</loc>`),
);

const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
const browser = await chromium.launch();
try {
  for (const hash of ["", "#register", "#register-company"]) {
    const page = await browser.newPage();
    const problems = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    await page.route("**/*", async (route) => {
      const { origin, pathname } = new URL(route.request().url());
      if (origin + "/" !== url) return route.abort();
      const file = pathname === "/" ? "index.html" : pathname.slice(1);
      await route.fulfill({
        contentType: types[path.extname(file)] || "application/octet-stream",
        body: await readFile(path.join("dist", file)),
      });
    });
    // A mark on the server markup survives only if React reuses it.
    await page.addInitScript(() =>
      document.addEventListener("DOMContentLoaded", () => {
        const heading = document.querySelector("h1.academy-headline");
        if (heading) heading.dataset.prerendered = "yes";
      }),
    );
    await page.goto(url + hash);
    await page.getByText(`© ${new Date().getFullYear()}`).waitFor({
      state: "attached",
    });
    assert.equal(await page.locator("h1[data-prerendered]").count(), 1);
    assert.equal(
      await page.locator("dialog#register").evaluate((el) => el.open),
      hash !== "",
    );
    assert.deepEqual(problems, []);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(
  "PASS: full text, metadata, LocalBusiness data, sitemap and robots are in the build; the browser reuses the pre-rendered page without errors.",
);
