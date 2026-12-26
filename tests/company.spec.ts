import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Every submission in this file is intercepted; nothing reaches the server.
const journey = (page: Page) =>
  page.getByRole("dialog", { name: "NovaAI Academy registration" });
const button = (page: Page, name: string) =>
  journey(page).getByRole("button", { name, exact: true });
const quoteText = "Hi, I'd like a quote for AI training for my team.";
async function chatText(page: Page) {
  const href = await journey(page)
    .getByRole("link", { name: "Message on WhatsApp" })
    .getAttribute("href");
  return new URL(href!).searchParams.get("text");
}
async function fillCompany(page: Page) {
  await page.getByLabel("Company name").fill("Example Company");
  await page.getByLabel("Team size").fill("12");
  await page.getByLabel("At our office").check();
  await page
    .getByLabel("What does your team want to learn?")
    .fill("Prompts\nAutomating reports");
}
async function fillContact(page: Page) {
  await page.getByLabel("Name").fill("Test Manager");
  await page.getByLabel("Work email").fill("manager@example.com");
  await page.getByLabel("WhatsApp number").fill("9999999999");
  await page.locator('[name="consent"]').check();
}

test("AI for Teams appears in the hero, cards and accordion without student terms", async ({
  page,
}) => {
  await page.goto("/");
  const hero = page.locator(".intake-summary > p");
  await expect(hero).toHaveCount(4);
  await expect(hero.nth(3)).toContainText(
    "Companies · From ₹25,000 for a half day",
  );
  await expect(page.locator(".hero-companies-heading")).toHaveText(
    "For companies: training built around your team’s work.",
  );
  await expect(page.locator("body")).not.toContainText("per session");
  const card = page.locator(".cohort-cards > *").nth(3);
  await expect(card).toContainText("04 / COMPANIES");
  await expect(card).toContainText("Put AI to work.");
  await expect(card).toContainText(
    "Practical AI training built around your team’s own work.",
  );
  await expect(card).toContainText(
    "Up to 20 people · Online or at your office",
  );
  await card.getByRole("link", { name: "AI for Teams" }).click();
  const details = page.locator("#programme-teams");
  await expect(details).toHaveAttribute("open", "");
  for (const text of [
    "Half day (3 hours)",
    "₹25,000",
    "Full day (6 hours)",
    "₹45,000",
    "Two days",
    "₹80,000",
    "For developers: Python, AI APIs, agents, testing and deployment.",
    "Travel outside Delhi NCR and paid AI tool licences are extra.",
  ])
    await expect(details).toContainText(text);
  for (const block of [hero.nth(3), card, details])
    expect(await block.textContent()).not.toMatch(
      /month|seats|trial|free|NovaStudy|per batch/i,
    );
  for (const selector of [".hero-tools-benefit", ".path-footer"])
    await expect(page.locator(selector)).toContainText(
      "Student programmes: every student gets our in-house AI tools for free.",
    );
});

