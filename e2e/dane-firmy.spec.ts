import { CMS_FIXTURE_URL } from "./env";
import { collectRenderErrors, revalidateTags } from "./helpers";
import { expect, test, type Page } from "./test";

const OLD = "tel:+48537897951";
const NEW = "tel:+48600100200";

const COMPANY = {
  globalType: "dane-firmy",
  telefon: "600-100-200",
  email: "nowy@przyklad.pl",
  adres: { ulica: "ul. Testowa 7", ulicaKrotko: "ul. Testowa 7", kodPocztowy: "44-100", miasto: "Gliwice" },
  godziny: [{ id: "g1", odDnia: "pn", doDnia: "pt", otwarcie: "08:00", zamkniecie: "18:00" }],
  social: { facebook: "https://www.facebook.com/nowy-profil" },
};

const STALE_LINK = { rodzaj: "telefon", sciezka: null, oferta: null, url: "+48 537 897 951" };

const PANEL_LAYOUT = {
  globalType: "strona-glowna",
  _status: "published",
  bloki: [
    {
      id: "t1",
      blockType: "zdjecie-z-tekstem",
      ukryty: false,
      tlo: "sciana",
      zdjecie: null,
      strona: "lewo",
      tytul: "Przycisk z panelu",
      akapity: [{ id: "a1", tekst: "Zadzwoń i umów termin." }],
      przycisk: STALE_LINK,
    },
  ],
};

const PANEL_BAR = {
  id: 1,
  tekst: "Pasek z numerem",
  link: STALE_LINK,
  gdzie: "wszedzie",
  updatedAt: "2026-12-01T10:00:00.000Z",
  _status: "published",
};

async function setFixture(page: Page, name: string, data: string) {
  const res = await page.request.post(`${CMS_FIXTURE_URL}/__fixture/${name}`, { data });
  expect(res.ok()).toBe(true);
}

async function setCompany(page: Page, data: string) {
  await setFixture(page, "dane-firmy", data);
  await revalidateTags(page, ["dane-firmy"]);
}

const telHrefs = (page: Page) =>
  page.locator('a[href^="tel:"]').evaluateAll((links) => [...new Set(links.map((a) => a.getAttribute("href")))]);

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ page }) => {
  await setFixture(page, "strona-glowna", "null");
  await revalidateTags(page, ["strona-glowna"]);
});

test("na danych z kodu każdy przycisk „Zadzwoń” dzwoni pod numer studia, a godzin nie ma", async ({ page }) => {
  for (const path of ["/", "/kontakt", "/oferty", "/voucher", "/uslugi/folie-ppf", "/kalkulator", "/o-nas"]) {
    await page.goto(path);
    await expect.poll(() => telHrefs(page), { message: path }).toEqual([OLD]);
  }
  await page.goto("/kontakt");
  await expect(page.getByText("Godziny otwarcia")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Godziny otwarcia" })).toHaveCount(0);
});

test("zmienione dane firmy trafiają do nagłówka, paska mobilnego, stopki i na /kontakt", async ({ page }) => {
  test.setTimeout(120_000);
  try {
    await setCompany(page, JSON.stringify(COMPANY));
    await expect(async () => {
      const html = await (await page.request.get("/kontakt")).text();
      expect(html).toContain(NEW);
      expect(html).not.toContain(OLD);
    }).toPass({ timeout: 60_000 });

    const errors = collectRenderErrors(page);
    await page.goto("/kontakt");
    await expect(page.locator('header a[data-place="naglowek"]')).toHaveAttribute("href", NEW);
    await expect(page.locator('header a[data-place="naglowek"]')).toHaveText("+48 600 100 200");
    await expect(page.locator('main a[data-place="kontakt"]')).toHaveAttribute("href", NEW);
    await expect(page.locator('main a[data-place="kontakt-naglowek"]')).toHaveAttribute("href", NEW);
    await expect(page.locator(`footer a[href="${NEW}"]`)).toHaveText("+48 600 100 200");
    await expect(page.locator('footer a[href="mailto:nowy@przyklad.pl"]')).toBeVisible();
    await expect(page.getByRole("main").getByText("pn–pt 08:00–18:00")).toBeVisible();
    await expect(page.getByRole("list", { name: "Godziny otwarcia" })).toHaveText("pn–pt 08:00–18:00");
    await expect(page.getByRole("main").getByRole("link", { name: "Instagram" })).toHaveCount(0);
    await expect(page.locator("iframe")).toHaveAttribute("src", /q=Testowa\+7,\+44-100\+Gliwice/);
    const jsonLd = (await page.locator('script[type="application/ld+json"]').allTextContents()).join("");
    expect(jsonLd).toContain('"openingHoursSpecification"');
    expect(jsonLd).toContain('"telephone":"+48600100200"');

    await expect(async () => {
      const html = await (await page.request.get("/")).text();
      expect(html).toContain('data-place="hero"');
      expect(html).toContain(`href="${NEW}"`);
      expect(html).not.toContain(`href="${OLD}"`);
    }).toPass({ timeout: 30_000 });
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/");
    await expect(page.locator('a[data-place="pasek-mobilny"]')).toBeVisible();
    await expect(page.locator('a[data-place="pasek-mobilny"]')).toHaveAttribute("href", NEW);
    await expect(page.locator('a[data-place="hero"]')).toHaveAttribute("href", NEW);
    await expect.poll(() => telHrefs(page)).toEqual([NEW]);

    await setFixture(page, "strona-glowna", JSON.stringify(PANEL_LAYOUT));
    await setFixture(page, "paski", JSON.stringify([PANEL_BAR]));
    await revalidateTags(page, ["strona-glowna", "paski"]);
    await expect(async () => {
      const html = await (await page.request.get("/")).text();
      expect(html).toContain("Przycisk z panelu");
      expect(html).toContain("Pasek z numerem");
    }).toPass({ timeout: 30_000 });
    await page.goto("/");
    const button = page.locator('a[data-place="zdjecie-z-tekstem"]');
    await expect(button).toHaveText("Zadzwoń");
    await expect(button).toHaveAttribute("href", NEW);
    await expect(page.locator('a[data-place="pasek"]').first()).toHaveAttribute("href", NEW);
    await expect.poll(() => telHrefs(page)).toEqual([NEW]);
    expect(errors).toEqual([]);
  } finally {
    await setFixture(page, "strona-glowna", "null");
    await setFixture(page, "paski", "[]");
    await revalidateTags(page, ["strona-glowna", "paski"]);
    await setCompany(page, "");
  }
});
