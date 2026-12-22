import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Media, User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

const blob = vi.hoisted(() => {
  const url = "https://sklep.public.blob.vercel-storage.com/migawka/tresci.json";
  const store = { body: null as string | null };
  return {
    url,
    store,
    put: vi.fn(async (_path: string, body: string) => {
      store.body = body;
      return { url };
    }),
    head: vi.fn(async () => {
      if (store.body === null) throw new Error("BlobNotFoundError");
      return { url };
    }),
    get: vi.fn(async (_url: string, _options: unknown) =>
      store.body === null ? null : { statusCode: 200, stream: new Response(store.body).body },
    ),
  };
});
vi.mock("@vercel/blob", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@vercel/blob")>()),
  put: blob.put,
  head: blob.head,
  get: blob.get,
}));

import { seed } from "../src/seed";
import {
  SNAPSHOT_PATH,
  buildSnapshot,
  createSnapshotQueue,
  scheduleSnapshot,
  snapshotIdle,
  snapshotTarget,
  writeSnapshot,
  type Snapshot,
} from "../src/lib/snapshot";

const SITE_QUERIES = {
  oferty: "/oferty?where[_status][equals]=published&sort=_order&depth=1&limit=100",
  paski: "/paski?where[_status][equals]=published&sort=_order&depth=1&limit=100",
  realizacje: "/realizacje?where[_status][equals]=published&sort=_order&depth=1&limit=100",
  "strona-glowna": "/globals/strona-glowna?depth=1",
} as const;

const tempDir = () => mkdtempSync(path.join(tmpdir(), "migawka-"));
const readSnapshot = (dir: string) => JSON.parse(readFileSync(path.join(dir, "tresci.json"), "utf8")) as Snapshot;
const titles = (part: unknown, field: string) =>
  ((part as { docs: Record<string, unknown>[] }).docs ?? []).map((doc) => doc[field]);

