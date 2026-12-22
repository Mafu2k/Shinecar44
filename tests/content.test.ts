import { describe, expect, it } from "vitest";
import { FALLBACK_COMPANY } from "@/content/company";
import { SERVICE_IDS } from "@/data/services";
import { NAV, STATIC_ROUTES, shopLink } from "@/data/site";
import { SERVICE_PAGES, servicePage, servicesOnPage } from "@/content/service-pages";
import { GALLERY } from "@/content/gallery";
import { REVIEWS } from "@/content/reviews";

describe("service pages", () => {
  it("covers every service on exactly one page", () => {
    for (const id of SERVICE_IDS) {
      const pages = SERVICE_PAGES.filter((p) => servicesOnPage(p.slug).some((s) => s.id === id));
      expect(pages, id).toHaveLength(1);
    }
  });

  it("links only to other existing pages", () => {
    const slugs = SERVICE_PAGES.map((p) => p.slug);
    for (const page of SERVICE_PAGES) {
      expect(page.related.length).toBeGreaterThan(0);
      for (const rel of page.related) {
        expect(slugs).toContain(rel);
        expect(rel).not.toBe(page.slug);
      }
    }
  });

  it.each(SERVICE_PAGES.map((p) => [p.slug, p] as const))("%s has search-ready copy", (_, page) => {
    expect(page.metaTitle.length).toBeLessThanOrEqual(65);
    expect(page.metaDescription.length).toBeGreaterThanOrEqual(120);
    expect(page.metaDescription.length).toBeLessThanOrEqual(160);
    expect(page.h1).toMatch(/Knur(ów|owie)/);
    expect(page.faq.length).toBeGreaterThanOrEqual(3);
    expect(page.steps.length).toBeGreaterThanOrEqual(3);
  });

  it("finds pages by slug", () => {
    expect(servicePage("korekta-lakieru")?.beforeAfterSlot).toBe(true);
    expect(servicePage("nie-ma")).toBeUndefined();
  });
});

describe("site data", () => {
  it("tags shop links with utm parameters", () => {
    expect(shopLink("uslugi")).toBe(
      "https://sklep.shinecar44.pl/?utm_source=shinecar44.pl&utm_medium=referral&utm_campaign=uslugi",
    );
  });

  it("keeps the business details identical to the live site", () => {
    expect(FALLBACK_COMPANY.phoneHref).toBe("tel:+48537897951");
    expect(FALLBACK_COMPANY.address.street).toBe("ul. Thomasa Woodrowa Wilsona 55");
    expect(FALLBACK_COMPANY.address.postalCode).toBe("44-190");
  });

  it("navigates only to known routes", () => {
    for (const item of NAV) {
      if (item.href.startsWith("/")) expect(STATIC_ROUTES, item.href).toContain(item.href.split("#")[0]);
    }
  });

  it("carries over the gallery and reviews", () => {
    expect(GALLERY).toHaveLength(4);
    expect(REVIEWS).toHaveLength(6);
  });
});
