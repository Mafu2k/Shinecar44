import { randomUUID } from "node:crypto";
import { Forbidden, type Payload } from "payload";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

type ErrorWithData = { data?: { errors?: { path: string }[] } };

const collection = "podstrony-uslug" as const;

const DOC = {
  adres: "korekta-lakieru",
  naglowek: "Korekta z panelu",
  wstep: "Wstęp.",
  tresc: [{ tekst: "Akapit." }],
  dlaKogo: [],
  etapy: [{ tytul: "Etap", tekst: "Opis." }],
  faq: [{ pytanie: "Pytanie?", odpowiedz: "Odpowiedź." }],
  sklep: "Zachęta.",
};

describe("kolekcja podstron usług", () => {
  let payload: Payload;
  let owner: User;
  let editor: User;
  let site: User;
  let id: number;

  const update = (data: Record<string, unknown>, status: "draft" | "published", user: User = editor) =>
    payload.update({
      collection,
      id,
      data: { ...data, _status: status } as never,
      draft: status === "draft",
      user,
      overrideAccess: false,
    });
  const create = (data: Record<string, unknown>) =>
    payload.create({ collection, data: { ...DOC, ...data, _status: "published" } as never, overrideAccess: true });
  const readAsSite = async () =>
    (await payload.find({ collection, user: site, overrideAccess: false, depth: 0 })).docs as unknown as Record<string, unknown>[];
  const errorPaths = async (promise: Promise<unknown>) =>
    (((await promise.catch((e: unknown) => e)) as ErrorWithData).data?.errors ?? []).map((e) => e.path);

  beforeAll(async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    payload = await getTestPayload();
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@podstrony.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@podstrony.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    site = await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "strona@podstrony.test",
        password: "Odkurzacz-z-turbina-i-wosk-9",
        rola: "strona",
        enableAPIKey: true,
        apiKey: randomUUID(),
      },
      user: owner,
      overrideAccess: false,
    });
    id = (
      await payload.create({ collection, data: { ...DOC, _status: "draft" } as never, draft: true, overrideAccess: true })
    ).id as number;
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it("strona czyta tylko opublikowane", async () => {
    expect(await readAsSite()).toEqual([]);
    await update(DOC, "published");
    expect((await readAsSite())[0]?.naglowek).toBe(DOC.naglowek);
    await update({ naglowek: "Szkic nagłówka" }, "draft");
    expect((await readAsSite())[0]?.naglowek).toBe(DOC.naglowek);
    const asDraft = await payload.findByID({ collection, id, draft: true, user: site, overrideAccess: false, depth: 0 });
    expect((asDraft as unknown as Record<string, unknown>).naglowek).toBe(DOC.naglowek);
    await expect(update(DOC, "published", site)).rejects.toThrow(Forbidden);
  });

  it("nikt nie tworzy ani nie usuwa podstrony", async () => {
    for (const user of [owner, editor, site]) {
      await expect(
        payload.create({ collection, data: { ...DOC, adres: "folie-ppf" } as never, user, overrideAccess: false }),
      ).rejects.toThrow(Forbidden);
      await expect(payload.delete({ collection, id, user, overrideAccess: false })).rejects.toThrow(Forbidden);
    }
    expect((await payload.count({ collection, overrideAccess: true })).totalDocs).toBe(1);
  });

  it("nikt nie zmienia adresu", async () => {
    for (const user of [editor, owner]) {
      await update({ ...DOC, adres: "folie-ppf" }, "published", user);
      expect((await readAsSite())[0]?.adres).toBe(DOC.adres);
    }
  });

  it("adres jest unikalny i jest jedną z podstron z kodu", async () => {
    expect(await errorPaths(create({}))).toEqual(["adres"]);
    expect(await errorPaths(create({ adres: "nie-ma" }))).toEqual(["adres"]);
  });

  it("limity pól i list", async () => {
    const rows = (n: number, row: Record<string, string>) => Array.from({ length: n }, () => row);
    const paths = (data: Record<string, unknown>) => errorPaths(update({ ...DOC, ...data }, "published"));
    expect(await paths({ naglowek: "a".repeat(91) })).toEqual(["naglowek"]);
    expect(await paths({ wstep: "a".repeat(301) })).toEqual(["wstep"]);
    expect(await paths({ sklep: "a".repeat(301) })).toEqual(["sklep"]);
    expect(await paths({ tresc: [] })).toContain("tresc");
    expect(await paths({ tresc: rows(7, { tekst: "x" }) })).toContain("tresc");
    expect(await paths({ tresc: [{ tekst: "a".repeat(901) }] })).toEqual(["tresc.0.tekst"]);
    expect(await paths({ dlaKogo: rows(9, { tekst: "x" }) })).toContain("dlaKogo");
    expect(await paths({ dlaKogo: [{ tekst: "a".repeat(121) }] })).toEqual(["dlaKogo.0.tekst"]);
    expect(await paths({ etapy: rows(9, { tytul: "x", tekst: "y" }) })).toContain("etapy");
    expect(await paths({ etapy: [{ tytul: "a".repeat(61), tekst: "a".repeat(401) }] })).toEqual([
      "etapy.0.tytul",
      "etapy.0.tekst",
    ]);
    expect(await paths({ faq: rows(11, { pytanie: "x", odpowiedz: "y" }) })).toContain("faq");
    expect(await paths({ faq: [{ pytanie: "a".repeat(151), odpowiedz: "a".repeat(701) }] })).toEqual([
      "faq.0.pytanie",
      "faq.0.odpowiedz",
    ]);
    await update({ ...DOC, dlaKogo: [], etapy: [], faq: [] }, "published");
    expect((await readAsSite())[0]).toMatchObject({ dlaKogo: [], etapy: [], faq: [] });
  });

  it("publikacja powiadamia stronę, a szkic nie", async () => {
    const calls = vi.mocked(fetch).mock.calls;
    calls.length = 0;
    await update({ ...DOC, wstep: "Nowy szkic." }, "draft");
    expect(calls).toHaveLength(0);
    await update(DOC, "published");
    expect((calls[0] as unknown as [string, RequestInit])[1].body).toBe(JSON.stringify({ tags: [collection] }));
  });
});
