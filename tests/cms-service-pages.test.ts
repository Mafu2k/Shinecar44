import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fixture from "./fixtures/cms-podstrony-uslug.json";

const cache = vi.hoisted(() => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/cache", () => cache);
const client = vi.hoisted(() => ({ cmsGet: vi.fn() }));
vi.mock("@/lib/cms/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cms/client")>()),
  cmsGet: client.cmsGet,
}));

import { SERVICE_PAGES, servicePage } from "@/content/service-pages";
import { CMS_CACHE_LIFE, CMS_FAILURE_CACHE_LIFE } from "@/lib/cms/cache";
import { getServicePage, getServicePages, getServicePagesCached, parseServicePages } from "@/lib/cms/service-pages";

const [korekta, wnetrze] = fixture.docs;
const parsed = (docs: unknown[], slug: string) => parseServicePages({ docs })!.find((page) => page.slug === slug)!;

beforeEach(() => {
  vi.stubEnv("CMS_URL", "https://panel.shinecar44.pl");
  vi.stubEnv("CMS_API_KEY", "klucz-testowy");
  client.cmsGet.mockReset();
  cache.cacheLife.mockClear();
  cache.cacheTag.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("parser podstron usług", () => {
  it("zawsze zwraca 6 podstron z kodu w tej samej kolejności", () => {
    expect(parseServicePages({ docs: [] })).toEqual(SERVICE_PAGES);
    expect(parseServicePages(fixture)!.map((page) => page.slug)).toEqual(SERVICE_PAGES.map((page) => page.slug));
  });

  it("pola z panelu nadpisują kod, reszta zostaje z kodu", () => {
    const base = servicePage("korekta-lakieru")!;
    expect(parsed(fixture.docs, "korekta-lakieru")).toEqual({
      ...base,
      h1: "Korekta lakieru z panelu",
      lead: "Wstęp korekty z panelu.",
      body: ["Pierwszy akapit korekty z panelu."],
      forWhom: ["Punkt z panelu"],
      steps: [{ title: "Etap z panelu", text: "Opis etapu z panelu." }],
      faq: [{ q: "Pytanie z panelu?", a: "Odpowiedź z panelu." }],
      shopBlurb: "Zachęta korekty z panelu.",
      image: { src: "https://panel.shinecar44.pl/api/media/file/studio.webp", alt: "Korekta z panelu", position: "20% 80%" },
    });
  });

  it("puste etapy, FAQ i „dla kogo” zostają puste, a puste pola i treść wracają do kodu", () => {
    const base = servicePage("czyszczenie-wnetrza")!;
    expect(parsed(fixture.docs, "czyszczenie-wnetrza")).toEqual({
      ...base,
      h1: "Wnętrze z panelu",
      forWhom: [],
      steps: [],
      faq: [],
    });
  });

  it("błędne i za długie pole bierze wartość z kodu, a błędne wiersze znikają", () => {
    const base = servicePage("korekta-lakieru")!;
    const page = parsed(
      [
        {
          ...korekta,
          naglowek: "a".repeat(91),
          wstep: 5,
          zdjecie: 91,
          sklep: "  ",
          dlaKogo: "x",
          etapy: undefined,
          faq: [{ pytanie: "Bez odpowiedzi?" }, null, { pytanie: "Jest?", odpowiedz: "Tak." }],
        },
      ],
      "korekta-lakieru",
    );
    expect(page).toMatchObject({
      h1: base.h1,
      lead: base.lead,
      image: base.image,
      shopBlurb: base.shopBlurb,
      forWhom: base.forWhom,
      steps: base.steps,
      faq: [{ q: "Jest?", a: "Tak." }],
    });
  });

  it("dokument bez adresu albo z obcym adresem jest pominięty", () => {
    const stray = [{ ...wnetrze, adres: undefined }, { ...korekta, adres: "nie-ma" }, null];
    expect(parseServicePages({ docs: stray })).toEqual(SERVICE_PAGES);
  });

  it("obca odpowiedź to brak danych", () => {
    for (const json of [null, [], { errors: [] }, { docs: "x" }]) expect(parseServicePages(json)).toBeNull();
  });
});

describe("odczyt podstron usług", () => {
  it("pyta o opublikowane dokumenty tak jak migawka, z tagiem podstron", async () => {
    client.cmsGet.mockResolvedValue(fixture);
    expect((await getServicePagesCached()).source).toBe("panel");
    expect(client.cmsGet).toHaveBeenCalledWith(
      "/podstrony-uslug?where[_status][equals]=published&depth=1&limit=100&draft=false",
    );
    expect(cache.cacheTag).toHaveBeenCalledWith("podstrony-uslug");
    expect(cache.cacheLife).toHaveBeenCalledWith(CMS_CACHE_LIFE);
    expect((await getServicePage("korekta-lakieru")).h1).toBe("Korekta lakieru z panelu");
  });

  it("awaria panelu daje treść z kodu na krótko", async () => {
    client.cmsGet.mockRejectedValue(new Error("sieć"));
    expect(await getServicePagesCached()).toEqual({ data: SERVICE_PAGES, source: "zapas" });
    expect(cache.cacheLife).toHaveBeenCalledWith(CMS_FAILURE_CACHE_LIFE);
  });

  it("bez panelu zwraca dzisiejsze treści", async () => {
    vi.stubEnv("CMS_URL", "");
    expect(await getServicePages()).toEqual(SERVICE_PAGES);
    expect(await getServicePage("folie-ppf")).toEqual(servicePage("folie-ppf"));
    expect(client.cmsGet).not.toHaveBeenCalled();
  });
});
