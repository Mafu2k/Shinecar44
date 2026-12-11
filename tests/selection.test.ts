import { describe, expect, it } from "vitest";
import {
  applyChange,
  calculatorHref,
  isLocked,
  parseCalcParams,
  requiredBy,
  toCalcSearch,
  withRequirements,
} from "@/lib/selection";
import { buildQuoteText } from "@/lib/quote";

describe("applyChange", () => {
  it("pulls in the requirements of a coating", () => {
    expect(applyChange([], "powloka-3", true)).toEqual(["dekontaminacja", "pelna-korekta", "powloka-3"]);
  });

  it("keeps a locked requirement when a rival in its group is picked", () => {
    const state = applyChange(applyChange([], "powloka-3", true), "pol-1step", true);
    expect(state).toContain("pelna-korekta");
    expect(state).not.toContain("pol-1step");
  });

  it("lets the last change win an exclusive group", () => {
    expect(applyChange(["dekontaminacja", "pol-1step"], "pol-2step", true)).toEqual([
      "dekontaminacja",
      "pol-2step",
    ]);
  });

  it("leaves requirements checked but unlocked once the trigger is removed", () => {
    const state = applyChange(applyChange([], "powloka-3", true), "powloka-3", false);
    expect(state).toEqual(["dekontaminacja", "pelna-korekta"]);
    expect(isLocked(state, "pelna-korekta")).toBe(false);
  });

  it("refuses to uncheck a locked service", () => {
    const state = applyChange([], "pranie-pelne", true);
    expect(isLocked(state, "premium")).toBe(true);
    expect(applyChange(state, "premium", false)).toContain("premium");
  });

  it("reports who requires a service", () => {
    const state = applyChange([], "powloka-5", true);
    expect(requiredBy(state).get("dekontaminacja")).toEqual(["pelna-korekta", "powloka-5"]);
    expect(requiredBy(state).get("pelna-korekta")).toEqual(["powloka-5"]);
  });
});

describe("url state", () => {
  it("ignores garbage params and fills in requirements", () => {
    expect(parseCalcParams(new URLSearchParams("rozmiar=xl&u=foo,pol-1step,pol-1step"))).toEqual({
      size: "sredni",
      checked: ["dekontaminacja", "pol-1step"],
    });
  });

  it("keeps only one service per exclusive group from the url", () => {
    expect(parseCalcParams(new URLSearchParams("u=pol-1step,pol-2step")).checked).toEqual([
      "dekontaminacja",
      "pol-2step",
    ]);
  });

  it("round-trips state through the query string", () => {
    const search = toCalcSearch({ size: "duzy", checked: ["wosk", "dekontaminacja"] });
    expect(search).toBe("?rozmiar=duzy&u=dekontaminacja,wosk");
    expect(parseCalcParams(new URLSearchParams(search))).toEqual({
      size: "duzy",
      checked: ["dekontaminacja", "wosk"],
    });
  });

  it("builds calculator links with requirements", () => {
    expect(withRequirements(["powloka-3"])).toEqual(["dekontaminacja", "pelna-korekta", "powloka-3"]);
    expect(calculatorHref(["pol-1step"])).toBe("/kalkulator?rozmiar=sredni&u=dekontaminacja,pol-1step");
    expect(calculatorHref(["komplet"], "maly")).toBe("/kalkulator?rozmiar=maly&u=komplet");
  });
});

describe("buildQuoteText", () => {
  it("lists services with requirement marks and the total", () => {
    expect(
      buildQuoteText({ size: "sredni", checked: ["dekontaminacja", "pelna-korekta", "powloka-3"] }),
    ).toBe(
      "Rozmiar auta: Średnie\n- Dekontaminacja lakieru (wymagane): 420–680 zł\n- Pełna korekta (wymagane): 1080–1700 zł\n- Powłoka 3-letnia: 600–640 zł\nWycena: od 2100 do 3020 zł",
    );
  });

  it("marks individually quoted services", () => {
    expect(buildQuoteText({ size: "sredni", checked: ["ppf"] })).toBe(
      "Rozmiar auta: Średnie\n- Folia PPF: wycena indywidualna\nWycena: Wycena indywidualna",
    );
  });

  it("returns an empty string for an empty selection", () => {
    expect(buildQuoteText({ size: "sredni", checked: [] })).toBe("");
  });
});
