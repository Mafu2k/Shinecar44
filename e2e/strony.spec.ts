import voucher from "../tests/fixtures/cms-voucher.json";
import oNas from "../tests/fixtures/cms-o-nas.json";
import sklep from "../tests/fixtures/cms-sklep.json";
import podstrony from "../tests/fixtures/cms-podstrony-uslug.json";
import { CMS_FIXTURE_URL } from "./env";
import { collectRenderErrors, revalidateTags } from "./helpers";
import { expect, test, type Page } from "./test";

const TAGS = ["o-nas", "voucher", "sklep"];

async function setPages(page: Page, data: string) {
  const res = await page.request.post(`${CMS_FIXTURE_URL}/__fixture/strony`, { data });
  expect(res.ok()).toBe(true);
  await revalidateTags(page, TAGS);
}

const region = (page: Page, id: string) => page.locator(`section[aria-labelledby="${id}"]`);

test.describe.configure({ mode: "serial" });

test("na danych z kodu strony i bloki strony głównej mają dzisiejsze nagłówki i zdjęcia", async ({ page }) => {
  const errors = collectRenderErrors(page);
  await page.goto("/o-nas");
  await expect(page.locator("h1")).toHaveText("Z pasji, nie z przypadku");
  await expect(page.getByRole("heading", { name: "Na czym się opieramy" })).toHaveCount(1);
  await expect(page.locator("main dt")).toHaveText(["Profesjonalny sprzęt", "Produkty premium", "Indywidualne podejście"]);
  await expect(page.getByRole("img", { name: "Czarny Land Rover Defender w studiu SHINE CAR 44" })).toBeVisible();

  await page.goto("/voucher");
  await expect(page.locator("h1")).toHaveText("Voucher podarunkowy");
  await expect(page.locator("main h2").first()).toHaveText("Prezent dla kogoś, kto kocha swoje auto");

  await page.goto("/sklep");
  await expect(page.locator("h1")).toHaveText("Sklep SHINE CAR 44");
  await expect(page.locator("main h2")).toHaveText(["Zestawy", "Chemia", "Akcesoria", "Zima"]);

  await page.goto("/");
  await expect(region(page, "voucher-tytul").locator("h2")).toHaveText("Podaruj detailing");
  await expect(region(page, "sklep-tytul").locator("h2")).toHaveText("Sklep");
  await expect(region(page, "sklep-tytul")).toContainText("Shine. Protect. Repeat.");
  expect(errors).toEqual([]);
});

test("treść z panelu widać na trzech stronach, w blokach strony głównej i w formularzu", async ({ page }) => {
  test.setTimeout(120_000);
  try {
    await setPages(page, JSON.stringify({ "o-nas": oNas, voucher, sklep }));
    await expect(async () => {
      expect(await (await page.request.get("/voucher")).text()).toContain("Voucher z panelu");
      expect(await (await page.request.get("/o-nas")).text()).toContain("Studio z Knurowa");
      expect(await (await page.request.get("/sklep")).text()).toContain("Sklep z panelu");
      const home = await (await page.request.get("/")).text();
      expect(home).toContain("Voucher w bloku z panelu");
      expect(home).toContain("Wstęp sklepu z panelu.");
    }).toPass({ timeout: 60_000 });

    const errors = collectRenderErrors(page);
    await page.goto("/voucher");
    await expect(page.locator("h1")).toHaveText("Voucher z panelu");
    await expect(page.locator("main h2").first()).toHaveText("Nagłówek sekcji z panelu");
    await expect(page.getByText("Na święta")).toBeVisible();
    await expect(page.getByRole("main").getByRole("listitem").filter({ hasText: "Punkt" })).toHaveText([
      "Punkt pierwszy",
      "Punkt drugi",
    ]);
    await expect(page.getByRole("img", { name: "Wnętrze z panelu" })).toHaveAttribute("src", /voucher-srodek/);

    await page.goto("/o-nas");
    await expect(page.locator("h1")).toHaveText("Studio z Knurowa");
    await expect(page.locator("main dt")).toHaveText(["Spokój"]);
    await expect(page.getByRole("img", { name: "Defender z panelu" })).toBeVisible();

    await page.goto("/sklep");
    await expect(page.locator("main h2")).toHaveText(["Woski", "Szampony"]);

    await page.goto("/");
    await expect(region(page, "voucher-tytul").locator("h2")).toHaveText("Voucher w bloku z panelu");
    await expect(region(page, "voucher-tytul")).toContainText("Opis vouchera z panelu.");
    await expect(region(page, "voucher-tytul").getByRole("img", { name: "Okładka z panelu" })).toBeVisible();
    await expect(region(page, "sklep-tytul")).toContainText("Wstęp sklepu z panelu. Hasło z panelu.");

    await page.goto("/kontakt?wiadomosc=voucher#formularz");
    await expect(page.getByRole("textbox", { name: /Wiadomość/ })).toHaveValue("Chcę voucher z panelu.");
    expect(errors).toEqual([]);
  } finally {
    await setPages(page, "");
  }
});

const SERVICE_HEADINGS = {
  "czyszczenie-wnetrza": "Czyszczenie wnętrza i pranie tapicerki w Knurowie",
  "mycie-detailingowe": "Mycie detailingowe i dekontaminacja lakieru w Knurowie",
  "korekta-lakieru": "Korekta lakieru i polerowanie auta w Knurowie",
  "powloki-ceramiczne": "Powłoki ceramiczne i woskowanie auta w Knurowie",
  "folie-ppf": "Folia PPF, zmiana koloru i dechroming w Knurowie",
  pakiety: "Pakiety detailingowe w Knurowie",
};

