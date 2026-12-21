import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { encryptBackup } from "../src/lib/backup";

const KEY = Buffer.alloc(32, 11).toString("base64");
const dir = mkdtempSync(path.join(tmpdir(), "kopia-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function run(args: string[], key: string) {
  const env = { ...process.env };
  env.BACKUP_KEY = key;
  return spawnSync("npm", ["run", "--silent", "kopia:odszyfruj", "--", ...args], {
    cwd: path.resolve(__dirname, ".."),
    env,
    encoding: "utf8",
  });
}

describe("npm run kopia:odszyfruj", () => {
  const json = JSON.stringify({ oferty: [{ tytul: "Łódź – żółć" }] });
  const enc = path.join(dir, "kopia.bin");
  writeFileSync(enc, encryptBackup(json, KEY));

  it("odszyfrowuje plik do wskazanego JSON-a i nie wypisuje klucza ani treści", () => {
    const out = path.join(dir, "wynik.json");
    const result = run([enc, out], KEY);
    expect(result.status).toBe(0);
    expect(readFileSync(out, "utf8")).toBe(json);
    expect(statSync(out).mode & 0o077).toBe(0);
    expect(result.stdout + result.stderr).not.toContain(KEY);
    expect(result.stdout + result.stderr).not.toContain("Łódź");
  });

  it("zły klucz kończy się błędem i nie tworzy pliku", () => {
    const out = path.join(dir, "zly.json");
    const result = run([enc, out], Buffer.alloc(32, 12).toString("base64"));
    expect(result.status).toBe(1);
    expect(() => statSync(out)).toThrow();
  });

  it("brak klucza lub argumentów daje kod 2", () => {
    expect(run([enc, path.join(dir, "x.json")], "").status).toBe(2);
    expect(run([], KEY).status).toBe(2);
  });
});