describe("migawka ostatniej opublikowanej treści", () => {
  let payload: Payload;
  let owner: User;
  let editor: User;
  let siteKey: string;
  let photo: Media;
  let photo2: Media;

  const upload = async (alt: string) => {
    const data = readFileSync(path.join(__dirname, "fixtures", "ok.jpg"));
    return payload.create({
      collection: "media",
      data: { alt },
      file: { data, name: `${randomUUID()}.jpg`, mimetype: "image/jpeg", size: data.length },
      user: editor,
      overrideAccess: false,
    });
  };
  const create = (collection: "oferty" | "paski" | "realizacje", data: Record<string, unknown>) =>
    payload.create({
      collection,
      data: data as never,
      user: editor,
      overrideAccess: false,
      draft: data._status === "draft",
    });

  async function rest(query: string): Promise<unknown> {
    const { REST_GET } = await import("@payloadcms/next/routes");
    const { default: config } = await import("../src/payload.config");
    const pathname = query.split("?")[0]!;
    const res = await REST_GET(config)(
      new Request(`http://localhost:3100/api${query}`, {
        headers: { Authorization: `uzytkownicy API-Key ${siteKey}` },
      }),
      { params: Promise.resolve({ slug: pathname.slice(1).split("/") }) },
    );
    expect(res.status, query).toBe(200);
    return res.json();
  }

  beforeAll(async () => {
    payload = await getTestPayload();
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@migawka.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@migawka.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    siteKey = randomUUID();
    await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "strona@migawka.test",
        password: "Odkurzacz-z-turbina-i-wosk-9",
        rola: "strona",
        enableAPIKey: true,
        apiKey: siteKey,
      },
      user: owner,
      overrideAccess: false,
    });
  });

  afterEach(async () => {
    await snapshotIdle();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    blob.put.mockClear();
    blob.head.mockClear();
    blob.get.mockClear();
    blob.store.body = null;
  });

  it("treść z seedu: migawka ma oferty, realizacje i układ, a plik jest daleko poniżej 4,5 MB", async () => {
    await seed(payload);
    const snapshot = await buildSnapshot(payload);
    const size = Buffer.byteLength(JSON.stringify(snapshot));
    expect(snapshot.version).toBe(1);
    expect(titles(snapshot.oferty, "adres")).toEqual(["voucher-podarunkowy"]);
    expect(titles(snapshot.realizacje, "tytul").length).toBeGreaterThan(0);
    expect((snapshot["strona-glowna"] as { bloki: unknown[] }).bloki.length).toBeGreaterThan(0);
    expect(size).toBeLessThan(1_000_000);
  });

  it("po publikacji oferty i zmianie szkicu paska migawka ma opublikowaną ofertę i nie ma szkicu", async () => {
    const dir = tempDir();
    vi.stubEnv("SNAPSHOT_LOCAL_DIR", dir);
    photo = await upload("Mazda MX-5 po korekcie");
    await snapshotIdle();

    await create("oferty", { tytul: "Oferta jawna", zajawka: "Opis.", zdjecie: photo.id, _status: "published" });
    await create("oferty", { tytul: "Oferta tylko w szkicu", zajawka: "Opis.", zdjecie: photo.id, _status: "draft" });
    const bar = await create("paski", { tekst: "Pasek jawny", _status: "published" });
    await payload.update({
      collection: "paski",
      id: bar.id,
      data: { tekst: "Tajny szkic paska", _status: "draft" } as never,
      draft: true,
      user: editor,
      overrideAccess: false,
    });
    await snapshotIdle();

    const snapshot = readSnapshot(dir);
    expect(snapshot.version).toBe(1);
    expect(Date.parse(snapshot.generatedAt)).not.toBeNaN();
    expect(titles(snapshot.oferty, "tytul")).toContain("Oferta jawna");
    expect(titles(snapshot.paski, "tekst")).toEqual(["Pasek jawny"]);
    const text = JSON.stringify(snapshot);
    expect(text).not.toContain("Tajny szkic paska");
    expect(text).not.toContain("Oferta tylko w szkicu");
  });

  it("każda część ma dokładnie kształt odpowiedzi REST, którą czyta strona (konto strony, depth=1)", async () => {
    const dir = tempDir();
    vi.stubEnv("SNAPSHOT_LOCAL_DIR", dir);
    photo2 = await upload("Wnętrze po praniu");
    const draftOnly = await create("oferty", { tytul: "Szkic w linku", zajawka: "Opis.", zdjecie: photo.id, _status: "draft" });
    await create("paski", { tekst: "Pasek do szkicu oferty", link: { rodzaj: "oferta", oferta: draftOnly.id }, _status: "published" });
    await create("realizacje", {
      tytul: "Korekta i ochrona",
      auto: "Mazda MX-5",
      zdjecia: [photo.id, photo2.id],
      uslugi: [{ nazwa: "Korekta one step" }],
      _status: "published",
    });
    await payload.update({
      collection: "media",
      id: photo2.id,
      data: { deletedAt: new Date().toISOString() } as never,
      user: editor,
      overrideAccess: false,
    });
    await payload.updateGlobal({
      slug: "strona-glowna",
      data: { bloki: [{ blockType: "uslugi", tytul: "Usługi jawne" }], _status: "published" } as never,
      user: editor,
      overrideAccess: false,
    });
    await payload.updateGlobal({
      slug: "strona-glowna",
      data: { bloki: [{ blockType: "uslugi", tytul: "Usługi w szkicu" }], _status: "draft" } as never,
      draft: true,
      user: editor,
      overrideAccess: false,
    });
    await snapshotIdle();

    const snapshot = readSnapshot(dir);
    for (const [key, query] of Object.entries(SITE_QUERIES)) {
      expect(snapshot[key as keyof typeof SITE_QUERIES], key).toEqual(await rest(query));
    }
    const text = JSON.stringify(snapshot);
    expect(text).toContain("Usługi jawne");
    expect(text).not.toContain("Usługi w szkicu");
    expect(text).not.toContain("Szkic w linku");
    expect(text).not.toContain("Wnętrze po praniu");
  });

  it("nieudany zapis migawki nie przerywa zapisu oferty i nie trafia do logu z treścią", async () => {
    const dir = tempDir();
    const file = path.join(dir, "plik");
    writeFileSync(file, "");
    vi.stubEnv("SNAPSHOT_LOCAL_DIR", path.join(file, "migawka"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const offer = await create("oferty", { tytul: "Oferta mimo awarii", zajawka: "Opis.", zdjecie: photo.id, _status: "published" });
    await snapshotIdle();

    const saved = await payload.findByID({ collection: "oferty", id: offer.id, overrideAccess: true });
    expect(saved.tytul).toBe("Oferta mimo awarii");
    const messages = warn.mock.calls.map((call) => call.join(" "));
    expect(messages.some((message) => /migawk/i.test(message))).toBe(true);
    expect(messages.join("\n")).not.toContain("Oferta mimo awarii");
  });

  it("z tokenem Blob: plik migawka/tresci.json, publiczny, bez losowego przyrostka, nadpisywany", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "token-testowy");
    const dir = tempDir();
    vi.stubEnv("SNAPSHOT_LOCAL_DIR", dir);
    expect(snapshotTarget()).toBe("blob");
    const snapshot = await buildSnapshot(payload);
    await writeSnapshot(snapshot);

    expect(SNAPSHOT_PATH).toBe("migawka/tresci.json");
    expect(blob.put).toHaveBeenCalledTimes(1);
    expect(blob.put).toHaveBeenCalledWith("migawka/tresci.json", JSON.stringify(snapshot), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
      contentType: "application/json",
      token: "token-testowy",
    });
    expect(existsSync(path.join(dir, "tresci.json"))).toBe(false);
  });

  it("dwie migawki o tej samej treści dają jeden zapis, zmiana treści kolejny", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "token-testowy");
    await scheduleSnapshot(payload);
    await scheduleSnapshot(payload);
    expect(blob.put).toHaveBeenCalledTimes(1);

    await create("paski", { tekst: "Pasek zmienia migawkę", _status: "published" });
    await snapshotIdle();
    expect(blob.put).toHaveBeenCalledTimes(2);
  });

  it("zapisana migawka różni się od ostatnio zapisanej przez ten proces (inna instancja): zapis", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "token-testowy");
    await scheduleSnapshot(payload);
    const mine = blob.store.body!;
    blob.store.body = JSON.stringify({ ...JSON.parse(mine), paski: { docs: [] } });
    blob.put.mockClear();

    await scheduleSnapshot(payload);
    expect(blob.put).toHaveBeenCalledTimes(1);
    expect(JSON.parse(blob.store.body!).paski).toEqual(JSON.parse(mine).paski);
  });

  it("zapisaną migawkę czyta świeżo, z pominięciem pamięci podręcznej CDN", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "token-testowy");
    await scheduleSnapshot(payload);
    await scheduleSnapshot(payload);
    expect(blob.head).toHaveBeenLastCalledWith("migawka/tresci.json", {
      token: "token-testowy",
      abortSignal: expect.any(AbortSignal),
    });
    const [url, options] = blob.get.mock.calls.at(-1)!;
    expect(url).toMatch(new RegExp(`^${blob.url}\\?v=\\d+$`));
    expect(options).toMatchObject({
      access: "public",
      token: "token-testowy",
      abortSignal: expect.any(AbortSignal),
    });
  });

  it("nieudany odczyt zapisanej migawki nie blokuje zapisu", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "token-testowy");
    await scheduleSnapshot(payload);
    blob.put.mockClear();
    blob.get.mockRejectedValueOnce(new Error("Blob nie odpowiada"));
    await scheduleSnapshot(payload);
    expect(blob.put).toHaveBeenCalledTimes(1);
    blob.put.mockClear();
    blob.store.body = "to nie json";
    await scheduleSnapshot(payload);
    expect(blob.put).toHaveBeenCalledTimes(1);
  });

  it("zawieszony odczyt zapisanej migawki jest przerywany i migawka zostaje zapisana", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "token-testowy");
    await scheduleSnapshot(payload);
    blob.put.mockClear();
    blob.get.mockImplementationOnce(
      (_url, options) =>
        new Promise((_, reject) => {
          const { abortSignal } = options as { abortSignal?: AbortSignal };
          abortSignal?.addEventListener("abort", () => reject(abortSignal.reason), { once: true });
        }),
    );
    const started = performance.now();
    await scheduleSnapshot(payload);
    expect(blob.put).toHaveBeenCalledTimes(1);
    expect(performance.now() - started).toBeLessThan(9000);
  }, 20_000);

  it("zawieszony head jest przerywany błędem AbortError i migawka zostaje zapisana", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "token-testowy");
    await scheduleSnapshot(payload);
    blob.put.mockClear();
    let signal: AbortSignal | undefined;
    blob.head.mockImplementationOnce((...args: unknown[]) => {
      signal = (args[1] as { abortSignal?: AbortSignal }).abortSignal;
      return new Promise<never>(() => {});
    });
    await scheduleSnapshot(payload);
    expect(blob.put).toHaveBeenCalledTimes(1);
    expect(signal?.aborted).toBe(true);
    expect((signal?.reason as Error).name).toBe("AbortError");
  }, 20_000);

  it("lokalnie porównuje z plikiem: ta sama treść bez zapisu, podmieniony plik nadpisany", async () => {
    const dir = tempDir();
    vi.stubEnv("SNAPSHOT_LOCAL_DIR", dir);
    await scheduleSnapshot(payload);
    const first = readSnapshot(dir);
    await scheduleSnapshot(payload);
    expect(readSnapshot(dir).generatedAt).toBe(first.generatedAt);

    writeFileSync(path.join(dir, "tresci.json"), JSON.stringify({ ...first, paski: { docs: [] } }));
    await scheduleSnapshot(payload);
    expect(readSnapshot(dir).paski).toEqual(first.paski);
  });

  it("po nieudanym zapisie ta sama treść jest zapisywana ponownie", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "token-testowy");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await create("paski", { tekst: "Pasek przed awarią", _status: "published" });
    await snapshotIdle();
    blob.put.mockClear();
    blob.put.mockRejectedValueOnce(new Error("Blob leży"));
    await create("paski", { tekst: "Pasek w czasie awarii", _status: "published" });
    await snapshotIdle();
    await scheduleSnapshot(payload);
    expect(blob.put).toHaveBeenCalledTimes(2);
  });

  it("brakujący global albo kolekcja nie ma klucza; istniejące są czytane jak przez stronę", async () => {
    const present = await buildSnapshot(payload);
    expect(present["dane-firmy"]).toMatchObject({ globalType: "dane-firmy" });
    for (const slug of ["o-nas", "voucher", "sklep"]) {
      expect(present[slug as "o-nas"]).toMatchObject({ globalType: slug });
    }
    expect(present["podstrony-uslug"]).toMatchObject({ docs: expect.any(Array) });

    const find = vi.fn(async ({ collection }: { collection: string }) => ({ docs: [collection] }));
    const findGlobal = vi.fn(async ({ slug }: { slug: string }) => ({ globalType: slug }));
    const fake = {
      collections: { "podstrony-uslug": { config: { versions: { drafts: true } } } },
      config: { globals: ["dane-firmy", "o-nas", "voucher", "sklep"].map((slug) => ({ slug })) },
      find,
      findGlobal,
    } as unknown as Payload;
    const full = await buildSnapshot(fake);
    expect(full["dane-firmy"]).toEqual({ globalType: "dane-firmy" });
    expect(full["o-nas"]).toEqual({ globalType: "o-nas" });
    expect(full.voucher).toEqual({ globalType: "voucher" });
    expect(full.sklep).toEqual({ globalType: "sklep" });
    expect(full["podstrony-uslug"]).toEqual({ docs: ["podstrony-uslug"] });
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "podstrony-uslug",
        where: { _status: { equals: "published" } },
        depth: 1,
        draft: false,
        overrideAccess: false,
      }),
    );
    expect(findGlobal).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "dane-firmy", depth: 1, draft: false, overrideAccess: false }),
    );
  });

  it("bez tokena Blob i bez SNAPSHOT_LOCAL_DIR nic nie zapisuje", async () => {
    vi.stubEnv("SNAPSHOT_LOCAL_DIR", "");
    expect(snapshotTarget()).toBeNull();
    await writeSnapshot(await buildSnapshot(payload));
    expect(blob.put).not.toHaveBeenCalled();
  });
});

