import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FALLBACK_COMPANY } from "@/content/company";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { servicePage } from "@/content/service-pages";
import {
  breadcrumbJsonLd,
  faqJsonLd,
  localBusinessJsonLd,
  offerJsonLd,
  serializeJsonLd,
  serviceJsonLd,
} from "@/lib/jsonld";
import { buildPageMetadata, pageMetadata } from "@/lib/seo";
import { FALLBACK_OFFERS, type Offer } from "@/lib/cms/offers";

vi.mock("next/cache", () => ({ cacheTag: () => {}, cacheLife: () => {} }));

const offer = (overrides: Partial<Offer>): Offer => ({ ...structuredClone(FALLBACK_OFFERS[0]!), ...overrides });

describe("sitemap and robots", () => {
  beforeEach(() => {
    vi.stubEnv("CMS_URL", "");
    vi.stubEnv("CMS_API_KEY", "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("lists every static route, service page and active offer with absolute urls", async () => {
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls).toHaveLength(17);
    expect(urls).toContain("https://shinecar44.pl/");
    expect(urls).toContain("https://shinecar44.pl/uslugi/korekta-lakieru");
    for (const url of urls) expect(url.startsWith("https://shinecar44.pl/")).toBe(true);
  });

  it("lists the offers catalog and the fallback voucher offer", async () => {
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls).toContain("https://shinecar44.pl/oferty");
    expect(urls).toContain("https://shinecar44.pl/oferty/voucher-podarunkowy");
  });

  it("allows crawling, blocks the api and points to the sitemap", () => {
    const r = robots();
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rule?.allow).toBe("/");
    expect(rule?.disallow).toBe("/api/");
    expect(r.sitemap).toBe("https://shinecar44.pl/sitemap.xml");
  });
});

describe("json-ld", () => {
  const korekta = servicePage("korekta-lakieru")!;

  it("prices service offers across car sizes", () => {
    const data = serviceJsonLd(korekta) as {
      hasOfferCatalog: { itemListElement: { itemOffered: { name: string }; priceSpecification?: { minPrice: number; maxPrice: number; priceCurrency: string } }[] };
    };
    const offer = data.hasOfferCatalog.itemListElement.find((o) => o.itemOffered.name === "Polerowanie 1-step");
    expect(offer?.priceSpecification).toMatchObject({ minPrice: 400, maxPrice: 960, priceCurrency: "PLN" });
  });

  it("leaves individually quoted services without a price", () => {
    const data = serviceJsonLd(servicePage("folie-ppf")!) as {
      hasOfferCatalog: { itemListElement: { priceSpecification?: unknown }[] };
    };
    expect(data.hasOfferCatalog.itemListElement.every((o) => o.priceSpecification === undefined)).toBe(true);
  });

  it("describes the business without self-serving ratings", () => {
    const data = localBusinessJsonLd(FALLBACK_COMPANY) as Record<string, unknown>;
    expect(data["@type"]).toBe("AutoWash");
    expect(data).not.toHaveProperty("aggregateRating");
    expect(data).not.toHaveProperty("review");
    expect((data.address as { streetAddress: string }).streetAddress).toBe("ul. Thomasa Woodrowa Wilsona 55");
  });

  it("builds breadcrumbs and faq", () => {
    const crumbs = breadcrumbJsonLd([
      { name: "Start", path: "/" },
      { name: "Usługi", path: "/uslugi" },
    ]) as { itemListElement: { position: number; item: string }[] };
    expect(crumbs.itemListElement[1]).toMatchObject({ position: 2, item: "https://shinecar44.pl/uslugi" });
    const faq = faqJsonLd(korekta.faq) as { mainEntity: unknown[] };
    expect(faq.mainEntity).toHaveLength(korekta.faq.length);
  });

  it("prices a before/after offer and ends it at endsAt", () => {
    const data = offerJsonLd(
      offer({
        slug: "korekta-taniej",
        price: { kind: "bylo-jest", before: 400, after: 320 },
        startsAt: "2026-12-21T07:00:00.000Z",
        endsAt: "2026-12-27T22:59:00.000Z",
      }),
    ) as Record<string, unknown>;
    expect(data).toMatchObject({
      "@type": "Offer",
      url: "https://shinecar44.pl/oferty/korekta-taniej",
      price: "320",
      priceCurrency: "PLN",
      validFrom: "2026-12-21T07:00:00.000Z",
      validThrough: "2026-12-27T22:59:00.000Z",
    });
  });

  it("leaves a permanent offer without validThrough", () => {
    const data = offerJsonLd(offer({ endsAt: null })) as Record<string, unknown>;
    expect(data).not.toHaveProperty("validThrough");
    expect(data).not.toHaveProperty("validFrom");
  });

  it("does not treat a discount amount as a price", () => {
    const data = offerJsonLd(offer({ price: { kind: "kwota", amount: 100 } })) as Record<string, unknown>;
    expect(data).not.toHaveProperty("price");
    expect(data).not.toHaveProperty("priceCurrency");
  });

  it("names the offer, points to the business and makes the image absolute", () => {
    const data = offerJsonLd(offer({})) as { name: string; image: string; seller: Record<string, unknown> };
    expect(data.name).toBe("Voucher podarunkowy");
    expect(data.image).toBe("https://shinecar44.pl/zdjecia/voucher-okladka.webp");
    expect(data.seller).toMatchObject({ "@type": "LocalBusiness", "@id": "https://shinecar44.pl/#firma", name: "SHINE CAR 44" });
  });

  it("serializes safely inside a script tag", () => {
    expect(serializeJsonLd({ a: "</script><script>alert(1)</script>" })).not.toContain("</script");
  });
});

