import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

const CMS_DIR = fileURLToPath(new URL("..", import.meta.url));
const PANEL = process.env.PANEL_PATH || "/studio-lokalny";
const RUN = randomBytes(4).toString("hex");
const EMAIL = `e2e-pulpit-${RUN}@studio.test`;
const OWNER_EMAIL = `e2e-pulpit-wlasciciel-${RUN}@studio.test`;
const PASSWORD = `Pu-${randomBytes(18).toString("base64url")}`;
const STARTED = new Date().toISOString();

function account(action: "utworz" | "usun", email: string, extra: Record<string, string>) {
  execFileSync(`${CMS_DIR}node_modules/.bin/payload`, ["run", "e2e/konto-testowe.ts"], {
    cwd: CMS_DIR,
    env: {
      ...process.env,
      NODE_OPTIONS: "--no-deprecation",
      TOTP_DISABLED: "1",
      E2E_AKCJA: action,
      E2E_EMAIL: email,
      ...extra,
    },
    stdio: "pipe",
  });
}

test.beforeAll(() => {
  account("utworz", OWNER_EMAIL, { E2E_HASLO: PASSWORD, E2E_ROLA: "wlasciciel" });
  account("utworz", EMAIL, { E2E_HASLO: PASSWORD });
});
test.afterAll(() => {
  account("usun", EMAIL, { E2E_OD: STARTED });
  account("usun", OWNER_EMAIL, { E2E_OD: STARTED });
});

async function open(page: Page, path = "", email = EMAIL) {
  const response = await page.request.post("/api/uzytkownicy/login", { data: { email, password: PASSWORD } });
  expect(response.ok()).toBe(true);
  await page.goto(`${PANEL}${path}`);
  await page.waitForLoadState("networkidle");
}

async function removeCreated(page: Page, collection: string) {
  const id = new URL(page.url()).pathname.split("/").pop();
  const response = await page.request.patch(`/api/${collection}/${id}`, {
    headers: { Origin: new URL(page.url()).origin },
    data: { deletedAt: new Date().toISOString() },
  });
  expect(response.status(), await response.text()).toBe(200);
}

test("pulpit na 390 px mieści się na ekranie, ma logo i nie pokazuje redaktorowi danych firmy", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await expect(page.getByRole("heading", { level: 1, name: "Co chcesz zrobić?" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Teraz na stronie" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Szkice do opublikowania" })).toBeVisible();
  await expect(page.locator(".dash-tile", { hasText: "Dodaj ofertę" })).toHaveCount(1);
  await expect(page.locator(".dash-tile", { hasText: "Dane firmy" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const icon = page.getByRole("img", { name: "SHINE CAR 44" }).first();
  await expect(icon).toBeVisible();
  expect(await icon.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const box = await icon.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(20);
  expect(box?.width).toBeGreaterThanOrEqual(90);
});

test("właściciel ma na pulpicie kafelek „Dane firmy”", async ({ page }) => {
  await open(page, "", OWNER_EMAIL);
  await expect(page.locator(".dash-tile", { hasText: "Dane firmy" })).toHaveCount(1);
});

test("kafelek „Dodaj ofertę” otwiera formularz nowej oferty", async ({ page }) => {
  await open(page);
  await page.locator(".dash-tile", { hasText: "Dodaj ofertę" }).click();
  await page.waitForURL(/\/collections\/oferty\/\d+$/);
  await expect(page.locator("#field-tytul")).toHaveValue("");
  await expect(page.getByText("Nowa oferta", { exact: true })).toBeVisible();
  await removeCreated(page, "oferty");
});

test("polskie nazwy nowych dokumentów i przycisk „Dodaj sekcję”", async ({ page }) => {
  await open(page, "/globals/strona-glowna");
  await expect(page.getByRole("button", { name: "Dodaj sekcję" })).toBeVisible();
  await page.goto(`${PANEL}/collections/media/create`);
  await expect(page.getByText("Nowe zdjęcie", { exact: true })).toBeVisible();
  await expect(page.getByText("Tworzenie nowego")).toHaveCount(0);
  for (const [collection, text] of [
    ["paski", "Nowy pasek ogłoszeń"],
    ["realizacje", "Nowa realizacja"],
  ] as const) {
    await page.goto(`${PANEL}/collections/${collection}/create`);
    await page.waitForURL(new RegExp(`/collections/${collection}/\\d+$`));
    await expect(page.getByText(text, { exact: true })).toBeVisible();
    await removeCreated(page, collection);
  }
});

test("pusty szkic po „Dodaj ofertę” nie trafia na listę, ale otwiera się z adresu", async ({ page }) => {
  await open(page, "/collections/oferty/create");
  await page.waitForURL(/\/collections\/oferty\/\d+$/);
  const shell = page.url();
  const id = new URL(shell).pathname.split("/").pop()!;
  await page.goto(`${PANEL}/collections/oferty`);
  await page.waitForLoadState("networkidle");
  await expect(page.locator(`a[href$="/collections/oferty/${id}"]`)).toHaveCount(0);
  await page.goto(shell);
  await expect(page.locator("#field-tytul")).toBeVisible();
  await expect(page.locator("#field-tytul")).toHaveValue("");
  await removeCreated(page, "oferty");
});

test("redaktor nie widzi zakładki API w ofercie ani na stronie głównej", async ({ page }) => {
  await open(page, "/collections/oferty/create");
  await page.waitForURL(/\/collections\/oferty\/\d+$/);
  const offer = new URL(page.url()).pathname;
  await expect(page.locator(`a[href$="${offer}/versions"]`).first()).toBeAttached();
  await expect(page.locator(`a[href$="${offer}/api"]`)).toHaveCount(0);
  await removeCreated(page, "oferty");
  await page.goto(`${PANEL}/globals/strona-glowna`);
  await page.waitForLoadState("networkidle");
  await expect(page.locator(`a[href$="/globals/strona-glowna/versions"]`).first()).toBeAttached();
  await expect(page.locator(`a[href$="/globals/strona-glowna/api"]`)).toHaveCount(0);
});
