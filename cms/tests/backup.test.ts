import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Payload } from "payload";
import { backupsToDelete, decryptBackup, encryptBackup } from "../src/lib/backup";
import { backupEndpoint } from "../src/endpoints/backup";
import { signRevalidation } from "../src/lib/sign";
import { getTestPayload } from "./helpers";

const KEY = Buffer.alloc(32, 7).toString("base64");

describe("kopia zapasowa: szyfrowanie", () => {
  it("odszyfrowuje to, co zaszyfrowano", () => {
    const text = '{"oferty":[{"tytul":"Łódź – żółć"}]}';
    expect(decryptBackup(encryptBackup(text, KEY), KEY)).toBe(text);
  });

  it("zmieniony bajt powoduje wyjątek", () => {
    const buf = encryptBackup("tajne", KEY);
    buf[buf.length - 1] = (buf[buf.length - 1] ?? 0) ^ 1;
    expect(() => decryptBackup(buf, KEY)).toThrow();
  });

  it("inny klucz powoduje wyjątek", () => {
    const other = Buffer.alloc(32, 9).toString("base64");
    expect(() => decryptBackup(encryptBackup("tajne", KEY), other)).toThrow();
  });

  it("klucz o złej długości daje czytelny błąd", () => {
    expect(() => encryptBackup("x", Buffer.alloc(16, 1).toString("base64"))).toThrow(/32 bajty/);
  });
});

describe("backupsToDelete", () => {
  const now = new Date("2026-12-21T03:00:00Z");

  it("zwraca tylko kopie starsze niż 30 dni", () => {
    expect(
      backupsToDelete(["kopie/2026-11-20.bin", "kopie/2026-11-21.bin", "kopie/2026-12-20.bin"], now),
    ).toEqual(["kopie/2026-11-20.bin"]);
  });

  it("czyta datę także z nazwy z losowym przyrostkiem", () => {
    expect(
      backupsToDelete(["kopie/2026-11-20-aB3xYz.bin", "kopie/2026-12-20-Qw9.bin"], now),
    ).toEqual(["kopie/2026-11-20-aB3xYz.bin"]);
  });

  it("pomija nazwy, których nie rozpoznaje", () => {
    expect(backupsToDelete(["inne/2020-01-01.bin", "kopie/smieci.bin"], now)).toEqual([]);
  });
});

describe("endpoint /api/kopia", () => {
  const call = (header?: string) =>
    backupEndpoint.handler({
      headers: new Headers(header ? { authorization: header } : {}),
      payload: {} as Payload,
    } as never);

  it("bez nagłówka daje 401", async () => {
    expect((await call()).status).toBe(401);
  });

  it("ze złym tokenem daje 401", async () => {
    expect((await call("Bearer zly")).status).toBe(401);
    expect((await call("Bearer test-cron-secret-x")).status).toBe(401);
  });

  it("najpierw autoryzacja: bez poprawnego nagłówka 401, nawet gdy brakuje konfiguracji", async () => {
    const saved = { key: process.env.BACKUP_KEY, cron: process.env.CRON_SECRET };
    try {
      delete process.env.BACKUP_KEY;
      expect((await call()).status).toBe(401);
      expect((await call("Bearer zly")).status).toBe(401);
      process.env.CRON_SECRET = "";
      for (const header of [undefined, "Bearer ", "Bearer", "Bearer undefined", "Bearer test-cron-secret"]) {
        const res = await call(header);
        expect(res.status).toBe(401);
        expect(await res.text()).toBe("");
      }
      delete process.env.CRON_SECRET;
      expect((await call("Bearer undefined")).status).toBe(401);
    } finally {
      process.env.BACKUP_KEY = saved.key;
      process.env.CRON_SECRET = saved.cron;
    }
  });

  it("bez BACKUP_KEY daje 500 i nic nie zapisuje", async () => {
    const saved = process.env.BACKUP_KEY;
    delete process.env.BACKUP_KEY;
    try {
      const res = await call("Bearer test-cron-secret");
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: "Kopia nie jest skonfigurowana." });
    } finally {
      process.env.BACKUP_KEY = saved;
    }
  });
});

