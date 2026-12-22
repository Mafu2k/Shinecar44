import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { PostgresAdapter } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ROUTE_OPTIONS } from "../src/collections/Bars";
import { getTestPayload } from "./helpers";

const MIGRATIONS_DIR = path.resolve(__dirname, "../src/migrations");
const PASSWORD = "Kr0kodyl-na-felgach!";

function latestSnapshot(): Record<string, unknown> {
  const files = existsSync(MIGRATIONS_DIR)
    ? readdirSync(MIGRATIONS_DIR).filter((file) => file.endsWith(".json")).sort()
    : [];
  const latest = files.at(-1);
  if (!latest) throw new Error(`Brak migracji w ${MIGRATIONS_DIR}. Utwórz je: npm run migrate:create -- nazwa`);
  return JSON.parse(readFileSync(path.join(MIGRATIONS_DIR, latest), "utf8")) as Record<string, unknown>;
}

describe("migracje bazy danych", () => {
  let payload: Payload;

  beforeAll(async () => {
    vi.stubEnv("TOTP_DISABLED", "0");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    vi.stubEnv("PAYLOAD_MIGRATING", "true");
    payload = await getTestPayload();
    const { migrations } = await import("../src/migrations");
    await payload.db.migrate({ migrations: migrations as never });
    vi.stubEnv("PAYLOAD_MIGRATING", "");
  });

  afterAll(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("konfiguracja nie różni się od zapisanych migracji", async () => {
    const db = payload.db as unknown as PostgresAdapter;
    const { generateDrizzleJson, generateMigration, upSnapshot } = db.requireDrizzleKit();
    const after = await generateDrizzleJson(db.schema);
    let before = latestSnapshot() as typeof after;
    if (upSnapshot && Number(before.version) < Number(after.version)) before = upSnapshot(before) as typeof after;
    const statements = await generateMigration(before, after);
    if (statements.length > 0) {
      const routes = statements.some((statement) => /enum_+paski_(v_version_)?(strony|link_sciezka)/.test(statement))
        ? "\nZmieniła się lista podstron (STATIC_ROUTES w src/data/site.ts), z której panel buduje listę stron paska."
        : "";
      throw new Error(
        `Schemat z konfiguracji panelu różni się od migracji w cms/src/migrations.${routes}\n` +
          "Utwórz migrację (w katalogu cms): npm run migrate:create -- opis_zmiany, i dodaj ją do repozytorium.\n" +
          `Brakujące polecenia SQL:\n${statements.join("\n")}`,
      );
    }
    expect(statements).toEqual([]);
  });

  it("w produkcji adapter bazy sam uzupełnia brakujące migracje przy starcie", async () => {
    const { migrations } = await import("../src/migrations");
    expect((payload.db as unknown as { prodMigrations?: unknown }).prodMigrations).toEqual(migrations);
  });

  it("migracje zostały zapisane w bazie", async () => {
    const { docs } = await payload.find({ collection: "payload-migrations", limit: 0 });
    const files = readdirSync(MIGRATIONS_DIR).filter((file) => /^\d.*\.ts$/.test(file));
    expect(docs.map((doc) => `${doc.name}.ts`).sort()).toEqual(files.sort());
  });

  it("na schemacie z migracji działają konta, zdjęcia, oferty i paski", async () => {
    const owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@migracje.test", password: PASSWORD, rola: "wlasciciel" },
    });
    const login = await payload.login({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@migracje.test", password: PASSWORD },
    });
    expect(login.user?.id).toBe(owner.id);

    const photo = await payload.create({
      collection: "media",
      data: { alt: "Zdjęcie testowe" },
      file: {
        data: readFileSync(path.join(__dirname, "fixtures", "ok.jpg")),
        mimetype: "image/jpeg",
        name: "migracje.jpg",
        size: readFileSync(path.join(__dirname, "fixtures", "ok.jpg")).byteLength,
      },
    });
    const offer = await payload.create({
      collection: "oferty",
      data: { tytul: "Oferta z migracji", zajawka: "Opis.", zdjecie: photo.id, _status: "published" } as never,
    });
    await payload.update({
      collection: "oferty",
      id: offer.id,
      data: { tytul: "Oferta z migracji, szkic" },
      draft: true,
    });

    const values = ROUTE_OPTIONS.map((option) => option.value);
    expect(values.length).toBeGreaterThan(5);
    for (const sciezka of values) {
      await payload.create({
        collection: "paski",
        data: { tekst: `Pasek ${sciezka}`, link: { rodzaj: "podstrona", sciezka }, _status: "published" } as never,
      });
    }
    const bar = await payload.create({
      collection: "paski",
      data: { tekst: "Pasek na wybranych", gdzie: "wybrane", strony: values, _status: "published" } as never,
    });
    expect(bar.strony).toEqual(values);

    expect((await payload.count({ collection: "oferty" })).totalDocs).toBe(1);
    expect((await payload.count({ collection: "paski" })).totalDocs).toBe(values.length + 1);
  });
});

describe("wdrożenie na Vercelu uruchamia migracje", () => {
  const read = (file: string) => JSON.parse(readFileSync(path.resolve(__dirname, "..", file), "utf8"));

  it("budowanie najpierw migruje bazę, potem buduje panel", () => {
    const vercel = read("vercel.json") as { buildCommand?: string; ignoreCommand?: string };
    const scripts = (read("package.json") as { scripts: Record<string, string> }).scripts;
    expect(vercel.buildCommand).toBe("npm run vercel-build");
    expect(scripts["vercel-build"]).toBe("npm run migrate && npm run seed:wdrozenie && npm run build");
    expect(scripts.migrate).toMatch(/TOTP_DISABLED= payload migrate$/);
  });

  it("seed przy wdrożeniu działa tylko na żądanie i zawsze w trybie produkcyjnym", () => {
    const scripts = (read("package.json") as { scripts: Record<string, string> }).scripts;
    const seed = scripts["seed:wdrozenie"];
    expect(seed).toMatch(/^if \[ "\$SEED_PRZY_WDROZENIU" = "1" \]; then /);
    expect(seed).toContain("NODE_ENV=production");
    expect(seed).toContain("TOTP_DISABLED= ");
    expect(seed).toContain("SNAPSHOT_LOCAL_DIR= ");
    expect(seed).toMatch(/npm run seed; fi$/);
  });

  it("wdrożenia podglądowe panelu są pomijane, żeby nie migrowały bazy produkcyjnej", () => {
    const vercel = read("vercel.json") as { ignoreCommand?: string };
    expect(vercel.ignoreCommand).toContain('"$VERCEL_ENV" = "production"');
  });
});
