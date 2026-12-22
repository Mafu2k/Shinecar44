import { createHmac } from "node:crypto";
import { CMS_FIXTURE_KEY, CMS_FIXTURE_URL, REVALIDATE_SECRET } from "./env";
import { expect, test, type Page } from "./test";

const HOME_BAR = "Rabat 10% na pranie tapicerki do niedzieli";
const SITE_BAR = "Voucher podarunkowy na święta";

test.describe.configure({ mode: "serial" });

const region = (page: Page) => page.getByRole("region", { name: "Ogłoszenia" });
const barText = (page: Page, text: string) =>
  region(page).locator('.bar-group:not([aria-hidden="true"]) .bar-text', { hasText: text });
const headerTop = (page: Page) => page.evaluate(() => document.querySelector("header")!.getBoundingClientRect().top);

const layoutShift = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) total += (entry as unknown as { value: number }).value;
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(total), 500);
      }),
  );

async function revalidateBars(page: Page) {
  const body = JSON.stringify({ tags: ["paski"] });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", REVALIDATE_SECRET).update(`${timestamp}.${body}`).digest("hex");
  const res = await page.request.post("/api/odswiez", {
    data: body,
    headers: { "content-type": "application/json", "x-shine-timestamp": timestamp, "x-shine-signature": signature },
  });
  expect(res.status()).toBe(200);
}

async function reloadUntil(page: Page, path: string, check: () => Promise<void>) {
  await expect(async () => {
    await page.goto(path);
    await check();
  }).toPass({ timeout: 30_000 });
}

test("pierwszy pasek po wdrożeniu bez pasków pojawia się po odświeżeniu z panelu", async ({ page }) => {
  test.setTimeout(120_000);
  const cleared = await page.request.post(`${CMS_FIXTURE_URL}/__fixture/paski`, { data: "[]" });
  expect(cleared.ok()).toBe(true);
  await revalidateBars(page);
  await reloadUntil(page, "/", async () => {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 1_000 });
    await expect(page.locator("#paski")).toHaveCount(0, { timeout: 1_000 });
  });
  expect(await headerTop(page)).toBe(0);

  const published = await page.request.post(`${CMS_FIXTURE_URL}/__fixture/paski`, { data: "" });
  expect(published.ok()).toBe(true);
  await revalidateBars(page);

  const attached = async () => expect(page.locator("#paski")).toHaveCount(1, { timeout: 1_000 });
  await reloadUntil(page, "/", async () => {
    await expect(barText(page, HOME_BAR)).toBeVisible({ timeout: 1_000 });
  });
  await reloadUntil(page, "/kontakt", attached);
  await expect(async () => {
    expect(await (await page.request.get("/o-nas")).text()).toContain("Od jutra nowe godziny otwarcia");
  }).toPass({ timeout: 30_000 });
});

test("po publikacji strony z parametrem w adresie (oferta, usługa) działają i mają paski", async ({ page }) => {
  await revalidateBars(page);
  for (const path of ["/oferty/voucher-podarunkowy", "/uslugi/czyszczenie-wnetrza", "/oferty/nie-ma-takiej-oferty"]) {
    for (let i = 0; i < 2; i++) {
      const res = await page.request.get(path);
      expect(res.status(), path).toBeLessThan(500);
    }
  }
  await page.goto("/oferty/voucher-podarunkowy");
  await expect(barText(page, SITE_BAR)).toBeVisible();
  await page.goto("/uslugi/czyszczenie-wnetrza");
  await expect(page.locator("#paski")).toHaveCount(0);
});

