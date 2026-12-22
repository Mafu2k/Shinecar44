import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Forbidden, type Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ADDRESS_ERROR } from "../src/fields/link";
import {
  HERO_SINGLE_MESSAGE,
  HERO_TITLE_LINES_MESSAGE,
  HOME_SLUG,
  HomePage,
} from "../src/globals/HomePage";
import type { Media, User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

type ErrorWithData = { data?: { errors?: { path: string; message: string }[] } };
type Block = Record<string, unknown> & { blockType: string };

describe("global strona-glowna", () => {
  let payload: Payload;
  let owner: User;
  let editor: User;
  let site: User;
  let siteKey: string;
  let photo: Media;

  const hero = (extra: Record<string, unknown> = {}): Block => ({
    blockType: "naglowek",
    zdjecie: photo.id,
    tytul: "Każde auto\njak własne.",
    ...extra,
  });
  const save = (bloki: Block[], options: { draft?: boolean; user?: User } = {}) =>
    payload.updateGlobal({
      slug: HOME_SLUG,
      data: { bloki, _status: options.draft ? "draft" : "published" } as never,
      draft: options.draft ?? false,
      user: options.user ?? editor,
      overrideAccess: false,
    });
  const errorsOf = async (promise: Promise<unknown>) =>
    ((await promise.catch((e: unknown) => e)) as ErrorWithData).data?.errors ?? [];
  const titlesOf = (doc: unknown) =>
    (((doc as { bloki?: Block[] }).bloki ?? []) as Block[]).map((b) => b.tytul ?? b.blockType);

  beforeAll(async () => {
    payload = await getTestPayload();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@glowna.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@glowna.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    siteKey = randomUUID();
    site = await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "strona@glowna.test",
        password: "Odkurzacz-z-turbina-i-wosk-9",
        rola: "strona",
        enableAPIKey: true,
        apiKey: siteKey,
      },
      user: owner,
      overrideAccess: false,
    });
    const data = readFileSync(path.join(__dirname, "fixtures", "ok.jpg"));
    photo = await payload.create({
      collection: "media",
      data: { alt: "Polerka w studiu" },
      file: { data, name: "ok.jpg", mimetype: "image/jpeg", size: data.length },
      user: editor,
      overrideAccess: false,
    });
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("konfiguracja: wersje, 1–20 sekcji i każdy blok z polami ukryty i tlo", () => {
    expect(HomePage.slug).toBe("strona-glowna");
    expect(HomePage.label).toBe("Strona główna");
    expect(HomePage.versions).toMatchObject({ drafts: expect.anything(), max: 30 });
    expect((HomePage.versions as { drafts: unknown }).drafts).toBeTruthy();
    const field = HomePage.fields.find((f) => "name" in f && f.name === "bloki");
    expect(field).toMatchObject({ type: "blocks", label: "Sekcje strony", minRows: 1, maxRows: 20 });
    const blocks = (field as { blocks: { slug: string; fields: { name?: string; defaultValue?: unknown }[] }[] })
      .blocks;
    expect(blocks.map((b) => b.slug)).toEqual([
      "naglowek",
      "uslugi",
      "oferty",
      "o-nas",
      "realizacje",
      "zacheta",
      "opinie",
      "voucher",
      "sklep",
      "kafelki",
      "zdjecie-z-tekstem",
      "baner",
    ]);
    const defaults: Record<string, string> = {};
    for (const block of blocks) {
      const names = block.fields.map((f) => f.name);
      expect(names, block.slug).toContain("ukryty");
      const tlo = block.fields.find((f) => f.name === "tlo");
      expect(tlo, block.slug).toBeDefined();
      defaults[block.slug] = tlo!.defaultValue as string;
    }
    expect(defaults).toEqual({
      naglowek: "czarne",
      uslugi: "ciemne",
      oferty: "czarne",
      "o-nas": "sciana",
      realizacje: "ciemne",
      zacheta: "czerwone",
      opinie: "sciana",
      voucher: "ciemne",
      sklep: "ciemne",
      kafelki: "ciemne",
      "zdjecie-z-tekstem": "ciemne",
      baner: "czarne",
    });
  });

  it("redaktor zapisuje szkic i publikuje; strona widzi tylko opublikowany układ, także z draft=true", async () => {
    await save([hero({ tytul: "Wersja jawna" }), { blockType: "uslugi" }]);
    await save([hero({ tytul: "Tajny szkic" })], { draft: true });

    const asEditor = await payload.findGlobal({ slug: HOME_SLUG, draft: true, user: editor, overrideAccess: false });
    expect(titlesOf(asEditor)).toEqual(["Tajny szkic"]);

    for (const draft of [false, true]) {
      const doc = await payload.findGlobal({ slug: HOME_SLUG, draft, user: site, overrideAccess: false });
      expect(titlesOf(doc)[0]).toBe("Wersja jawna");
      expect(JSON.stringify(doc)).not.toContain("Tajny szkic");
    }

    const { REST_GET } = await import("@payloadcms/next/routes");
    const { default: config } = await import("../src/payload.config");
    for (const query of ["", "?draft=true", "?draft=true&depth=1"]) {
      const res = await REST_GET(config)(
        new Request(`http://localhost:3100/api/globals/strona-glowna${query}`, {
          headers: { Authorization: `uzytkownicy API-Key ${siteKey}` },
        }),
        { params: Promise.resolve({ slug: ["globals", "strona-glowna"] }) },
      );
      expect(res.status, query).toBe(200);
      const body = await res.text();
      expect(body, query).toContain("Wersja jawna");
      expect(body, query).not.toContain("Tajny szkic");
    }

    await expect(
      payload.findGlobalVersions({ slug: HOME_SLUG, user: site, overrideAccess: false }),
    ).rejects.toBeInstanceOf(Forbidden);
    await expect(save([hero()], { user: site })).rejects.toBeInstanceOf(Forbidden);

    await save([hero({ tytul: "Tajny szkic" })]);
    const published = await payload.findGlobal({ slug: HOME_SLUG, user: site, overrideAccess: false });
    expect(titlesOf(published)).toEqual(["Tajny szkic"]);
  });

  it("drugi nagłówek główny daje błąd walidacji", async () => {
    const errors = await errorsOf(save([hero(), { blockType: "uslugi" }, hero()]));
    expect(errors.map((e) => e.message)).toContain(HERO_SINGLE_MESSAGE);
    expect(HERO_SINGLE_MESSAGE).toBe("Nagłówek główny może być tylko jeden.");
  });

  it("tytuł nagłówka ma najwyżej dwie linie i 60 znaków", async () => {
    const errors = await errorsOf(save([hero({ tytul: "Raz\ndwa\ntrzy" })]));
    expect(errors).toContainEqual(expect.objectContaining({ message: HERO_TITLE_LINES_MESSAGE }));
    await expect(save([hero({ tytul: "x".repeat(61) })])).rejects.toThrow();
    await expect(save([hero({ zdjecie: null })])).rejects.toThrow();
    await expect(save([])).rejects.toThrow();
  });

  it("limity pól bloków", async () => {
    await expect(save([{ blockType: "oferty", liczba: 7 }])).rejects.toThrow();
    await expect(save([{ blockType: "realizacje", liczba: 1 }])).rejects.toThrow();
    await expect(save([{ blockType: "realizacje", uklad: "krzywo" }])).rejects.toThrow();
    await expect(save([{ blockType: "zacheta", tekst: "x".repeat(201) }])).rejects.toThrow();
    await expect(save([{ blockType: "o-nas", akapity: [] }])).rejects.toThrow();
    await expect(save([{ blockType: "uslugi", tlo: "sciana" }])).rejects.toThrow();
    await expect(
      save([hero({ przyciski: [{ link: { rodzaj: "telefon", url: "+48 537 897 951" } }, {}, {}] })]),
    ).rejects.toThrow();
    const doc = await save([
      { blockType: "realizacje" },
      { blockType: "oferty" },
      { blockType: "zacheta" },
      { blockType: "opinie", ukryty: true },
    ]);
    const blocks = (doc as unknown as { bloki: Block[] }).bloki;
    expect(blocks[0]).toMatchObject({ liczba: 4, uklad: "schodki", tlo: "ciemne", ukryty: false });
    expect(blocks[1]).toMatchObject({ liczba: 3, tlo: "czarne" });
    expect(blocks[2]).toMatchObject({ tlo: "czerwone" });
    expect(blocks[3]).toMatchObject({ ukryty: true, tlo: "sciana" });
  });

  it("linki w blokach są czyszczone przy zapisie, także w szkicu", async () => {
    const errors = await errorsOf(
      save([hero({ przyciski: [{ link: { rodzaj: "adres", url: "javascript:alert(1)" } }] })], { draft: true }),
    );
    expect(errors).toContainEqual({ path: "bloki.0.przyciski.0.link.url", message: ADDRESS_ERROR });
    const aboutErrors = await errorsOf(
      save([{ blockType: "o-nas", akapity: [{ tekst: "A" }], przycisk: { rodzaj: "adres", url: "//zly.pl" } }]),
    );
    expect(aboutErrors).toContainEqual({ path: "bloki.0.przycisk.url", message: ADDRESS_ERROR });

    const doc = await save([
      hero({
        przyciski: [
          { link: { rodzaj: "podstrona", sciezka: "/kalkulator", url: "https://zbedny.pl", etykieta: "Cena" } },
        ],
      }),
    ]);
    const link = ((doc as unknown as { bloki: Block[] }).bloki[0]!.przyciski as { link: Record<string, unknown> }[])[0]!
      .link;
    expect(link).toMatchObject({ rodzaj: "podstrona", sciezka: "/kalkulator", url: null, etykieta: "Cena" });
  });

  describe("nowe bloki", () => {
    const tile = (extra: Record<string, unknown> = {}) => ({ zdjecie: photo.id, tytul: "Powłoki ceramiczne", ...extra });
    const tiles = (count: number, extra: Record<string, unknown> = {}) =>
      Array.from({ length: count }, (_, i) => tile({ tytul: `Kafelek ${i + 1}`, ...extra }));
    const blocksOf = (doc: unknown) => (doc as { bloki: Block[] }).bloki;

    it("kafelki: od 2 do 12, wymagane zdjęcie i tytuł do 50 znaków, układ domyślnie trzy kolumny", async () => {
      await expect(save([{ blockType: "kafelki", kafelki: tiles(13) }])).rejects.toThrow();
      await expect(save([{ blockType: "kafelki", kafelki: tiles(1) }])).rejects.toThrow();
      await expect(save([{ blockType: "kafelki", kafelki: [tile(), tile({ zdjecie: null })] }])).rejects.toThrow();
      await expect(save([{ blockType: "kafelki", kafelki: [tile(), tile({ tytul: "x".repeat(51) })] }])).rejects.toThrow();
      await expect(save([{ blockType: "kafelki", kafelki: [tile(), tile({ tekst: "x".repeat(141) })] }])).rejects.toThrow();
      await expect(save([{ blockType: "kafelki", tytul: "x".repeat(71), kafelki: tiles(2) }])).rejects.toThrow();
      await expect(save([{ blockType: "kafelki", uklad: "kolumny-5", kafelki: tiles(2) }])).rejects.toThrow();
      await expect(save([{ blockType: "kafelki", kafelki: [tile(), tile({ rozmiar: "olbrzymi" })] }])).rejects.toThrow();

      const doc = await save([{ blockType: "kafelki", kafelki: tiles(12) }]);
      const [block] = blocksOf(doc);
      expect(block).toMatchObject({ uklad: "kolumny-3", tlo: "ciemne", ukryty: false });
      const saved = block!.kafelki as Record<string, unknown>[];
      expect(saved).toHaveLength(12);
      expect(saved[0]).toMatchObject({ rozmiar: "zwykly", link: { rodzaj: "brak" } });
    });

    it("rozmiar zapisany przy układzie kolumnowym nie wpływa na zapis", async () => {
      const doc = await save([
        { blockType: "kafelki", uklad: "kolumny-3", kafelki: [tile({ rozmiar: "szeroki" }), tile({ rozmiar: "wysoki" })] },
      ]);
      const [block] = blocksOf(doc);
      expect(block!.uklad).toBe("kolumny-3");
      expect((block!.kafelki as Record<string, unknown>[]).map((t) => t.rozmiar)).toEqual(["szeroki", "wysoki"]);
    });

    it("rozmiar kafelka jest widoczny w panelu tylko przy mozaice", () => {
      const field = HomePage.fields.find((f) => "name" in f && f.name === "bloki") as unknown as {
        blocks: { slug: string; fields: { name?: string; fields?: { name?: string; admin?: { condition?: Function } }[] }[] }[];
      };
      const tilesBlock = field.blocks.find((b) => b.slug === "kafelki")!;
      const size = tilesBlock.fields.find((f) => f.name === "kafelki")!.fields!.find((f) => f.name === "rozmiar")!;
      const condition = size.admin!.condition!;
      expect(condition({}, {}, { blockData: { uklad: "mozaika" }, path: [], operation: "update", user: null })).toBe(true);
      expect(condition({}, {}, { blockData: { uklad: "kolumny-3" }, path: [], operation: "update", user: null })).toBe(false);
      const sizeHelp = (size as { admin?: { description?: string } }).admin?.description ?? "";
      expect(sizeHelp).toContain("powiększy");
      expect(sizeHelp).toContain("nie zrobi się mniejszy");
      const layout = tilesBlock.fields.find((f) => f.name === "uklad") as { admin?: { description?: string } };
      expect(layout.admin?.description ?? "").toContain("powiększy");
    });

    it("link kafelka jest czyszczony przy zapisie, także w szkicu", async () => {
      const errors = await errorsOf(
        save([{ blockType: "kafelki", kafelki: [tile(), tile({ link: { rodzaj: "adres", url: "javascript:alert(1)" } })] }], {
          draft: true,
        }),
      );
      expect(errors).toContainEqual({ path: "bloki.0.kafelki.1.link.url", message: ADDRESS_ERROR });
      const doc = await save([
        { blockType: "kafelki", kafelki: [tile(), tile({ link: { rodzaj: "podstrona", sciezka: "/uslugi", url: "https://zbedny.pl" } })] },
      ]);
      const saved = blocksOf(doc)[0]!.kafelki as { link: Record<string, unknown> }[];
      expect(saved[1]!.link).toMatchObject({ rodzaj: "podstrona", sciezka: "/uslugi", url: null });
    });

    it("zdjęcie z tekstem: wymagane zdjęcie, tytuł do 70 znaków, 1–4 akapity do 600 znaków, przycisk z napisem", async () => {
      const ok = { blockType: "zdjecie-z-tekstem", zdjecie: photo.id, tytul: "Jak pracujemy", akapity: [{ tekst: "Najpierw oględziny." }] };
      await expect(save([{ ...ok, zdjecie: null }])).rejects.toThrow();
      await expect(save([{ ...ok, tytul: "x".repeat(71) }])).rejects.toThrow();
      await expect(save([{ ...ok, tytul: "" }])).rejects.toThrow();
      await expect(save([{ ...ok, akapity: [] }])).rejects.toThrow();
      await expect(save([{ ...ok, akapity: Array.from({ length: 5 }, () => ({ tekst: "A" })) }])).rejects.toThrow();
      await expect(save([{ ...ok, akapity: [{ tekst: "x".repeat(601) }] }])).rejects.toThrow();
      await expect(save([{ ...ok, strona: "gora" }])).rejects.toThrow();
      const errors = await errorsOf(save([{ ...ok, przycisk: { rodzaj: "adres", url: "//zly.pl" } }]));
      expect(errors).toContainEqual({ path: "bloki.0.przycisk.url", message: ADDRESS_ERROR });

      const doc = await save([{ ...ok, przycisk: { rodzaj: "telefon", url: "+48 537 897 951", etykieta: "Zadzwoń teraz" } }]);
      expect(blocksOf(doc)[0]).toMatchObject({
        strona: "lewo",
        tlo: "ciemne",
        przycisk: { rodzaj: "telefon", url: "+48 537 897 951", etykieta: "Zadzwoń teraz" },
      });
    });

    it("baner: wymagane zdjęcie i hasło do 60 znaków, opis do 160 znaków", async () => {
      const ok = { blockType: "baner", zdjecie: photo.id, haslo: "Zima nie musi boleć" };
      await expect(save([{ ...ok, zdjecie: null }])).rejects.toThrow();
      await expect(save([{ ...ok, haslo: "" }])).rejects.toThrow();
      await expect(save([{ ...ok, haslo: "x".repeat(61) }])).rejects.toThrow();
      await expect(save([{ ...ok, opis: "x".repeat(161) }])).rejects.toThrow();
      const errors = await errorsOf(save([{ ...ok, przycisk: { rodzaj: "adres", url: "javascript:alert(1)" } }], { draft: true }));
      expect(errors).toContainEqual({ path: "bloki.0.przycisk.url", message: ADDRESS_ERROR });
      const doc = await save([{ ...ok, opis: "Zabezpiecz lakier przed solą." }]);
      expect(blocksOf(doc)[0]).toMatchObject({ tlo: "czarne", haslo: "Zima nie musi boleć", przycisk: { rodzaj: "brak" } });
    });
  });

  it("zapis powiadamia stronę tagiem strona-glowna", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await save([hero()]);
    const calls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/api/odswiez"));
    expect(calls).toHaveLength(1);
    expect((calls[0] as [string, RequestInit])[1].body).toBe('{"tags":["strona-glowna"]}');
  });

  it("zmiana zdjęcia albo oferty odświeża też stronę główną (zdjęcia bloków, linki do ofert)", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await payload.update({
      collection: "media",
      id: photo.id,
      data: { alt: "Polerka w czerwonym świetle" },
      user: editor,
      overrideAccess: false,
    });
    await payload.create({
      collection: "oferty",
      data: { tytul: "Oferta z linku", zajawka: "Krótko", zdjecie: photo.id, _status: "published" } as never,
      user: editor,
      overrideAccess: false,
    });
    const bodies = fetchMock.mock.calls.map(([, init]) => JSON.parse(String((init as RequestInit).body)) as { tags: string[] });
    expect(bodies).toHaveLength(2);
    for (const body of bodies) expect(body.tags).toContain("strona-glowna");
  });
});
