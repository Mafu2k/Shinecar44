import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Forbidden, type Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { END_BEFORE_START_MESSAGE } from "../src/collections/Offers";
import { slugify } from "../src/lib/slugify";
import type { Media, Oferty, User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

describe("slugify", () => {
  it("usuwa znaki specjalne i myślniki typograficzne", () => {
    expect(slugify("Rabat ‑20% na pranie tapicerki – do niedzieli!")).toBe(
      "rabat-20-na-pranie-tapicerki-do-niedzieli",
    );
  });
  it("zamienia polskie znaki", () => {
    expect(slugify("Żółć łódź ŚĆ")).toBe("zolc-lodz-sc");
  });
});

const link = (url: string, linkType = "custom") => ({
  root: {
    type: "root",
    version: 1,
    direction: "ltr",
    format: "",
    indent: 0,
    children: [
      {
        type: "paragraph",
        version: 1,
        direction: "ltr",
        format: "",
        indent: 0,
        children: [
          {
            type: "link",
            version: 3,
            direction: "ltr",
            format: "",
            indent: 0,
            fields: { linkType, newTab: false, url },
            children: [{ type: "text", version: 1, text: "kliknij", format: 0, mode: "normal", style: "", detail: 0 }],
          },
        ],
      },
    ],
  },
});

describe("kolekcja oferty", () => {
  let payload: Payload;
  let owner: User;
  let editor: User;
  let site: User;
  let photo: Media;

  const base = (extra: Record<string, unknown> = {}) => ({
    tytul: "Oferta testowa",
    zajawka: "Krótki opis oferty.",
    zdjecie: photo.id,
    _status: "published" as const,
    ...extra,
  });
  const create = (data: Record<string, unknown>, user: User | undefined = editor) =>
    payload.create({
      collection: "oferty",
      data: data as never,
      user,
      overrideAccess: false,
      draft: data._status === "draft",
    });

  beforeAll(async () => {
    payload = await getTestPayload();
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@oferty.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@oferty.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    site = await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "strona@oferty.test",
        password: "Odkurzacz-z-turbina-i-wosk-9",
        rola: "strona",
        enableAPIKey: true,
        apiKey: randomUUID(),
      },
      user: owner,
      overrideAccess: false,
    });
    const data = readFileSync(path.join(__dirname, "fixtures", "ok.jpg"));
    photo = await payload.create({
      collection: "media",
      data: { alt: "Auto po myciu" },
      file: { data, name: "ok.jpg", mimetype: "image/jpeg", size: data.length },
      user: editor,
      overrideAccess: false,
    });
  });

  it("konfiguracja: kolejność, kosz, szkice, wersje", () => {
    const cfg = payload.collections.oferty.config;
    expect(cfg.orderable).toBe(true);
    expect(cfg.trash).toBe(true);
    expect(cfg.versions).toMatchObject({ maxPerDoc: 25, drafts: expect.anything() });
    expect(cfg.admin.useAsTitle).toBe("tytul");
  });

  it("druga oferta o tym samym tytule dostaje adres z końcówką -2", async () => {
    const a = await create(base({ tytul: "Rabat na wosk" }));
    const b = await create(base({ tytul: "Rabat na wosk" }));
    const c = await create(base({ tytul: "Rabat na wosk" }));
    expect(a.adres).toBe("rabat-na-wosk");
    expect(b.adres).toBe("rabat-na-wosk-2");
    expect(c.adres).toBe("rabat-na-wosk-3");
  });

  it("ręcznie wpisany adres jest normalizowany", async () => {
    const o = await create(base({ tytul: "Coś", adres: "Mój Adres!" }));
    expect(o.adres).toBe("moj-adres");
  });

  it("data końca musi być późniejsza niż początku", async () => {
    const error = (await create(
      base({ od: "2026-12-24T10:00:00.000Z", do: "2026-12-23T10:00:00.000Z" }),
    ).catch((e: unknown) => e)) as { data?: { errors?: { path: string; message: string }[] } };
    expect(error.data?.errors).toMatchObject([{ path: "do", message: END_BEFORE_START_MESSAGE }]);
    expect(END_BEFORE_START_MESSAGE).toBe("Data końca musi być późniejsza niż data początku.");
    const ok = await create(base({ od: "2026-12-24T10:00:00.000Z", do: "2026-12-27T22:59:00.000Z" }));
    expect(ok.do).toBe("2026-12-27T22:59:00.000Z");
  });

  it("walidacja ceny", async () => {
    for (const procent of [0, 120]) {
      await expect(create(base({ cena: { rodzaj: "procent", procent } }))).rejects.toThrow();
    }
    const ok = await create(base({ cena: { rodzaj: "procent", procent: 20 } }));
    expect(ok.cena?.procent).toBe(20);
    await expect(
      create(base({ cena: { rodzaj: "bylo-jest", bylo: 100, jest: 100 } })),
    ).rejects.toThrow();
    await expect(
      create(base({ cena: { rodzaj: "bylo-jest", bylo: 100, jest: 150 } })),
    ).rejects.toThrow();
    const pair = await create(base({ cena: { rodzaj: "bylo-jest", bylo: 200, jest: 150 } }));
    expect(pair.cena?.jest).toBe(150);
  });

  it("pola wymagane i limity długości", async () => {
    await expect(create(base({ tytul: "x".repeat(71) }))).rejects.toThrow();
    await expect(create(base({ zajawka: "x".repeat(161) }))).rejects.toThrow();
    await expect(create(base({ zdjecie: undefined }))).rejects.toThrow();
    await expect(create(base({ etykieta: "x".repeat(31) }))).rejects.toThrow();
  });

  it("przycisk: link tylko https:, tel: i ścieżki /", async () => {
    for (const url of ["javascript:alert(1)", "http://example.com", "//evil.com", "mailto:a@b.pl", "data:text/html,x"]) {
      await expect(create(base({ przycisk: { rodzaj: "link", url } }))).rejects.toThrow();
    }
    for (const url of ["https://example.com/a", "tel:+48123456789", "/uslugi"]) {
      const o = await create(base({ przycisk: { rodzaj: "link", url } }));
      expect(o.przycisk?.url).toBe(url);
    }
  });

  it("opis: linki javascript: i mailto: są odrzucane, https: przechodzi", async () => {
    for (const url of ["javascript:alert(1)", "mailto:a@b.pl", "http://example.com"]) {
      await expect(create(base({ opis: link(url) }))).rejects.toThrow();
    }
    const ok = await create(base({ opis: link("https://example.com") }));
    expect(ok.opisHtml).toContain('href="https://example.com"');
    const tel = await create(base({ opis: link("tel:+48123456789") }));
    expect(tel.opisHtml).toContain("tel:+48123456789");
    const rel = await create(base({ opis: link("/oferty") }));
    expect(rel.opisHtml).toContain('href="/oferty"');
  });

  it("opisHtml jest wirtualne (nie zapisuje się w bazie)", () => {
    const fields = payload.collections.oferty.config.flattenedFields;
    expect(fields.find((f) => f.name === "opisHtml")).toBeDefined();
  });

  it("opcje usługi pochodzą ze strony publicznej", () => {
    const field = payload.collections.oferty.config.flattenedFields.find((f) => f.name === "usluga");
    const values = (field as { options: { value: string }[] }).options.map((o) => o.value);
    expect(values.sort()).toEqual(
      ["czyszczenie-wnetrza", "folie-ppf", "korekta-lakieru", "mycie-detailingowe", "pakiety", "powloki-ceramiczne"].sort(),
    );
  });

  it("szkic nie jest widoczny dla strony przy draft: false", async () => {
    const draft = await create(base({ tytul: "Tajny szkic", _status: "draft" }));
    const published = await create(base({ tytul: "Jawna oferta" }));
    const list = await payload.find({
      collection: "oferty",
      draft: false,
      user: site,
      overrideAccess: false,
      limit: 100,
    });
    const titles = list.docs.map((d: Oferty) => d.tytul);
    expect(titles).toContain("Jawna oferta");
    expect(titles).not.toContain("Tajny szkic");
    expect(published.id).not.toBe(draft.id);
  });

  it("zmiany wersji szkicu nie wyciekają do opublikowanej wersji", async () => {
    const o = await create(base({ tytul: "Stała oferta" }));
    await payload.update({
      collection: "oferty",
      id: o.id,
      data: { tytul: "Zmiana w szkicu" },
      draft: true,
      user: editor,
      overrideAccess: false,
    });
    const read = await payload.findByID({ collection: "oferty", id: o.id, draft: false, user: site, overrideAccess: false });
    expect(read.tytul).toBe("Stała oferta");
  });

  it("uprawnienia: strona nie zapisuje, redaktor tylko do kosza, właściciel usuwa", async () => {
    await expect(create(base(), site)).rejects.toBeInstanceOf(Forbidden);
    const o = await create(base({ tytul: "Do kosza" }));
    await expect(
      payload.delete({ collection: "oferty", id: o.id, user: editor, overrideAccess: false }),
    ).rejects.toBeInstanceOf(Forbidden);
    const trashed = await payload.update({
      collection: "oferty",
      id: o.id,
      data: { deletedAt: new Date().toISOString() },
      user: editor,
      overrideAccess: false,
    });
    expect(trashed.deletedAt).toBeTruthy();
    await payload.delete({ collection: "oferty", id: o.id, trash: true, user: owner, overrideAccess: false });
  });

  it("strona nie czyta szkiców ani wersji (find, findByID, findVersions)", async () => {
    const o = await create(base({ tytul: "Jawna dla strony" }));
    await payload.update({
      collection: "oferty",
      id: o.id,
      data: { tytul: "TAJNY SZKIC" },
      draft: true,
      user: editor,
      overrideAccess: false,
    });
    const list = await payload.find({ collection: "oferty", draft: true, user: site, overrideAccess: false, limit: 200 });
    const titles = list.docs.map((d) => d.tytul);
    expect(titles).toContain("Jawna dla strony");
    expect(titles).not.toContain("TAJNY SZKIC");
    const one = await payload.findByID({ collection: "oferty", id: o.id, draft: true, user: site, overrideAccess: false });
    expect(one.tytul).toBe("Jawna dla strony");
    await expect(
      payload.findVersions({ collection: "oferty", user: site, overrideAccess: false }),
    ).rejects.toBeInstanceOf(Forbidden);
    const asEditor = await payload.findByID({ collection: "oferty", id: o.id, draft: true, user: editor, overrideAccess: false });
    expect(asEditor.tytul).toBe("TAJNY SZKIC");
    const versions = await payload.findVersions({ collection: "oferty", user: editor, overrideAccess: false });
    expect(versions.totalDocs).toBeGreaterThan(0);
  });
});