async function setServicePages(page: Page, data: string) {
  const res = await page.request.post(`${CMS_FIXTURE_URL}/__fixture/podstrony`, { data });
  expect(res.ok()).toBe(true);
  await revalidateTags(page, ["podstrony-uslug"]);
}

test("na danych z kodu 6 podstron usług ma dzisiejsze nagłówki", async ({ page }) => {
  const errors = collectRenderErrors(page);
  for (const [slug, heading] of Object.entries(SERVICE_HEADINGS)) {
    await page.goto(`/uslugi/${slug}`);
    await expect(page.locator("h1")).toHaveText(heading);
    await expect(page.getByRole("heading", { name: "Jak pracujemy" })).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Najczęstsze pytania" })).toHaveCount(1);
  }
  expect(errors).toEqual([]);
});

test("treść podstron usług z panelu, a puste sekcje znikają razem z FAQ w JSON-LD", async ({ page }) => {
  test.setTimeout(120_000);
  const jsonLd = async () => (await page.locator('script[type="application/ld+json"]').allTextContents()).join("\n");
  try {
    await setServicePages(page, JSON.stringify(podstrony));
    await expect(async () => {
      expect(await (await page.request.get("/uslugi/korekta-lakieru")).text()).toContain("Wstęp korekty z panelu.");
      expect(await (await page.request.get("/uslugi/czyszczenie-wnetrza")).text()).toContain("Wnętrze z panelu");
      expect(await (await page.request.get("/uslugi")).text()).toContain("Wstęp korekty z panelu.");
    }).toPass({ timeout: 60_000 });

    const errors = collectRenderErrors(page);
    await page.goto("/uslugi/korekta-lakieru");
    await expect(page.locator("h1")).toHaveText("Korekta lakieru z panelu");
    await expect(page.getByText("Wstęp korekty z panelu.")).toBeVisible();
    await expect(region(page, "przebieg").locator("h3")).toHaveText(["Etap z panelu"]);
    await expect(region(page, "faq").locator("summary")).toHaveText(["Pytanie z panelu?"]);
    expect(await jsonLd()).toContain("FAQPage");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /studio\.webp$/);

    await page.goto("/uslugi/czyszczenie-wnetrza");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText("Wnętrze z panelu");
    await expect(page).toHaveTitle(/Pranie tapicerki i czyszczenie wnętrza auta Knurów/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /^Pranie tapicerki/);
    for (const name of ["Jak pracujemy", "Najczęstsze pytania", "Kiedy warto"]) {
      await expect(page.getByRole("heading", { name })).toHaveCount(0);
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    const tracks = await region(page, "cennik")
      .locator(":scope > div")
      .evaluate((grid) => getComputedStyle(grid).gridTemplateColumns.split(" ").length);
    expect(tracks).toBe(1);
    expect(await jsonLd()).not.toContain("FAQPage");
    expect(await jsonLd()).toContain("Wnętrze z panelu");
    expect(errors).toEqual([]);
  } finally {
    await setServicePages(page, "");
  }
});

const stepDocs = (counts: Record<string, number>) =>
  JSON.stringify({
    docs: Object.entries(counts).map(([adres, count], i) => ({
      id: i + 1,
      adres,
      _status: "published",
      naglowek: `Etapów: ${count}`,
      etapy: Array.from({ length: count }, (_, n) => ({ id: `e${n}`, tytul: `Etap ${n + 1}`, tekst: "Opis." })),
    })),
  });

const brokenRows = (page: Page) =>
  region(page, "przebieg")
    .locator("ol")
    .evaluate((list) => {
      const box = list.getBoundingClientRect();
      const rows = new Map<number, DOMRect[]>();
      for (const item of list.children) {
        const rect = item.getBoundingClientRect();
        const top = Math.round(rect.top);
        rows.set(top, [...(rows.get(top) ?? []), rect]);
      }
      return [...rows.values()].filter(
        (row) => Math.abs(row[0]!.left - box.left) > 1 || Math.abs(row.at(-1)!.right - box.right) > 1,
      ).length;
    });

test("siatka etapów od 1 do 8 nie ma pustych pól na żadnej szerokości", async ({ page }) => {
  test.setTimeout(180_000);
  const batches: Record<string, number>[] = [
    {
      "czyszczenie-wnetrza": 1,
      "mycie-detailingowe": 2,
      "korekta-lakieru": 3,
      "powloki-ceramiczne": 4,
      "folie-ppf": 6,
      pakiety: 7,
    },
    { "czyszczenie-wnetrza": 5, "mycie-detailingowe": 8 },
  ];
  try {
    for (const counts of batches) {
      await setServicePages(page, stepDocs(counts));
      for (const [slug, count] of Object.entries(counts)) {
        await expect(async () => {
          await page.goto(`/uslugi/${slug}`);
          await expect(page.locator("h1")).toHaveText(`Etapów: ${count}`, { timeout: 1000 });
        }).toPass({ timeout: 60_000 });
        await expect(region(page, "przebieg").locator("li")).toHaveCount(count);
        for (const width of [375, 800, 1280]) {
          await page.setViewportSize({ width, height: 900 });
          expect(await brokenRows(page), `${count} etapów, ${width} px`).toBe(0);
        }
      }
    }
  } finally {
    await setServicePages(page, "");
  }
});
