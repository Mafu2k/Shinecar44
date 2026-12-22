import { signPreviewPath } from "../cms/src/lib/preview";
import { CMS_FIXTURE_URL, PREVIEW_SECRET } from "./env";
import { expect, test } from "./test";

const DRAFT_TITLE = "Szkic vouchera na święta";
const PUBLISHED_TITLE = "Voucher podarunkowy";

const previewLink = (path: string, secret = PREVIEW_SECRET, now = Date.now()) =>
  `/api/podglad?${signPreviewPath(path, secret, now)}`;
const expiredLink = (path: string) => previewLink(path, PREVIEW_SECRET, Date.now() - 11 * 60_000);
const DRAFT_OFFER = "Szkic oferty na stronę główną";
const SCHEDULED_OFFER = "Zimowa oferta od przyszłego tygodnia";

test("podgląd szkicu widzi tylko przeglądarka z ciasteczkiem, a osadzić go może tylko panel", async ({
  page,
  browser,
  baseURL,
}) => {
  const visitorContext = await browser.newContext({ baseURL });
  const visitor = await visitorContext.newPage();
  try {
    const before = await visitor.goto("/voucher");
    expect(before!.headers()["content-security-policy"]).toBe("frame-ancestors 'self'");
    await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(PUBLISHED_TITLE);

    const preview = await page.goto(previewLink("/voucher"));
    expect(new URL(page.url()).pathname).toBe("/voucher");
    expect(preview!.headers()["content-security-policy"]).toBe(`frame-ancestors ${CMS_FIXTURE_URL}`);
    expect(preview!.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(DRAFT_TITLE);
    await expect(page.getByRole("status").filter({ hasText: "Podgląd szkicu." })).toBeVisible();

    const cookies = await page.context().cookies();
    expect(cookies.find((cookie) => cookie.name === "__prerender_bypass")?.httpOnly).toBe(true);

    const after = await visitor.goto("/voucher");
    expect(after!.headers()["content-security-policy"]).toBe("frame-ancestors 'self'");
    expect(after!.headers()["content-security-policy"]).not.toContain(CMS_FIXTURE_URL);
    expect(await after!.text()).not.toContain(DRAFT_TITLE);
    await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(PUBLISHED_TITLE);
    await expect(visitor.getByText("Podgląd szkicu.")).toHaveCount(0);

    await page.getByRole("link", { name: "Zakończ podgląd" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/voucher");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(PUBLISHED_TITLE);
    await expect(page.getByText("Podgląd szkicu.")).toHaveCount(0);
  } finally {
    await visitorContext.close();
  }
});

test("link podglądu z cudzym podpisem albo ścieżką spoza serwisu daje 401 bez ciasteczka", async ({ page }) => {
  for (const link of [
    "/api/podglad",
    previewLink("/voucher", "cudzy-sekret"),
    previewLink("//evil.com"),
    previewLink("https://evil.com"),
  ]) {
    const res = await page.request.get(link, { maxRedirects: 0 });
    expect(res.status(), link).toBe(401);
    expect(res.headers()["set-cookie"], link).toBeUndefined();
  }
  expect(await page.context().cookies()).toEqual([]);
});

test("podgląd pokazuje zaplanowaną ofertę i szkic na stronie głównej, a odwiedzający dalej ich nie widzi", async ({
  page,
  browser,
  baseURL,
}) => {
  const visitorContext = await browser.newContext({ baseURL });
  const visitor = await visitorContext.newPage();
  try {
    await visitor.goto("/");
    await expect(visitor.getByText(DRAFT_OFFER)).toHaveCount(0);
    await visitor.goto("/oferty/zimowa-oferta");
    await expect(visitor.getByText(SCHEDULED_OFFER)).toHaveCount(0);

    await page.goto(previewLink("/oferty/zimowa-oferta"));
    await expect(page).toHaveURL(/\/oferty\/zimowa-oferta$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(SCHEDULED_OFFER);
    await expect(page.getByRole("status").filter({ hasText: "Podgląd szkicu." })).toBeVisible();

    const home = await page.goto("/");
    expect(home!.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByText(DRAFT_OFFER).first()).toBeVisible();

    const after = await visitor.goto("/");
    expect(after!.headers()["content-security-policy"]).toBe("frame-ancestors 'self'");
    expect(await after!.text()).not.toContain(DRAFT_OFFER);
    await expect(visitor.getByText(DRAFT_OFFER)).toHaveCount(0);
    await expect(visitor.getByText("Podgląd szkicu.")).toHaveCount(0);
    const scheduled = await visitor.goto("/oferty/zimowa-oferta");
    expect(await scheduled!.text()).not.toContain(SCHEDULED_OFFER);
    await expect(visitor.getByText(SCHEDULED_OFFER)).toHaveCount(0);
  } finally {
    await visitorContext.close();
  }
});

test("wygasły link mówi, jak odświeżyć podgląd, a przy włączonym podglądzie prowadzi dalej", async ({ page }) => {
  const expired = await page.goto(expiredLink("/voucher"));
  expect(expired!.status()).toBe(401);
  expect(expired!.headers()["cache-control"]).toBe("no-store");
  const policies = (await expired!.headersArray()).filter(
    (header) => header.name.toLowerCase() === "content-security-policy",
  );
  expect(policies).toHaveLength(1);
  expect(policies[0]!.value).toContain(`frame-ancestors ${CMS_FIXTURE_URL}`);
  await expect(page.getByRole("alert")).toHaveText(
    "Podgląd wygasł. Odśwież stronę panelu (klawisz F5 albo przeciągnij w dół na telefonie), aby znów go zobaczyć.",
  );
  expect((await page.context().cookies()).find((cookie) => cookie.name === "__prerender_bypass")).toBeUndefined();

  await page.goto(previewLink("/o-nas"));
  await page.goto(expiredLink("/voucher"));
  await expect(page).toHaveURL(/\/voucher$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(DRAFT_TITLE);
});

test.describe("nagłówek oferty na telefonie 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("długie słowo w tytule łamie się i mieści w kolumnie", async ({ page }) => {
    await page.goto(previewLink("/oferty/zimowe-zabezpieczenie"));
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toHaveText("Zimowe zabezpieczenie lakieru");
    await page.evaluate(() => document.fonts.ready);
    expect(await heading.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  });

  test("dzieli wyrazy tylko tam, gdzie przeglądarka zna minimalną długość wyrazu", async ({ page }) => {
    await page.goto(previewLink("/oferty/zimowe-zabezpieczenie"));
    const style = await page.getByRole("heading", { level: 1 }).evaluate((el) => ({
      wrap: getComputedStyle(el).overflowWrap,
      hyphens: getComputedStyle(el).hyphens,
      limit: CSS.supports("hyphenate-limit-chars", "12"),
    }));
    expect(style.wrap).toBe("anywhere");
    expect(style.hyphens).toBe(style.limit ? "auto" : "manual");
  });
});
