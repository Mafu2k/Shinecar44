import { createHmac } from "node:crypto";
import { CMS_FIXTURE_URL, REVALIDATE_SECRET } from "./env";
import { expect, test, type Page } from "./test";

test.describe.configure({ mode: "serial" });

async function revalidateProjects(page: Page) {
  const body = JSON.stringify({ tags: ["realizacje"] });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", REVALIDATE_SECRET).update(`${timestamp}.${body}`).digest("hex");
  const res = await page.request.post("/api/odswiez", {
    data: body,
    headers: { "content-type": "application/json", "x-shine-timestamp": timestamp, "x-shine-signature": signature },
  });
  expect(res.status()).toBe(200);
}

const projectHeading = (page: Page, name: string) =>
  page.getByRole("main").getByRole("heading", { level: 2, name, exact: true });

test("bez realizacji w panelu strona pokazuje galerię zapasową", async ({ page }) => {
  await page.goto("/realizacje");
  await expect(page.getByRole("heading", { level: 1, name: "Realizacje" })).toBeVisible();
  await expect(projectHeading(page, "Lexus IS")).toBeVisible();
  await expect(page.getByRole("main").getByText("Okleina i ochrona")).toBeVisible();

  const cover = page.getByRole("button", { name: "Powiększ zdjęcie: Lexus IS" });
  const box = await cover.boundingBox();
  expect(box!.height / box!.width).toBeCloseTo(5 / 4, 1);

  await cover.click();
  const dialog = page.getByRole("dialog", { name: "Zdjęcie: Lexus IS" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Zamknij podgląd" }).click();
  await expect(dialog).toBeHidden();
});

test("realizacje opublikowane w panelu zastępują zapas", async ({ page }) => {
  test.setTimeout(90_000);
  const published = await page.request.post(`${CMS_FIXTURE_URL}/__fixture/realizacje`, { data: "" });
  expect(published.ok()).toBe(true);
  await revalidateProjects(page);

  await expect(async () => {
    await page.goto("/realizacje");
    await expect(projectHeading(page, "Porsche 911 Carrera")).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 30_000 });

  const main = page.getByRole("main");
  await expect(main.getByText("Dwuetapowa korekta lakieru")).toBeVisible();
  await expect(projectHeading(page, "Lexus IS")).toHaveCount(0);
  await expect(projectHeading(page, "Skoda Octavia")).toHaveCount(0);

  const thumbs = main.getByRole("list", { name: "Więcej zdjęć: Porsche 911 Carrera" });
  await expect(thumbs.getByRole("button")).toHaveCount(1);
  await thumbs.getByRole("button", { name: "Powiększ zdjęcie 2 z 2: Porsche 911 Carrera" }).click();
  await expect(page.getByRole("dialog", { name: "Zdjęcie: Porsche 911 Carrera" })).toContainText("zdjęcie 2 z 2");
});

test.describe("telefon 375 px", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("realizacje mieszczą się na ekranie", async ({ page }) => {
    await page.goto("/realizacje");
    await expect(page.getByRole("main").getByRole("heading", { level: 2 }).first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
