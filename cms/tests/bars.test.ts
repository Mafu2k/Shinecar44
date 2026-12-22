import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Forbidden, type Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { COUNTDOWN_NEEDS_END_MESSAGE } from "../src/collections/Bars";
import type { User } from "../src/payload-types";
import { getTestPayload } from "./helpers";
import { STATIC_ROUTES } from "../../src/data/site";

type ErrorWithData = { data?: { errors?: { path: string; message: string }[] } };

describe("kolekcja paski", () => {
  let payload: Payload;
  let owner: User;
  let editor: User;
  let site: User;
  let offerId: number | string;

  const base = (extra: Record<string, unknown> = {}) => ({
    tekst: "Rabat 10% na pranie tapicerki do końca tygodnia",
    _status: "published" as const,
    ...extra,
  });
  const create = (data: Record<string, unknown>, user: User | undefined = editor) =>
    payload.create({
      collection: "paski",
      data: data as never,
      user,
      overrideAccess: false,
      draft: data._status === "draft",
    });
  const errorsOf = async (promise: Promise<unknown>) =>
    ((await promise.catch((e: unknown) => e)) as ErrorWithData).data?.errors ?? [];

  beforeAll(async () => {
    payload = await getTestPayload();
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@paski.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@paski.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    site = await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "strona@paski.test",
        password: "Odkurzacz-z-turbina-i-wosk-9",
        rola: "strona",
        enableAPIKey: true,
        apiKey: randomUUID(),
      },
      user: owner,
      overrideAccess: false,
    });
    const data = readFileSync(path.join(__dirname, "fixtures", "ok.jpg"));
    const photo = await payload.create({
      collection: "media",
      data: { alt: "Auto po myciu" },
      file: { data, name: "ok.jpg", mimetype: "image/jpeg", size: data.length },
      user: editor,
      overrideAccess: false,
    });
    const offer = await payload.create({
      collection: "oferty",
      data: { tytul: "Oferta do paska", zajawka: "Opis.", zdjecie: photo.id, _status: "published" },
      draft: false as never,
      user: editor,
      overrideAccess: false,
    });
    offerId = offer.id;
  });

  it("konfiguracja: kolejność, kosz, szkice, wersje", () => {
    const cfg = payload.collections.paski.config;
    expect(cfg.orderable).toBe(true);
    expect(cfg.trash).toBe(true);
    expect(cfg.versions).toMatchObject({ maxPerDoc: 25, drafts: expect.anything() });
    expect(cfg.admin.useAsTitle).toBe("tekst");
  });

  it("wartości domyślne", async () => {
    const bar = await create(base());
    expect(bar).toMatchObject({
      kolor: "czerwony",
      animacja: "przewijanie",
      tempo: "normalne",
      ikona: "brak",
      gdzie: "wszedzie",
      zamykany: true,
      odliczanie: false,
      link: { rodzaj: "brak" },
    });
  });

  it("tekst: wymagany, do 90 znaków", async () => {
    await expect(create(base({ tekst: "x".repeat(91) }))).rejects.toThrow();
    await expect(create(base({ tekst: "" }))).rejects.toThrow();
    const ok = await create(base({ tekst: "x".repeat(90) }));
    expect(ok.tekst).toHaveLength(90);
  });

  it("opcje wyboru mają ustalone wartości", () => {
    const fields = payload.collections.paski.config.flattenedFields;
    const values = (name: string) =>
      (fields.find((f) => f.name === name) as { options: { value: string }[] }).options.map((o) => o.value);
    expect(values("ikona")).toEqual(["brak", "procent", "prezent", "zegar", "telefon"]);
    expect(values("kolor")).toEqual(["czerwony", "czarny", "bialy", "grafit"]);
    expect(values("animacja")).toEqual(["przewijanie", "przenikanie", "wjazd", "pulsowanie", "brak"]);
    expect(values("tempo")).toEqual(["wolne", "normalne", "szybkie"]);
    expect(values("gdzie")).toEqual(["wszedzie", "wybrane"]);
    const routes = [...new Set<string>([...STATIC_ROUTES, "/oferty"])];
    expect(routes).toContain("/oferty");
    expect(values("strony")).toEqual(routes);
    const link = fields.find((f) => f.name === "link") as { flattenedFields: { name: string; options?: { value: string }[] }[] };
    const sub = (name: string) => link.flattenedFields.find((f) => f.name === name)!;
    expect(sub("rodzaj").options!.map((o) => o.value)).toEqual(["brak", "podstrona", "oferta", "telefon", "adres"]);
    expect(sub("sciezka").options!.map((o) => o.value)).toEqual(routes);
    expect(sub("oferta")).toMatchObject({ type: "relationship", relationTo: "oferty" });
  });

  it("odliczanie wymaga daty końca", async () => {
    const errors = await errorsOf(create(base({ odliczanie: true })));
    expect(errors).toMatchObject([{ path: "odliczanie", message: "Odliczanie wymaga daty końca." }]);
    expect(COUNTDOWN_NEEDS_END_MESSAGE).toBe("Odliczanie wymaga daty końca.");
    const ok = await create(base({ odliczanie: true, do: "2026-12-27T22:59:00.000Z" }));
    expect(ok.odliczanie).toBe(true);
  });

  it("data końca musi być późniejsza niż początku", async () => {
    await expect(
      create(base({ od: "2026-12-24T10:00:00.000Z", do: "2026-12-23T10:00:00.000Z" })),
    ).rejects.toThrow();
  });

  it("gdzie: wybrane wymaga co najmniej jednej strony", async () => {
    await expect(create(base({ gdzie: "wybrane", strony: [] }))).rejects.toThrow();
    await expect(create(base({ gdzie: "wybrane" }))).rejects.toThrow();
    const ok = await create(base({ gdzie: "wybrane", strony: ["/", "/oferty"] }));
    expect(ok.strony).toEqual(["/", "/oferty"]);
    await expect(create(base({ gdzie: "wybrane", strony: ["/admin"] }))).rejects.toThrow();
  });

  it("link telefon: cyfry, spacje i +", async () => {
    const ok = await create(base({ link: { rodzaj: "telefon", url: "+48 537 897 951" } }));
    expect(ok.link?.url).toBe("+48 537 897 951");
    for (const url of ["abc", "tel:+48537897951", "+48 537 897 951; javascript:x", "12"]) {
      await expect(create(base({ link: { rodzaj: "telefon", url } }))).rejects.toThrow();
    }
  });

  it("link adres: tylko https: albo ścieżka /", async () => {
    for (const url of ["http://example.com", "javascript:alert(1)", "//evil.com", "tel:+48123", "mailto:a@b.pl", "data:text/html,x"]) {
      await expect(create(base({ link: { rodzaj: "adres", url } }))).rejects.toThrow();
    }
    for (const url of ["https://example.com/a", "/voucher"]) {
      const o = await create(base({ link: { rodzaj: "adres", url } }));
      expect(o.link?.url).toBe(url);
    }
  });

  it("niebezpieczny adres jest odrzucany także w szkicu", async () => {
    await expect(
      create(base({ _status: "draft", link: { rodzaj: "adres", url: "javascript:alert(1)" } })),
    ).rejects.toThrow();
    await expect(
      create(base({ _status: "draft", link: { rodzaj: "telefon", url: "abc" } })),
    ).rejects.toThrow();
    const bar = await create(base({ tekst: "Bezpieczny" }));
    await expect(
      payload.update({
        collection: "paski",
        id: bar.id,
        data: { link: { rodzaj: "adres", url: "javascript:alert(1)" } } as never,
        draft: true,
        user: editor,
        overrideAccess: false,
      }),
    ).rejects.toThrow();
    await expect(
      payload.update({
        collection: "paski",
        id: bar.id,
        data: { link: { rodzaj: "adres", url: "http://example.com" } } as never,
        user: editor,
        overrideAccess: false,
      }),
    ).rejects.toThrow();
  });

  it("zmiana oferty odświeża paski (pasek trzyma adres i okno oferty)", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    try {
      await payload.update({
        collection: "oferty",
        id: offerId,
        data: { do: "2030-01-31T22:59:00.000Z" } as never,
        user: editor,
        overrideAccess: false,
      });
      const bodies = fetchMock.mock.calls
        .filter(([url]) => String(url).endsWith("/api/odswiez"))
        .map(([, init]) => JSON.parse(String((init as RequestInit).body)) as { tags: string[] });
      expect(bodies).toHaveLength(1);
      expect(bodies[0]!.tags).toEqual(expect.arrayContaining(["oferty", "paski"]));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("link podstrona i oferta", async () => {
    const page = await create(base({ link: { rodzaj: "podstrona", sciezka: "/voucher" } }));
    expect(page.link?.sciezka).toBe("/voucher");
    await expect(create(base({ link: { rodzaj: "podstrona", sciezka: "/admin" } }))).rejects.toThrow();
    await expect(create(base({ link: { rodzaj: "podstrona" } }))).rejects.toThrow();
    const offer = await create(base({ link: { rodzaj: "oferta", oferta: offerId } }));
    const rel = offer.link?.oferta;
    expect(typeof rel === "object" && rel ? rel.id : rel).toBe(offerId);
    await expect(create(base({ link: { rodzaj: "oferta" } }))).rejects.toThrow();
  });

  it("pola innego rodzaju linku są czyszczone", async () => {
    const bar = await create(base({ link: { rodzaj: "brak", url: "javascript:alert(1)", sciezka: "/voucher" } }));
    expect(bar.link?.url ?? null).toBeNull();
    expect(bar.link?.sciezka ?? null).toBeNull();
  });

  it("uprawnienia: strona nie zapisuje, redaktor tylko do kosza, właściciel usuwa", async () => {
    await expect(create(base(), site)).rejects.toBeInstanceOf(Forbidden);
    const bar = await create(base({ tekst: "Do kosza" }));
    await expect(
      payload.delete({ collection: "paski", id: bar.id, user: editor, overrideAccess: false }),
    ).rejects.toBeInstanceOf(Forbidden);
    const trashed = await payload.update({
      collection: "paski",
      id: bar.id,
      data: { deletedAt: new Date().toISOString() },
      user: editor,
      overrideAccess: false,
    });
    expect(trashed.deletedAt).toBeTruthy();
    await payload.delete({ collection: "paski", id: bar.id, trash: true, user: owner, overrideAccess: false });
  });

  it("strona nie czyta szkiców ani wersji (find, findByID, findVersions)", async () => {
    const draftOnly = await create(base({ tekst: "Tylko szkic", _status: "draft" }));
    const bar = await create(base({ tekst: "Jawny pasek" }));
    await payload.update({
      collection: "paski",
      id: bar.id,
      data: { tekst: "TAJNY SZKIC" },
      draft: true,
      user: editor,
      overrideAccess: false,
    });
    const list = await payload.find({ collection: "paski", draft: true, user: site, overrideAccess: false, limit: 200 });
    const texts = list.docs.map((d) => d.tekst);
    expect(texts).toContain("Jawny pasek");
    expect(texts).not.toContain("TAJNY SZKIC");
    expect(texts).not.toContain("Tylko szkic");
    const one = await payload.findByID({ collection: "paski", id: bar.id, draft: true, user: site, overrideAccess: false });
    expect(one.tekst).toBe("Jawny pasek");
    await expect(
      payload.findByID({ collection: "paski", id: draftOnly.id, draft: true, user: site, overrideAccess: false }),
    ).rejects.toThrow();
    await expect(
      payload.findVersions({ collection: "paski", user: site, overrideAccess: false }),
    ).rejects.toBeInstanceOf(Forbidden);
    const asEditor = await payload.findByID({ collection: "paski", id: bar.id, draft: true, user: editor, overrideAccess: false });
    expect(asEditor.tekst).toBe("TAJNY SZKIC");
    const versions = await payload.findVersions({ collection: "paski", user: editor, overrideAccess: false });
    expect(versions.totalDocs).toBeGreaterThan(0);
  });
});