describe("powiadamianie strony", () => {
  let payload: Payload;
  beforeAll(async () => {
    payload = await getTestPayload();
  });
  afterEach(() => vi.restoreAllMocks());

  it("zapis oferty wysyła podpisany POST", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const data = readFileSync(path.join(__dirname, "fixtures", "ok.jpg"));
    const media = await payload.create({
      collection: "media",
      data: { alt: "Auto" },
      file: { data, mimetype: "image/jpeg", name: "ok.jpg", size: data.length },
    });
    fetchMock.mockClear();
    await payload.create({
      collection: "oferty",
      data: {
        tytul: "Oferta testowa powiadomienia",
        zajawka: "Krótki opis",
        zdjecie: media.id,
        _status: "published",
      } as never,
    });
    const calls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/api/odswiez"));
    expect(calls.length).toBeGreaterThan(0);
    const [url, init] = calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:3000/api/odswiez");
    expect(init.method).toBe("POST");
    expect(init.body).toBe('{"tags":["oferty","paski","strona-glowna"]}');
    const headers = init.headers as Record<string, string>;
    const ts = Number(headers["x-shine-timestamp"]);
    expect(Math.abs(ts - Date.now() / 1000)).toBeLessThan(10);
    expect(headers["x-shine-signature"]).toBe(
      signRevalidation('{"tags":["oferty","paski","strona-glowna"]}', "test-revalidate-secret", ts),
    );
    vi.unstubAllGlobals();
  });

  it("błąd sieci nie psuje zapisu", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("sieć leży")));
    const doc = await payload.create({
      collection: "paski",
      data: { tekst: "Pasek testowy", _status: "published" } as never,
    });
    expect(doc.id).toBeTruthy();
    vi.unstubAllGlobals();
  });
});

describe("endpoint /api/kopia: zapis kopii", () => {
  let payload: Payload;
  let dir: string;
  beforeAll(async () => {
    payload = await getTestPayload();
  });
  afterEach(() => {
    delete process.env.BACKUP_LOCAL_DIR;
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it("zapisuje zaszyfrowaną kopię z wersjami roboczymi i kosza, usuwa stare pliki", async () => {
    dir = mkdtempSync(path.join(tmpdir(), "kopie-"));
    process.env.BACKUP_LOCAL_DIR = dir;
    writeFileSync(path.join(dir, "2026-11-01-abc.bin"), "stara");
    writeFileSync(path.join(dir, "notatka.txt"), "zostaje");

    const data = readFileSync(path.join(__dirname, "fixtures", "ok.jpg"));
    const media = await payload.create({
      collection: "media",
      data: { alt: "Zdjęcie do kopii" },
      file: { data, mimetype: "image/jpeg", name: "ok.jpg", size: data.length },
    });
    const offer = await payload.create({
      collection: "oferty",
      data: { tytul: "Oferta opublikowana", zajawka: "Opis", zdjecie: media.id, _status: "published" } as never,
    });
    await payload.update({
      collection: "oferty",
      id: offer.id,
      draft: true,
      data: { tytul: "Nowszy szkic oferty", _status: "draft" } as never,
    });
    const bar = await payload.create({
      collection: "paski",
      data: { tekst: "Pasek z kosza", _status: "published" } as never,
    });
    await payload.update({ collection: "paski", id: bar.id, data: { deletedAt: new Date().toISOString() } as never });
    await payload.updateGlobal({
      slug: "strona-glowna",
      draft: true,
      data: { bloki: [{ blockType: "zacheta", tytul: "Szkic zachęty do kopii" }], _status: "draft" } as never,
    });

    const res = await backupEndpoint.handler({
      headers: new Headers({ authorization: "Bearer test-cron-secret" }),
      payload,
    } as never);
    expect(res.status).toBe(200);

    const files = readdirSync(dir);
    const created = files.filter((f) => /^\d{4}-\d{2}-\d{2}(-.*)?\.bin$/.test(f) && f !== "2026-11-01-abc.bin");
    expect(created).toHaveLength(1);
    expect(files).toContain("notatka.txt");
    expect(existsSync(path.join(dir, "2026-11-01-abc.bin"))).toBe(false);

    const backup = JSON.parse(decryptBackup(readFileSync(path.join(dir, created[0]!)), KEY));
    expect(Object.keys(backup).sort()).toEqual(["dane-firmy", "media", "o-nas", "oferty", "paski", "podstrony-uslug", "realizacje", "sklep", "strona-glowna", "voucher", "wykonano"]);
    expect(JSON.stringify(backup.oferty)).toContain("Nowszy szkic oferty");
    expect(JSON.stringify(backup.paski)).toContain("Pasek z kosza");
    expect(JSON.stringify(backup.media)).toContain("Zdjęcie do kopii");
    expect(JSON.stringify(backup["strona-glowna"])).toContain("Szkic zachęty do kopii");
  });
});
