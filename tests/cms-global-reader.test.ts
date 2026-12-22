import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cache = vi.hoisted(() => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/cache", () => cache);
const client = vi.hoisted(() => ({ cmsGet: vi.fn(), fetchJson: vi.fn() }));
vi.mock("@/lib/cms/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cms/client")>()),
  cmsGet: client.cmsGet,
  fetchJson: client.fetchJson,
}));

import { CMS_CACHE_LIFE, CMS_FAILURE_CACHE_LIFE } from "@/lib/cms/cache";
import { readCmsResource } from "@/lib/cms/global-reader";

const parse = (json: unknown) => {
  const title = (json as { tytul?: unknown } | null)?.tytul;
  return typeof title === "string" ? title : null;
};
const read = () =>
  readCmsResource({
    tag: "o-nas",
    path: "/globals/o-nas?depth=1",
    draftPath: "/globals/o-nas?depth=1&draft=true",
    snapshotKey: "o-nas",
    parse,
    fallback: "z kodu",
  });
const snapshotWith = (part: unknown) => ({
  version: 1,
  generatedAt: "2026-12-22T11:00:00.000Z",
  oferty: null,
  paski: null,
  realizacje: null,
  "strona-glowna": null,
  "o-nas": part,
});

beforeEach(() => {
  vi.stubEnv("CMS_URL", "https://panel.shinecar44.pl");
  vi.stubEnv("CMS_API_KEY", "klucz-testowy");
  vi.stubEnv("CMS_SNAPSHOT_URL", "https://blob.example/migawka/tresci.json");
  client.cmsGet.mockReset();
  client.fetchJson.mockReset();
  client.fetchJson.mockResolvedValue(snapshotWith({ tytul: "z migawki" }));
  cache.cacheTag.mockClear();
  cache.cacheLife.mockClear();
});
afterEach(() => vi.unstubAllEnvs());

describe("readCmsResource", () => {
  it("poprawna odpowiedź panelu: panel, tag i zwykły czas życia", async () => {
    client.cmsGet.mockResolvedValue({ tytul: "z panelu" });
    expect(await read()).toEqual({ data: "z panelu", source: "panel" });
    expect(client.cmsGet).toHaveBeenCalledWith("/globals/o-nas?depth=1");
    expect(cache.cacheTag).toHaveBeenCalledWith("o-nas");
    expect(cache.cacheLife).toHaveBeenLastCalledWith(CMS_CACHE_LIFE);
  });

  it("panel rzuca: migawka i krótki czas życia", async () => {
    client.cmsGet.mockRejectedValue(new Error("panel leży"));
    expect(await read()).toEqual({ data: "z migawki", source: "migawka" });
    expect(cache.cacheTag).toHaveBeenCalledWith("o-nas");
    expect(cache.cacheLife).toHaveBeenLastCalledWith(CMS_FAILURE_CACHE_LIFE);
  });

  it("zła migawka albo brak w niej klucza: zapas", async () => {
    client.cmsGet.mockResolvedValue(null);
    for (const body of [{ version: 2 }, snapshotWith(undefined), snapshotWith({ tytul: 5 })]) {
      client.fetchJson.mockResolvedValue(body);
      expect(await read()).toEqual({ data: "z kodu", source: "zapas" });
    }
  });

  it("odpowiedź, której parse nie przyjmuje, i brak migawki: zapas", async () => {
    vi.stubEnv("CMS_SNAPSHOT_URL", "");
    client.cmsGet.mockResolvedValue({ inne: true });
    expect(await read()).toEqual({ data: "z kodu", source: "zapas" });
    expect(cache.cacheLife).toHaveBeenLastCalledWith(CMS_FAILURE_CACHE_LIFE);
  });

  it("bez skonfigurowanego panelu nie pyta panelu, zapas ze zwykłym czasem życia", async () => {
    vi.stubEnv("CMS_URL", "");
    vi.stubEnv("CMS_SNAPSHOT_URL", "");
    expect(await read()).toEqual({ data: "z kodu", source: "zapas" });
    expect(client.cmsGet).not.toHaveBeenCalled();
    expect(cache.cacheLife).toHaveBeenLastCalledWith(CMS_CACHE_LIFE);
  });
});
