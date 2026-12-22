import type { Field, GroupField, SelectField } from "payload";
import { describe, expect, it } from "vitest";
import { backgroundField } from "../src/fields/background";
import {
  ADDRESS_ERROR,
  PHONE_ERROR,
  isSafeBarAddress,
  isSafePhone,
  linkField,
  sanitizeLinkValue,
} from "../src/fields/link";

const sub = (group: GroupField, name: string) => group.fields.find((f) => "name" in f && f.name === name) as Field & {
  validate?: (value: unknown, args: never) => unknown;
  maxLength?: number;
  required?: boolean;
};

describe("linkField", () => {
  it("domyślna grupa `link` z polami rodzaj, sciezka, oferta, url", () => {
    const field = linkField({ label: "Link" }) as GroupField & { name: string };
    expect(field.type).toBe("group");
    expect(field.name).toBe("link");
    expect(field.fields.map((f) => ("name" in f ? f.name : null))).toEqual(["rodzaj", "sciezka", "oferta", "url"]);
  });

  it("własna nazwa i etykieta; `withLabel` dodaje `etykieta` do 30 znaków, opcjonalną", () => {
    const field = linkField({ name: "przycisk", label: "Przycisk", withLabel: true }) as GroupField & { name: string };
    expect(field.name).toBe("przycisk");
    const label = sub(field, "etykieta");
    expect(label.type).toBe("text");
    expect(label.maxLength).toBe(30);
    expect(label.required).toBeFalsy();
  });

  it("`required` wymusza rodzaj inny niż „Nigdzie”", () => {
    const optional = linkField({ label: "Link" }) as GroupField;
    const required = linkField({ label: "Link", required: true }) as GroupField;
    const kind = (g: GroupField) => sub(g, "rodzaj") as unknown as { options: { value: string }[] };
    expect(kind(optional).options.map((o) => o.value)).toContain("brak");
    expect(kind(required).options.map((o) => o.value)).not.toContain("brak");
  });

  it("walidacja pól zależy od rodzaju", () => {
    const field = linkField({ label: "Link" }) as GroupField;
    const url = sub(field, "url").validate!;
    expect(url("", { siblingData: { rodzaj: "telefon" } } as never)).toMatch(/Wpisz/);
    expect(url("", { siblingData: { rodzaj: "brak" } } as never)).toBe(true);
    const path = sub(field, "sciezka").validate!;
    expect(path(undefined, { siblingData: { rodzaj: "podstrona" } } as never)).toMatch(/Wybierz/);
    const offer = sub(field, "oferta").validate!;
    expect(offer(undefined, { siblingData: { rodzaj: "oferta" } } as never)).toMatch(/Wybierz/);
    expect(offer(undefined, { siblingData: { rodzaj: "telefon" } } as never)).toBe(true);
  });
});

describe("sanitizeLinkValue", () => {
  it("czyści pola innego rodzaju", () => {
    expect(sanitizeLinkValue({ rodzaj: "brak", url: "javascript:alert(1)", sciezka: "/voucher" })).toEqual({
      rodzaj: "brak",
      sciezka: null,
      oferta: null,
      url: null,
    });
    expect(sanitizeLinkValue({ rodzaj: "podstrona", sciezka: "/voucher", url: "x" })).toMatchObject({
      sciezka: "/voucher",
      url: null,
    });
  });

  it("odrzuca niebezpieczny adres i numer", () => {
    expect(() => sanitizeLinkValue({ rodzaj: "adres", url: "javascript:alert(1)" })).toThrow();
    expect(() => sanitizeLinkValue({ rodzaj: "adres", url: "//evil.example" })).toThrow();
    expect(() => sanitizeLinkValue({ rodzaj: "telefon", url: "abc" })).toThrow();
    expect(sanitizeLinkValue({ rodzaj: "adres", url: "https://example.com" }).url).toBe("https://example.com");
    expect(sanitizeLinkValue({ rodzaj: "telefon", url: "+48 537 897 951" }).url).toBe("+48 537 897 951");
  });

  it("zachowuje etykietę", () => {
    expect(sanitizeLinkValue({ rodzaj: "brak", etykieta: "Zobacz" }).etykieta).toBe("Zobacz");
  });

  it("eksportuje komunikaty i reguły", () => {
    expect(isSafePhone("+48 537 897 951")).toBe(true);
    expect(isSafePhone("12")).toBe(false);
    expect(isSafeBarAddress("/voucher")).toBe(true);
    expect(isSafeBarAddress("http://x.pl")).toBe(false);
    expect(PHONE_ERROR).toMatch(/telefonu/);
    expect(ADDRESS_ERROR).toMatch(/https/);
  });
});

describe("backgroundField", () => {
  it("pole `tlo` z trzema wariantami i podaną wartością domyślną", () => {
    const field = backgroundField("sciana") as SelectField;
    expect(field.name).toBe("tlo");
    expect(field.defaultValue).toBe("sciana");
    expect(field.options).toEqual([
      { label: "Ciemne", value: "ciemne" },
      { label: "Jasna ściana", value: "sciana" },
      { label: "Czarne", value: "czarne" },
    ]);
  });
});
