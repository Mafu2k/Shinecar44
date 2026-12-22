import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createLocalReq, type Payload } from "payload";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { dashboardTiles, getDashboardData } from "../src/lib/dashboard-data";
import type { Media, User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

const NOW = new Date("2026-12-22T12:00:00Z");

describe("pulpit", () => {
  let payload: Payload;
  let owner: User;
  let editor: User;
  let photo: Media;

  const offer = (tytul: string, extra: Record<string, unknown> = {}, status: "published" | "draft" = "published") =>
    payload.create({
      collection: "oferty",
      data: { tytul, zajawka: "Krótko", zdjecie: photo.id, _status: status, ...extra } as never,
      draft: status === "draft",
      user: editor,
      overrideAccess: false,
    });
  const bar = (tekst: string, extra: Record<string, unknown> = {}) =>
    payload.create({
      collection: "paski",
      data: { tekst, _status: "published", ...extra } as never,
      user: editor,
      overrideAccess: false,
    });
  const data = async (user: User = editor) => getDashboardData(await createLocalReq({ user }, payload), NOW);

  beforeAll(async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    payload = await getTestPayload();
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@pulpit.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@pulpit.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor", apiKey: randomUUID() },
      user: owner,
      overrideAccess: false,
    });
    const file = readFileSync(path.join(__dirname, "fixtures", "ok.jpg"));
    photo = await payload.create({
      collection: "media",
      data: { alt: "Auto w studiu" },
      file: { data: file, name: "ok.jpg", mimetype: "image/jpeg", size: file.length },
      user: editor,
      overrideAccess: false,
    });
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it("pokazuje aktywne oferty i paski z datą końca w czasie warszawskim", async () => {
    const ending = await offer("Koniec roku", { do: "2026-12-31T22:59:00.000Z" });
    await offer("Stała");
    await offer("Wygasła", { do: "2026-12-01T10:00:00.000Z" });
    await offer("Przyszła", { od: "2027-01-05T10:00:00.000Z" });
    const summer = await bar("Letni pasek", { do: "2027-06-30T10:00:00.000Z" });
    await bar("Stary pasek", { do: "2026-11-01T10:00:00.000Z" });
    const trashed = await bar("W koszu");
    await payload.update({
      collection: "paski",
      id: trashed.id,
      data: { deletedAt: NOW.toISOString() },
      user: editor,
      overrideAccess: false,
    });

    const { activeOffers, activeBars } = await data();

    expect(activeOffers).toEqual([
      { title: "Koniec roku", endsAt: "31.12.2026, 23:59", href: `/studio-lokalny/collections/oferty/${ending.id}` },
      expect.objectContaining({ title: "Stała", endsAt: null }),
    ]);
    expect(activeBars).toEqual([
      { text: "Letni pasek", endsAt: "30.06.2027, 12:00", href: `/studio-lokalny/collections/paski/${summer.id}` },
    ]);
  });

  it("aktywna oferta z niezapisaną publicznie zmianą pokazuje opublikowaną treść i trafia do szkiców", async () => {
    const published = await offer("Opublikowana");
    await payload.update({
      collection: "oferty",
      id: published.id,
      data: { tytul: "Poprawiona w szkicu" },
      draft: true,
      user: editor,
      overrideAccess: false,
    });
    const fresh = await offer("Nigdy nieopublikowana", {}, "draft");
    const clean = await offer("Bez zmian");

    const { activeOffers, drafts } = await data();

    expect(activeOffers.map((item) => item.title)).toContain("Opublikowana");
    expect(activeOffers.map((item) => item.title)).not.toContain("Nigdy nieopublikowana");
    expect(drafts).toContainEqual({
      label: "Oferta: Poprawiona w szkicu",
      href: `/studio-lokalny/collections/oferty/${published.id}`,
      changedAt: expect.stringMatching(/^\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2}$/),
    });
    expect(drafts).toContainEqual({
      label: "Oferta: Nigdy nieopublikowana",
      href: `/studio-lokalny/collections/oferty/${fresh.id}`,
      changedAt: expect.any(String),
    });
    expect(drafts.map((item) => item.href)).not.toContain(`/studio-lokalny/collections/oferty/${clean.id}`);
  });

  it("szkic globala znika z listy po publikacji", async () => {
    const save = (status: "draft" | "published") =>
      payload.updateGlobal({
        slug: "sklep",
        data: {
          tytul: "Sklep",
          wstep: "Wstęp",
          haslo: "Hasło",
          kategorie: [{ nazwa: "Kosmetyki", tekst: "Opis" }],
          uwaga: "Uwaga",
          _status: status,
        } as never,
        draft: status === "draft",
        user: editor,
        overrideAccess: false,
      });
    const entry = { label: "Sklep", href: "/studio-lokalny/globals/sklep" };
    await save("draft");
    expect((await data()).drafts).toContainEqual(expect.objectContaining(entry));
    await save("published");
    expect((await data()).drafts).not.toContainEqual(expect.objectContaining(entry));
  });

  it("pomija puste, nigdy nieopublikowane szkice, ale pokazuje szkic bez tytułu ze zdjęciem i opróżniony szkic opublikowanego dokumentu", async () => {
    const shell = (collection: "oferty" | "paski", data: Record<string, unknown>) =>
      payload.create({ collection, data: data as never, draft: true, user: editor, overrideAccess: false });
    const emptyOffer = await shell("oferty", { _status: "draft" });
    const blankBar = await shell("paski", { tekst: "", _status: "draft" });
    const titled = await shell("paski", { tekst: "Szkic z tekstem", _status: "draft" });
    const withPhoto = await shell("oferty", { zdjecie: photo.id, _status: "draft" });
    const cleared = await offer("Do wyczyszczenia");
    await payload.update({
      collection: "oferty",
      id: cleared.id,
      data: { tytul: "" },
      draft: true,
      user: editor,
      overrideAccess: false,
    });

    const hrefs = (await data()).drafts.map((item) => item.href);

    expect(hrefs).not.toContain(`/studio-lokalny/collections/oferty/${emptyOffer.id}`);
    expect(hrefs).not.toContain(`/studio-lokalny/collections/paski/${blankBar.id}`);
    expect(hrefs).toContain(`/studio-lokalny/collections/paski/${titled.id}`);
    expect(hrefs).toContain(`/studio-lokalny/collections/oferty/${withPhoto.id}`);
    expect(hrefs).toContain(`/studio-lokalny/collections/oferty/${cleared.id}`);
  });

  it("pokazuje 8 ostatnio zmienianych szkiców i liczy pozostałe", async () => {
    const before = await data();
    const total = before.drafts.length + before.moreDrafts;
    for (let i = 1; i <= 10; i++) await offer(`Kolejny szkic ${i}`, {}, "draft");
    await payload.create({ collection: "oferty", data: {} as never, draft: true, user: editor, overrideAccess: false });

    const { drafts, moreDrafts } = await data();

    expect(drafts.map((item) => item.label)).toEqual(
      [10, 9, 8, 7, 6, 5, 4, 3].map((i) => `Oferta: Kolejny szkic ${i}`),
    );
    expect(moreDrafts).toBe(total + 10 - 8);
  });

  it("nieudane zapytanie oznacza tylko swoją listę i nie przerywa pulpitu", async () => {
    await offer("Widoczna mimo błędu");
    const log = vi.spyOn(payload.logger, "error").mockImplementation(() => {});
    const versions = vi.spyOn(payload, "findVersions").mockRejectedValue(new Error("baza"));
    const broken = await data();
    versions.mockRestore();

    expect(broken.failed).toEqual({ active: false, drafts: true });
    expect(broken.activeOffers.map((item) => item.title)).toContain("Widoczna mimo błędu");
    expect(log).toHaveBeenCalled();

    const find = payload.find.bind(payload);
    const spy = vi.spyOn(payload, "find").mockImplementation((async (args: Parameters<typeof find>[0]) => {
      if (args.collection === "paski") throw new Error("baza");
      return find(args);
    }) as typeof payload.find);
    const partial = await data();
    spy.mockRestore();
    log.mockRestore();

    expect(partial.failed).toEqual({ active: true, drafts: true });
    expect(partial.activeOffers.map((item) => item.title)).toContain("Widoczna mimo błędu");
    expect(partial.activeBars).toEqual([]);
    expect((await data()).failed).toEqual({ active: false, drafts: false });
  });

  it("przed podaniem kodu TOTP nie pyta bazy o listy", async () => {
    const options = (payload.config.custom as { totp: { pluginOptions: { disabled?: boolean } } }).totp.pluginOptions;
    const find = vi.spyOn(payload, "find");
    options.disabled = false;
    try {
      const result = await data();
      expect(result).toEqual({
        activeOffers: [],
        activeBars: [],
        drafts: [],
        moreDrafts: 0,
        failed: { active: true, drafts: true },
      });
      expect(find).not.toHaveBeenCalled();
    } finally {
      options.disabled = true;
      find.mockRestore();
    }
  });

  it("każda kolekcja, w której można tworzyć dokumenty, ma nazwę „Nowy…”", async () => {
    const req = await createLocalReq({ user: owner }, payload);
    const unlabelled: string[] = [];
    let creatable = 0;
    for (const collection of payload.config.collections) {
      if (collection.slug.startsWith("payload-")) continue;
      if (!(await collection.access.create({ req }))) continue;
      creatable += 1;
      const controls = JSON.stringify(collection.admin.components?.edit?.beforeDocumentControls ?? []);
      if (!/NewDocLabel#NewDocLabel.*"text":"Now[ayąe]/.test(controls)) unlabelled.push(collection.slug);
    }
    expect(creatable).toBeGreaterThanOrEqual(5);
    expect(unlabelled).toEqual([]);
  });

  it("kafelek danych firmy dostaje tylko właściciel", () => {
    const labels = (role: "wlasciciel" | "redaktor") =>
      dashboardTiles(role, "/studio-lokalny").map((tile) => tile.label);
    const shared = ["Dodaj ofertę", "Dodaj pasek", "Zmień zdjęcie", "Ułóż stronę główną", "Dodaj realizację"];
    expect(labels("redaktor")).toEqual([...shared, "Instrukcja"]);
    expect(labels("wlasciciel")).toEqual([...shared, "Dane firmy", "Instrukcja"]);
    expect(dashboardTiles("redaktor", "/studio-lokalny")[0]?.href).toBe("/studio-lokalny/collections/oferty/create");
  });
});
