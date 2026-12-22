import { CMS_FIXTURE_URL } from "./env";
import { collectRenderErrors, htmlHeadings, revalidateTags, sectionHeadings, serverMain } from "./helpers";
import { expect, test, type Locator, type Page } from "./test";

test.describe.configure({ mode: "serial" });

const TODAY_H1 = "Każde auto jak własne. Auto detailing w Knurowie";
const TODAY_H2 = [
  "Od prania foteli po folię na lakier",
  "Oferty specjalne",
  "Pasja i profesjonalizm w każdym detalu",
  "Ostatnio w studiu",
  "Policz orientacyjną cenę dla swojego auta",
  "Co mówią klienci",
  "Podaruj detailing",
  "Sklep",
];

const STATIC_H2 = (headings: string[]) => headings.filter((heading) => heading !== "Oferty specjalne");

const revalidateHome = (page: Page) => revalidateTags(page, ["strona-glowna"]);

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

test("bez układu w panelu strona główna wygląda jak dziś: te same sekcje i jeden h1", async ({ page }) => {
  await page.goto("/");
  const h1 = page.locator("h1");
  await expect(h1).toHaveCount(1);
  await expect(h1).toHaveText(TODAY_H1, { useInnerText: true });
  await expect(h1).toBeVisible();
  await expect.poll(() => sectionHeadings(page)).toEqual(TODAY_H2);
  await expect(page.locator("#opinie")).toHaveCount(1);
  const ids = await page.locator("main [id]").evaluateAll((nodes) => nodes.map((n) => n.id));
  expect(new Set(ids).size).toBe(ids.length);
});

test("treść strony głównej jest w <main> już w HTML z serwera, także bez JavaScriptu", async ({ page, browser }) => {
  const html = await (await page.request.get("/")).text();
  const main = serverMain(html);
  expect(main).toContain("<h1");
  expect(main).toMatch(/^<main id="tresc">(<!--[^>]*-->)*<section/);
  expect(htmlHeadings(main)).toEqual(STATIC_H2(TODAY_H2));

  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const noJs = await context.newPage();
    await noJs.goto("/");
    await expect(noJs.locator("h1")).toBeVisible();
    expect(await sectionHeadings(noJs)).toEqual(STATIC_H2(TODAY_H2));
  } finally {
    await context.close();
  }
});

