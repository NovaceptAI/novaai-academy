import { test, expect, type Page } from "@playwright/test";
import tuitionBoards from "../src/data/tuition-boards.json" with { type: "json" };
import AxeBuilder from "@axe-core/playwright";

const journey = (page: Page) =>
  page.getByRole("dialog", { name: "NovaAI Academy registration" });
const button = (page: Page, name: string) =>
  journey(page).getByRole("button", { name, exact: true });
async function toContact(
  page: Page,
  interest = "AI & Coding",
  level = "Class 6",
) {
  await button(page, interest).click();
  await button(page, level).click();
  if (level === "Other") await button(page, "Continue").click();
  if (interest === "School Computer Tuition")
    await page.locator(".board-choices button").first().click();
}
async function fillContact(page: Page) {
  await page.getByLabel("Name").fill("Test Parent");
  await page.getByLabel("WhatsApp number").fill("9650760614");
  await page.locator('[name="consent"]').check();
}
const submit = (page: Page) =>
  journey(page)
    .getByRole("button", {
      name: "Request my free trial classes",
    })
    .click();

test("QR and legacy URLs open the same full-screen first step; no personal data is saved", async ({
  page,
}) => {
  let submissions = 0;
  await page.route("**/api/orientation", (r) => {
    submissions++;
    return r.abort();
  });
  for (const hash of ["register", "orientation", "contact"]) {
    await page.goto("/#" + hash);
    await expect(page).toHaveURL(/#register$/);
    await expect(journey(page)).toBeVisible();
    await expect(journey(page).getByRole("heading", { level: 1 })).toHaveText(
      "What would you like to explore?",
    );
    await expect(journey(page).getByText("Step 1 of 3")).toBeVisible();
    await expect(journey(page).locator("input")).toHaveCount(0);
    expect(
      await journey(page).evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.width === innerWidth && r.height === innerHeight;
      }),
    ).toBe(true);
  }
  await toContact(page);
  await fillContact(page);
  expect(submissions).toBe(0);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  await page.reload();
  await toContact(page);
  await expect(page.getByLabel("Name")).toHaveValue("");
  await expect(page.getByLabel("WhatsApp number")).toHaveValue("");
});

test("all interests and class cards advance; Other is optional; University is restricted to relevant interests", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/#register");
  for (const interest of [
    "AI & Coding",
    "School Computer Tuition",
    "Help me choose",
  ]) {
    await button(page, interest).click();
    if (interest === "School Computer Tuition")
      await expect(button(page, "University")).toHaveCount(0);
    else await expect(button(page, "University")).toBeVisible();
    for (const level of [
      "Class 6",
      "Class 7",
      "Class 8",
      "Class 9",
      "Class 10",
      "Class 11",
      "Class 12",
      ...(interest === "School Computer Tuition" ? [] : ["University"]),
    ]) {
      await button(page, level).click();
      if (interest === "School Computer Tuition")
        await page.locator(".board-choices button").first().click();
      await expect(page.locator(".registration-summary")).toContainText(
        interest,
      );
      await expect(page.locator(".registration-summary")).toContainText(level);
      await button(page, "Back").click();
      if (interest === "School Computer Tuition")
        await button(page, "Back").click();
    }
    await button(page, "Other").click();
    await expect(page.getByLabel("Qualification / year")).toBeFocused();
    await button(page, "Continue").click();
    if (interest === "School Computer Tuition")
      await page.locator(".board-choices button").first().click();
    await expect(page.locator(".registration-summary")).toContainText("Other");
    await button(page, "Back").click();
    await button(page, "Back").click();
    if (interest === "School Computer Tuition")
      await button(page, "Back").click();
  }
});

