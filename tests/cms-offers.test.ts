import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FALLBACK_COMPANY } from "@/content/company";
import fixture from "./fixtures/cms-oferty.json";

const cache = vi.hoisted(() => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/cache", () => cache);
import { shopLink } from "@/data/site";
import { VOUCHER } from "@/content/voucher";
import { CMS_TIMEOUT_MS, cmsGet } from "@/lib/cms/client";
import { FALLBACK_OFFERS, OFFERS_QUERY, fetchOffers, getOffers, getOffersCached, parseOffers } from "@/lib/cms/offers";
import { daysLeft, isWithinWindow } from "@/lib/cms/schedule";

const CMS = "https://panel.shinecar44.pl";
const KEY = "klucz-testowy";

type Doc = (typeof fixture.docs)[number];
const promoDoc = (): Doc => structuredClone(fixture.docs[0]!);
const withDocs = (...docs: unknown[]) => ({ ...fixture, docs });

beforeEach(() => {
  vi.stubEnv("CMS_URL", CMS);
  vi.stubEnv("CMS_API_KEY", KEY);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("parseOffers", () => {
  it("pomija ofertę bez zdjęcia i mapuje pozostałą", () => {
    const offers = parseOffers(fixture);
    expect(offers).toHaveLength(1);
    const [offer] = offers;
    expect(offer).toMatchObject({
      id: "2",
      slug: "rabat-20-na-pranie-tapicerki-do-niedzieli",
      title: "Rabat -20% na pranie tapicerki – do niedzieli!",
      teaser: "Pranie foteli i kanapy taniej o 20% do końca tygodnia.",
      badge: "Tylko w grudniu",
      price: { kind: "procent", percent: 20 },
      service: "czyszczenie-wnetrza",
      terms: "Nie łączy się z innymi promocjami.",
      startsAt: "2026-12-21T07:00:00.000Z",
      endsAt: "2026-12-27T22:59:00.000Z",
      featured: true,
      seo: { title: "Pranie tapicerki -20%", description: null },
    });
    expect(offer!.cta).toEqual({
      kind: "formularz",
      href: `/kontakt?wiadomosc=${encodeURIComponent("Chcę skorzystać z oferty -20% na tapicerkę")}#formularz`,
      label: "Napisz do nas",
    });
  });

  it("zamienia względne adresy zdjęć na adresy panelu i porządkuje rozmiary", () => {
    const [offer] = parseOffers(fixture);
    expect(offer!.image).toEqual({
      url: `${CMS}/api/media/file/voucher-okladka-6.webp`,
      alt: "Okładka vouchera podarunkowego SHINE CAR 44",
      width: 1000,
      height: 933,
      focalX: 50,
      focalY: 50,
      sizes: [
        { width: 480, url: `${CMS}/api/media/file/voucher-okladka-6-480x448.webp` },
        { width: 800, url: `${CMS}/api/media/file/voucher-okladka-6-800x746.webp` },
        { width: 1000, url: `${CMS}/api/media/file/voucher-okladka-6-1000x933.webp` },
      ],
    });
    expect(offer!.gallery).toHaveLength(1);
    expect(offer!.seo.image?.url).toBe(`${CMS}/api/media/file/voucher-okladka-6.webp`);
  });

  it("zostawia bezwzględne adresy z Blob bez zmian", () => {
    const doc = promoDoc();
    doc.zdjecie!.url = "https://abc.public.blob.vercel-storage.com/voucher.webp";
    const [offer] = parseOffers(withDocs(doc));
    expect(offer!.image.url).toBe("https://abc.public.blob.vercel-storage.com/voucher.webp");
  });

  it("odrzuca zdjęcie z adresem innym niż http(s)", () => {
    const doc = promoDoc();
    doc.zdjecie!.url = "javascript:alert(1)";
    expect(parseOffers(withDocs(doc))).toEqual([]);
  });

  it("czyści opis HTML: zostawia tylko bezpieczne znaczniki i linki", () => {
    const [offer] = parseOffers(fixture);
    const html = offer!.bodyHtml;
    expect(html).not.toContain("<script");
    expect(html).not.toContain("alert(1)");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("target");
    expect(html).not.toContain("zly.example");
    expect(html).toContain("<strong>całej</strong>");
    expect(html).toContain('<a href="https://shinecar44.pl/uslugi">usługi</a>');
    expect(html).toContain('<a href="tel:+48537897951">zadzwoń</a>');
    expect(html).toContain('<a href="/kontakt">kontakt</a>');
    expect(html).toContain("<ul><li>fotele</li></ul>");
  });

  it("wylicza adresy przycisków dla telefonu, sklepu i linku", () => {
    const phone = { ...promoDoc(), przycisk: { rodzaj: "telefon", wiadomosc: null, url: null, etykieta: null } };
    const shop = { ...promoDoc(), przycisk: { rodzaj: "sklep", wiadomosc: null, url: null, etykieta: "Kup teraz" } };
    const link = { ...promoDoc(), przycisk: { rodzaj: "link", wiadomosc: null, url: "/voucher", etykieta: "Szczegóły" } };
    const [a, b, c] = parseOffers(withDocs(phone, shop, link));
    expect(a!.cta).toEqual({ kind: "telefon", href: FALLBACK_COMPANY.phoneHref, label: "Zadzwoń" });
    expect(b!.cta).toEqual({
      kind: "sklep",
      href: shopLink("oferta-rabat-20-na-pranie-tapicerki-do-niedzieli"),
      label: "Kup teraz",
    });
    expect(c!.cta).toEqual({ kind: "link", href: "/voucher", label: "Szczegóły" });
  });

  it("bez wybranego przycisku albo z niebezpiecznym linkiem daje cta null", () => {
    const none = { ...promoDoc(), przycisk: { rodzaj: null, wiadomosc: null, url: null, etykieta: null } };
    const bad = { ...promoDoc(), przycisk: { rodzaj: "link", wiadomosc: null, url: "javascript:alert(1)", etykieta: null } };
    const proto = { ...promoDoc(), przycisk: { rodzaj: "link", wiadomosc: null, url: "//zly.example", etykieta: null } };
    expect(parseOffers(withDocs(none, bad, proto)).map((o) => o.cta)).toEqual([null, null, null]);
  });

  it("mapuje rodzaje ceny, a niepełną cenę traktuje jak brak ceny", () => {
    const price = (cena: object) => ({ ...promoDoc(), cena: { procent: null, kwota: null, bylo: null, jest: null, ...cena } });
    const offers = parseOffers(
      withDocs(
        price({ rodzaj: "kwota", kwota: 100 }),
        price({ rodzaj: "bylo-jest", bylo: 400, jest: 320 }),
        price({ rodzaj: "brak" }),
        price({ rodzaj: "procent", procent: null }),
      ),
    );
    expect(offers.map((o) => o.price)).toEqual([
      { kind: "kwota", amount: 100 },
      { kind: "bylo-jest", before: 400, after: 320 },
      { kind: "brak" },
      { kind: "brak" },
    ]);
  });

  it("przyjmuje grupę seo bez klucza obrazek albo bez całej grupy", () => {
    const noImageKey = { ...promoDoc(), seo: { tytul: "Pranie tapicerki -20%", opis: null } };
    const noSeo: Record<string, unknown> = { ...promoDoc() };
    delete noSeo.seo;
    const offers = parseOffers(withDocs(noImageKey, noSeo));
    expect(offers.map((o) => o.seo)).toEqual([
      { title: "Pranie tapicerki -20%", description: null, image: null },
      { title: null, description: null, image: null },
    ]);
  });

  it("zwraca pustą listę dla odpowiedzi w złym kształcie", () => {
    expect(parseOffers(null)).toEqual([]);
    expect(parseOffers({ docs: "x" })).toEqual([]);
    expect(parseOffers({ docs: [{ id: 1 }] })).toEqual([]);
  });
});

describe("FALLBACK_OFFERS", () => {
  it("to voucher ze zdjęciem lokalnym", () => {
    expect(FALLBACK_OFFERS).toHaveLength(1);
    const [voucher] = FALLBACK_OFFERS;
    expect(voucher).toMatchObject({
      slug: "voucher-podarunkowy",
      title: VOUCHER.title,
      teaser: VOUCHER.lead,
      badge: VOUCHER.badge,
      price: { kind: "brak" },
      cta: { kind: "link", href: "/voucher", label: "Szczegóły vouchera" },
      startsAt: null,
      endsAt: null,
      featured: true,
    });
    expect(voucher!.image).toMatchObject({
      url: "/zdjecia/voucher-okladka.webp",
      alt: "Okładka vouchera podarunkowego SHINE CAR 44",
      width: VOUCHER.cover.width,
      height: VOUCHER.cover.height,
      focalX: 50,
      focalY: 50,
    });
  });
});

describe("cmsGet i getOffers", () => {
  it("wysyła klucz API i pyta o opublikowane oferty", async () => {
    const fetchMock = vi.fn(async () => Response.json(fixture));
    vi.stubGlobal("fetch", fetchMock);
    const offers = await getOffers();
    expect(offers.map((o) => o.slug)).toEqual(["rabat-20-na-pranie-tapicerki-do-niedzieli"]);
    expect(OFFERS_QUERY).toBe("/oferty?where[_status][equals]=published&sort=_order&depth=1&limit=100");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${CMS}/api${OFFERS_QUERY}`);
    expect(new Headers(init.headers).get("Authorization")).toBe(`uzytkownicy API-Key ${KEY}`);
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("oferty idą przez cache z tagiem oferty", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(fixture)));
    cache.cacheLife.mockClear();
    const result = await getOffersCached();
    expect(result.source).toBe("panel");
    expect(result.data).toHaveLength(1);
    expect(cache.cacheTag).toHaveBeenCalledWith("oferty");
    expect(cache.cacheLife).toHaveBeenCalledTimes(1);
    expect(cache.cacheLife).toHaveBeenCalledWith({ stale: 60, revalidate: 300, expire: 86400 });
  });

  it("awaria panelu bez migawki: wpis w cache to zapas z krótkim czasem życia, a nie błąd", async () => {
    const failures = [
      vi.fn(async () => { throw new TypeError("fetch failed"); }),
      vi.fn(async () => Response.json({ errors: [] }, { status: 500 })),
      vi.fn(async () => new Response("<html>", { status: 200 })),
      vi.fn(async () => Response.json({ message: "?" })),
    ];
    for (const failure of failures) {
      vi.stubGlobal("fetch", failure);
      cache.cacheLife.mockClear();
      await expect(fetchOffers()).rejects.toThrow();
      expect(await getOffersCached()).toEqual({ data: FALLBACK_OFFERS, source: "zapas" });
      expect(cache.cacheTag).toHaveBeenCalledWith("oferty");
      expect(cache.cacheLife).toHaveBeenLastCalledWith({ stale: 60, revalidate: 30, expire: 300 });
      expect(await getOffers()).toBe(FALLBACK_OFFERS);
    }
  });

  it("bez skonfigurowanego panelu zapas jest wynikiem, a nie błędem", async () => {
    vi.stubEnv("CMS_URL", "");
    await expect(fetchOffers()).resolves.toBe(FALLBACK_OFFERS);
    await expect(getOffersCached()).resolves.toEqual({ data: FALLBACK_OFFERS, source: "zapas" });
  });

  it("panel bez ofert to pusta lista, nie zapas", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ...fixture, docs: [] })));
    expect(await getOffers()).toEqual([]);
  });

  it("bez zmiennych env nie pyta panelu i zwraca zapas", async () => {
    vi.stubEnv("CMS_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await cmsGet("/oferty")).toBeNull();
    expect(await getOffers()).toBe(FALLBACK_OFFERS);
    vi.stubEnv("CMS_URL", CMS);
    vi.stubEnv("CMS_API_KEY", "");
    expect(await getOffers()).toBe(FALLBACK_OFFERS);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("panel budzi się 5 s (zimny start): odczyt w tle czeka i zapisuje treść z panelu, nie zapas", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise((resolve) => setTimeout(() => resolve(Response.json(fixture)), 5_000))));
    const result = await getOffersCached();
    expect(result.source).toBe("panel");
    expect(result.data.map((o) => o.slug)).toEqual(["rabat-20-na-pranie-tapicerki-do-niedzieli"]);
  }, 8000);

  it("panel zawieszony na 12 s: zapas po 8 s", async () => {
    expect(CMS_TIMEOUT_MS).toBe(8000);
    vi.stubGlobal("fetch", vi.fn(() => new Promise((resolve) => setTimeout(() => resolve(Response.json(fixture)), 12_000))));
    const started = performance.now();
    const offers = await getOffers();
    const elapsed = performance.now() - started;
    expect(offers).toBe(FALLBACK_OFFERS);
    expect(elapsed).toBeLessThan(8500);
    expect(elapsed).toBeGreaterThanOrEqual(7900);
  }, 11000);

  it("błąd sieci, status inny niż 200 albo zły JSON: zapas", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    expect(await getOffers()).toBe(FALLBACK_OFFERS);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ errors: [] }, { status: 500 })));
    expect(await getOffers()).toBe(FALLBACK_OFFERS);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 200 })));
    expect(await getOffers()).toBe(FALLBACK_OFFERS);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ message: "?" })));
    expect(await getOffers()).toBe(FALLBACK_OFFERS);
  });
});

describe("isWithinWindow i daysLeft", () => {
  it("koniec 23:59 w Polsce (22:59Z) jest jeszcze widoczny o 22:58Z, o 23:00Z już nie", () => {
    expect(isWithinWindow(null, "2026-12-27T22:59:00Z", new Date("2026-12-27T22:58:00Z"))).toBe(true);
    expect(isWithinWindow(null, "2026-12-27T22:59:00Z", new Date("2026-12-27T23:00:00Z"))).toBe(false);
  });

  it("uwzględnia początek i oferty stałe", () => {
    const now = new Date("2026-12-24T10:00:00Z");
    expect(isWithinWindow(null, null, now)).toBe(true);
    expect(isWithinWindow("2026-12-25T00:00:00Z", null, now)).toBe(false);
    expect(isWithinWindow("2026-12-24T10:00:00Z", "2026-12-27T22:59:00Z", now)).toBe(true);
    expect(isWithinWindow("nie-data", null, now)).toBe(false);
  });

  it("liczy pełne dni do końca", () => {
    expect(daysLeft("2026-12-27T22:59:00Z", new Date("2026-12-24T10:00:00Z"))).toBe(3);
    expect(daysLeft("2026-12-27T22:59:00Z", new Date("2026-12-27T20:00:00Z"))).toBe(0);
    expect(daysLeft("2026-12-27T22:59:00Z", new Date("2026-12-29T00:00:00Z"))).toBe(0);
    expect(daysLeft(null, new Date("2026-12-24T10:00:00Z"))).toBeNull();
  });
});
