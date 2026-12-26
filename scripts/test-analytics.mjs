import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

const origin = "https://academy.novaceptai.com";
const browser = await chromium.launch();
const events = (page) =>
  page.evaluate(() =>
    (window.dataLayer || [])
      .map((value) => Array.from(value))
      .filter((value) => value[0] === "event"),
  );
async function openPage({
  privacy = false,
  bot = false,
  route = "/",
  blockTag = false,
} = {}) {
  const context = await browser.newContext();
  await context.addInitScript(
    ({ privacy, bot }) => {
      Object.defineProperty(navigator, "webdriver", { get: () => bot });
      Object.defineProperty(navigator, "globalPrivacyControl", {
        get: () => privacy,
      });
    },
    { privacy, bot },
  );
  let tagRequests = 0;
  await context.route("**/*", async (request) => {
    const url = new URL(request.request().url());
    if (url.hostname === "www.googletagmanager.com") {
      tagRequests++;
      if (blockTag) return request.abort();
      return request.fulfill({
        contentType: "text/javascript",
        body: "/* Google replaced with a test stub; nothing is sent. */",
      });
    }
    if (url.origin !== origin) return request.abort();
    if (url.pathname === "/api/orientation")
      return request.fulfill({
        status: 500,
        contentType: "application/json",
        body: "{}",
      });
    const file =
      url.pathname.startsWith("/assets/") ||
      url.pathname.startsWith("/downloads/") ||
      url.pathname.startsWith("/images/") ||
      url.pathname === "/favicon.svg"
        ? url.pathname.slice(1)
        : "index.html";
    const mime =
      {
        ".html": "text/html",
        ".js": "application/javascript",
        ".css": "text/css",
        ".pdf": "application/pdf",
        ".svg": "image/svg+xml",
        ".woff2": "font/woff2",
        ".woff": "font/woff",
        ".png": "image/png",
        ".webp": "image/webp",
      }[path.extname(file)] || "application/octet-stream";
    try {
      await request.fulfill({
        contentType: mime,
        body: await readFile(path.join("dist", file)),
      });
    } catch {
      await request.fulfill({ status: 404, body: "" });
    }
  });
  const page = await context.newPage();
  await page.goto(origin + route, {
    referer: "https://www.google.com/search?q=private-test-query",
  });
  await page.locator("#home").waitFor({ state: "attached" });
  return { page, context, tagRequests: () => tagRequests };
}

