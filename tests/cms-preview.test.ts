import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cache = vi.hoisted(() => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/cache", () => cache);
const draft = vi.hoisted(() => ({ enabled: false, enable: vi.fn(), disable: vi.fn() }));
vi.mock("next/headers", () => ({
  draftMode: async () => ({ isEnabled: draft.enabled, enable: draft.enable, disable: draft.disable }),
}));

import { GET as enterPreview } from "@/app/api/podglad/route";
import { GET as exitPreview } from "@/app/api/podglad/koniec/route";
import { getBars } from "@/lib/cms/bars";
import { getCompanyData } from "@/lib/cms/company";
import { getHomeLayout } from "@/lib/cms/home";
import { getOffers, isOfferViewable } from "@/lib/cms/offers";
import { getAboutPage, getShopPage, getVoucherPage } from "@/lib/cms/pages";
import { PREVIEW_TTL_SEC, checkPreviewLink, verifyPreviewPath } from "@/lib/cms/preview";
import { PREVIEW_EXPIRED_HINT, PREVIEW_EXPIRED_TITLE } from "@/lib/cms/preview-response";
import { getProjects } from "@/lib/cms/projects";
import { getServicePages } from "@/lib/cms/service-pages";

const SECRET = "sekret-podgladu-testowy-0123456789";
const NOW = Date.UTC(2026, 11, 22, 12, 0, 0);
const MINUTE = 60_000;

function signed(path: string, options: { secret?: string; expires?: number } = {}): URLSearchParams {
  const expires = options.expires ?? Math.floor(NOW / 1000) + PREVIEW_TTL_SEC;
  const signature = createHmac("sha256", options.secret ?? SECRET)
    .update(`podglad.${expires}.${path}`)
    .digest("hex");
  return new URLSearchParams({ sciezka: path, wazne: String(expires), podpis: signature });
}

describe("verifyPreviewPath", () => {
  it("przyjmuje trasy serwisu", () => {
    for (const path of ["/", "/voucher", "/uslugi/korekta-lakieru", "/oferty/zima-2026", "/realizacje", "/o-nas", "/sklep"]) {
      expect(verifyPreviewPath(signed(path), SECRET, NOW), path).toBe(path);
    }
  });

  it("odrzuca zły podpis, cudzy sekret i brak parametrów", () => {
    const params = signed("/voucher");
    params.set("podpis", "0".repeat(64));
    expect(verifyPreviewPath(params, SECRET, NOW)).toBeNull();
    expect(verifyPreviewPath(signed("/voucher", { secret: "cudzy" }), SECRET, NOW)).toBeNull();
    expect(verifyPreviewPath(new URLSearchParams(), SECRET, NOW)).toBeNull();
    expect(verifyPreviewPath(new URLSearchParams({ sciezka: "/voucher" }), SECRET, NOW)).toBeNull();
    expect(verifyPreviewPath(signed("/voucher"), "", NOW)).toBeNull();
    const short = signed("/voucher");
    short.set("podpis", short.get("podpis")!.slice(0, 10));
    expect(verifyPreviewPath(short, SECRET, NOW)).toBeNull();
  });

  it("odrzuca link starszy niż 10 minut i z datą zbyt odległą", () => {
    const params = signed("/voucher");
    expect(verifyPreviewPath(params, SECRET, NOW + 10 * MINUTE)).toBe("/voucher");
    expect(verifyPreviewPath(params, SECRET, NOW + 10 * MINUTE + 1000)).toBeNull();
    const old = signed("/voucher", { expires: Math.floor((NOW - 11 * MINUTE) / 1000) + PREVIEW_TTL_SEC });
    expect(verifyPreviewPath(old, SECRET, NOW)).toBeNull();
    const far = signed("/voucher", { expires: Math.floor(NOW / 1000) + 24 * 3600 });
    expect(verifyPreviewPath(far, SECRET, NOW)).toBeNull();
  });

  it("odrzuca ścieżki spoza serwisu, nawet poprawnie podpisane", () => {
    for (const path of [
      "//evil.com",
      "/\\evil.com",
      "https://evil.com",
      "javascript:alert(1)",
      "evil.com",
      "/nieistniejaca",
      "/%2f%2fevil.com",
      "/%5cevil.com",
      "/voucher%2f",
      "/voucher/",
      "/voucher?x=1",
      "/voucher#a",
      "/voucher\n",
      "/vo\u0000ucher",
      "/uslugi/nieznana",
      "/uslugi/korekta-lakieru/x",
      "/oferty/",
      "/oferty/Zima",
      "/oferty/../uzytkownicy",
      "/oferty//evil.com",
      "",
    ]) {
      expect(verifyPreviewPath(signed(path), SECRET, NOW), JSON.stringify(path)).toBeNull();
    }
  });
});

describe("checkPreviewLink", () => {
  const expired = () => signed("/voucher", { expires: Math.floor(NOW / 1000) - 60 });

  it("rozróżnia link wygasły od ważnego tylko przy poprawnym podpisie i dozwolonej ścieżce", () => {
    expect(checkPreviewLink(signed("/voucher"), SECRET, NOW)).toEqual({ path: "/voucher", expired: false });
    expect(checkPreviewLink(expired(), SECRET, NOW)).toEqual({ path: "/voucher", expired: true });
    const forged = expired();
    forged.set("podpis", "a".repeat(64));
    expect(checkPreviewLink(forged, SECRET, NOW)).toBeNull();
    expect(checkPreviewLink(signed("/voucher", { secret: "cudzy", expires: Math.floor(NOW / 1000) - 60 }), SECRET, NOW)).toBeNull();
    expect(checkPreviewLink(signed("//evil.com", { expires: Math.floor(NOW / 1000) - 60 }), SECRET, NOW)).toBeNull();
    expect(verifyPreviewPath(expired(), SECRET, NOW)).toBeNull();
  });
});

describe("zaplanowana oferta", () => {
  it("publicznie widać ją dopiero od daty startu, w podglądzie od razu", () => {
    const now = new Date("2026-12-22T12:00:00Z");
    const nextWeek = { startsAt: "2026-12-29T00:00:00Z", endsAt: null };
    const ended = { startsAt: null, endsAt: "2026-12-01T00:00:00Z" };
    expect(isOfferViewable(nextWeek, now, false)).toBe(false);
    expect(isOfferViewable(nextWeek, now, true)).toBe(true);
    expect(isOfferViewable(ended, now, false)).toBe(false);
    expect(isOfferViewable(ended, now, true)).toBe(true);
    expect(isOfferViewable({ startsAt: null, endsAt: null }, now, false)).toBe(true);
  });
});

describe("/api/podglad", () => {
  beforeEach(() => {
    vi.stubEnv("PREVIEW_SECRET", SECRET);
    vi.stubEnv("CMS_URL", "https://panel.example");
    vi.stubEnv("CMS_PREVIEW_API_KEY", "klucz-podgladu");
    draft.enable.mockClear();
    draft.disable.mockClear();
    vi.useFakeTimers({ now: NOW });
  });
  afterEach(() => {
    draft.enabled = false;
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  const enter = (query: string) => enterPreview(new Request(`https://strona.example/api/podglad${query}`) as never);

  it("bez podpisu, z błędnym podpisem albo ścieżką spoza serwisu daje 401", async () => {
    for (const query of [
      "",
      "?sciezka=%2Fvoucher",
      `?${(() => {
        const params = signed("/voucher");
        params.set("podpis", "f".repeat(64));
        return params;
      })()}`,
      `?${signed("//evil.com")}`,
      `?${signed("/voucher", { secret: "cudzy" })}`,
    ]) {
      const res = await enter(query);
      expect(res.status, query).toBe(401);
      expect(res.headers.get("set-cookie"), query).toBeNull();
    }
    expect(draft.enable).not.toHaveBeenCalled();
  });

  it("bez konfiguracji podglądu mówi, że podgląd nie jest skonfigurowany, nawet z poprawnym podpisem", async () => {
    for (const name of ["PREVIEW_SECRET", "CMS_PREVIEW_API_KEY", "CMS_URL"]) {
      vi.stubEnv(name, "");
      const res = await enter(`?${signed("/voucher")}`);
      expect(res.status, name).toBe(503);
      expect(res.headers.get("cache-control"), name).toBe("no-store");
      expect(res.headers.get("set-cookie"), name).toBeNull();
      expect(await res.text(), name).toBe("Podgląd nie jest jeszcze skonfigurowany.");
      vi.stubEnv(name, name === "CMS_URL" ? "https://panel.example" : name === "PREVIEW_SECRET" ? SECRET : "klucz-podgladu");
    }
    expect(draft.enable).not.toHaveBeenCalled();
  });

  it("poprawny link włącza tryb szkicu i przekierowuje na ścieżkę", async () => {
    const error = await enter(`?${signed("/uslugi/korekta-lakieru")}`).catch((e: unknown) => e);
    expect(draft.enable).toHaveBeenCalledTimes(1);
    expect(String((error as { digest?: string }).digest)).toContain("/uslugi/korekta-lakieru;307");
  });

  it("wygasły, ale poprawnie podpisany link pokazuje stronę z instrukcją, bez ciasteczka", async () => {
    const res = await enter(`?${signed("/voucher", { expires: Math.floor(NOW / 1000) - 60 })}`);
    expect(res.status).toBe(401);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("set-cookie")).toBeNull();
    const html = await res.text();
    expect(html).toContain(`<strong>${PREVIEW_EXPIRED_TITLE}</strong> ${PREVIEW_EXPIRED_HINT}`);
    expect(`${PREVIEW_EXPIRED_TITLE} ${PREVIEW_EXPIRED_HINT}`).toBe(
      "Podgląd wygasł. Odśwież stronę panelu (klawisz F5 albo przeciągnij w dół na telefonie), aby znów go zobaczyć.",
    );
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(draft.enable).not.toHaveBeenCalled();
  });

  it("wygasły link z błędnym podpisem zostaje zwykłym 401", async () => {
    const params = signed("/voucher", { expires: Math.floor(NOW / 1000) - 60 });
    params.set("podpis", "e".repeat(64));
    const res = await enter(`?${params}`);
    expect(res.status).toBe(401);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(await res.text()).not.toContain(PREVIEW_EXPIRED_TITLE);
  });

  it("wygasły link przy włączonym już podglądzie przekierowuje dalej", async () => {
    draft.enabled = true;
    const error = await enter(`?${signed("/voucher", { expires: Math.floor(NOW / 1000) - 60 })}`).catch((e: unknown) => e);
    expect(String((error as { digest?: string }).digest)).toContain("/voucher;307");
    const forged = signed("/voucher", { expires: Math.floor(NOW / 1000) - 60 });
    forged.set("podpis", "e".repeat(64));
    expect((await enter(`?${forged}`)).status).toBe(401);
  });

  it("koniec podglądu wyłącza tryb szkicu i wraca na stronę główną", async () => {
    const error = await exitPreview().catch((e: unknown) => e);
    expect(draft.disable).toHaveBeenCalledTimes(1);
    expect(String((error as { digest?: string }).digest)).toContain(";/;307");
  });
});

describe("odczyty w trybie szkicu", () => {
  const fetchMock = vi.fn<typeof fetch>();
  const urls = () => fetchMock.mock.calls.map(([url]) => String(url));
  const auth = () =>
    fetchMock.mock.calls.map(([, init]) => (init?.headers as Record<string, string> | undefined)?.Authorization);

  beforeEach(() => {
    vi.stubEnv("CMS_URL", "https://panel.example");
    vi.stubEnv("CMS_API_KEY", "klucz-strony");
    vi.stubEnv("CMS_PREVIEW_API_KEY", "klucz-podgladu");
    vi.stubEnv("PREVIEW_SECRET", SECRET);
    vi.stubEnv("CMS_SNAPSHOT_URL", "https://blob.example/migawka/tresci.json");
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/globals/voucher")) {
        const title = url.includes("draft=true") ? "Szkic vouchera" : "Voucher opublikowany";
        return Response.json({ globalType: "voucher", tytul: title });
      }
      return Response.json({ docs: [] });
    });
    vi.stubGlobal("fetch", fetchMock);
    cache.cacheTag.mockClear();
  });
  afterEach(() => {
    draft.enabled = false;
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const READS: [string, () => Promise<unknown>][] = [
    ["/api/oferty?sort=_order&depth=1&limit=100&draft=true", getOffers],
    ["/api/paski?sort=_order&depth=1&limit=100&draft=true", getBars],
    ["/api/realizacje?sort=_order&depth=1&limit=100&draft=true", getProjects],
    ["/api/globals/strona-glowna?depth=1&draft=true", getHomeLayout],
    ["/api/globals/dane-firmy?depth=0&draft=true", getCompanyData],
    ["/api/globals/o-nas?depth=1&draft=true", getAboutPage],
    ["/api/globals/voucher?depth=1&draft=true", getVoucherPage],
    ["/api/globals/sklep?depth=1&draft=true", getShopPage],
    ["/api/podstrony-uslug?depth=1&limit=100&draft=true", getServicePages],
  ];

  it("każdy odczyt pyta o szkic kluczem podglądu, bez migawki", async () => {
    draft.enabled = true;
    for (const [path, read] of READS) {
      fetchMock.mockClear();
      await read();
      expect(urls(), path).toEqual([`https://panel.example${path}`]);
      expect(auth(), path).toEqual(["uzytkownicy API-Key klucz-podgladu"]);
    }
    expect((await getVoucherPage()).title).toBe("Szkic vouchera");
  });

  it("szkic, którego panel nie odda, daje treść z kodu, nie z migawki", async () => {
    draft.enabled = true;
    fetchMock.mockResolvedValue(new Response("", { status: 503 }));
    const voucher = await getVoucherPage();
    expect(urls()).toEqual(["https://panel.example/api/globals/voucher?depth=1&draft=true"]);
    expect(voucher.title).not.toBe("Szkic vouchera");
  });

  it("poza trybem szkicu odczyt idzie jak dotąd: klucz strony, tylko opublikowane", async () => {
    const voucher = await getVoucherPage();
    expect(voucher.title).toBe("Voucher opublikowany");
    expect(urls()).toEqual(["https://panel.example/api/globals/voucher?depth=1"]);
    expect(auth()).toEqual(["uzytkownicy API-Key klucz-strony"]);
    expect(cache.cacheTag).toHaveBeenCalledWith("voucher");
  });

  it("bez klucza podglądu tryb szkicu czyta opublikowane", async () => {
    draft.enabled = true;
    vi.stubEnv("CMS_PREVIEW_API_KEY", "");
    expect((await getVoucherPage()).title).toBe("Voucher opublikowany");
    expect(auth()).toEqual(["uzytkownicy API-Key klucz-strony"]);
  });
});