describe("kolejka zapisów migawki", () => {
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  function counter() {
    let running = 0;
    const state = { calls: 0, maxRunning: 0 };
    const run = vi.fn(async () => {
      state.calls += 1;
      running += 1;
      state.maxRunning = Math.max(state.maxRunning, running);
      await sleep(30);
      running -= 1;
    });
    return { run, state };
  }

  it("seria zmian (np. 10 ofert przestawionych naraz) daje jeden zapis", async () => {
    const { run, state } = counter();
    const queue = createSnapshotQueue({ run, debounceMs: 20 });
    for (let i = 0; i < 10; i++) queue.schedule();
    await queue.idle();
    expect(state.calls).toBe(1);
  });

  it("zmiana w trakcie zapisu: jeden kolejny zapis po nim, nigdy dwa naraz", async () => {
    const { run, state } = counter();
    const queue = createSnapshotQueue({ run, debounceMs: 5 });
    queue.schedule();
    await sleep(15);
    for (let i = 0; i < 5; i++) queue.schedule();
    await queue.idle();
    expect(state.calls).toBe(2);
    expect(state.maxRunning).toBe(1);
  });

  it("czeka, aż zapis redaktora trafi do bazy (koniec transakcji)", async () => {
    const { run, state } = counter();
    const queue = createSnapshotQueue({ run, debounceMs: 5 });
    const req = { transactionID: "tx-1" } as { transactionID?: string };
    queue.schedule(req as never);
    await sleep(60);
    expect(state.calls).toBe(0);
    delete req.transactionID;
    await queue.idle();
    expect(state.calls).toBe(1);
  });

  it("błąd zapisu jest logowany bez szczegółów, a kolejka działa dalej", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const run = vi.fn().mockRejectedValueOnce(new Error("Tajna treść w błędzie")).mockResolvedValue(undefined);
    const queue = createSnapshotQueue({ run, debounceMs: 5 });
    await expect(queue.schedule()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0])).not.toContain("Tajna treść");
    await queue.schedule();
    expect(run).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
});
