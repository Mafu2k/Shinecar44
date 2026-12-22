import { readFileSync } from "node:fs";
import path from "node:path";
import {
  createLocalReq,
  restoreVersionOperation,
  restoreVersionOperationGlobal,
  updateOperationGlobal,
  type Payload,
} from "payload";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Media, User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

const notify = vi.hoisted(() => ({ notifySite: vi.fn(async () => {}) }));
vi.mock("../src/lib/notify-site", () => notify);
const snapshot = vi.hoisted(() => ({ scheduleSnapshot: vi.fn(async () => {}) }));
vi.mock("../src/lib/snapshot", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/lib/snapshot")>()),
  scheduleSnapshot: snapshot.scheduleSnapshot,
}));

import { pageGlobal } from "../src/globals/page-global";

describe("powiadomienia i migawka tylko przy zmianie publicznej", () => {
  let payload: Payload;
  let editor: User;
  let photo: Media;

  beforeAll(async () => {
    payload = await getTestPayload();
    const owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@globale.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@globale.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    const data = readFileSync(path.join(__dirname, "fixtures", "ok.jpg"));
    photo = await payload.create({
      collection: "media",
      data: { alt: "Auto" },
      file: { data, mimetype: "image/jpeg", name: "globale.jpg", size: data.length },
    });
  });

  const reset = () => {
    notify.notifySite.mockClear();
    snapshot.scheduleSnapshot.mockClear();
  };
  beforeEach(reset);
  afterEach(() => vi.restoreAllMocks());

  const expectSilent = () => {
    expect(notify.notifySite).not.toHaveBeenCalled();
    expect(snapshot.scheduleSnapshot).not.toHaveBeenCalled();
  };
  const expectNotified = (tag: string) => {
    expect(notify.notifySite).toHaveBeenCalledTimes(1);
    expect(notify.notifySite).toHaveBeenCalledWith(expect.arrayContaining([tag]));
    expect(snapshot.scheduleSnapshot).toHaveBeenCalledTimes(1);
    reset();
  };

  const offer = (tytul: string, status: "draft" | "published") =>
    payload.create({
      collection: "oferty",
      data: { tytul, zajawka: "Opis.", zdjecie: photo.id, _status: status } as never,
      draft: status === "draft",
      user: editor,
      overrideAccess: false,
    });
  const saveOffer = (id: number, data: Record<string, unknown>, draft = false) =>
    payload.update({ collection: "oferty", id, data: data as never, draft, user: editor, overrideAccess: false });
  const saveHome = (tytul: string, status: "draft" | "published") =>
    payload.updateGlobal({
      slug: "strona-glowna",
      data: { bloki: [{ blockType: "uslugi", tytul }], _status: status } as never,
      draft: status === "draft",
      user: editor,
      overrideAccess: false,
    });

  it("szkic nowej oferty i szkic strony głównej nic nie wysyłają", async () => {
    const doc = await offer("Tylko szkic", "draft");
    await saveOffer(doc.id, { tytul: "Tylko szkic, poprawiony", _status: "draft" }, true);
    await saveHome("Szkic", "draft");
    await saveHome("Szkic 2", "draft");
    expectSilent();
  });

  it("oferta: publikacja wysyła, szkic na opublikowanej nie, cofnięcie publikacji wysyła", async () => {
    const doc = await offer("Cykl życia", "draft");
    await saveOffer(doc.id, { _status: "published" });
    expectNotified("oferty");

    await saveOffer(doc.id, { tytul: "Autozapis 1", _status: "draft" }, true);
    await saveOffer(doc.id, { tytul: "Autozapis 2", _status: "draft" }, true);
    expectSilent();

    await saveOffer(doc.id, { _status: "draft" });
    expectNotified("oferty");

    await saveOffer(doc.id, { tytul: "Po cofnięciu", _status: "draft" }, true);
    expectSilent();
  });

  it("autozapis opublikowanej oferty i opublikowanego globalu nic nie wysyła", async () => {
    const doc = await offer("Opublikowana do autozapisu", "published");
    await saveHome("Opublikowana główna", "published");
    reset();

    for (const tytul of ["Autozapis oferty 1", "Autozapis oferty 2"]) {
      await payload.update({
        collection: "oferty",
        id: doc.id,
        data: { tytul, _status: "draft" } as never,
        draft: true,
        autosave: true,
        user: editor,
        overrideAccess: false,
      });
    }
    for (const tytul of ["Autozapis głównej 1", "Autozapis głównej 2"]) {
      await updateOperationGlobal({
        slug: "strona-glowna",
        globalConfig: payload.globals.config.find((global) => global.slug === "strona-glowna")!,
        data: { bloki: [{ blockType: "uslugi", tytul }], _status: "draft" } as never,
        draft: true,
        autosave: true,
        overrideAccess: false,
        req: await editorReq(),
      });
    }
    expectSilent();

    const versions = await payload.findVersions({ collection: "oferty", where: { parent: { equals: doc.id } }, limit: 100 });
    expect(versions.docs.some((version) => (version as { autosave?: boolean }).autosave === true)).toBe(true);
    const homeVersions = await payload.findGlobalVersions({ slug: "strona-glowna", limit: 100, sort: "-createdAt" });
    expect((homeVersions.docs[0] as { autosave?: boolean }).autosave).toBe(true);
    expect(await liveHome()).toMatchObject({ _status: "published", bloki: [{ tytul: "Opublikowana główna" }] });
    expect(await payload.findByID({ collection: "oferty", id: doc.id, draft: false })).toMatchObject({
      tytul: "Opublikowana do autozapisu",
      _status: "published",
    });
  });

  it("strona główna: publikacja wysyła, szkic na opublikowanej nie, cofnięcie publikacji wysyła", async () => {
    await saveHome("Jawne", "published");
    expectNotified("strona-glowna");

    await saveHome("Autozapis 1", "draft");
    await saveHome("Autozapis 2", "draft");
    expectSilent();

    await saveHome("Szkic przed cofnięciem", "draft");
    expectSilent();
    await payload.updateGlobal({
      slug: "strona-glowna",
      data: { _status: "draft" } as never,
      user: editor,
      overrideAccess: false,
    });
    expectNotified("strona-glowna");
  });

  const homeVersion = async (tytul: string) => {
    const { docs } = await payload.findGlobalVersions({ slug: "strona-glowna", limit: 100, sort: "-createdAt" });
    const found = docs.find(
      (doc) => (doc.version as { bloki?: { tytul?: string }[] }).bloki?.[0]?.tytul === tytul,
    );
    return String(found!.id);
  };
  const liveHome = async () =>
    (await payload.db.findGlobal({ slug: "strona-glowna" })) as { _status?: string; bloki?: { tytul?: string }[] };
  const editorReq = () => createLocalReq({ user: { ...editor, collection: "uzytkownicy" } }, payload);
  const restoreHome = async (id: string, draft = false) =>
    restoreVersionOperationGlobal({
      id,
      draft,
      globalConfig: payload.globals.config.find((global) => global.slug === "strona-glowna")!,
      overrideAccess: false,
      req: await editorReq(),
    });

  it("przywrócenie wersji strony głównej wysyła: na opublikowanej, po cofnięciu i jako szkic", async () => {
    await saveHome("Wersja A", "published");
    await saveHome("Wersja B", "published");
    const versionA = await homeVersion("Wersja A");
    reset();

    await restoreHome(versionA);
    expect(await liveHome()).toMatchObject({ _status: "published", bloki: [{ tytul: "Wersja A" }] });
    expectNotified("strona-glowna");

    await payload.updateGlobal({
      slug: "strona-glowna",
      data: { _status: "draft" } as never,
      user: editor,
      overrideAccess: false,
    });
    reset();
    await restoreHome(versionA);
    expect(await liveHome()).toMatchObject({ _status: "published" });
    expectNotified("strona-glowna");

    await restoreHome(versionA, true);
    expect(await liveHome()).toMatchObject({ _status: "draft" });
    expectNotified("strona-glowna");
  });

  it("przywrócenie wersji oferty: szkic nic nie wysyła, przywrócenie na stronę wysyła", async () => {
    const doc = await offer("Przywracana A", "published");
    await saveOffer(doc.id, { tytul: "Przywracana B", _status: "published" });
    const { docs } = await payload.findVersions({
      collection: "oferty",
      where: { parent: { equals: doc.id } },
      limit: 100,
    });
    const versionA = String(docs.find((version) => version.version.tytul === "Przywracana A")!.id);
    const restore = async (draft: boolean) =>
      restoreVersionOperation({
        id: versionA,
        draft,
        collection: payload.collections.oferty,
        overrideAccess: false,
        payload,
        req: await editorReq(),
      } as never);
    const live = () => payload.findByID({ collection: "oferty", id: doc.id, draft: false });
    reset();

    await restore(true);
    expect(await live()).toMatchObject({ tytul: "Przywracana B", _status: "published" });
    expectSilent();

    await restore(false);
    expect(await live()).toMatchObject({ tytul: "Przywracana A", _status: "published" });
    expectNotified("oferty");

    await saveOffer(doc.id, { _status: "draft" });
    reset();
    await restore(true);
    expectSilent();
    await restore(false);
    expectNotified("oferty");
  });

  it("usunięcie szkicu nic nie wysyła, usunięcie opublikowanej oferty wysyła", async () => {
    const draft = await offer("Szkic do usunięcia", "draft");
    const live = await offer("Jawna do usunięcia", "published");
    reset();
    await payload.delete({ collection: "oferty", id: draft.id });
    expectSilent();
    await payload.delete({ collection: "oferty", id: live.id });
    expectNotified("oferty");
  });

  it("przeniesienie do kosza opublikowanej oferty z nowszym autozapisem wysyła raz i znika ze strony", async () => {
    const doc = await offer("Jawna z autozapisem", "published");
    await payload.update({
      collection: "oferty",
      id: doc.id,
      data: { tytul: "Autozapis przed koszem", _status: "draft" } as never,
      draft: true,
      autosave: true,
      user: editor,
      overrideAccess: false,
    });
    const siteRead = async () =>
      (
        await payload.find({
          collection: "oferty",
          where: { id: { equals: doc.id } },
          draft: false,
          overrideAccess: false,
          user: { id: 0, rola: "strona", collection: "uzytkownicy" } as never,
        })
      ).docs.map((found) => found.tytul);
    expect(await siteRead()).toEqual(["Jawna z autozapisem"]);
    reset();
    await payload.update({
      collection: "oferty",
      id: doc.id,
      data: { deletedAt: new Date().toISOString() },
      user: editor,
      overrideAccess: false,
    });
    expectNotified("oferty");
    expect(await siteRead()).toEqual([]);
  });

  it("kolekcja bez szkiców (zdjęcia) wysyła przy każdej zmianie", async () => {
    await payload.update({ collection: "media", id: photo.id, data: { alt: "Inne auto" }, user: editor, overrideAccess: false });
    expectNotified("realizacje");
  });
});

