import { describe, expect, it } from "vitest";
import {
  CATEGORIES,
  EXCLUSIVE_GROUPS,
  REQUIRES,
  SERVICE_IDS,
  SERVICES,
  isServiceId,
} from "@/data/services";
import {
  formatRange,
  formatTotal,
  priceFor,
  priceSpanAcrossSizes,
  quoteTotal,
} from "@/lib/pricing";

describe("priceFor", () => {
  it.each([
    ["pol-1step", "maly", 400, 520],
    ["pol-1step", "sredni", 480, 680],
    ["pol-1step", "duzy", 600, 960],
    ["pol-2step", "maly", 850, 850],
    ["pol-2step", "sredni", 1020, 1110],
    ["pol-2step", "duzy", 1280, 1560],
    ["powloka-3", "maly", 490, 500],
    ["powloka-3", "sredni", 600, 640],
    ["powloka-3", "duzy", 750, 900],
    ["powloka-15", "maly", 200, 390],
    ["powloka-15", "sredni", 350, 510],
    ["powloka-15", "duzy", 500, 720],
    ["dekontaminacja", "sredni", 420, 680],
    ["pelna-korekta", "sredni", 1080, 1700],
    ["komplet", "maly", 150, 250],
    ["komplet", "sredni", 250, 350],
    ["komplet", "duzy", 350, 450],
  ] as const)("%s / %s = %i–%i", (id, size, min, max) => {
    expect(priceFor(id, size)).toEqual({ min, max });
  });

  it("returns null for individually quoted services", () => {
    expect(priceFor("ppf", "sredni")).toBeNull();
    expect(priceFor("folia-winyl", "duzy")).toBeNull();
  });
});

describe("formatting", () => {
  it("formats a range with an en dash and a flat price without one", () => {
    expect(formatRange({ min: 400, max: 520 })).toBe("400–520 zł");
    expect(formatRange({ min: 850, max: 850 })).toBe("850 zł");
  });

  it("formats totals like the current calculator", () => {
    expect(formatTotal(quoteTotal([], "sredni"))).toBe("0 zł");
    expect(
      formatTotal(quoteTotal(["powloka-3", "dekontaminacja", "pelna-korekta"], "sredni")),
    ).toBe("od 2100 do 3020 zł");
    expect(formatTotal(quoteTotal(["pol-2step"], "maly"))).toBe("850 zł");
    expect(formatTotal(quoteTotal(["ppf"], "sredni"))).toBe("Wycena indywidualna");
    expect(formatTotal(quoteTotal(["pol-1step", "ppf"], "sredni"))).toBe(
      "od 480 do 680 zł + wycena indyw.",
    );
  });

  it("spans the price across all car sizes", () => {
    expect(priceSpanAcrossSizes("pol-1step")).toEqual({ min: 400, max: 960 });
    expect(priceSpanAcrossSizes("ppf")).toBeNull();
  });
});

describe("catalog integrity", () => {
  it("places every service in exactly one category", () => {
    for (const id of SERVICE_IDS) {
      const hits = CATEGORIES.filter((c) => c.serviceIds.includes(id));
      expect(hits, id).toHaveLength(1);
      expect(SERVICES[id].category).toBe(hits[0]?.id);
    }
  });

  it("references only known services in rules", () => {
    const referenced = [
      ...Object.keys(REQUIRES),
      ...Object.values(REQUIRES).flat(),
      ...EXCLUSIVE_GROUPS.flat(),
    ];
    for (const id of referenced) expect(isServiceId(id), id).toBe(true);
    expect(isServiceId("hack")).toBe(false);
  });
});
