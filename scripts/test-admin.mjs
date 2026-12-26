import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const root = await mkdtemp(path.join(tmpdir(), "academy-admin-test-"));
const records = path.join(root, "registrations");
const tracking = path.join(root, "tracking");
const credentialFile = path.join(root, "credentials.json");
const origin = "http://127.0.0.1:4191";
const password = randomBytes(24).toString("base64url");
const salt = randomBytes(16).toString("hex");
await mkdir(records);
await writeFile(
  credentialFile,
  JSON.stringify({
    username: "novneet",
    salt,
    hash: scryptSync(password, salt, 64).toString("hex"),
  }),
);
const reference = randomUUID();
const student = '<img src=x onerror="window.injected=true">';
const record = {
  reference,
  student,
  registeredAt: new Date().toISOString(),
  route: "tuition",
  level: "IB DP1 HL",
  board: "IB",
  subject: "Computer Science",
  subjectCode: "Not sure",
  examYear: "2028",
  contact: "Test Parent",
  registrant: "Parent / guardian",
  phone: "+919650760614",
  questions: "=SUM(1,2)",
  attendance: "Online",
  attendees: "2",
  consent: "yes",
};
await writeFile(
  path.join(records, `${reference}.json`),
  JSON.stringify(record),
);
let child;
let browser;
async function start() {
  child = spawn(process.execPath, ["server/orientation.mjs"], {
    env: {
      ...process.env,
      PORT: "4191",
      SITE_ORIGIN: origin,
      REGISTRATION_DIR: records,
      TRACKING_DIR: tracking,
      ADMIN_CREDENTIALS_FILE: credentialFile,
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await new Promise((resolve, reject) => {
    child.stdout.once("data", resolve);
    child.once("error", reject);
    child.once("exit", () => reject(new Error("Service exited before ready")));
  });
}
async function stop() {
  if (child && child.exitCode === null) {
    const exited = new Promise((resolve) => child.once("exit", resolve));
    child.kill();
    await exited;
  }
}
const request = (
  endpoint,
  {
    method = "GET",
    body,
    cookie,
    requestOrigin = origin,
    ip = "admin-test",
  } = {},
) =>
  fetch(origin + endpoint, {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: requestOrigin,
      "X-Real-IP": ip,
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const login = () =>
  request("/api/admin/login", {
    method: "POST",
    body: { username: "novneet", password },
  });
try {
  await start();
  for (const endpoint of [
    "/api/admin/registrations",
    "/api/admin/registrations.csv",
  ])
    assert.equal((await request(endpoint)).status, 401);
  assert.equal(
    (
      await request(`/api/admin/registrations/${reference}`, {
        method: "PATCH",
        body: { status: "Enrolled", notes: "" },
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await request("/api/admin/login", {
        method: "POST",
        requestOrigin: "https://unrelated.example",
        body: { username: "novneet", password },
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await request("/api/admin/login", {
        method: "POST",
        body: { username: "novneet", password: "wrong" },
      })
    ).status,
    401,
  );
  const loggedIn = await login();
  assert.equal(loggedIn.status, 200);
  const setCookie = loggedIn.headers.get("set-cookie");
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Strict/);
  const cookie = setCookie.split(";")[0];
  const listing = await request("/api/admin/registrations", { cookie });
  assert.equal(listing.headers.get("cache-control"), "no-store");
  assert.equal((await listing.json()).registrations[0].tracking.status, "New");
  assert.equal(
    (
      await request(`/api/admin/registrations/${reference}`, {
        method: "PATCH",
        cookie,
        requestOrigin: "https://unrelated.example",
        body: { status: "Enrolled", notes: "" },
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await request(`/api/admin/registrations/${reference}`, {
        method: "PATCH",
        cookie,
        body: { status: "Invalid", notes: "" },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request(`/api/admin/registrations/${randomUUID()}`, {
        method: "PATCH",
        cookie,
        body: { status: "Enrolled", notes: "" },
      })
    ).status,
    404,
  );
  const csv = await (
    await request("/api/admin/registrations.csv", { cookie })
  ).text();
  assert.ok(csv.includes("'=SUM(1,2)"));
  assert.ok(csv.includes("'+919650760614"));
  let rate;
  for (let i = 0; i < 11; i++)
    rate = await request("/api/admin/login", {
      method: "POST",
      ip: "rate-limit-test",
      body: { username: "novneet", password: "wrong" },
    });
  assert.equal(rate.status, 429);

  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(origin + "/admin");
  assert.equal(await page.locator("#dashboard").isVisible(), false);
  assert.equal((await new AxeBuilder({ page }).analyze()).violations.length, 0);
  await page.getByLabel("Username").fill("novneet");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.locator(".record").waitFor();
  assert.equal(await page.locator(".record h2").textContent(), student);
  assert.equal(await page.evaluate(() => Boolean(window.injected)), false);
  assert.equal(await page.locator(".record img").count(), 0);
  assert.equal((await new AxeBuilder({ page }).analyze()).violations.length, 0);
  // A proxy can return HTML, an empty body or malformed JSON. Preserve the last list.
  for (const [status, body, message] of [
    [504, "<html>Gateway Time-out</html>", "timed out"],
    [502, "", "temporarily unavailable"],
    [200, "{broken", "incomplete response"],
    [200, '{"registrations":null}', "incomplete response"],
  ]) {
    await page.route("**/api/admin/registrations", (route) =>
      route.fulfill({ status, contentType: "text/html", body }),
    );
    await page.getByRole("button", { name: "Refresh", exact: true }).click();
    await page
      .locator("#dashboard-error")
      .getByText(new RegExp(message))
      .waitFor();
    assert.equal(await page.locator(".record").count(), 1);
    assert.equal(
      await page
        .getByRole("button", { name: "Refresh", exact: true })
        .isEnabled(),
      true,
    );
    assert.ok(
      !/JSON|Unexpected token/.test(
        await page.locator("#dashboard-error").innerText(),
      ),
    );
    await page.unroute("**/api/admin/registrations");
  }
  await page.clock.install();
  let stalled;
  await page.route("**/api/admin/registrations", (route) => {
    stalled = route;
  });
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await page.clock.fastForward(16000);
  await page
    .locator("#dashboard-error")
    .getByText(/timed out/)
    .waitFor();
  assert.equal(await page.locator(".record").count(), 1);
  await stalled?.abort().catch(() => {});
  await page.unroute("**/api/admin/registrations");
  await page.clock.resume();
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await page.waitForFunction(
    () => document.querySelector("#dashboard-error").textContent === "",
  );
  await page.getByLabel("Search registrations").fill("nonexistent");
  assert.equal(await page.locator(".record").count(), 0);
  await page.getByLabel("Search registrations").fill("IB DP1");
  assert.equal(await page.locator(".record").count(), 1);
  await page.getByLabel("Learning route", { exact: true }).selectOption("ai");
  assert.equal(await page.locator(".record").count(), 0);
  await page
    .getByLabel("Learning route", { exact: true })
    .selectOption("tuition");
  await page.getByRole("button", { name: "View / follow up" }).click();
  assert.equal(await page.getByRole("dialog").isVisible(), true);
  const whatsapp = new URL(
    await page
      .getByRole("link", { name: "Message on WhatsApp" })
      .getAttribute("href"),
  );
  assert.equal(whatsapp.pathname, "/919650760614");
  assert.ok(whatsapp.searchParams.get("text").includes(student));
  assert.ok(
    whatsapp.searchParams.get("text").includes("online orientation preference"),
  );
  await page.getByLabel("Status", { exact: true }).selectOption("Contacted");
  await page
    .getByLabel("Private notes")
    .fill("Discuss Python; timings agreed after orientation.");
  await page.getByRole("button", { name: "Save follow-up" }).click();
  await page.getByText("Follow-up saved.", { exact: true }).waitFor();
  assert.equal(
    JSON.parse(await readFile(path.join(tracking, `${reference}.json`))).status,
    "Contacted",
  );
  assert.deepEqual(
    JSON.parse(await readFile(path.join(records, `${reference}.json`))),
    record,
  );
  assert.equal((await new AxeBuilder({ page }).analyze()).violations.length, 0);
  await page
    .getByRole("button", { name: "Close registration details" })
    .click();
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await page.getByRole("button", { name: "View / follow up" }).click();
  assert.equal(
    await page.evaluate(
      () =>
        document.querySelector("dialog").scrollWidth <=
        document.querySelector("dialog").clientWidth,
    ),
    true,
  );
  assert.equal(
    await page.getByLabel("Private notes").inputValue(),
    "Discuss Python; timings agreed after orientation.",
  );
  await page
    .getByRole("button", { name: "Close registration details" })
    .click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("button", { name: "Sign in", exact: true }).waitFor();
  assert.equal(await page.locator(".record").count(), 0);
  assert.equal(
    (await page.request.get(origin + "/api/admin/registrations")).status(),
    401,
  );
  assert.deepEqual(errors, []);
  await request("/api/admin/logout", { method: "POST", cookie, body: {} });
  assert.equal(
    (await request("/api/admin/registrations", { cookie })).status,
    401,
  );
  await stop();
  await start();
  const newCookie = (await login()).headers.get("set-cookie").split(";")[0];
  const afterRestart = (
    await (
      await request("/api/admin/registrations", { cookie: newCookie })
    ).json()
  ).registrations[0];
  assert.equal(afterRestart.tracking.status, "Contacted");
  assert.equal(
    afterRestart.tracking.notes,
    "Discuss Python; timings agreed after orientation.",
  );
  // Exercise the new short enquiry through persistence, listing, dashboard and CSV.
  const shortResponse = await request("/api/orientation", {
    method: "POST",
    body: {
      schemaVersion: "8",
      board: "Cambridge",
      route: "tuition",
      qualificationYear: "IGCSE Year 10",
      contact: "Short Enquiry Parent",
      phone: "919999999999",
      level: "Other",
      attendance: "Yes — 2 free in-person classes",
      consent: "yes",
    },
  });
  assert.equal(shortResponse.status, 201);
  const shortRef = (await shortResponse.json()).reference;
  await page.reload();
  await page.getByLabel("Username").fill("novneet");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("heading", { name: "Short Enquiry Parent" }).waitFor();
  await page.getByLabel("Search registrations").fill("Cambridge");
  await page.getByRole("button", { name: "View / follow up" }).click();
  assert.equal(
    await page.locator("#detail-title").textContent(),
    "Short Enquiry Parent",
  );
  assert.ok(
    (await page.locator("#detail-fields").textContent()).includes(
      "Mandakini Apartments, Alaknanda, 110019, Delhi",
    ),
  );
  const shortMessage = new URL(
    await page
      .getByRole("link", { name: "Message on WhatsApp" })
      .getAttribute("href"),
  ).searchParams.get("text");
  assert.ok(shortMessage.includes("Short Enquiry Parent"));
  assert.ok(!shortMessage.includes("undefined"));
  const shortCsv = await (
    await request("/api/admin/registrations.csv", { cookie: newCookie })
  ).text();
  assert.ok(shortCsv.includes(shortRef));
  assert.ok(shortCsv.includes("Short Enquiry Parent"));
  assert.ok(shortCsv.includes("2 free trial classes"));
  assert.ok(shortCsv.includes("IGCSE Year 10"));
  assert.ok(shortCsv.includes("School Computer Tuition"));
  assert.ok(shortCsv.includes("Cambridge"));
  assert.ok(shortMessage.includes("Cambridge"));
  assert.ok(
    (await page.locator("#detail-fields").textContent()).includes("Cambridge"),
  );
  assert.ok(shortMessage.includes("IGCSE Year 10"));
  assert.ok(shortMessage.includes("School Computer Tuition"));
  assert.ok(shortMessage.includes("2 free in-person trial classes"));
  assert.ok(!shortMessage.includes("orientation"));
  await page
    .getByRole("button", { name: "Close registration details" })
    .click();
  // A company enquiry is listed as one and never offered student trial classes.
  const companyResponse = await request("/api/orientation", {
    method: "POST",
    body: {
      schemaVersion: "9",
      route: "company",
      company: "Example Company",
      teamSize: "12",
      trainingMode: "Online",
      trainingGoals: "Automating reports",
      contact: "Test Manager",
      email: "manager@example.com",
      phone: "919999999999",
      consent: "yes",
    },
  });
  assert.equal(companyResponse.status, 201);
  await page.getByLabel("Search registrations").fill("");
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await page.getByRole("heading", { name: "Test Manager" }).waitFor();
  await page.getByLabel("Learning route").selectOption("company");
  assert.equal(await page.locator(".record").count(), 1);
  const companyCard = await page.locator(".record").textContent();
  assert.ok(companyCard.includes("Example Company"));
  assert.ok(companyCard.includes("Training: Online · Team size: 12"));
  await page.getByRole("button", { name: "View / follow up" }).click();
  const companyDetails = await page.locator("#detail-fields").textContent();
  for (const value of [
    "Training for my company",
    "manager@example.com",
    "Automating reports",
  ])
    assert.ok(companyDetails.includes(value));
  const companyMessage = new URL(
    await page
      .getByRole("link", { name: "Message on WhatsApp" })
      .getAttribute("href"),
  ).searchParams.get("text");
  assert.ok(companyMessage.includes("AI training for Example Company"));
  for (const value of [companyCard, companyDetails, companyMessage])
    assert.ok(!/trial|undefined/i.test(value));
  const companyCsv = await (
    await request("/api/admin/registrations.csv", { cookie: newCookie })
  ).text();
  assert.ok(companyCsv.includes("manager@example.com"));
  await page
    .getByRole("button", { name: "Close registration details" })
    .click();
  await page.route("**/api/admin/registrations", (route) =>
    route.fulfill({
      status: 401,
      contentType: "text/html",
      body: "<html>Unauthorised</html>",
    }),
  );
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await page
    .locator("#login-error")
    .getByText(/session has ended/)
    .waitFor();
  assert.equal(await page.locator(".record").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: authenticated listing/export, login rate limit, CSRF checks, safe rendering, saved follow-ups after restart, CSV escaping, desktop/mobile, accessibility and logout.",
  );
} finally {
  await browser?.close();
  await stop();
  await rm(root, { recursive: true, force: true });
}
