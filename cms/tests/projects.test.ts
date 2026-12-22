import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Forbidden, type Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  PROJECT_IMAGES_MAX_MESSAGE,
  PROJECT_IMAGES_MIN_MESSAGE,
  PROJECT_SERVICES_MAX_MESSAGE,
  PROJECT_SERVICES_MIN_MESSAGE,
} from "../src/collections/Projects";
import type { Media, User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

type ErrorWithData = { data?: { errors?: { path: string; message: string }[] } };

describe("kolekcja realizacje", () => {
  let payload: Payload;
  let owner: User;
  let editor: User;
  let site: User;
  let photo: Media;

  const base = (extra: Record<string, unknown> = {}) => ({
    tytul: "Korekta i ochrona",
    auto: "Mazda MX-5",
    zdjecia: [photo.id],
    uslugi: [{ nazwa: "Korekta one step" }, { nazwa: "Aplikacja twardego wosku" }],
    _status: "published" as const,
    ...extra,
  });
  const create = (data: Record<string, unknown>, user: User | undefined = editor) =>
    payload.create({
      collection: "realizacje",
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
      data: { email: "wlasciciel@realizacje.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@realizacje.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    site = await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "strona@realizacje.test",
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
      data: { alt: "Mazda MX-5 po korekcie" },
      file: { data, name: "ok.jpg", mimetype: "image/jpeg", size: data.length },
      user: editor,
      overrideAccess: false,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("konfiguracja: kolejność, kosz, szkice, wersje", () => {
    const cfg = payload.collections.realizacje.config;
    expect(cfg.orderable).toBe(true);
    expect(cfg.trash).toBe(true);
    expect(cfg.versions).toMatchObject({ maxPerDoc: 25, drafts: expect.anything() });
    expect(cfg.admin.useAsTitle).toBe("tytul");
    const field = (name: string) => cfg.flattenedFields.find((f) => f.name === name) as Record<string, unknown>;
    expect(field("tytul")).toMatchObject({ type: "text", required: true, maxLength: 60 });
    expect(field("auto")).toMatchObject({ type: "text", required: true, maxLength: 40 });
    expect(field("zdjecia")).toMatchObject({ type: "upload", relationTo: "media", hasMany: true });
    expect(field("uslugi")).toMatchObject({ type: "array" });
    expect(field("naGlownej")).toMatchObject({ type: "checkbox" });
    for (const name of ["tytul", "auto", "zdjecia", "uslugi", "naGlownej"]) {
      expect((field(name).admin as { description?: string } | undefined)?.description, name).toBeTruthy();
    }
  });

  it("redaktor tworzy i publikuje realizację", async () => {
    const doc = await create(base({ tytul: "Mycie i ochrona" }));
    expect(doc._status).toBe("published");
    expect(doc.uslugi?.map((u) => u.nazwa)).toEqual(["Korekta one step", "Aplikacja twardego wosku"]);
    expect(doc.naGlownej).toBe(false);
  });

  it("bez zdjęcia albo bez usług nie przechodzi walidacji, z komunikatem po polsku", async () => {
    expect(await errorsOf(create(base({ zdjecia: [] })))).toEqual([
      expect.objectContaining({ path: "zdjecia", message: PROJECT_IMAGES_MIN_MESSAGE }),
    ]);
    expect(await errorsOf(create(base({ uslugi: [] })))).toEqual([
      expect.objectContaining({ path: "uslugi", message: PROJECT_SERVICES_MIN_MESSAGE }),
    ]);
    expect(PROJECT_IMAGES_MIN_MESSAGE).toBe("Dodaj co najmniej jedno zdjęcie.");
    expect(PROJECT_SERVICES_MIN_MESSAGE).toBe("Dodaj co najmniej jedną usługę.");
  });

  it("limity: do 8 zdjęć i 8 usług, długości tekstów", async () => {
    expect(await errorsOf(create(base({ zdjecia: Array(9).fill(photo.id) })))).toEqual([
      expect.objectContaining({ path: "zdjecia", message: PROJECT_IMAGES_MAX_MESSAGE }),
    ]);
    const nine = Array.from({ length: 9 }, (_, i) => ({ nazwa: `Usługa ${i + 1}` }));
    expect(await errorsOf(create(base({ uslugi: nine })))).toEqual([
      expect.objectContaining({ path: "uslugi", message: PROJECT_SERVICES_MAX_MESSAGE }),
    ]);
    await expect(create(base({ zdjecia: Array(8).fill(photo.id), uslugi: nine.slice(0, 8) }))).resolves.toBeTruthy();
    await expect(create(base({ tytul: "x".repeat(61) }))).rejects.toThrow();
    await expect(create(base({ auto: "x".repeat(41) }))).rejects.toThrow();
    await expect(create(base({ uslugi: [{ nazwa: "x".repeat(81) }] }))).rejects.toThrow();
    await expect(create(base({ uslugi: [{ nazwa: "" }] }))).rejects.toThrow();
  });

  it("strona widzi tylko opublikowane realizacje, draft=true nic nie zmienia, wersji nie czyta", async () => {
    const draft = await create(base({ tytul: "Tajny szkic realizacji", _status: "draft" }));
    const published = await create(base({ tytul: "Jawna realizacja" }));
    await payload.update({
      collection: "realizacje",
      id: published.id,
      data: { tytul: "SZKIC ZMIANY" },
      draft: true,
      user: editor,
      overrideAccess: false,
    });

    for (const draftFlag of [false, true]) {
      const list = await payload.find({
        collection: "realizacje",
        draft: draftFlag,
        user: site,
        overrideAccess: false,
        limit: 200,
      });
      const titles = list.docs.map((d) => d.tytul);
      expect(titles).toContain("Jawna realizacja");
      expect(titles).not.toContain("Tajny szkic realizacji");
      expect(titles).not.toContain("SZKIC ZMIANY");
    }
    const one = await payload.findByID({
      collection: "realizacje",
      id: published.id,
      draft: true,
      user: site,
      overrideAccess: false,
    });
    expect(one.tytul).toBe("Jawna realizacja");
    await expect(
      payload.findByID({ collection: "realizacje", id: draft.id, draft: true, user: site, overrideAccess: false }),
    ).rejects.toThrow();
    await expect(
      payload.findVersions({ collection: "realizacje", user: site, overrideAccess: false }),
    ).rejects.toBeInstanceOf(Forbidden);

    const asEditor = await payload.findByID({
      collection: "realizacje",
      id: published.id,
      draft: true,
      user: editor,
      overrideAccess: false,
    });
    expect(asEditor.tytul).toBe("SZKIC ZMIANY");
  });

  it("uprawnienia: strona nie zapisuje, redaktor przenosi do kosza, ale nie usuwa na stałe", async () => {
    await expect(create(base(), site)).rejects.toBeInstanceOf(Forbidden);
    const doc = await create(base({ tytul: "Do kosza" }));
    const trashed = await payload.update({
      collection: "realizacje",
      id: doc.id,
      data: { deletedAt: new Date().toISOString() },
      user: editor,
      overrideAccess: false,
    });
    expect(trashed.deletedAt).toBeTruthy();
    await expect(
      payload.delete({ collection: "realizacje", id: doc.id, trash: true, user: editor, overrideAccess: false }),
    ).rejects.toBeInstanceOf(Forbidden);
    await payload.delete({ collection: "realizacje", id: doc.id, trash: true, user: owner, overrideAccess: false });
  });

  it("zapis powiadamia stronę tagiem realizacje", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await create(base({ tytul: "Powiadomienie" }));
    const calls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/api/odswiez"));
    expect(calls).toHaveLength(1);
    expect((calls[0] as [string, RequestInit])[1].body).toBe('{"tags":["realizacje"]}');
  });

  it("zdjęcie w koszu: strona dostaje relację bez obiektu (samo id), pozostałe zdjęcia z obiektem", async () => {
    const data = readFileSync(path.join(__dirname, "fixtures", "ok.jpg"));
    const upload = (alt: string) =>
      payload.create({
        collection: "media",
        data: { alt },
        file: { data, name: "ok.jpg", mimetype: "image/jpeg", size: data.length },
        user: editor,
        overrideAccess: false,
      });
    const kept = await upload("Zdjęcie zostaje");
    const gone = await upload("Zdjęcie do kosza");
    const doc = await create(base({ tytul: "Zdjęcie w koszu", zdjecia: [gone.id, kept.id] }));
    await payload.update({
      collection: "media",
      id: gone.id,
      data: { deletedAt: new Date().toISOString() },
      user: editor,
      overrideAccess: false,
    });
    const read = await payload.findByID({ collection: "realizacje", id: doc.id, depth: 1, user: site, overrideAccess: false });
    const images = read.zdjecia ?? [];
    expect(images.filter((img) => typeof img === "object")).toEqual([expect.objectContaining({ id: kept.id })]);
    expect(images.every((img) => typeof img !== "object" || img.id !== gone.id)).toBe(true);
  });

  it("zmiana zdjęcia w bibliotece odświeża też realizacje", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await payload.update({
      collection: "media",
      id: photo.id,
      data: { alt: "Mazda MX-5 po korekcie lakieru" },
      user: editor,
      overrideAccess: false,
    });
    const bodies = fetchMock.mock.calls.map(([, init]) => JSON.parse(String((init as RequestInit).body)) as { tags: string[] });
    expect(bodies.flatMap((b) => b.tags)).toContain("realizacje");
  });
});
