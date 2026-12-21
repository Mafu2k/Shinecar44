import { describe, expect, it } from "vitest";
import { endsSoonLabel, formatDateWarsaw, offerPriceLabel } from "@/lib/cms/format";

describe("formatDateWarsaw", () => {
  it("pokazuje dzień w strefie Europe/Warsaw, nie w UTC", () => {
    expect(formatDateWarsaw("2026-12-27T22:59:00Z")).toBe("27 grudnia");
    expect(formatDateWarsaw("2026-12-27T23:30:00Z")).toBe("28 grudnia");
    expect(formatDateWarsaw("2026-06-30T21:59:00Z")).toBe("30 czerwca");
  });
});

describe("offerPriceLabel", () => {
  it("formatuje rodzaje ceny", () => {
    expect(offerPriceLabel({ kind: "procent", percent: 20 })).toEqual({ main: "-20%" });
    expect(offerPriceLabel({ kind: "kwota", amount: 100 })).toEqual({ main: "-100 zł" });
    expect(offerPriceLabel({ kind: "bylo-jest", before: 400, after: 320 })).toEqual({ main: "320 zł", before: "400 zł" });
    expect(offerPriceLabel({ kind: "brak" })).toBeNull();
  });

  it("grosze z przecinkiem", () => {
    expect(offerPriceLabel({ kind: "bylo-jest", before: 99.5, after: 79.99 })).toEqual({
      main: "79,99 zł",
      before: "99,50 zł",
    });
  });
});

describe("endsSoonLabel", () => {
  it("odmienia dni po polsku", () => {
    expect(endsSoonLabel(0)).toBe("kończy się w ciągu doby");
    expect(endsSoonLabel(1)).toBe("kończy się za 1 dzień");
    expect(endsSoonLabel(2)).toBe("kończy się za 2 dni");
    expect(endsSoonLabel(6)).toBe("kończy się za 6 dni");
  });

  it("nie pokazuje odliczania od tygodnia wzwyż ani dla oferty stałej", () => {
    expect(endsSoonLabel(7)).toBeNull();
    expect(endsSoonLabel(null)).toBeNull();
  });
});
