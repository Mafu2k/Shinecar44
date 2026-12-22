import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { MEDIA_NOTIFY_TAGS, TOO_LARGE_MESSAGE } from "../src/collections/Media";
import { sniffImage } from "../src/security/image-sniff";
import type { User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

const NOT_IMAGE = "Ten plik nie jest zdjęciem JPG, PNG ani WebP.";
const fixture = (name: string) => readFileSync(path.join(__dirname, "fixtures", name));
const file = (data: Buffer, name: string, mimetype: string) => ({
  data,
  name,
  mimetype,
  size: data.length,
});

describe("sniffImage", () => {
  it("rozpoznaje JPG i PNG po bajtach", async () => {
    expect(await sniffImage(fixture("ok.jpg"))).toBe("image/jpeg");
    expect(await sniffImage(fixture("ok.png"))).toBe("image/png");
    const webp = await sharp(fixture("ok.png")).webp().toBuffer();
    expect(await sniffImage(webp)).toBe("image/webp");
  });
  it("zwraca null dla SVG i tekstu", async () => {
    expect(await sniffImage(fixture("udaje.png"))).toBeNull();
    expect(await sniffImage(fixture("tekst.jpg"))).toBeNull();
  });
});

type FieldLike = {
  type?: string;
  relationTo?: string | string[];
  fields?: FieldLike[];
  tabs?: FieldLike[];
  blocks?: FieldLike[];
};

function linksMedia(fields: FieldLike[] = []): boolean {
  return fields.some((field) => {
    if (field.type === "upload" || field.type === "relationship") {
      const targets = Array.isArray(field.relationTo) ? field.relationTo : [field.relationTo];
      if (targets.includes("media")) return true;
    }
    return linksMedia(field.fields) || linksMedia(field.tabs) || linksMedia(field.blocks);
  });
}

describe("kolekcja media", () => {
  let payload: Payload;
  let owner: User;
  let editor: User;
  let site: User;
  const siteKey = randomUUID();

  const upload = (user: User | undefined, data: Buffer, name: string, mimetype: string, alt = "Auto po myciu") =>
    payload.create({
      collection: "media",
      data: { alt },
      file: file(data, name, mimetype),
      user,
      overrideAccess: user === undefined,
    });

  beforeAll(async () => {
    payload = await getTestPayload();
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@media.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@media.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    site = await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "strona@media.test",
        password: "Odkurzacz-z-turbina-i-wosk-9",
        rola: "strona",
        enableAPIKey: true,
        apiKey: siteKey,
      },
      user: owner,
      overrideAccess: false,
    });
  });

  it("konfiguracja: typy plików, trash, rozmiary", () => {
    const cfg = payload.collections.media.config;
    expect(cfg.upload.mimeTypes).toEqual(["image/jpeg", "image/png", "image/webp"]);
    expect(cfg.trash).toBe(true);
    expect(cfg.upload.imageSizes?.map((s) => [s.name, s.width])).toEqual([
      ["w480", 480],
      ["w800", 800],
      ["w1200", 1200],
      ["w1600", 1600],
      ["w2400", 2400],
    ]);
    expect(cfg.upload.imageSizes?.every((s) => s.withoutEnlargement === true)).toBe(true);
    expect(payload.config.upload.limits?.fileSize).toBe(4_000_000);
  });

  it("zmiana zdjęcia odświeża każdą treść, która może je pokazać", () => {
    const content = [...payload.config.collections, ...payload.config.globals].filter(
      (entity) => !entity.slug.startsWith("payload-") && entity.slug !== "media",
    );
    const usingMedia = content.filter((entity) => linksMedia(entity.fields as FieldLike[])).map((entity) => entity.slug);
    expect(usingMedia).toEqual(expect.arrayContaining(["oferty", "realizacje", "strona-glowna", "podstrony-uslug", "sklep"]));
    expect(MEDIA_NOTIFY_TAGS).toEqual(expect.arrayContaining(usingMedia));
  });

  it("zdjęcie z telefonu: rozmiary WebP bez GPS, oryginał też bez GPS", async () => {
    const original = fixture("ok.jpg");
    expect((await sharp(original).metadata()).exif).toBeDefined();
    const doc = await upload(editor, original, "IMG_0001.jpg", "image/jpeg");
    expect(doc.sizes?.w800?.url).toBeTruthy();
    expect(doc.sizes?.w2400?.width).toBe(1600);

    const dir = path.join(process.cwd(), "media");
    const stored = [doc.filename, doc.sizes?.w480?.filename, doc.sizes?.w800?.filename, doc.sizes?.w1200?.filename, doc.sizes?.w1600?.filename];
    for (const name of stored) {
      if (!name) continue;
      const meta = await sharp(readFileSync(path.join(dir, name))).metadata();
      expect(meta.exif, `EXIF w ${name}`).toBeUndefined();
    }
    const w800 = await sharp(readFileSync(path.join(dir, doc.sizes!.w800!.filename!))).metadata();
    expect(w800.format).toBe("webp");
    expect(w800.width).toBe(800);
    const origStored = readFileSync(path.join(dir, doc.filename!));
    expect(origStored.includes(Buffer.from("TestPhone"))).toBe(false);
    expect(origStored.includes(Buffer.from("GPS"))).toBe(false);
    expect((await sharp(origStored).metadata()).format).toBe("webp");
  });

  it("PNG się wgrywa", async () => {
    const doc = await upload(editor, fixture("ok.png"), "logo.png", "image/png");
    expect(doc.id).toBeDefined();
  });

  it.each([
    ["udaje.png", "image/png"],
    ["tekst.jpg", "image/jpeg"],
  ])("odrzuca plik udający zdjęcie: %s", async (name, mime) => {
    await expect(upload(editor, fixture(name), name, mime)).rejects.toThrow(NOT_IMAGE);
  });

  it("odrzuca plik, którego typ różni się od deklarowanego", async () => {
    await expect(upload(editor, fixture("ok.png"), "x.jpg", "image/jpeg")).rejects.toThrow(NOT_IMAGE);
  });

  it("odrzuca plik powyżej 4 MB", async () => {
    const big = Buffer.concat([fixture("ok.jpg"), Buffer.alloc(4_000_001)]);
    await expect(upload(editor, big, "duze.jpg", "image/jpeg")).rejects.toThrow(TOO_LARGE_MESSAGE);
  });

  it("brak alt blokuje zapis", async () => {
    await expect(
      payload.create({
        collection: "media",
        data: {} as never,
        file: file(fixture("ok.png"), "a.png", "image/png"),
        user: editor,
        overrideAccess: false,
      }),
    ).rejects.toThrow(/Opis zdj/);
  });

  it("alt dłuższy niż 150 znaków jest odrzucony", async () => {
    await expect(upload(editor, fixture("ok.png"), "a.png", "image/png", "a".repeat(151))).rejects.toThrow(/Opis zdj/);
  });

  it("strona tylko czyta, anonim nie czyta", async () => {
    const doc = await upload(editor, fixture("ok.png"), "strona.png", "image/png");
    const siteAuth = await payload.auth({
      headers: new Headers({ Authorization: `uzytkownicy API-Key ${siteKey}` }),
    });
    const siteUser = siteAuth.user as User;
    expect(siteUser.id).toBe(site.id);
    const read = await payload.findByID({ collection: "media", id: doc.id, user: siteUser, overrideAccess: false });
    expect(read.id).toBe(doc.id);
    await expect(upload(siteUser, fixture("ok.png"), "s.png", "image/png")).rejects.toThrow("Nie możesz wykonać tej akcji.");
    await expect(
      payload.delete({ collection: "media", id: doc.id, user: siteUser, overrideAccess: false }),
    ).rejects.toThrow("Nie możesz wykonać tej akcji.");
    await expect(payload.find({ collection: "media", overrideAccess: false })).rejects.toThrow("Nie możesz wykonać tej akcji.");
  });

  describe("kosz", () => {
    const trash = (user: User, id: number | string) =>
      payload.update({
        collection: "media",
        id,
        data: { deletedAt: new Date().toISOString() },
        user,
        overrideAccess: false,
        trash: true,
      });
    const onDisk = (name: string) => existsSync(path.join(process.cwd(), "media", name));

    it("redaktor przenosi do kosza, ale nie usuwa na stałe", async () => {
      const doc = await upload(editor, fixture("ok.png"), "kosz.png", "image/png");
      const moved = await trash(editor, doc.id);
      expect(moved.deletedAt).toBeTruthy();

      const live = await upload(editor, fixture("ok.png"), "zywe.png", "image/png");
      await expect(
        payload.delete({ collection: "media", id: live.id, user: editor, overrideAccess: false }),
      ).rejects.toThrow("Nie możesz wykonać tej akcji.");
      expect(onDisk(live.filename!)).toBe(true);
      expect((await payload.findByID({ collection: "media", id: live.id })).id).toBe(live.id);

      await expect(
        payload.delete({ collection: "media", id: doc.id, user: editor, overrideAccess: false, trash: true }),
      ).rejects.toThrow("Nie możesz wykonać tej akcji.");
      expect(onDisk(doc.filename!)).toBe(true);
      const still = await payload.findByID({ collection: "media", id: doc.id, trash: true });
      expect(still.deletedAt).toBeTruthy();
    });

    it("właściciel przywraca i usuwa na stałe", async () => {
      const doc = await upload(editor, fixture("ok.png"), "wlasc.png", "image/png");
      await trash(editor, doc.id);
      const restored = await payload.update({
        collection: "media",
        id: doc.id,
        data: { deletedAt: null },
        user: owner,
        overrideAccess: false,
        trash: true,
      });
      expect(restored.deletedAt ?? null).toBeNull();

      await payload.delete({ collection: "media", id: doc.id, user: owner, overrideAccess: false });
      expect(onDisk(doc.filename!)).toBe(false);
      await expect(payload.findByID({ collection: "media", id: doc.id, trash: true })).rejects.toThrow();
    });
  });
});
