import { CMS_FIXTURE_URL } from "./env";
import { collectRenderErrors, htmlHeadings, revalidateTags, sectionHeadings, serverMain } from "./helpers";
import { expect, test, type Page } from "./test";

const TAGS = ["oferty", "paski", "realizacje", "strona-glowna"];
const SNAPSHOT_H2 = ["Usługi z migawki", "Oferty specjalne", "Auta z migawki", "Zadzwoń, umówimy termin"];

async function fixture(page: Page, path: string, data: string) {
  const res = await page.request.post(`${CMS_FIXTURE_URL}${path}`, { data });
  expect(res.ok()).toBe(true);
}

test("panel nie działa przy odświeżeniu strony: treść z migawki, bez błędów hydratacji", async ({ page }) => {
  test.setTimeout(120_000);
  await fixture(page, "/__fixture/migawka", "");
  await fixture(page, "/__fixture/awaria", JSON.stringify({ on: true }));
  try {
    await revalidateTags(page, TAGS);
    await expect(async () => {
      const html = await (await page.request.get("/")).text();
      expect(html).toContain("Usługi z migawki");
      expect(html).not.toContain("Od prania foteli po folię na lakier");
    }).toPass({ timeout: 60_000 });

    const errors = collectRenderErrors(page);
    const response = await page.goto("/");
    const serverHeadings = htmlHeadings(serverMain(await response!.text()));
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    expect(serverHeadings).toEqual(SNAPSHOT_H2.filter((heading) => heading !== "Oferty specjalne"));
    await expect.poll(() => sectionHeadings(page)).toEqual(SNAPSHOT_H2);
    await expect(page.locator("h1")).toHaveCount(1);

    const offers = page.getByRole("region", { name: "Oferty specjalne" });
    await expect(offers.getByRole("heading", { name: "Migawka testowa" })).toBeVisible();
    await expect(offers.getByRole("heading", { name: "Voucher podarunkowy" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Auta z migawki" }).getByText("Porsche 911 Carrera")).toBeVisible();
    expect(errors).toEqual([]);

    await page.goto("/oferty");
    const catalog = page.getByRole("main");
    await expect(catalog.getByRole("heading", { name: "Migawka testowa" })).toBeVisible();
    await expect(catalog.getByRole("heading", { name: "Voucher podarunkowy" })).toHaveCount(0);
  } finally {
    await fixture(page, "/__fixture/awaria", JSON.stringify({ on: false }));
    await fixture(page, "/__fixture/migawka", "null");
    await revalidateTags(page, TAGS);
  }
});
