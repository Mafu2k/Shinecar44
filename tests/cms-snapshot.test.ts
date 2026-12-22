import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import offersFixture from "./fixtures/cms-oferty.json";
import barsFixture from "./fixtures/cms-paski.json";
import projectsFixture from "./fixtures/cms-realizacje.json";
import homeFixture from "./fixtures/cms-strona-glowna.json";

const cache = vi.hoisted(() => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/cache", () => cache);
const client = vi.hoisted(() => ({ cmsGet: vi.fn() }));
vi.mock("@/lib/cms/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cms/client")>()),
  cmsGet: client.cmsGet,
}));

import { getBars, getBarsCached } from "@/lib/cms/bars";
import { CMS_CACHE_LIFE, CMS_FAILURE_CACHE_LIFE } from "@/lib/cms/cache";
import { DEFAULT_HOME_LAYOUT, getHomeLayout, getHomeLayoutCached } from "@/lib/cms/home";
import { FALLBACK_OFFERS, getActiveOffers, getOffersCached } from "@/lib/cms/offers";
import { FALLBACK_PROJECTS, getProjects, getProjectsCached } from "@/lib/cms/projects";
import { SNAPSHOT_TAG, SNAPSHOT_TIMEOUT_MS, getSnapshot, snapshotPart } from "@/lib/cms/snapshot";

const NOW = new Date("2026-12-22T12:00:00Z");

function snapshotBody() {
  const offer = { ...structuredClone(offersFixture.docs[0]!), tytul: "Migawka testowa", adres: "migawka-testowa", od: null, do: null };
  const project = { ...structuredClone(projectsFixture.docs[0]!), tytul: "Realizacja z migawki" };
  const bar = { ...structuredClone(barsFixture.docs[0]!), tekst: "Pasek z migawki" };
  return {
    version: 1,
    generatedAt: "2026-12-22T11:00:00.000Z",
    oferty: { ...offersFixture, docs: [offer] },
    paski: { ...barsFixture, docs: [bar] },
    realizacje: { ...projectsFixture, docs: [project] },
    "strona-glowna": {
      ...structuredClone(homeFixture),
      bloki: [
        { id: "m1", blockType: "uslugi", tlo: "czarne", tytul: "Usługi z migawki" },
        { id: "m2", blockType: "oferty", tlo: "czarne", tytul: "Oferty z migawki", liczba: 3 },
      ],
    },
  };
}

type Mode = "ok" | "hang" | "404" | "zly-ksztalt" | "zla-czesc";
let mode: Mode = "ok";
let requests = 0;
let server: Server;
let url: string;

