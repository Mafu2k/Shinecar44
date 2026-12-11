import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { servicePage } from "@/content/service-pages";
import {
  breadcrumbJsonLd,
  faqJsonLd,
  localBusinessJsonLd,
  serializeJsonLd,
  serviceJsonLd,
} from "@/lib/jsonld";
import { pageMetadata } from "@/lib/seo";

describe("sitemap and robots", () => {
  it("lists every static route and service page with absolute urls", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toHaveLength(15);
    expect(urls).toContain("https://shinecar44.pl/");
    expect(urls).toContain("https://shinecar44.pl/uslugi/korekta-lakieru");
    for (const url of urls) expect(url.startsWith("https://shinecar44.pl/")).toBe(true);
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
    const data = localBusinessJsonLd() as Record<string, unknown>;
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
