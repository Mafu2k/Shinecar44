import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

const CMS_DIR = fileURLToPath(new URL("..", import.meta.url));
const PANEL = process.env.PANEL_PATH || "/studio-lokalny";
const EMAIL = `e2e-instrukcja-${randomBytes(4).toString("hex")}@studio.test`;
const PASSWORD = `In-${randomBytes(18).toString("base64url")}`;
const STARTED = new Date().toISOString();

function account(action: "utworz" | "usun", extra: Record<string, string>) {
  execFileSync(`${CMS_DIR}node_modules/.bin/payload`, ["run", "e2e/konto-testowe.ts"], {
    cwd: CMS_DIR,
    env: {
      ...process.env,
      NODE_OPTIONS: "--no-deprecation",
      TOTP_DISABLED: "1",
      E2E_AKCJA: action,
      E2E_EMAIL: EMAIL,
      ...extra,
    },
    stdio: "pipe",
  });
}

test.beforeAll(() => {
  account("utworz", { E2E_HASLO: PASSWORD });
});
test.afterAll(() => {
  account("usun", { E2E_OD: STARTED });
});

async function login(page: Page) {
  const response = await page.request.post("/api/uzytkownicy/login", { data: { email: EMAIL, password: PASSWORD } });
  expect(response.ok()).toBe(true);
}

test("bez logowania instrukcja odsyła na ekran logowania", async ({ page }) => {
  await page.goto(`${PANEL}/instrukcja`);
  await page.waitForURL(/\/login\?redirect=/);
  await expect(page.getByRole("heading", { name: "Instrukcja" })).toHaveCount(0);
});

test("redaktor na telefonie wchodzi z menu i widzi instrukcję ze zrzutami", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.goto(PANEL);
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".dash-tile", { hasText: "Instrukcja" })).toHaveCount(1);
  await page.locator(".app-header__mobile-nav-toggler").click();
  await page.locator(".guide-nav-link").click();
  await page.waitForURL(new RegExp(`${PANEL}/instrukcja$`));
  await expect(page.getByRole("heading", { level: 1, name: "Instrukcja" })).toBeVisible();
  await expect(page.locator(".guide h2")).toHaveCount(10);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))
    .toBe(0);
  const images = page.locator(".guide img");
  const sources = await images.evaluateAll((elements) => elements.map((element) => element.getAttribute("src") ?? ""));
  expect(sources.length).toBeGreaterThanOrEqual(10);
  for (const source of sources) {
    const response = await page.request.get(source);
    expect(response.status(), source).toBe(200);
    expect(response.headers()["content-type"], source).toBe("image/webp");
  }
  await expect
    .poll(() => images.evaluateAll((elements) => elements.every((element) => (element as HTMLImageElement).naturalWidth > 0)))
    .toBe(true);
});

test("zrzuty są dostępne tylko pod /api/instrukcja, inne ścieżki publiczne dają 404", async ({ request }) => {
  for (const path of ["/instrukcja/pulpit.webp", "/instrukcja", "/pulpit.webp", "/api/instrukcja/nie-ma.webp"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test("wydruk ma ukryte menu panelu, czarny tekst na białym i mniejsze zrzuty", async ({ page }) => {
  await page.setViewportSize({ width: 794, height: 1123 });
  await login(page);
  await page.goto(`${PANEL}/instrukcja`);
  await page.waitForLoadState("networkidle");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".app-header")).toBeHidden();
  await expect(page.locator(".nav")).toBeHidden();
  await expect(page.locator(".guide-toc")).toBeHidden();
  const style = await page.locator(".guide h2").nth(1).evaluate((heading) => ({
    text: getComputedStyle(heading).color,
    background: getComputedStyle(document.body).backgroundColor,
    breaks: getComputedStyle(heading.closest("section")!).breakBefore,
  }));
  expect(style).toEqual({ text: "rgb(0, 0, 0)", background: "rgb(255, 255, 255)", breaks: "page" });
  const ratios = (selector: string) =>
    page.locator(selector).evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().width / element.closest(".guide")!.getBoundingClientRect().width),
    );
  expect(Math.max(...(await ratios(".guide-shot--telefon img")))).toBeLessThanOrEqual(0.5);
  expect(Math.min(...(await ratios(".guide-shot--komputer img")))).toBeGreaterThan(0.95);
});
