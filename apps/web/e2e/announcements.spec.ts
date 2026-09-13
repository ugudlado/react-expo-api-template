import { expect, test } from "@playwright/test";

const userEmail = process.env.E2E_USER_EMAIL ?? "user@starter.local";
const userPassword = process.env.E2E_USER_PASSWORD ?? "StarterPass123!";
const adminEmail = process.env.E2E_ADMIN_EMAIL ?? "admin@starter.local";
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "StarterPass123!";

const login = async (
  page: import("@playwright/test").Page,
  email: string,
  password: string
) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Signal desk" })
  ).toBeVisible();
};

test("a seeded user can view announcements", async ({ page }) => {
  await login(page, userEmail, userPassword);
  await expect(page.locator(".announcement").first()).toBeVisible();
});

test("an admin can publish an announcement", async ({ page }) => {
  const title = `E2E signal ${test.info().workerIndex}-${Date.now()}`;
  await login(page, adminEmail, adminPassword);
  await page.getByLabel("Title").fill(title);
  await page
    .getByLabel("Message")
    .fill("This notice was posted during browser coverage.");
  await page.getByRole("button", { name: "Publish notice" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});

test("@visual noticeboard layouts", async ({ page }) => {
  const user = {
    id: "44444444-4444-4444-8444-444444444444",
    email: "visual@starter.local",
    role: "user",
    createdAt: "2026-01-01T00:00:00.000Z"
  };
  await page.route("**/auth/me", (route) => route.fulfill({ json: { user } }));
  await page.route("**/announcements", (route) =>
    route.fulfill({
      json: {
        announcements: [
          {
            id: "55555555-5555-4555-8555-555555555555",
            title: "Welcome",
            body: "This seeded announcement is the starter reference slice.",
            publishedAt: "2026-01-01T00:00:00.000Z",
            author: user
          }
        ]
      }
    })
  );
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Signal desk" })
  ).toBeVisible();
  await page.addStyleTag({
    content:
      "*,*::before,*::after{animation:none!important;transition:none!important;font-family:Arial,sans-serif!important}"
  });
  for (const [name, width, height] of [
    ["desktop", 1440, 1000],
    ["tablet", 768, 1024],
    ["mobile", 390, 844]
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(page).toHaveScreenshot(`signal-desk-${name}.png`, {
      fullPage: true,
      animations: "disabled"
    });
  }
});