describe("pageGlobal", () => {
  const access = (rola: string, fn: unknown) => (fn as (args: unknown) => unknown)({ req: { user: { rola } } });
  const options = { slug: "o-nas", label: "O nas", tag: "o-nas", fields: [] };

  it("domyślnie ma szkice, 30 wersji, a zapisuje redakcja", () => {
    const global = pageGlobal(options);
    expect(global.versions).toEqual({ drafts: { autosave: { interval: 800 } }, max: 30 });
    expect(access("redaktor", global.access!.update)).toBe(true);
    expect(access("wlasciciel", global.access!.update)).toBe(true);
    expect(access("strona", global.access!.update)).toBe(false);
    expect(access("strona", global.access!.read)).toEqual({ _status: { equals: "published" } });
    expect(access("strona", global.access!.readVersions)).toBe(false);
    expect(global.hooks!.beforeRead).toHaveLength(1);
    expect(global.hooks!.beforeChange).toHaveLength(1);
    expect(global.hooks!.afterChange).toHaveLength(1);
  });

  it("ownerOnly: redaktor czyta, ale nie zapisuje", () => {
    const global = pageGlobal({ ...options, ownerOnly: true });
    expect(access("redaktor", global.access!.update)).toBe(false);
    expect(access("wlasciciel", global.access!.update)).toBe(true);
    expect(access("redaktor", global.access!.read)).toBe(true);
  });

  it("drafts: false nie filtruje po statusie, którego dokument nie ma", () => {
    const global = pageGlobal({ ...options, drafts: false });
    expect(global.versions).toBeUndefined();
    expect(global.hooks!.beforeRead).toBeUndefined();
    expect(access("strona", global.access!.read)).toBe(true);
  });
});
