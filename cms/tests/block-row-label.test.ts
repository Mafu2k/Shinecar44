import { describe, expect, it } from "vitest";
import type { Block, BlocksField } from "payload";
import { BLOCK_ROW_LABEL_COMPONENT, BLOCK_TYPE_LABELS, blockRowLabel } from "../src/components/block-row-label";
import { HomePage } from "../src/globals/HomePage";

const bloki = HomePage.fields.find((field) => "name" in field && field.name === "bloki") as BlocksField;
const blocks = bloki.blocks as Block[];

describe("wiersze sekcji w edytorze strony głównej", () => {
  it("wiersze startują zwinięte", () => {
    expect(bloki.admin?.initCollapsed).toBe(true);
  });

  it.each(blocks.map((block) => [block.slug, block] as const))(
    "blok %s: bez pola nazwy, z własną etykietą wiersza i nazwą typu jak w panelu",
    (slug, block) => {
      expect(block.admin?.disableBlockName).toBe(true);
      expect(block.admin?.components?.Label).toBe(BLOCK_ROW_LABEL_COMPONENT);
      expect(BLOCK_TYPE_LABELS[slug]).toBe(block.labels?.singular);
    },
  );

  it("etykieta: typ sekcji i tytuł", () => {
    expect(blockRowLabel({ blockType: "uslugi", tytul: "Co robimy w studiu", ukryty: false })).toBe("Usługi: Co robimy w studiu");
    expect(blockRowLabel({ blockType: "naglowek", tytul: "Każde auto\njak własne" })).toBe("Nagłówek główny: Każde auto jak własne");
    expect(blockRowLabel({ blockType: "baner", haslo: "Zima nie musi zjadać lakieru" })).toBe("Baner: Zima nie musi zjadać lakieru");
  });

  it("bez tytułu: pierwszy tekst sekcji albo sam typ", () => {
    expect(blockRowLabel({ blockType: "kafelki", tytul: "", kafelki: [{ tytul: "" }, { tytul: "Folia PPF" }] })).toBe(
      "Kafelki: Folia PPF",
    );
    expect(blockRowLabel({ blockType: "zdjecie-z-tekstem", tytul: " ", akapity: [{ tekst: "Najpierw oglądamy auto." }] })).toBe(
      "Zdjęcie z tekstem: Najpierw oglądamy auto.",
    );
    expect(blockRowLabel({ blockType: "opinie" })).toBe("Opinie klientów");
    expect(blockRowLabel({ blockType: "nieznany" })).toBe("Sekcja");
    expect(blockRowLabel(undefined)).toBe("Sekcja");
  });

  it("ukryta sekcja ma dopisek (ukryta), długi tytuł jest skracany", () => {
    expect(blockRowLabel({ blockType: "opinie", ukryty: true })).toBe("Opinie klientów (ukryta)");
    expect(blockRowLabel({ blockType: "uslugi", tytul: "Usługi", ukryty: true })).toBe("Usługi: Usługi (ukryta)");
    const label = blockRowLabel({ blockType: "o-nas", tytul: "x".repeat(70) });
    expect(label).toBe(`O nas: ${"x".repeat(47)}…`);
  });
});