test("pasek ze stroną główną jest na /, a na /kontakt zostaje tylko drugi pasek", async ({ page }) => {
  await page.goto("/");
  await expect(barText(page, HOME_BAR)).toBeVisible();
  await expect(barText(page, HOME_BAR)).toContainText("Sprawdź");
  await expect(region(page).getByRole("link", { name: "Sprawdź" }).first()).toHaveAttribute(
    "href",
    "/oferty/voucher-podarunkowy",
  );
  await expect(region(page).locator(".bar[data-biezacy] .bar-countdown").first()).toContainText(
    /Do końca: 2 dni [34] h/,
  );

  await page.goto("/kontakt");
  await expect(barText(page, SITE_BAR)).toBeVisible();
  await expect(region(page).getByText(HOME_BAR)).toHaveCount(0);
});

test("nagłówek zaczyna się 40 px niżej, bez przesunięcia układu", async ({ page }) => {
  for (const path of ["/", "/kontakt"]) {
    await page.goto(path);
    await expect(region(page).locator(".bar[data-biezacy]")).toBeVisible();
    expect(await headerTop(page)).toBe(40);
    expect(await region(page).evaluate((el) => el.getBoundingClientRect().height)).toBe(40);
    expect(await layoutShift(page)).toBe(0);
  }
});

test("odliczanie ma zarezerwowane miejsce, więc pojawienie się czasu nie przesuwa paska", async ({ page }) => {
  await page.goto("/");
  const content = region(page).locator('.bar[data-biezacy] .bar-group:not([aria-hidden="true"]) .bar-content');
  await expect(content.locator(".bar-czas")).toHaveText(/\d/);
  const widths = await content.evaluate((element) => {
    const time = element.querySelector<HTMLElement>(".bar-czas")!;
    const filled = element.getBoundingClientRect().width;
    const text = time.textContent;
    const longest: number[] = [];
    for (const sample of ["", "1 dzień 23 h", "120 dni 23 h", "23 h 59 min", "5 min"]) {
      time.textContent = sample;
      longest.push(element.getBoundingClientRect().width);
    }
    time.textContent = text;
    return { filled, samples: longest };
  });
  for (const width of widths.samples) expect(width).toBe(widths.filled);
});

test("pasek zaplanowany na później jest w HTML, ale nie zajmuje miejsca", async ({ page }) => {
  expect(await (await page.request.get("/o-nas")).text()).toContain("Od jutra nowe godziny otwarcia");
  await page.goto("/o-nas");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await headerTop(page)).toBe(0);
  await expect(page.getByText("Od jutra nowe godziny otwarcia")).toBeHidden();
  expect(await layoutShift(page)).toBe(0);
});

test.describe("przed uruchomieniem JavaScriptu strony", () => {
  test.beforeEach(async ({ context }) => {
    await context.route("**/_next/static/**/*.js", (route) => route.abort());
  });

  test("skrypt startowy wpisuje odliczanie i pomija zamknięty pasek", async ({ page, context }) => {
    await page.goto("/");
    const current = region(page).locator(".bar[data-biezacy]");
    await expect(current.locator(".bar-text").first()).toContainText(HOME_BAR);
    const time = await current
      .locator(".bar-czas")
      .first()
      .evaluate((el) => getComputedStyle(el, "::after").content);
    expect(time).toMatch(/^"2 dni [34] h"$/);

    const api = await page.request.get(`${CMS_FIXTURE_URL}/api/paski`, {
      headers: { authorization: `uzytkownicy API-Key ${CMS_FIXTURE_KEY}` },
    });
    const { docs } = (await api.json()) as { docs: { id: number; updatedAt: string }[] };
    const key = `pasek:1:${docs.find((doc) => doc.id === 1)!.updatedAt}`;
    await context.addInitScript((k) => window.localStorage.setItem(k, "1"), key);

    await page.goto("/");
    await expect(page.locator("#paski").getByText(SITE_BAR).first()).toBeVisible();
    await expect(page.locator("#paski").getByText(HOME_BAR).first()).toBeHidden();
    expect(await headerTop(page)).toBe(40);
  });

  test("pasek zaplanowany na później nie rezerwuje miejsca", async ({ page }) => {
    await page.goto("/o-nas");
    await expect(page.locator("#paski")).toHaveCount(1);
    await expect(page.locator("#paski")).toBeHidden();
    expect(await headerTop(page)).toBe(0);
  });
});

