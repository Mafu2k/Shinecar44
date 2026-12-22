import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { BaseFilter, CollectionSlug, Payload, Where } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { backupEndpoint } from "../src/endpoints/backup";
import { decryptBackup } from "../src/lib/backup";
import type { Media, User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

vi.mock("../src/lib/notify-site", () => ({ notifySite: vi.fn(async () => {}) }));

const HOUR = 60 * 60 * 1000;

describe("puste szkice po „Dodaj …”", () => {
  let payload: Payload;
  let editor: User;
  let photo: Media;

  beforeAll(async () => {
    payload = await getTestPayload();
    const owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@puste.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@puste.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    const data = readFileSync(path.join(__dirname, "fixtures", "ok.jpg"));
    photo = await payload.create({
      collection: "media",
      data: { alt: "Auto" },
      file: { data, mimetype: "image/jpeg", name: "puste.jpg", size: data.length },
    });
  });
  afterEach(() => vi.useRealTimers());

  const shell = (collection: "oferty" | "paski" | "realizacje") =>
    payload.create({ collection, data: {} as never, draft: true, user: editor, overrideAccess: false });
  const autosave = (collection: CollectionSlug, id: number, data: Record<string, unknown>) =>
    payload.update({
      collection,
      id,
      data: { ...data, _status: "draft" } as never,
      draft: true,
      autosave: true,
      user: editor,
      overrideAccess: false,
    });
  const publishedOffer = (tytul: string) =>
    payload.create({
      collection: "oferty",
      data: { tytul, zajawka: "Opis.", zdjecie: photo.id, _status: "published" } as never,
      user: editor,
      overrideAccess: false,
    });
  const exists = async (collection: CollectionSlug, id: number) =>
    (await payload.find({ collection, where: { id: { equals: id } }, draft: true, trash: true })).totalDocs === 1;

  const listIds = async (collection: "oferty" | "paski" | "realizacje") => {
    const filter = payload.collections[collection].config.admin.baseFilter as BaseFilter | undefined;
    const req = { payload, user: { ...editor, collection: "uzytkownicy" } } as never;
    const constraint = (await filter?.({ limit: 10, page: 1, req, sort: "" })) ?? null;
    const { docs } = await payload.find({
      collection,
      draft: true,
      pagination: false,
      where: (constraint ?? {}) as Where,
      user: editor,
      overrideAccess: false,
    });
    return docs.map((doc) => doc.id);
  };

  it("lista ofert, pasków i realizacji nie pokazuje nigdy nieopublikowanych szkiców bez tytułu", async () => {
    const empty = { oferty: await shell("oferty"), paski: await shell("paski"), realizacje: await shell("realizacje") };
    const titled = await shell("oferty");
    await autosave("oferty", titled.id, { tytul: "Szkic z tytułem" });
    const live = await publishedOffer("Opublikowana bez tytułu w szkicu");
    await autosave("oferty", live.id, { tytul: "" });
    const titledBar = await shell("paski");
    await autosave("paski", titledBar.id, { tekst: "Pasek w przygotowaniu" });
    const projectWithPhoto = await shell("realizacje");
    await autosave("realizacje", projectWithPhoto.id, { zdjecia: [photo.id] });
    const projectWithCar = await shell("realizacje");
    await autosave("realizacje", projectWithCar.id, { auto: "Mazda MX-5" });
    const offerWithPhoto = await shell("oferty");
    await autosave("oferty", offerWithPhoto.id, { zdjecie: photo.id });
    const barWithLink = await shell("paski");
    await autosave("paski", barWithLink.id, { link: { rodzaj: "podstrona", sciezka: "/voucher" } });

    const offers = await listIds("oferty");
    expect(offers).toContain(offerWithPhoto.id);
    expect(await listIds("realizacje")).toEqual(expect.arrayContaining([projectWithPhoto.id, projectWithCar.id]));
    expect(await listIds("paski")).toContain(barWithLink.id);
    expect(offers).not.toContain(empty.oferty.id);
    expect(offers).toEqual(expect.arrayContaining([titled.id, live.id]));
    const bars = await listIds("paski");
    expect(bars).not.toContain(empty.paski.id);
    expect(bars).toContain(titledBar.id);
    expect(await listIds("realizacje")).not.toContain(empty.realizacje.id);

    const opened = await payload.findByID({ collection: "oferty", id: empty.oferty.id, draft: true, user: editor, overrideAccess: false });
    expect(opened.id).toBe(empty.oferty.id);
  });

  it("codzienne zadanie usuwa nigdy nieopublikowane szkice bez tytułu starsze niż 24 godziny, przed kopią", async () => {
    const oldShell = await shell("oferty");
    const oldBar = await shell("paski");
    const oldProject = await shell("realizacje");
    const oldTitled = await shell("oferty");
    await autosave("oferty", oldTitled.id, { tytul: "Stary szkic z tytułem" });
    const oldLive = await publishedOffer("Stara opublikowana");
    await autosave("oferty", oldLive.id, { tytul: "" });
    const oldPhotoProject = await shell("realizacje");
    await autosave("realizacje", oldPhotoProject.id, { zdjecia: [photo.id] });
    const oldCarProject = await shell("realizacje");
    await autosave("realizacje", oldCarProject.id, { auto: "Mazda MX-5" });
    const unpublished = await publishedOffer("Cofnięta z publikacji");
    await payload.update({
      collection: "oferty",
      id: unpublished.id,
      data: { _status: "draft" } as never,
      user: editor,
      overrideAccess: false,
    });
    await autosave("oferty", unpublished.id, { tytul: "" });

    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 25 * HOUR });
    const freshShell = await shell("oferty");

    const dir = mkdtempSync(path.join(tmpdir(), "kopie-puste-"));
    process.env.BACKUP_LOCAL_DIR = dir;
    let backup: { oferty: { id: number }[] };
    try {
      const res = await backupEndpoint.handler({
        headers: new Headers({ authorization: "Bearer test-cron-secret" }),
        payload,
      } as never);
      expect(res.status).toBe(200);
      const [file] = readdirSync(dir);
      backup = JSON.parse(decryptBackup(readFileSync(path.join(dir, file!)), process.env.BACKUP_KEY!));
    } finally {
      delete process.env.BACKUP_LOCAL_DIR;
      rmSync(dir, { recursive: true, force: true });
    }
    const backedUp = backup.oferty.map((doc) => doc.id);
    expect(backedUp).not.toContain(oldShell.id);
    expect(backedUp).toEqual(expect.arrayContaining([oldTitled.id, freshShell.id]));

    expect(await exists("oferty", oldShell.id)).toBe(false);
    expect(await exists("paski", oldBar.id)).toBe(false);
    expect(await exists("realizacje", oldProject.id)).toBe(false);
    expect(await exists("oferty", oldTitled.id)).toBe(true);
    expect(await exists("oferty", oldLive.id)).toBe(true);
    expect(await exists("oferty", unpublished.id)).toBe(true);
    expect(await exists("oferty", freshShell.id)).toBe(true);
    expect(await exists("realizacje", oldPhotoProject.id)).toBe(true);
    expect(await exists("realizacje", oldCarProject.id)).toBe(true);
  });

  it("błąd sprzątania pustych szkiców nie zatrzymuje kopii", async () => {
    const cleanup = vi.spyOn(payload, "delete").mockRejectedValueOnce(new Error("baza niedostępna"));
    const logged = vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 25 * HOUR });
    await shell("oferty");
    vi.setSystemTime(Date.now() + 25 * HOUR);
    const dir = mkdtempSync(path.join(tmpdir(), "kopie-blad-"));
    process.env.BACKUP_LOCAL_DIR = dir;
    try {
      const res = await backupEndpoint.handler({
        headers: new Headers({ authorization: "Bearer test-cron-secret" }),
        payload,
      } as never);
      expect(res.status).toBe(200);
      expect(readdirSync(dir)).toHaveLength(1);
      expect(cleanup).toHaveBeenCalled();
      expect(logged).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(logged.mock.calls[0])).not.toContain(process.env.BACKUP_KEY!);
    } finally {
      cleanup.mockRestore();
      logged.mockRestore();
      delete process.env.BACKUP_LOCAL_DIR;
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