beforeAll(async () => {
  server = createServer((req, res) => {
    requests += 1;
    if (mode === "hang") return;
    if (mode === "404" || req.url !== "/migawka/tresci.json") {
      res.writeHead(404).end();
      return;
    }
    const body =
      mode === "zly-ksztalt"
        ? { version: 2 }
        : mode === "zla-czesc"
          ? { ...snapshotBody(), oferty: "nie lista", realizacje: [], "strona-glowna": [], paski: null }
          : snapshotBody();
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(body));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/migawka/tresci.json`;
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  vi.stubEnv("CMS_URL", "https://panel.shinecar44.pl");
  vi.stubEnv("CMS_API_KEY", "klucz-testowy");
  vi.stubEnv("CMS_SNAPSHOT_URL", url);
  client.cmsGet.mockReset();
  client.cmsGet.mockResolvedValue(null);
  cache.cacheTag.mockClear();
  cache.cacheLife.mockClear();
  mode = "ok";
  requests = 0;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("getSnapshot i snapshotPart", () => {
  it("czyta migawkę z CMS_SNAPSHOT_URL w cache z tagiem migawka", async () => {
    const snapshot = await getSnapshot();
    expect(snapshot?.version).toBe(1);
    expect(cache.cacheTag).toHaveBeenCalledWith(SNAPSHOT_TAG);
    expect(SNAPSHOT_TAG).toBe("migawka");
    expect(cache.cacheLife).toHaveBeenCalledWith(CMS_CACHE_LIFE);
    expect(await snapshotPart("oferty")).toMatchObject({ docs: [{ tytul: "Migawka testowa" }] });
  });

  it("bez CMS_SNAPSHOT_URL (albo z adresem innym niż http) nic nie pobiera", async () => {
    for (const value of ["", "ftp://migawka.example/tresci.json", "nie adres"]) {
      vi.stubEnv("CMS_SNAPSHOT_URL", value);
      expect(await getSnapshot()).toBeNull();
      expect(await snapshotPart("oferty")).toBeNull();
    }
    expect(requests).toBe(0);
  });

  it("brak pliku albo zły kształt: getSnapshot rzuca, snapshotPart daje null", async () => {
    for (const failure of ["404", "zly-ksztalt"] as const) {
      mode = failure;
      await expect(getSnapshot()).rejects.toThrow();
      expect(await snapshotPart("oferty")).toBeNull();
    }
  });

  it("limit czasu migawki to 2 s", async () => {
    expect(SNAPSHOT_TIMEOUT_MS).toBe(2000);
    mode = "hang";
    const started = performance.now();
    expect(await snapshotPart("oferty")).toBeNull();
    const elapsed = performance.now() - started;
    expect(elapsed).toBeGreaterThanOrEqual(1900);
    expect(elapsed).toBeLessThan(2600);
  }, 5000);
});

describe("panel nie odpowiada: migawka przed zapasem", () => {
  it("oferty: getActiveOffers zwraca ofertę z migawki, krótki czas życia, tag oferty", async () => {
    const offers = await getActiveOffers(NOW);
    expect(offers.map((offer) => offer.title)).toEqual(["Migawka testowa"]);
    expect(offers[0]!.image.url).toBe("https://panel.shinecar44.pl/api/media/file/voucher-okladka-6.webp");

    cache.cacheLife.mockClear();
    const result = await getOffersCached();
    expect(result.source).toBe("migawka");
    expect(cache.cacheTag).toHaveBeenCalledWith("oferty");
    expect(cache.cacheLife).toHaveBeenLastCalledWith(CMS_FAILURE_CACHE_LIFE);
  });

  it("układ strony głównej z migawki", async () => {
    const result = await getHomeLayoutCached();
    expect(result.source).toBe("migawka");
    expect(result.data.map((block) => block.id)).toEqual(["m1", "m2"]);
    expect(cache.cacheTag).toHaveBeenCalledWith("strona-glowna");
    expect(cache.cacheLife).toHaveBeenLastCalledWith(CMS_FAILURE_CACHE_LIFE);
    expect((await getHomeLayout()).map((block) => block.id)).toEqual(["m1", "m2"]);
  });

  it("realizacje z migawki", async () => {
    const result = await getProjectsCached();
    expect(result.source).toBe("migawka");
    expect(cache.cacheTag).toHaveBeenCalledWith("realizacje");
    expect(cache.cacheLife).toHaveBeenLastCalledWith(CMS_FAILURE_CACHE_LIFE);
    expect((await getProjects()).map((project) => project.title)).toEqual(["Realizacja z migawki"]);
  });

  it("paski z migawki", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    const result = await getBarsCached();
    expect(result.source).toBe("migawka");
    expect(cache.cacheTag).toHaveBeenCalledWith("paski");
    expect((await getBars()).map((bar) => bar.text)).toEqual(["Pasek z migawki"]);
  });

  it("migawka nie odpowiada w 2 s: zapas, bez błędu", async () => {
    mode = "hang";
    const started = performance.now();
    const [offers, home, projects, bars] = await Promise.all([
      getOffersCached(),
      getHomeLayoutCached(),
      getProjectsCached(),
      getBarsCached(),
    ]);
    expect(performance.now() - started).toBeLessThan(2600);
    expect(offers).toEqual({ data: FALLBACK_OFFERS, source: "zapas" });
    expect(home).toEqual({ data: DEFAULT_HOME_LAYOUT, source: "zapas" });
    expect(projects).toEqual({ data: FALLBACK_PROJECTS, source: "zapas" });
    expect(bars).toEqual({ data: [], source: "zapas" });
    expect(cache.cacheLife.mock.calls.filter(([life]) => life === CMS_FAILURE_CACHE_LIFE)).toHaveLength(4);
  }, 5000);

  it("część migawki w złym kształcie: zapas tej części", async () => {
    mode = "zla-czesc";
    expect(await getOffersCached()).toEqual({ data: FALLBACK_OFFERS, source: "zapas" });
    expect(await getProjectsCached()).toEqual({ data: FALLBACK_PROJECTS, source: "zapas" });
    expect(await getHomeLayoutCached()).toEqual({ data: DEFAULT_HOME_LAYOUT, source: "zapas" });
    expect(await getBarsCached()).toEqual({ data: [], source: "zapas" });
  });

  it("bez CMS_SNAPSHOT_URL: od razu zapas", async () => {
    vi.stubEnv("CMS_SNAPSHOT_URL", "");
    expect(await getOffersCached()).toEqual({ data: FALLBACK_OFFERS, source: "zapas" });
    expect(await getHomeLayoutCached()).toEqual({ data: DEFAULT_HOME_LAYOUT, source: "zapas" });
    expect(requests).toBe(0);
  });

  it("bez skonfigurowanego panelu zapas to stan docelowy: zwykły czas życia, nic do ponawiania", async () => {
    vi.stubEnv("CMS_URL", "");
    vi.stubEnv("CMS_SNAPSHOT_URL", "");
    for (const read of [getOffersCached, getHomeLayoutCached, getProjectsCached, getBarsCached]) {
      cache.cacheLife.mockClear();
      expect((await read()).source).toBe("zapas");
      expect(cache.cacheLife).toHaveBeenLastCalledWith(CMS_CACHE_LIFE);
    }
    expect(client.cmsGet).not.toHaveBeenCalled();
  });

  it("panel odpowiada: migawka nie jest pobierana, zwykły czas życia", async () => {
    client.cmsGet.mockResolvedValue({ ...offersFixture, docs: [] });
    expect(await getOffersCached()).toEqual({ data: [], source: "panel" });
    expect(cache.cacheLife).toHaveBeenCalledTimes(1);
    expect(cache.cacheLife).toHaveBeenCalledWith(CMS_CACHE_LIFE);
    expect(requests).toBe(0);
  });
});
