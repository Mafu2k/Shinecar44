import { expect, test, type Page } from "./test";

test("katalog ofert pokazuje kartę vouchera", async ({ page }) => {
  await page.goto("/oferty");
  await expect(page.getByRole("heading", { level: 1, name: "Oferty specjalne" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("heading", { name: "Voucher podarunkowy" })).toBeVisible();
});

test("karta prowadzi do strony oferty z danymi schema.org Offer", async ({ page }) => {
  await page.goto("/oferty");
  await page.getByRole("main").getByRole("link", { name: /Voucher podarunkowy/ }).click();
  await expect(page).toHaveURL(/\/oferty\/voucher-podarunkowy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Voucher podarunkowy");

  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
  const types = scripts.map((text) => (JSON.parse(text) as { "@type"?: string })["@type"]);
  expect(types).toContain("Offer");
  expect(scripts.some((text) => text.includes('"@type":"Offer"'))).toBe(true);
});

test("strona oferty ma przycisk z panelu i telefon", async ({ page }) => {
  await page.goto("/oferty/voucher-podarunkowy");
  const header = page.getByRole("main").locator("section").first();
  await expect(header.getByRole("link", { name: "Szczegóły vouchera" })).toHaveAttribute("href", "/voucher");
  await expect(header.getByRole("link", { name: "Zadzwoń" })).toHaveAttribute("href", "tel:+48537897951");
});

test("nieznana oferta daje 404", async ({ page }) => {
  await page.goto("/oferty/nie-ma");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Nie ma takiej strony");
  await expect(page.locator('meta[name="robots"][content="noindex"]').first()).toBeAttached();

  const again = await page.request.get("/oferty/nie-ma");
  expect(again.status()).toBe(404);
});

test("strona główna ma sekcję ofert specjalnych", async ({ page }) => {
  await page.goto("/");
  const section = page.getByRole("region", { name: "Oferty specjalne" });
  await expect(section).toBeVisible();
  await expect(section.getByRole("link", { name: "Wszystkie oferty" })).toHaveAttribute("href", "/oferty");
  await expect(section.getByRole("heading", { name: "Voucher podarunkowy" })).toBeVisible();
});

test("formularz kontaktowy przejmuje treść wiadomości z adresu", async ({ page }) => {
  await page.goto("/kontakt?wiadomosc=Pytanie%20o%20ofert%C4%99#formularz");
  await expect(page.locator('textarea[name="message"]')).toHaveValue("Pytanie o ofertę");

  await page.goto("/kontakt?wiadomosc=voucher#formularz");
  await expect(page.locator('textarea[name="message"]')).toHaveValue("Dzień dobry, chcę zamówić voucher podarunkowy.");
});

test.describe("telefon 375 px", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  const noHorizontalOverflow = async (page: Page) =>
    page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

  for (const path of ["/oferty", "/oferty/voucher-podarunkowy", "/"]) {
    test(`${path} nie wychodzi poza ekran w poziomie`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(await noHorizontalOverflow(page)).toBe(true);
    });
  }
});