try {
  const { page, context, tagRequests } = await openPage({
    route: "/?name=AnalyticsPrivateStudent&phone=919999999999#register",
  });
  await page.waitForFunction(() =>
    document.querySelector("#academy-google-analytics"),
  );
  assert.equal(tagRequests(), 1);
  let recorded = await events(page);
  assert.equal(recorded.filter((row) => row[1] === "page_view").length, 1);
  const config = await page.evaluate(() =>
    (window.dataLayer || [])
      .map((value) => Array.from(value))
      .find((value) => value[0] === "config"),
  );
  assert.equal(config[1], "G-91Y3L1FYEB");
  assert.equal(config[2].page_location, origin + "/");
  assert.equal(config[2].page_referrer, "https://www.google.com/");
  assert.equal(config[2].allow_google_signals, false);
  assert.equal(recorded.filter((row) => row[1] === "enquiry_start").length, 1);
  await page.getByRole("button", { name: "AI & Coding", exact: true }).click();
  await page.getByRole("button", { name: "Class 6", exact: true }).click();
  // Going back must preserve answers without duplicating step completion events.
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: "Class 6", exact: true }).click();
  await page.getByLabel("Name").fill("AnalyticsPrivateParent");
  await page.getByLabel("WhatsApp number").fill("9999999999");
  await page.locator('[name="consent"]').check();
  await page
    .getByRole("button", { name: "Request my free trial classes", exact: true })
    .click();
  await page
    .getByRole("alert")
    .getByText(/could not save/)
    .waitFor();
  assert.equal(
    (await events(page)).filter((row) => row[1] === "generate_lead").length,
    0,
  );
  assert.deepEqual(
    (await events(page))
      .filter((row) => row[1] === "enquiry_step_complete")
      .map((row) => ({ step: row[2].step, interest: row[2].interest })),
    [
      { step: "1", interest: "ai" },
      { step: "2", interest: "ai" },
    ],
  );
  await page.route("**/api/orientation", (request) =>
    request.fulfill({
      status: 201,
      contentType: "application/json",
      body: '{"reference":"private-reference-test"}',
    }),
  );
  await page
    .getByRole("button", { name: "Request my free trial classes", exact: true })
    .click();
  await page.locator(".registration-confirmation").waitFor();
  assert.equal(
    (await events(page)).filter((row) => row[1] === "generate_lead").length,
    1,
  );
  await page
    .locator("#register")
    .getByRole("link", { name: "Message on WhatsApp" })
    .evaluate((link) => {
      link.addEventListener("click", (event) => event.preventDefault(), {
        once: true,
      });
      link.click();
    });
  await page.getByRole("button", { name: "Close registration" }).click();
  await page
    .getByRole("link", { name: "Download AI Programme Syllabus" })
    .evaluate((link) => {
      link.addEventListener("click", (event) => event.preventDefault(), {
        once: true,
      });
      link.click();
    });
  recorded = await events(page);
  assert.equal(recorded.filter((row) => row[1] === "whatsapp_click").length, 1);
  assert.equal(recorded.filter((row) => row[1] === "file_download").length, 1);
  assert.equal(recorded.filter((row) => row[1] === "enquiry_start").length, 1);
  assert.deepEqual(
    recorded
      .filter((row) => row[1] === "enquiry_step_complete")
      .map((row) => ({ step: row[2].step, interest: row[2].interest })),
    [
      { step: "1", interest: "ai" },
      { step: "2", interest: "ai" },
      { step: "3", interest: "ai" },
    ],
  );
  const allQueued = await page.evaluate(() => JSON.stringify(window.dataLayer));
  for (const privateValue of [
    "AnalyticsPrivateStudent",
    "AnalyticsPrivateParent",
    "9999999999",
    "private-reference-test",
    "private-test-query",
    "?text=",
  ])
    assert.ok(!allQueued.includes(privateValue), privateValue);
  await context.close();

  const tuition = await openPage({ route: "/#register" });
  const tuitionButton = (name) =>
    tuition.page.getByRole("button", { name, exact: true });
  await tuitionButton("School Computer Tuition").click();
  await tuitionButton("Class 9").click();
  await tuitionButton("State Board").click();
  await tuition.page.getByLabel("Name").fill("Private Tuition Parent");
  await tuition.page.getByLabel("WhatsApp number").fill("9999999999");
  await tuition.page.locator('[name="consent"]').check();
  await tuitionButton("Request my free trial classes").click();
  await tuition.page
    .getByRole("alert")
    .getByText(/could not save/)
    .waitFor();
  assert.equal(
    (await events(tuition.page)).filter((row) => row[1] === "generate_lead")
      .length,
    0,
  );
  assert.equal(
    (await events(tuition.page)).filter(
      (row) => row[1] === "enquiry_step_complete",
    ).length,
    3,
  );
  await tuition.page.route("**/api/orientation", (route) =>
    route.fulfill({ status: 201, json: { reference: "tuition-private-test" } }),
  );
  await tuitionButton("Request my free trial classes").click();
  await tuition.page.locator(".registration-confirmation").waitFor();
  const tuitionEvents = await events(tuition.page);
  assert.deepEqual(
    tuitionEvents
      .filter((row) => row[1] === "enquiry_step_complete")
      .map((row) => ({ step: row[2].step, interest: row[2].interest })),
    [1, 2, 3, 4].map((step) => ({ step: String(step), interest: "tuition" })),
  );
  for (const privateValue of [
    "State Board",
    "Private Tuition Parent",
    "9999999999",
    "tuition-private-test",
  ])
    assert.ok(!JSON.stringify(tuitionEvents).includes(privateValue));
  await tuition.context.close();

  const company = await openPage({ route: "/#register-company" });
  await company.page.getByLabel("Company name").fill("Private Company");
  await company.page.getByLabel("Team size").fill("4321");
  await company.page.getByLabel("Online").check();
  await company.page
    .getByLabel("What does your team want to learn?")
    .fill("Private training goals");
  await company.page
    .getByRole("button", { name: "Continue", exact: true })
    .click();
  await company.page.getByLabel("Name").fill("Private Manager");
  await company.page.getByLabel("Work email").fill("private@example.com");
  await company.page.getByLabel("WhatsApp number").fill("9999999999");
  await company.page.locator('[name="consent"]').check();
  await company.page.route("**/api/orientation", (route) =>
    route.fulfill({ status: 201, json: { reference: "company-private-test" } }),
  );
  await company.page
    .getByRole("button", { name: "Request a quote", exact: true })
    .click();
  await company.page.locator(".registration-confirmation").waitFor();
  const companyEvents = await events(company.page);
  assert.deepEqual(
    companyEvents
      .filter((row) => row[1] === "enquiry_step_complete")
      .map((row) => ({ step: row[2].step, interest: row[2].interest })),
    [1, 2, 3].map((step) => ({ step: String(step), interest: "company" })),
  );
  assert.ok(
    !/Private|private@|4321|9999999999|company-private/.test(
      JSON.stringify(companyEvents),
    ),
  );
  await company.context.close();

  for (const options of [
    { privacy: true, route: "/#register" },
    { bot: true, route: "/#register" },
    { route: "/admin" },
    { route: "/unexpected-private-path" },
  ]) {
    const result = await openPage(options);
    assert.equal(result.tagRequests(), 0);
    assert.equal((await events(result.page)).length, 0);
    await result.context.close();
  }
  const blocked = await openPage({ blockTag: true, route: "/#register" });
  await blocked.page.route("**/api/orientation", (request) =>
    request.fulfill({
      status: 201,
      contentType: "application/json",
      body: '{"reference":"blocked-analytics-test"}',
    }),
  );
  await blocked.page
    .getByRole("button", { name: "Help me choose", exact: true })
    .click();
  await blocked.page
    .getByRole("button", { name: "Other", exact: true })
    .click();
  await blocked.page
    .getByLabel("Qualification / year")
    .fill("Private qualification 2028");
  await blocked.page
    .getByRole("button", { name: "Continue", exact: true })
    .click();
  await blocked.page.getByLabel("Name").fill("Private Parent");
  await blocked.page.getByLabel("WhatsApp number").fill("9999999999");
  await blocked.page.locator('[name="consent"]').check();
  await blocked.page
    .getByRole("button", { name: "Request my free trial classes", exact: true })
    .click();
  await blocked.page.locator(".registration-confirmation").waitFor();
  assert.equal(
    (await events(blocked.page)).filter((row) => row[1] === "generate_lead")
      .length,
    1,
  );
  const blockedEvents = JSON.stringify(await events(blocked.page));
  for (const value of [
    "Private Parent",
    "Private qualification",
    "9999999999",
    "blocked-analytics-test",
  ])
    assert.ok(!blockedEvents.includes(value));
  await blocked.context.close();
  console.log(
    "PASS: one page view; journey starts and numbered/category-only steps; lead only after successful save; WhatsApp/download events; personal values excluded; private routes, GPC and automation excluded; forms work with analytics blocked. No Google events or real registrations sent.",
  );
} finally {
  await browser.close();
}
