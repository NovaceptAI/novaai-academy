import { test, expect } from "@playwright/test";
test("navigation, programme cards, orbit and journey work", async ({
  page,
  isMobile,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("FUTURE READY");
  const targets = await page
    .locator('a[href^="#"]')
    .evaluateAll((els) => els.map((e) => e.getAttribute("href")!.slice(1)));
  // #register-company opens the registration dialog at its company step.
  for (const target of targets)
    await expect(
      page.locator(
        `[id="${target === "register-company" ? "register" : target}"]`,
      ),
    ).toHaveCount(1);
  if (isMobile) {
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("navigation")).toBeVisible();
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Cohorts", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Open menu" }),
    ).toHaveAttribute("aria-expanded", "false");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  }
  for (const id of ["explorers", "builders", "innovators"]) {
    await page.locator(`.cohort-card[href="#programme-${id}"]`).click();
    await expect(page.locator(`#programme-${id}`)).toHaveAttribute("open", "");
    await expect(
      page.locator(`#programme-${id} .programme-content`),
    ).toContainText("Final project showcase");
  }
  await page.locator(".orbit-node").filter({ hasText: "Question" }).click();
  await expect(page.locator(".orbit-caption")).toContainText("QUESTION");
  await page.locator(".journey-stage").filter({ hasText: "Present" }).click();
  await expect(page.locator(".journey-detail")).toContainText(
    "Explain the thinking",
  );
  expect(errors).toEqual([]);
});
test("responsive layout, WhatsApp destinations and reduced motion", async ({
  page,
}) => {
  await page.goto("/");
  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  for (const href of await page
    .locator('a[href*="wa.me"]')
    .evaluateAll((els) => els.map((e) => e.getAttribute("href"))))
    expect(new URL(href!).origin + new URL(href!).pathname).toBe(
      "https://wa.me/919650760614",
    );
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page
      .locator(".core-symbol")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
  expect(
    await page
      .locator("html")
      .evaluate((el) => getComputedStyle(el).scrollBehavior),
  ).toBe("auto");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    /NovaAI Academy/,
  );
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(
    1,
  );
});

test("syllabus download matches the canonical PDF and programme details fit all widths", async ({
  page,
  request,
}) => {
  await page.goto("/#programmes");
  const link = page.getByRole("link", {
    name: "Download AI Programme Syllabus",
  });
  await expect(link).toHaveAttribute("download", "NovaAI_Academy_Syllabus.pdf");
  const response = await request.get((await link.getAttribute("href"))!);
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("application/pdf");
  const body = await response.body();
  expect(body.subarray(0, 5).toString()).toBe("%PDF-");
  const { readFile } = await import("node:fs/promises");
  expect(body.equals(await readFile("NovaAI_Academy_Syllabus.pdf"))).toBe(true);
  await page.locator(".programme").evaluateAll((els) =>
    els.forEach((el) => {
      (el as HTMLDetailsElement).open = true;
    }),
  );
  for (const [id, format, hours] of [
    ["explorers", "10 teaching months · 80 classes", "100 live teaching hours"],
    ["builders", "10 teaching months · 80 classes", "120 live teaching hours"],
    ["innovators", "9 teaching months · 72 classes", "108 live teaching hours"],
  ]) {
    await expect(page.locator(`#programme-${id}`)).toContainText(format);
    await expect(page.locator(`#programme-${id}`)).toContainText(hours);
  }
  await expect(page.getByText("Basic coding readiness required")).toBeVisible();
  await expect(
    page.getByText(/School AI programmes span 10 teaching months/),
  ).toBeVisible();
  await expect(page.getByText(/syllabus coming next/i)).toHaveCount(0);
  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("pamphlet fees, intake, trial offer and address match across the site", async ({
  page,
}) => {
  await page.goto("/");
  const rows = page.locator(".intake-summary > p");
  for (const [index, fee, seats, batch] of [
    [0, "₹3,000/month", 30, 15],
    [1, "₹4,000/month", 30, 15],
    [2, "₹5,000/month", 24, 12],
  ] as const) {
    await expect(rows.nth(index)).toContainText(fee);
    await expect(rows.nth(index)).toContainText(
      `${seats} seats · ${batch} students per batch`,
    );
    await expect(page.locator(".cohort-card").nth(index)).toContainText(fee);
  }
  await expect(page.locator(".hero-tools-benefit")).toHaveText(
    "Student programmes: every student gets our in-house AI tools for free.",
  );
  await expect(page.locator(".announcement")).toContainText(
    "2 FREE TRIAL CLASSES",
  );
  await expect(page.locator(".instructor-role")).toHaveText(
    "Technical Manager at Bounteous x Accolite",
  );
  const body = await page.locator("body").innerText();
  expect(body).not.toMatch(
    /FIRST ORIENTATION|20 September|Mandakini Enclave|Kalkaji|Zoom/,
  );
  const schema = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent())!,
  );
  expect(schema.address.streetAddress).toBe("Mandakini Apartments, Alaknanda");
  expect(schema.address.postalCode).toBe("110019");
  await expect(page.locator("footer")).toContainText(
    "Mandakini Apartments, Alaknanda, 110019, Delhi",
  );
  await page.locator('.hero-actions a[href="#register"]').click();
  await expect(page).toHaveURL(/#register$/);
});