test.describe("telefon 375 px", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("nic nie wychodzi poza ekran, a pierwszy ekran nie skacze", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    expect(await layoutShift(page)).toBe(0);
    const hero = await page.locator("main section").first().boundingBox();
    expect(hero!.height).toBeGreaterThanOrEqual(812 - 80);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test("panel niedostępny przy budowaniu, potem dostępny: HTML z serwera i strona po hydratacji są takie same", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const published = await page.request.post(`${CMS_FIXTURE_URL}/__fixture/strona-glowna`, { data: "" });
  expect(published.ok()).toBe(true);
  try {
    const errors = collectRenderErrors(page);
    const response = await page.goto("/");
    const serverHeadings = htmlHeadings(serverMain(await response!.text()));
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    expect(serverHeadings.length).toBeGreaterThan(0);
    expect(STATIC_H2(await sectionHeadings(page))).toEqual(serverHeadings);
    await expect(page.locator("h1")).toHaveCount(1);
    expect(errors).toEqual([]);
  } finally {
    await page.request.post(`${CMS_FIXTURE_URL}/__fixture/strona-glowna`, { data: "null" });
  }
});

test("układ z panelu: kolejność z panelu, bez ukrytych bloków, ukryty h1 bez nagłówka głównego", async ({ page }) => {
  test.setTimeout(120_000);
  const published = await page.request.post(`${CMS_FIXTURE_URL}/__fixture/strona-glowna`, { data: "" });
  expect(published.ok()).toBe(true);
  try {
    await revalidateHome(page);
    await expect(async () => {
      const html = await (await page.request.get("/")).text();
      expect(html).toContain("Co robimy w studiu");
      expect(html).not.toContain("Od prania foteli po folię na lakier");
    }).toPass({ timeout: 60_000 });
    await page.goto("/");

    await expect.poll(() => sectionHeadings(page)).toEqual([
      "Co robimy w studiu",
      "Zadzwoń i umów termin",
      "Oferty specjalne",
      "Kim jesteśmy",
      "Nasze auta",
      "Sklep",
    ]);
    await expect(page.getByText("Co mówią klienci")).toHaveCount(0);
    await expect(page.getByText("Ukryty nagłówek")).toHaveCount(0);

    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
    await expect(h1).toHaveText("Auto detailing w Knurowie");
    await expect(h1).toHaveClass(/\bsr-only\b/);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await expect(page.locator("main h2").first()).toHaveText("Co robimy w studiu");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  } finally {
    await page.request.post(`${CMS_FIXTURE_URL}/__fixture/strona-glowna`, { data: "null" });
    await revalidateHome(page);
  }
});

const mosaicCells = (page: Page, heading: string) =>
  page
    .getByRole("region", { name: heading })
    .locator("ul")
    .evaluate((list) => {
      const box = list.getBoundingClientRect();
      const style = getComputedStyle(list);
      const gap = parseFloat(style.columnGap);
      const columns = style.gridTemplateColumns.split(" ").length;
      const rowHeight = parseFloat(style.gridAutoRows);
      const colWidth = (box.width - gap * (columns - 1)) / columns;
      const items = [...list.children].map((item) => {
        const r = item.getBoundingClientRect();
        return {
          col: Math.round((r.left - box.left) / (colWidth + gap)),
          row: Math.round((r.top - box.top) / (rowHeight + gap)),
          cols: Math.round((r.width + gap) / (colWidth + gap)),
          rows: Math.round((r.height + gap) / (rowHeight + gap)),
          size: item.getAttribute("data-rozmiar"),
        };
      });
      return { columns, flow: style.gridAutoFlow, items };
    });

test("nowe bloki: mozaika bez dziur, kafelki bez poziomego przewijania, kafelek z linkiem osiągalny klawiszem Tab", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);
  const published = await page.request.post(`${CMS_FIXTURE_URL}/__fixture/strona-glowna?uklad=nowe-bloki`, { data: "" });
  expect(published.ok()).toBe(true);
  try {
    await revalidateHome(page);
    await expect(async () => {
      const html = await (await page.request.get("/")).text();
      expect(html).toContain("Zima nie musi zjadać lakieru");
    }).toPass({ timeout: 60_000 });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect.poll(() => sectionHeadings(page)).toEqual([
      "Zima nie musi zjadać lakieru",
      "Czym się zajmujemy",
      "Jak wygląda wizyta",
      "Oferty specjalne",
      "Ostatnie auta",
    ]);
    await expect(page.locator("h1")).toHaveCount(1);
    const ids = await page.locator("main [id]").evaluateAll((nodes) => nodes.map((n) => n.id));
    expect(new Set(ids).size).toBe(ids.length);
    await expect(page.getByText("Zdjęcie w koszu")).toHaveCount(0);

    const mosaic = await mosaicCells(page, "Czym się zajmujemy");
    expect(mosaic.columns).toBe(4);
    expect(mosaic.flow).toContain("dense");
    expect(mosaic.items).toHaveLength(5);
    expect(mosaic.items.map((item) => item.size)).toEqual(["wide", "tall", "normal", "normal", "normal"]);
    expect(mosaic.items[0]).toMatchObject({ cols: 2, rows: 1 });
    expect(mosaic.items[1]).toMatchObject({ cols: 1, rows: 2 });
    const rows = Math.max(...mosaic.items.map((item) => item.row + item.rows));
    const filled = Array.from({ length: rows }, () => 0);
    for (const item of mosaic.items) for (let r = item.row; r < item.row + item.rows; r++) filled[r]! += item.cols;
    expect(filled).toEqual(Array(rows).fill(mosaic.columns));

    const columns = await page
      .getByRole("region", { name: "Ostatnie auta" })
      .locator("li")
      .evaluateAll((items) => items.map((item) => `${Math.round(item.clientWidth)}x${Math.round(item.clientHeight)}`));
    expect(columns).toHaveLength(5);
    expect(new Set(columns).size).toBe(1);
    const columnsRegion = page.getByRole("region", { name: "Ostatnie auta" });
    await expect(columnsRegion.getByRole("heading", { name: "Oferta, która minęła" })).toBeVisible();
    await expect(columnsRegion.getByRole("link", { name: "Oferta, która minęła" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Oferta, która trwa" })).toHaveAttribute("href", "/oferty/nowa-oferta");

    const tile = page.getByRole("link", { name: "Mycie detailingowe", exact: true });
    await expect(tile).toHaveAttribute("href", "/uslugi");
    let reached = false;
    for (let i = 0; i < 60 && !reached; i++) {
      await page.keyboard.press("Tab");
      reached = await tile.evaluate((element) => element === document.activeElement);
    }
    expect(reached).toBe(true);
    await expect(page.getByRole("link", { name: "Korekta lakieru", exact: true })).toHaveAttribute("href", "tel:+48537897951");
    const mosaicRegion = page.getByRole("region", { name: "Czym się zajmujemy" });
    await expect(mosaicRegion.getByRole("heading", { name: "Folia PPF" })).toBeVisible();
    await expect(mosaicRegion.getByRole("link", { name: "Folia PPF" })).toHaveCount(0);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Czym się zajmujemy" })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const phone = await page
      .getByRole("region", { name: "Czym się zajmujemy" })
      .locator("li")
      .evaluateAll((items) => items.map((item) => ({ w: item.clientWidth, h: item.clientHeight, list: item.parentElement!.clientWidth })));
    for (const item of phone) {
      expect(item.w).toBe(item.list);
      expect(Math.abs(item.h - (item.w * 5) / 4)).toBeLessThanOrEqual(1);
    }
    expect(await layoutShift(page)).toBe(0);

    const offerTitle = (p: Page) => p.getByRole("heading", { name: "Oferta, która trwa" });
    const liveWidth = Math.round((await offerTitle(page).boundingBox())!.width);
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
    try {
      const noJs = await context.newPage();
      await noJs.goto("/");
      await expect(noJs.getByRole("link", { name: "Oferta, która trwa" })).toHaveCount(0);
      const arrow = offerTitle(noJs).locator("svg");
      await expect(arrow).toHaveCount(1);
      await expect(arrow).toBeHidden();
      expect(Math.round((await offerTitle(noJs).boundingBox())!.width)).toBe(liveWidth);
    } finally {
      await context.close();
    }
  } finally {
    await page.request.post(`${CMS_FIXTURE_URL}/__fixture/strona-glowna`, { data: "null" });
    await revalidateHome(page);
  }
});

test("przyciski do ofert mają miejsce w HTML z serwera: nagłówek główny nie skacze (375 i 1280 px)", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);
  const published = await page.request.post(`${CMS_FIXTURE_URL}/__fixture/strona-glowna?uklad=przyciski-ofert`, { data: "" });
  expect(published.ok()).toBe(true);
  try {
    await revalidateHome(page);
    await expect(async () => {
      const html = await (await page.request.get("/")).text();
      expect(html).toContain("Baner z promocją");
    }).toPass({ timeout: 60_000 });

    for (const viewport of [
      { width: 375, height: 812 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByRole("link", { name: "Zobacz promocję" })).toHaveAttribute("href", "/oferty/nowa-oferta");
      await expect(page.getByRole("link", { name: "Promocja z banera" })).toHaveAttribute("href", "/oferty/nowa-oferta");
      await expect(page.getByRole("link", { name: "Kontakt", exact: true }).first()).toBeVisible();
      await expect(page.getByText("Stara promocja")).toBeHidden();
      await expect(page.getByRole("link", { name: "Stara promocja" })).toHaveCount(0);
      expect(await layoutShift(page)).toBe(0);
    }

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const box = async (locator: Locator) => {
      const b = (await locator.boundingBox())!;
      return [b.x, b.y, b.width, b.height].map(Math.round);
    };
    const live = { button: await box(page.getByRole("link", { name: "Zobacz promocję" })), h1: await box(page.locator("h1")) };
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
    try {
      const noJs = await context.newPage();
      await noJs.goto("/");
      const placeholder = noJs.locator("main section").first().getByText("Zobacz promocję");
      await expect(placeholder).toBeHidden();
      await expect(noJs.getByRole("link", { name: "Zobacz promocję" })).toHaveCount(0);
      expect(await box(placeholder)).toEqual(live.button);
      expect(await box(noJs.locator("h1"))).toEqual(live.h1);
    } finally {
      await context.close();
    }
  } finally {
    await page.request.post(`${CMS_FIXTURE_URL}/__fixture/strona-glowna`, { data: "null" });
    await revalidateHome(page);
  }
});
