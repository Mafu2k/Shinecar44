import { randomUUID } from "node:crypto";
import { Forbidden, type Payload } from "payload";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

type Slug = "o-nas" | "voucher" | "sklep";
type ErrorWithData = { data?: { errors?: { path: string }[] } };

const DOCS: Record<Slug, Record<string, unknown>> = {
  "o-nas": {
    tytul: "O nas z panelu",
    wstep: "Wstęp.",
    akapity: [{ tekst: "Akapit." }],
    filary: [{ tytul: "Filar", tekst: "Opis" }],
  },
  voucher: {
    tytul: "Voucher z panelu",
    tytulNaStronieGlownej: "Podaruj z panelu",
    wstep: "Wstęp.",
    naglowek: "Nagłówek.",
    tekst: "Tekst.",
    punkty: [{ tekst: "Punkt." }],
    uwaga: "Uwaga.",
    podpisWnetrza: "Podpis.",
    wiadomosc: "Wiadomość.",
    zachetaSklepu: "Zachęta.",
  },
  sklep: {
    tytul: "Sklep z panelu",
    haslo: "Hasło.",
    wstep: "Wstęp.",
    kategorie: [{ nazwa: "Chemia", tekst: "Opis." }],
    dodatki: [],
    uwaga: "Uwaga.",
  },
};

const SLUGS = Object.keys(DOCS) as Slug[];

describe("globale stron o-nas, voucher i sklep", () => {
  let payload: Payload;
  let editor: User;
  let site: User;

  const save = (slug: Slug, extra: Record<string, unknown>, status: "draft" | "published", user: User = editor) =>
    payload.updateGlobal({
      slug: slug as never,
      data: { ...DOCS[slug], ...extra, _status: status } as never,
      draft: status === "draft",
      user,
      overrideAccess: false,
    });
  const readAsSite = async (slug: Slug) =>
    (await payload.findGlobal({
      slug: slug as never,
      user: site,
      overrideAccess: false,
      depth: 1,
    })) as unknown as Record<string, unknown>;
  const errorPaths = async (promise: Promise<unknown>) =>
    (((await promise.catch((e: unknown) => e)) as ErrorWithData).data?.errors ?? []).map((e) => e.path);

  beforeAll(async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    payload = await getTestPayload();
    const owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@strony.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@strony.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    site = await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "strona@strony.test",
        password: "Odkurzacz-z-turbina-i-wosk-9",
        rola: "strona",
        enableAPIKey: true,
        apiKey: randomUUID(),
      },
      user: owner,
      overrideAccess: false,
    });
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it.each(SLUGS)("%s: strona widzi tylko opublikowane", async (slug) => {
    await save(slug, {}, "draft");
    expect((await readAsSite(slug)).tytul).toBeUndefined();
    await save(slug, {}, "published");
    expect((await readAsSite(slug)).tytul).toBe(DOCS[slug].tytul);
    await save(slug, { tytul: "Szkic tytułu" }, "draft");
    expect((await readAsSite(slug)).tytul).toBe(DOCS[slug].tytul);
  });

  it.each(SLUGS)("%s: konto strony nie zapisuje, a za długi tytuł nie przechodzi", async (slug) => {
    await expect(save(slug, {}, "published", site)).rejects.toThrow(Forbidden);
    expect(await errorPaths(save(slug, { tytul: "a".repeat(71) }, "published"))).toEqual(["tytul"]);
  });

  it("limity list", async () => {
    const rows = (n: number, row: Record<string, string>) => Array.from({ length: n }, () => row);
    expect(await errorPaths(save("o-nas", { akapity: rows(5, { tekst: "x" }) }, "published"))).toContain("akapity");
    expect(await errorPaths(save("o-nas", { filary: rows(5, { tytul: "x", tekst: "y" }) }, "published"))).toContain("filary");
    expect(await errorPaths(save("voucher", { punkty: [] }, "published"))).toContain("punkty");
    expect(await errorPaths(save("voucher", { punkty: rows(7, { tekst: "x" }) }, "published"))).toContain("punkty");
    expect(await errorPaths(save("sklep", { kategorie: rows(7, { nazwa: "x", tekst: "y" }) }, "published"))).toContain("kategorie");
    expect(await errorPaths(save("sklep", { dodatki: rows(7, { tekst: "x" }) }, "published"))).toContain("dodatki");
  });

  it("publikacja powiadamia stronę tagiem globalu", async () => {
    const calls = vi.mocked(fetch).mock.calls;
    for (const slug of SLUGS) {
      calls.length = 0;
      await save(slug, {}, "published");
      expect((calls[0] as unknown as [string, RequestInit])[1].body).toBe(JSON.stringify({ tags: [slug] }));
    }
  });
});