test("Back preserves answers and changing interest clears only incompatible University selection", async ({
  page,
}) => {
  await page.goto("/#register");
  await toContact(page, "AI & Coding", "University");
  await fillContact(page);
  await button(page, "Back").click();
  await expect(button(page, "University")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(page, "Back").click();
  await button(page, "School Computer Tuition").click();
  await expect(
    journey(page).locator('.class-choices [aria-pressed="true"]'),
  ).toHaveCount(0);
  await button(page, "Class 9").click();
  await button(page, "CBSE").click();
  await expect(page.getByLabel("Name")).toHaveValue("Test Parent");
  await expect(page.getByLabel("WhatsApp number")).toHaveValue("9650760614");
  await expect(page.locator('[name="consent"]')).toBeChecked();
  await button(page, "Back").click();
  await button(page, "Back").click();
  await button(page, "Back").click();
  await button(page, "Help me choose").click();
  await expect(button(page, "Class 9")).toHaveAttribute("aria-pressed", "true");
});

test("required contact and consent, invalid phones, save failure, retry and duplicate-click prevention", async ({
  page,
}) => {
  await page.goto("/#register");
  await toContact(page);
  let submitted = 0;
  await page.route("**/api/orientation", (r) => {
    submitted++;
    return r.fulfill({ status: 500, json: {} });
  });
  await submit(page);
  expect(submitted).toBe(0);
  for (const field of ["name", "phone", "consent"]) {
    await fillContact(page);
    if (field === "consent") await page.locator('[name="consent"]').uncheck();
    else
      await page
        .locator(`[name="${field}"]`)
        .fill(field === "name" ? "   " : "");
    await submit(page);
    expect(submitted).toBe(0);
  }
  await fillContact(page);
  await page.getByLabel("WhatsApp number").fill("bad");
  await submit(page);
  await expect(page.getByRole("alert")).toContainText("valid WhatsApp number");
  expect(submitted).toBe(0);
  await page.getByLabel("WhatsApp number").fill("9650760614");
  await submit(page);
  await expect(page.getByRole("alert")).toContainText("could not save");
  await expect(page.getByLabel("Name")).toHaveValue("Test Parent");
  await page.unroute("**/api/orientation");
  let saves = 0;
  await page.route("**/api/orientation", async (r) => {
    saves++;
    expect(r.request().postDataJSON()).toEqual({
      schemaVersion: "8",
      route: "ai",
      level: "Class 6",
      qualificationYear: "",
      contact: "Test Parent",
      phone: "919650760614",
      consent: "yes",
      attendance: "Yes — 2 free in-person classes",
    });
    await new Promise((resolve) => setTimeout(resolve, 150));
    return r.fulfill({ status: 201, json: { reference: "test-guided" } });
  });
  await submit(page);
  await expect(journey(page).getByRole("heading", { level: 1 })).toHaveText(
    "Thanks, Test Parent. Your enquiry is saved.",
  );
  await expect(journey(page)).toContainText(
    "I’ll message you on WhatsApp to arrange the timing and address.",
  );
  await expect(journey(page).locator('button[type="submit"]')).toHaveCount(0);
  expect(saves).toBe(1);
  await expect(page).toHaveURL(/#register$/);
});

test("international qualification and number are saved without extra admission fields", async ({
  page,
}) => {
  await page.goto("/#register");
  await button(page, "School Computer Tuition").click();
  await button(page, "Other").click();
  await page.getByLabel("Qualification / year").fill("IB Diploma Year 1 — HL");
  await button(page, "Continue").click();
  await button(page, "IB").click();
  await fillContact(page);
  await page.getByLabel("WhatsApp number").fill("+44 7700 900123");
  await expect(
    page.getByLabel("Tell me about future dates instead"),
  ).toHaveCount(0);
  await expect(page.locator(".registration-summary")).toContainText(
    "IB Diploma Year 1 — HL",
  );
  await page.route("**/api/orientation", (r) => {
    expect(r.request().postDataJSON()).toEqual({
      schemaVersion: "8",
      route: "tuition",
      board: "IB",
      level: "Other",
      qualificationYear: "IB Diploma Year 1 — HL",
      contact: "Test Parent",
      phone: "447700900123",
      consent: "yes",
      attendance: "Yes — 2 free in-person classes",
    });
    return r.fulfill({ status: 201, json: { reference: "test-future" } });
  });
  await submit(page);
  await expect(page.locator(".registration-confirmation")).toBeVisible();
});

test("Close, Escape and browser navigation return to the site; reopening starts fresh", async ({
  page,
}) => {
  await page.goto("/#tuition");
  const trigger = page.locator(".tuition-option").first();
  await trigger.click();
  await expect(journey(page)).toBeVisible();
  await button(page, "AI & Coding").click();
  await button(page, "Close registration").click();
  await expect(journey(page)).not.toBeVisible();
  await expect(page).toHaveURL(/#tuition$/);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(journey(page)).toContainText("Step 1 of 3");
  await page.keyboard.press("Escape");
  await expect(journey(page)).not.toBeVisible();
  await trigger.click();
  await page.goBack();
  await expect(journey(page)).not.toBeVisible();
  await page.goForward();
  await expect(journey(page)).toBeVisible();
  await page.goto("/#register");
  await page.reload(); // A new QR visit, not a same-document hash change.
  await button(page, "Close registration").click();
  await expect(page).toHaveURL(/#home$/);
  await expect(page.locator("#home")).toBeInViewport();
});

test("keyboard, focus, mobile layout, WhatsApp and reduced motion work at every step", async ({
  page,
}) => {
  await page.goto("/#register");
  for (const step of [1, 2, 3]) {
    const heading = journey(page).getByRole("heading", { level: 1 });
    await expect(heading).toBeFocused();
    expect(
      (await new AxeBuilder({ page }).include("#register").analyze())
        .violations,
    ).toEqual([]);
    const chat = journey(page).getByRole("link", {
      name: "Message on WhatsApp",
    });
    await expect(chat).toBeInViewport();
    const url = new URL((await chat.getAttribute("href"))!);
    expect(url.origin + url.pathname).toBe("https://wa.me/919650760614");
    expect(url.searchParams.get("text")).toContain(
      "2 free in-person trial classes",
    );
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(chat).toBeInViewport();
      expect(
        await journey(page).evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
    }
    if (step === 1) {
      await button(page, "AI & Coding").focus();
      await page.keyboard.press("Enter");
    }
    if (step === 2) {
      await button(page, "Class 8").focus();
      await page.keyboard.press("Space");
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const fields = await page
    .locator('.registration-contact input:not([type="checkbox"])')
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().x));
  expect(fields[0]).toBe(fields[1]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page
      .locator(".registration-panel")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(() =>
      Boolean(document.activeElement?.closest("dialog")),
    ),
  ).toBe(true);
});

test("tuition asks for a board, not a course, and keeps it through Back", async ({
  page,
}) => {
  await page.goto("/#register");
  await button(page, "School Computer Tuition").click();
  await expect(journey(page)).toContainText("Step 2 of 4");
  await button(page, "Class 9").click();
  await expect(journey(page)).toContainText("Step 3 of 4");
  await expect(journey(page).getByRole("heading", { level: 1 })).toHaveText(
    "Which board does the student follow?",
  );
  await expect(page.getByLabel("Name")).toHaveCount(0);
  await expect(page.locator(".course-choices")).toHaveCount(0);
  await expect(page.locator(".board-choices button")).toHaveText(tuitionBoards);
  await button(page, "ICSE / ISC").click();
  await expect(journey(page)).toContainText("Step 4 of 4");
  await expect(page.locator(".registration-summary")).toContainText(
    "ICSE / ISC",
  );
  await fillContact(page);
  await button(page, "Back").click();
  await expect(button(page, "ICSE / ISC")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(page, "Back").click();
  await button(page, "Class 11").click();
  await expect(button(page, "ICSE / ISC")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(page, "State Board").click();
  await expect(page.getByLabel("Name")).toHaveValue("Test Parent");
  await page.route("**/api/orientation", (route) => {
    const body = route.request().postDataJSON();
    expect(body).toMatchObject({
      schemaVersion: "8",
      route: "tuition",
      level: "Class 11",
      board: "State Board",
    });
    expect(body).not.toHaveProperty("courseId");
    return route.fulfill({ status: 201, json: { reference: "tuition-board" } });
  });
  await submit(page);
  await expect(page.locator(".registration-confirmation")).toBeVisible();
});

test("board is not sent for other interests", async ({ page }) => {
  await page.goto("/#register");
  await button(page, "School Computer Tuition").click();
  await button(page, "Class 9").click();
  await button(page, "CBSE").click();
  await button(page, "Back").click();
  await button(page, "Back").click();
  await button(page, "Back").click();
  await button(page, "AI & Coding").click();
  await button(page, "Class 9").click();
  await expect(journey(page)).toContainText("Step 3 of 3");
  await expect(page.locator(".registration-summary")).not.toContainText("CBSE");
  await fillContact(page);
  await page.route("**/api/orientation", (route) => {
    expect(route.request().postDataJSON()).not.toHaveProperty("board");
    return route.fulfill({ status: 201, json: { reference: "ai-no-board" } });
  });
  await submit(page);
  await expect(page.locator(".registration-confirmation")).toBeVisible();
});

test("board screen supports keyboard, mobile and accessibility", async ({
  page,
}) => {
  await page.goto("/#register");
  await button(page, "School Computer Tuition").click();
  await button(page, "Other").click();
  await button(page, "Continue").click();
  await expect(journey(page).getByRole("heading", { level: 1 })).toBeFocused();
  expect(
    (await new AxeBuilder({ page }).include("#register").analyze()).violations,
  ).toEqual([]);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await journey(page).evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await expect(
      journey(page).getByRole("link", { name: "Message on WhatsApp" }),
    ).toBeInViewport();
  }
  await button(page, "Cambridge").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".registration-summary")).toContainText(
    "Cambridge",
  );
});

test("public enquiry handles malformed JSON and stalled requests without losing answers", async ({
  page,
}) => {
  await page.goto("/#register");
  await toContact(page);
  await fillContact(page);
  await page.route("**/api/orientation", (route) =>
    route.fulfill({
      status: 201,
      contentType: "application/json",
      body: "{broken",
    }),
  );
  await submit(page);
  await expect(page.getByRole("alert")).toContainText("could not be confirmed");
  await expect(page.getByRole("alert")).not.toContainText(
    /JSON|Unexpected token/,
  );
  await expect(page.getByLabel("Name")).toHaveValue("Test Parent");
  await page.unroute("**/api/orientation");
  await page.clock.install();
  await page.route("**/api/orientation", () => {});
  await submit(page);
  await page.clock.fastForward(16000);
  await expect(page.getByRole("alert")).toContainText("timed out");
  await expect(page.getByLabel("Name")).toHaveValue("Test Parent");
  await expect(
    journey(page).getByRole("button", {
      name: "Request my free trial classes",
      exact: true,
    }),
  ).toBeEnabled();
});
