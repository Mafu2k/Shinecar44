import { describe, expect, it } from "vitest";
import { BACKGROUND_CLASS, resolveCmsLink, toCmsLink } from "@/lib/cms/link";

describe("toCmsLink", () => {
  it("podstrona", () => {
    expect(toCmsLink({ rodzaj: "podstrona", sciezka: "/voucher" })).toEqual({
      kind: "podstrona",
      href: "/voucher",
      label: null,
    });
  });

  it("telefon zamienia numer na tel:", () => {
    expect(toCmsLink({ rodzaj: "telefon", url: "+48 537 897 951", etykieta: " Zadzwoń " })).toEqual({
      kind: "telefon",
      href: "tel:+48537897951",
      label: "Zadzwoń",
    });
    expect(toCmsLink({ rodzaj: "telefon", url: "abc" })).toBeNull();
  });

  it("adres: https i ścieżka, reszta odpada", () => {
    expect(toCmsLink({ rodzaj: "adres", url: "https://example.com/a" })?.href).toBe("https://example.com/a");
    expect(toCmsLink({ rodzaj: "adres", url: "/kontakt" })?.kind).toBe("adres");
    expect(toCmsLink({ rodzaj: "adres", url: "javascript:alert(1)" })).toBeNull();
    expect(toCmsLink({ rodzaj: "adres", url: "//evil.example" })).toBeNull();
    expect(toCmsLink({ rodzaj: "podstrona", sciezka: "//evil.example" })).toBeNull();
  });

  it("oferta niesie okno oferty; bez `adres` daje null", () => {
    const link = toCmsLink({
      rodzaj: "oferta",
      etykieta: "Sprawdź",
      oferta: { adres: "zima-2026", od: "2026-12-01T00:00:00.000Z", do: "2026-12-31T00:00:00.000Z" },
    });
    expect(link).toEqual({
      kind: "oferta",
      href: "/oferty/zima-2026",
      label: "Sprawdź",
      startsAt: "2026-12-01T00:00:00.000Z",
      endsAt: "2026-12-31T00:00:00.000Z",
    });
    expect(toCmsLink({ rodzaj: "oferta", oferta: { od: null, do: null } })).toBeNull();
    expect(toCmsLink({ rodzaj: "oferta", oferta: 12 })).toBeNull();
  });

  it("brak, null i śmieci dają null", () => {
    expect(toCmsLink({ rodzaj: "brak" })).toBeNull();
    expect(toCmsLink(null)).toBeNull();
    expect(toCmsLink("x")).toBeNull();
  });

  it("etykieta dłuższa niż 30 znaków jest pomijana", () => {
    expect(toCmsLink({ rodzaj: "podstrona", sciezka: "/voucher", etykieta: "x".repeat(31) })?.label).toBeNull();
  });
});

describe("resolveCmsLink", () => {
  it("rozróżnia link, brak i niebezpieczny adres", () => {
    expect(resolveCmsLink({ rodzaj: "brak" })).toEqual({ status: "none" });
    expect(resolveCmsLink({ rodzaj: "adres", url: "javascript:alert(1)" })).toEqual({ status: "unsafe" });
    expect(resolveCmsLink({ rodzaj: "oferta" })).toEqual({ status: "unsafe" });
    expect(resolveCmsLink({ rodzaj: "telefon", url: "abc" })).toEqual({ status: "none" });
    expect(resolveCmsLink({ rodzaj: "podstrona", sciezka: "/voucher" })).toMatchObject({ status: "link" });
  });
});

describe("BACKGROUND_CLASS", () => {
  it("mapuje warianty na klasy", () => {
    expect(BACKGROUND_CLASS).toEqual({ ciemne: "bg-ink", sciana: "surface-wall", czarne: "bg-void" });
  });
});