test("przycisk pauzy zatrzymuje animację", async ({ page }) => {
  await page.goto("/");
  const pause = region(page).getByRole("button", { name: "Wstrzymaj animację" });
  await expect(pause).toHaveAttribute("aria-pressed", "false");
  await pause.click({ timeout: 2_000 });
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect(barText(page, HOME_BAR)).toBeVisible();
  await expect(region(page).locator(".bar[data-biezacy]")).toHaveClass(/\bbar-paused\b/);
});

test.describe("przy wyłączonych animacjach", () => {
  test.use({ reducedMotion: "reduce" });

  test("pasek nie ma klasy animacji, a strzałki działają z klawiatury bez utraty fokusu", async ({ page }) => {
    await page.goto("/");
    const bar = region(page).locator(".bar[data-biezacy]");
    await expect(bar).toHaveClass(/\bbar-kolor-czerwony\b/);
    await expect(bar).not.toHaveClass(/bar-anim-/);
    await expect(region(page).getByRole("button", { name: "Wstrzymaj animację" })).toBeHidden();

    const next = region(page).getByRole("button", { name: "Następne ogłoszenie" });
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(barText(page, SITE_BAR)).toBeVisible();
    await expect(bar).not.toHaveClass(/bar-anim-/);
    await expect(page.locator(":focus")).toHaveAttribute("aria-label", "Następne ogłoszenie");

    await page.keyboard.press("Enter");
    await expect(barText(page, HOME_BAR)).toBeVisible();
    await expect(page.locator(":focus")).toHaveAttribute("aria-label", "Następne ogłoszenie");
  });
});

test("zamknięty pasek zostaje zamknięty po przeładowaniu", async ({ page }) => {
  await page.goto("/");
  await expect(barText(page, HOME_BAR)).toBeVisible();
  await region(page).locator(".bar[data-biezacy]").getByRole("button", { name: "Zamknij ogłoszenie" }).click();
  await expect(barText(page, HOME_BAR)).toBeHidden();
  await expect(barText(page, SITE_BAR)).toBeVisible();

  await page.reload();
  await expect(barText(page, SITE_BAR)).toBeVisible();
  await expect(barText(page, HOME_BAR)).toBeHidden();
  expect(await headerTop(page)).toBe(40);
  expect(await layoutShift(page)).toBe(0);
});

test("po zamknięciu ostatniego paska z klawiatury fokus idzie do nagłówka, a strona nie skacze", async ({ page }) => {
  await page.goto("/kontakt");
  await region(page).getByRole("button", { name: "Zamknij ogłoszenie" }).focus();
  await page.keyboard.press("Enter");
  await expect(region(page)).toHaveCount(0);
  await expect.poll(() => headerTop(page)).toBe(0);
  await expect(page.locator(":focus")).toHaveAttribute("aria-label", "SHINE CAR 44, strona główna");

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(region(page)).toHaveCount(0);
  expect(await headerTop(page)).toBe(0);
  expect(await layoutShift(page)).toBe(0);
});

test("po zmianie treści paska w panelu zamknięty pasek wraca", async ({ page }) => {
  await page.goto("/");
  await expect(barText(page, HOME_BAR)).toBeVisible();
  await region(page).locator(".bar[data-biezacy]").getByRole("button", { name: "Zamknij ogłoszenie" }).click();
  await page.reload();
  await expect(barText(page, SITE_BAR)).toBeVisible();
  await expect(barText(page, HOME_BAR)).toBeHidden();

  const changed = await page.request.post(`${CMS_FIXTURE_URL}/__fixture/zmien`, { data: { id: 1 } });
  expect(changed.ok()).toBe(true);
  await revalidateBars(page);

  await reloadUntil(page, "/", async () => {
    await expect(barText(page, HOME_BAR)).toBeVisible({ timeout: 1_000 });
  });
});
