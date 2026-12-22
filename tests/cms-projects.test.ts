import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fixture from "./fixtures/cms-realizacje.json";

const cache = vi.hoisted(() => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/cache", () => cache);
import { GALLERY } from "@/content/gallery";
import {
  FALLBACK_PROJECTS,
  PROJECTS_QUERY,
  PROJECTS_TAG,
  fetchProjects,
  getProjects,
  getProjectsCached,
  parseProjects,
} from "@/lib/cms/projects";

const CMS = "https://panel.shinecar44.pl";
const KEY = "klucz-testowy";

type Doc = (typeof fixture.docs)[number];
const doc = (i: number): Doc => structuredClone(fixture.docs[i]!);
const withDocs = (...docs: unknown[]) => ({ ...fixture, docs });

beforeEach(() => {
  vi.stubEnv("CMS_URL", CMS);
  vi.stubEnv("CMS_API_KEY", KEY);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("parseProjects", () => {
  it("zwraca realizacje w kolejności z panelu, z bezwzględnymi adresami zdjęć", () => {
    const projects = parseProjects(fixture);
    expect(projects.map((p) => p.id)).toEqual(["12", "14"]);
    const [porsche] = projects;
    expect(porsche).toMatchObject({
      id: "12",
      title: "Powłoka ceramiczna i korekta",
      vehicle: "Porsche 911 Carrera",
      services: ["Dwuetapowa korekta lakieru", "Powłoka ceramiczna 3 lata"],
      featured: true,
    });
    expect(porsche!.images).toHaveLength(2);
    expect(porsche!.images[0]).toEqual({
      url: `${CMS}/api/media/file/porsche-przod.webp`,
      alt: "Porsche 911 po korekcie lakieru, przód",
      width: 1200,
      height: 1500,
      focalX: 40,
      focalY: 60,
      sizes: [
        { width: 480, url: `${CMS}/api/media/file/porsche-przod-480x600.webp` },
        { width: 800, url: `${CMS}/api/media/file/porsche-przod-800x1000.webp` },
        { width: 1200, url: `${CMS}/api/media/file/porsche-przod-1200x1500.webp` },
      ],
    });
  });

  it("zdjęcie bez opisu dostaje opis z auta i usługi", () => {
    const [porsche] = parseProjects(fixture);
    expect(porsche!.images[1]!.alt).toBe("Porsche 911 Carrera po usłudze: powłoka ceramiczna i korekta");
  });

  it("pomija realizację, której wszystkie zdjęcia są w koszu; z jednym brakującym zostaje z pozostałymi", () => {
    const projects = parseProjects(fixture);
    expect(projects.find((p) => p.id === "13")).toBeUndefined();
    const volvo = projects.find((p) => p.id === "14");
    expect(volvo!.images.map((img) => img.url)).toEqual([`${CMS}/api/media/file/volvo-bok.webp`]);
    expect(volvo!.featured).toBe(false);
  });

  it("pomija dokument bez tytułu albo auta i usługi bez nazwy", () => {
    const noTitle = { ...doc(0), tytul: "  " };
    const noVehicle = { ...doc(0), auto: null };
    const blankService = { ...doc(0), uslugi: [{ id: "x", nazwa: " " }, { id: "y", nazwa: "Mycie" }] };
    const projects = parseProjects(withDocs(noTitle, noVehicle, blankService));
    expect(projects).toHaveLength(1);
    expect(projects[0]!.services).toEqual(["Mycie"]);
  });

  it("zwraca pustą listę dla odpowiedzi w złym kształcie", () => {
    expect(parseProjects(null)).toEqual([]);
    expect(parseProjects({ docs: "x" })).toEqual([]);
    expect(parseProjects({ docs: [{ id: 1 }] })).toEqual([]);
  });
});

describe("FALLBACK_PROJECTS", () => {
  it("to galeria z src/content/gallery.ts, pierwsza realizacja to Lexus IS", () => {
    expect(FALLBACK_PROJECTS).toHaveLength(GALLERY.length);
    expect(FALLBACK_PROJECTS[0]).toMatchObject({
      vehicle: "Lexus IS",
      title: "Okleina i ochrona",
      featured: true,
    });
    for (const [i, project] of FALLBACK_PROJECTS.entries()) {
      const item = GALLERY[i]!;
      expect(project.services).toEqual(item.services);
      expect(project.featured).toBe(true);
      expect(project.images).toEqual([
        {
          url: item.image,
          alt: `${item.vehicle} po usłudze: ${item.title.toLowerCase()}`,
          width: item.width,
          height: item.height,
          focalX: 50,
          focalY: 50,
          sizes: [],
        },
      ]);
    }
    expect(new Set(FALLBACK_PROJECTS.map((p) => p.id)).size).toBe(FALLBACK_PROJECTS.length);
  });
});

describe("getProjects", () => {
  it("wysyła klucz API, pyta o opublikowane realizacje i idzie przez cache z tagiem realizacje", async () => {
    const fetchMock = vi.fn(async () => Response.json(fixture));
    vi.stubGlobal("fetch", fetchMock);
    expect((await getProjects()).map((p) => p.id)).toEqual(["12", "14"]);
    expect(PROJECTS_TAG).toBe("realizacje");
    expect(PROJECTS_QUERY).toBe("/realizacje?where[_status][equals]=published&sort=_order&depth=1&limit=100");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${CMS}/api${PROJECTS_QUERY}`);
    expect(new Headers(init.headers).get("Authorization")).toBe(`uzytkownicy API-Key ${KEY}`);
    expect(cache.cacheTag).toHaveBeenCalledWith("realizacje");
    expect(cache.cacheLife).toHaveBeenCalledWith({ stale: 60, revalidate: 300, expire: 86400 });
  });

  it("awaria panelu bez migawki: wpis w cache to zapas z galerii z krótkim czasem życia", async () => {
    const failures = [
      vi.fn(async () => { throw new TypeError("fetch failed"); }),
      vi.fn(async () => Response.json({ errors: [] }, { status: 500 })),
      vi.fn(async () => new Response("<html>", { status: 200 })),
      vi.fn(async () => Response.json({ message: "?" })),
    ];
    for (const failure of failures) {
      vi.stubGlobal("fetch", failure);
      cache.cacheLife.mockClear();
      await expect(fetchProjects()).rejects.toThrow();
      expect(await getProjectsCached()).toEqual({ data: FALLBACK_PROJECTS, source: "zapas" });
      expect(cache.cacheLife).toHaveBeenLastCalledWith({ stale: 60, revalidate: 30, expire: 300 });
      const projects = await getProjects();
      expect(projects).toBe(FALLBACK_PROJECTS);
      expect(projects[0]!.vehicle).toBe("Lexus IS");
    }
  });

  it("bez skonfigurowanego panelu zapas jest wynikiem, a nie błędem", async () => {
    vi.stubEnv("CMS_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchProjects()).resolves.toBe(FALLBACK_PROJECTS);
    await expect(getProjectsCached()).resolves.toEqual({ data: FALLBACK_PROJECTS, source: "zapas" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("panel bez realizacji to pusta lista, nie zapas", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ...fixture, docs: [] })));
    expect(await getProjects()).toEqual([]);
  });
});