test("four cards share even rows and never overflow", async ({ page }) => {
  await page.goto("/");
  for (const [width, columns] of [
    [320, 1],
    [390, 1],
    [768, 2],
    [1024, 2],
    [1200, 4],
    [1440, 4],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    const boxes = await page.locator(".cohort-cards > *").evaluateAll((els) =>
      els.map((el) => ({
        x: Math.round(el.getBoundingClientRect().x),
        clipped: el.scrollWidth > el.clientWidth,
      })),
    );
    expect(new Set(boxes.map((box) => box.x)).size).toBe(columns);
    expect(boxes.some((box) => box.clipped)).toBe(false);
  }
});

test("Request a quote opens the company step from the card and accordion, and Close returns", async ({
  page,
}) => {
  await page.goto("/#programme-teams");
  for (const link of [
    page.locator(".cohort-card-split .card-link"),
    page.locator("#programme-teams .button"),
  ]) {
    await expect(link).toHaveText("Request a quote");
    await link.click();
    await expect(page).toHaveURL(/#register-company$/);
    await expect(journey(page).getByRole("heading", { level: 1 })).toHaveText(
      "Tell us about your team.",
    );
    await expect(journey(page)).toContainText("Step 2 of 3");
    expect(await chatText(page)).toBe(quoteText);
    await button(page, "Close registration").click();
    await expect(page).toHaveURL(/#programme-teams$/);
    await expect(link).toBeFocused();
  }
});

test("company enquiry validates, keeps answers through Back and submits marked as company", async ({
  page,
}) => {
  const sent: unknown[] = [];
  await page.route("**/api/orientation", (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill(
      sent.length === 1
        ? { status: 500, json: {} }
        : { status: 201, json: { reference: "company-test" } },
    );
  });
  await page.goto("/#register");
  expect(await chatText(page)).toContain("2 free in-person trial classes");
  await button(page, "Training for my company").click();
  await expect(page.locator(".class-choices")).toHaveCount(0);
  await button(page, "Continue").click();
  await expect(journey(page)).toContainText("Step 2 of 3");
  await fillCompany(page);
  await page.getByLabel("What does your team want to learn?").fill("   ");
  await button(page, "Continue").click();
  await expect(page.getByRole("alert")).toContainText("wants to learn");
  await fillCompany(page);
  await button(page, "Continue").click();
  await expect(journey(page)).toContainText("Step 3 of 3");
  await expect(page.locator(".registration-summary")).toContainText(
    "Example Company",
  );
  await fillContact(page);
  await page.getByLabel("Work email").fill("not-an-email");
  await button(page, "Request a quote").click();
  expect(sent).toHaveLength(0);
  await fillContact(page);
  await button(page, "Back").click();
  await expect(page.getByLabel("Company name")).toHaveValue("Example Company");
  await expect(page.getByLabel("At our office")).toBeChecked();
  await button(page, "Continue").click();
  await expect(page.getByLabel("Work email")).toHaveValue(
    "manager@example.com",
  );
  expect(await journey(page).textContent()).not.toMatch(
    /trial|student|guardian|Mandakini/i,
  );
  await button(page, "Request a quote").click();
  await expect(page.getByRole("alert")).toContainText("could not save");
  await button(page, "Request a quote").click();
  await expect(page.locator(".registration-confirmation")).toContainText(
    "quote for Example Company",
  );
  await expect(page.locator(".registration-confirmation")).not.toContainText(
    /trial/i,
  );
  expect(sent).toHaveLength(2);
  expect(sent[1]).toEqual({
    schemaVersion: "9",
    route: "company",
    company: "Example Company",
    teamSize: "12",
    trainingMode: "At our office",
    trainingGoals: "Prompts\nAutomating reports",
    contact: "Test Manager",
    email: "manager@example.com",
    phone: "919999999999",
    consent: "yes",
  });
});

test("switching between company and student asks for the right consent and sends no mixed details", async ({
  page,
}) => {
  await page.goto("/#register-company");
  await fillCompany(page);
  await button(page, "Continue").click();
  await fillContact(page);
  await button(page, "Back").click();
  await button(page, "Back").click();
  await button(page, "AI & Coding").click();
  await button(page, "Class 9").click();
  await expect(page.locator('[name="consent"]')).not.toBeChecked();
  await expect(page.getByLabel("Work email")).toHaveCount(0);
  expect(await chatText(page)).toContain("2 free in-person trial classes");
  await page.locator('[name="consent"]').check();
  let body: Record<string, unknown> = {};
  await page.route("**/api/orientation", (route) => {
    body = route.request().postDataJSON();
    return route.fulfill({ status: 201, json: { reference: "student-test" } });
  });
  await button(page, "Request my free trial classes").click();
  await expect(page.locator(".registration-confirmation")).toBeVisible();
  expect(Object.keys(body).sort()).toEqual(
    [
      "attendance",
      "consent",
      "contact",
      "level",
      "phone",
      "qualificationYear",
      "route",
      "schemaVersion",
    ].sort(),
  );
  expect(body.schemaVersion).toBe("8");
});

for (const step of ["company", "contact"])
  test(`the ${step} step is accessible and fits phone and desktop`, async ({
    page,
  }) => {
    await page.goto("/#register-company");
    if (step === "contact") {
      await fillCompany(page);
      await button(page, "Continue").click();
    }
    await expect(
      journey(page).getByRole("heading", { level: 1 }),
    ).toBeFocused();
    expect(
      (await new AxeBuilder({ page }).include("#register").analyze())
        .violations,
    ).toEqual([]);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await journey(page).evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
    }
  });
