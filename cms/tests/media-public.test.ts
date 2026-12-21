import { readFileSync } from "node:fs";
import path from "node:path";
import { Forbidden, type Payload, type PayloadRequest } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { blobStorageOptions } from "../src/storage";
import type { Media, User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

const PASSWORD = "Kr0kodyl-na-felgach!";

describe("Vercel Blob", () => {
  it("serwuje pliki bezpośrednio z publicznego Blob", () => {
    expect(blobStorageOptions("token")).toMatchObject({
      enabled: true,
      collections: { media: { disablePayloadAccessControl: true } },
    });
    expect(blobStorageOptions(undefined).enabled).toBe(false);
  });

  it("schemat bazy jest ten sam z Blob i bez niego (pola magazynu zawsze w tabeli media)", () => {
    expect(blobStorageOptions("token").alwaysInsertFields).toBe(true);
    expect(blobStorageOptions(undefined).alwaysInsertFields).toBe(true);
  });
});

describe("pliki zdjęć są publiczne, dokumenty media nie", () => {
  let payload: Payload;
  let photo: Media;
  let session: User;

  beforeAll(async () => {
    vi.stubEnv("TOTP_DISABLED", "0");
    payload = await getTestPayload();
    expect(payload.config.custom?.totp?.pluginOptions.disabled).toBe(false);

    await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@media-publiczne.test", password: PASSWORD, rola: "redaktor" },
    });
    const data = readFileSync(path.join(__dirname, "fixtures", "ok.png"));
    photo = await payload.create({
      collection: "media",
      data: { alt: "Auto" },
      file: { data, name: "publiczne.png", mimetype: "image/png", size: data.length },
      overrideAccess: true,
    });
    const { token } = await payload.login({
      collection: "uzytkownicy",
      data: { email: "redaktor@media-publiczne.test", password: PASSWORD },
    });
    session = (await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })).user as User;
  });

  const read = (pathname: string, isReadingStaticFile: boolean) =>
    payload.collections.media.config.access.read({
      req: { payload, user: null, pathname, url: `http://localhost:3100${pathname}`, headers: new Headers() } as unknown as PayloadRequest,
      isReadingStaticFile,
    });

  it("funkcja dostępu: plik tak, lista i dokument nie", async () => {
    expect(await read("/api/media/file/x.webp", true)).toBe(true);
    expect(await read("/api/media", false)).toBe(false);
    expect(await read("/api/media/1", false)).toBe(false);
    expect(await read("/api/media/file/x.webp", false)).toBe(false);
    expect(await read("/api/media", true)).toBe(false);
    expect(await read("/api/oferty/file/x.webp", true)).toBe(false);
  });

  it("anonimowy GET pliku przez REST działa", async () => {
    const { REST_GET } = await import("@payloadcms/next/routes");
    const { default: config } = await import("../src/payload.config");
    const handler = REST_GET(config);
    const filename = photo.sizes?.w480?.filename ?? photo.filename!;
    const res = await handler(new Request(`http://localhost:3100/api/media/file/${filename}`), {
      params: Promise.resolve({ slug: ["media", "file", filename] }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
  });

  it("anonim nie listuje ani nie czyta dokumentów media", async () => {
    await expect(payload.find({ collection: "media", overrideAccess: false })).rejects.toBeInstanceOf(Forbidden);
    await expect(
      payload.findByID({ collection: "media", id: photo.id, overrideAccess: false }),
    ).rejects.toBeInstanceOf(Forbidden);
    const { REST_GET } = await import("@payloadcms/next/routes");
    const { default: config } = await import("../src/payload.config");
    const res = await REST_GET(config)(new Request("http://localhost:3100/api/media"), {
      params: Promise.resolve({ slug: ["media"] }),
    });
    expect(res.status).toBe(403);
  });

  it("sesja bez kodu TOTP nadal nie czyta dokumentów media", async () => {
    expect(session.hasTotp).toBe(false);
    await expect(
      payload.find({ collection: "media", user: session, overrideAccess: false }),
    ).rejects.toBeInstanceOf(Forbidden);
  });
});