describe("pageMetadata", () => {
  it("sets canonical and social tags", () => {
    const m = pageMetadata({ title: "Kontakt", description: "Opis", path: "/kontakt" });
    expect(m.alternates?.canonical).toBe("/kontakt");
    expect(m.openGraph).toMatchObject({ url: "/kontakt", locale: "pl_PL", siteName: "SHINE CAR 44" });
    expect(m.twitter).toMatchObject({ card: "summary_large_image" });
  });
});

describe("buildPageMetadata", () => {
  const defaults = { title: "Voucher podarunkowy na detailing", description: "Opis z kodu", image: "/zdjecia/voucher-okladka.webp" };
  const photo = { url: "https://panel/a.webp", alt: "", width: 10, height: 10, focalX: 50, focalY: 50, sizes: [] };
  const empty = { title: null, description: null, image: null };

  it("puste seo daje dzisiejsze wartości", () => {
    for (const seo of [undefined, empty]) {
      expect(buildPageMetadata({ seo, defaults, path: "/voucher" })).toEqual(pageMetadata({ ...defaults, path: "/voucher" }));
    }
  });

  it("pola z panelu zastępują każde osobno", () => {
    const meta = buildPageMetadata({ seo: { ...empty, title: "Tytuł z panelu" }, defaults, path: "/voucher" });
    expect(meta.title).toBe("Tytuł z panelu");
    expect(meta.description).toBe("Opis z kodu");
    expect(meta.openGraph?.images).toEqual([{ url: defaults.image }]);
  });

  it("obrazek z panelu trafia do udostępniania w największym rozmiarze", () => {
    const image = { ...photo, sizes: [{ width: 5, url: "https://panel/a-5.webp" }] };
    const meta = buildPageMetadata({ seo: { ...empty, description: "Nowy opis", image }, defaults, path: "/voucher" });
    expect(meta.description).toBe("Nowy opis");
    expect(meta.openGraph?.images).toEqual([{ url: "https://panel/a-5.webp" }]);
  });

  it("tytuł strony głównej zostaje bez dopisku", () => {
    const meta = buildPageMetadata({ seo: { ...empty, title: "Start" }, defaults: { ...defaults, absoluteTitle: true }, path: "/" });
    expect(meta.title).toEqual({ absolute: "Start" });
  });
});
