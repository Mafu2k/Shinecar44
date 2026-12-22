import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { serpCrumbs, serpTitle, truncateForSerp } from "../src/components/serp";

const importMap = readFileSync(path.join(__dirname, "..", "src/app/(payload)/[panel]/importMap.js"), "utf8");

describe("podgląd wyniku Google", () => {
  it("obcina długi ciąg bez spacji i dodaje wielokropek", () => {
    const cut = truncateForSerp("a".repeat(70), 65);
    expect(cut.length).toBeLessThanOrEqual(66);
    expect(cut.endsWith("…")).toBe(true);
  });

  it("obcina zdanie na granicy słowa", () => {
    expect(truncateForSerp("Korekta lakieru i powłoki ceramiczne w Knurowie", 20)).toBe("Korekta lakieru i…");
    expect(truncateForSerp("Korekta lakieru i powłoki", 15)).toBe("Korekta lakieru…");
  });

  it("nie zostawia kreski przed wielokropkiem", () => {
    expect(truncateForSerp("Sklep z chemią | SHINE CAR 44", 19)).toBe("Sklep z chemią…");
  });

  it("krótki tekst zostaje bez zmian", () => {
    expect(truncateForSerp("Sklep", 65)).toBe("Sklep");
  });

  it("pokazuje adres tak jak Google", () => {
    expect(serpCrumbs("/")).toBe("shinecar44.pl");
    expect(serpCrumbs("/uslugi/korekta-lakieru")).toBe("shinecar44.pl › uslugi › korekta-lakieru");
  });

  it("dokleja nazwę studia poza stroną główną", () => {
    expect(serpTitle("Sklep", "/sklep")).toBe("Sklep | SHINE CAR 44 Knurów");
    expect(serpTitle("Start", "/")).toBe("Start");
  });

  it("jest w mapie komponentów panelu", () => {
    expect(importMap).toContain('"/components/SeoPreview#SeoPreview":');
  });
});

describe("zakładka Wygląd w Google", () => {
  it.each([
    ["globals", "strona-glowna", "/"],
    ["globals", "o-nas", "/o-nas"],
    ["globals", "voucher", "/voucher"],
    ["globals", "sklep", "/sklep"],
    ["collections", "podstrony-uslug", "/uslugi/{adres}"],
    ["collections", "oferty", "/oferty/{adres}"],
  ] as const)("%s %s: zwinięta, z grupą seo i podglądem adresu %s", async (kind, slug, pagePath) => {
    const config = await (await import("../src/payload.config")).default;
    const entity = (config[kind] as { slug: string; fields: unknown[] }[]).find((item) => item.slug === slug)!;
    const section = (entity.fields as Record<string, any>[]).find((field) => field.type === "collapsible")!;
    expect(section.label).toBe("Wygląd w Google");
    expect(section.admin.initCollapsed).toBe(true);
    const [group, preview] = section.fields;
    expect(group.name).toBe("seo");
    expect(group.fields.map((field: { name: string; maxLength?: number }) => [field.name, field.maxLength])).toEqual([
      ["tytul", 65],
      ["opis", 160],
      ["obrazek", undefined],
    ]);
    expect(preview.admin.components.Field.clientProps.pagePath).toBe(pagePath);
  });

  it("dane firmy nie mają tej zakładki", async () => {
    const config = await (await import("../src/payload.config")).default;
    const company = config.globals.find((item) => (item.slug as string) === "dane-firmy")!;
    expect(company.fields.some((field) => field.type === "collapsible" && field.label === "Wygląd w Google")).toBe(false);
  });
});
