import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import oNas from "./fixtures/cms-o-nas.json";
import sklep from "./fixtures/cms-sklep.json";
import voucher from "./fixtures/cms-voucher.json";

const cache = vi.hoisted(() => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/cache", () => cache);
const client = vi.hoisted(() => ({ cmsGet: vi.fn() }));
vi.mock("@/lib/cms/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cms/client")>()),
  cmsGet: client.cmsGet,
}));

import { ABOUT } from "@/content/about";
import { SHOP } from "@/content/shop";
import { VOUCHER } from "@/content/voucher";
import { CMS_CACHE_LIFE, CMS_FAILURE_CACHE_LIFE } from "@/lib/cms/cache";
import {
  FALLBACK_ABOUT,
  FALLBACK_SHOP,
  FALLBACK_VOUCHER,
  getAboutPage,
  getAboutPageCached,
  getShopPage,
  getVoucherPage,
  parseAboutPage,
  parseShopPage,
  parseVoucherPage,
} from "@/lib/cms/pages";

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

describe("parsery stron", () => {
  it("o-nas: pola z dokumentu panelu", () => {
    const page = parseAboutPage(oNas)!;
    expect(page.title).toBe("Studio z Knurowa");
    expect(page.lead).toBe("Wstęp z panelu.");
    expect(page.paragraphs).toEqual(["Pierwszy akapit z panelu.", "Drugi akapit z panelu."]);
    expect(page.pillars).toEqual([{ title: "Spokój", text: "Bez pośpiechu" }]);
    expect(page.headerImage).toMatchObject({ url: "https://panel.shinecar44.pl/api/media/file/studio.webp", focalX: 30, focalY: 70 });
    expect(page.image.alt).toBe("Defender z panelu");
  });

  it("voucher: pola z dokumentu panelu", () => {
    expect(parseVoucherPage(voucher)).toMatchObject({
      badge: "Na święta",
      title: "Voucher z panelu",
      lead: "Wstęp vouchera z panelu.",
      heading: "Nagłówek sekcji z panelu",
      text: "Opis vouchera z panelu.",
      points: ["Punkt pierwszy", "Punkt drugi"],
      note: "Uwaga z panelu.",
      insideCaption: "Podpis z panelu.",
      message: "Chcę voucher z panelu.",
      shopHint: "Zachęta z panelu.",
      homeTitle: "Voucher w bloku z panelu",
      cover: { alt: "Okładka z panelu" },
      inside: { alt: "Wnętrze z panelu" },
    });
  });

  it("sklep: pola z dokumentu panelu", () => {
    expect(parseShopPage(sklep)).toEqual({
      title: "Sklep z panelu",
      tagline: "Hasło z panelu.",
      lead: "Wstęp sklepu z panelu.",
      categories: [
        { name: "Woski", text: "Woski na zimę." },
        { name: "Szampony", text: "Do mycia." },
      ],
      extras: ["Dodatek z panelu"],
      note: "Uwaga sklepu z panelu.",
    });
  });

  it("brakujące, puste i za długie pole bierze wartość z kodu", () => {
    const page = parseVoucherPage({ ...voucher, tytul: "  ", wstep: null, tekst: "a".repeat(601), okladka: 91, uwaga: undefined, znaczek: "" })!;
    expect(page.title).toBe(VOUCHER.title);
    expect(page.lead).toBe(VOUCHER.lead);
    expect(page.text).toBe(VOUCHER.text);
    expect(page.note).toBe(VOUCHER.note);
    expect(page.cover).toEqual(FALLBACK_VOUCHER.cover);
    expect(page.badge).toBeNull();
    expect(page.heading).toBe("Nagłówek sekcji z panelu");
    expect(parseAboutPage({ ...oNas, zdjecie: null, akapity: "x" })).toMatchObject({
      image: FALLBACK_ABOUT.image,
      paragraphs: [...ABOUT.paragraphs],
    });
    expect(parseShopPage({ ...sklep, haslo: 5 })!.tagline).toBe(SHOP.tagline);
  });

  it("pusta lista punktów vouchera daje listę z kodu", () => {
    expect(parseVoucherPage({ ...voucher, punkty: [] })!.points).toEqual([...VOUCHER.points]);
    expect(parseVoucherPage({ ...voucher, punkty: [{ tekst: " " }, null] })!.points).toEqual([...VOUCHER.points]);
  });

  it("kategoria bez nazwy znika, a lista bez żadnej nazwy wraca do kodu", () => {
    const kategorie = [{ nazwa: "", tekst: "Bez nazwy." }, { nazwa: "Woski", tekst: null }];
    expect(parseShopPage({ ...sklep, kategorie })!.categories).toEqual([{ name: "Woski", text: null }]);
    expect(parseShopPage({ ...sklep, kategorie: [{ tekst: "x" }] })!.categories).toEqual(FALLBACK_SHOP.categories);
  });

  it("usunięte wyróżniki i dodatki zostają puste", () => {
    expect(parseAboutPage({ ...oNas, filary: [] })!.pillars).toEqual([]);
    expect(parseShopPage({ ...sklep, dodatki: [] })!.extras).toEqual([]);
  });

  it("nigdy niezapisany albo nieopublikowany global to strona z kodu, obca odpowiedź to brak danych", () => {
    expect(parseAboutPage({ globalType: "o-nas" })).toEqual(FALLBACK_ABOUT);
    expect(parseVoucherPage({ globalType: "voucher", punkty: [] })).toEqual(FALLBACK_VOUCHER);
    expect(parseShopPage({ globalType: "sklep", kategorie: [], dodatki: [] })).toEqual(FALLBACK_SHOP);
    for (const parse of [parseAboutPage, parseVoucherPage, parseShopPage]) {
      expect(parse(null)).toBeNull();
      expect(parse({ errors: [] })).toBeNull();
      expect(parse([])).toBeNull();
    }
  });
});

describe("odczyt stron", () => {
  it("pyta panel o globale z ich tagami", async () => {
    client.cmsGet.mockResolvedValue(oNas);
    const result = await getAboutPageCached();
    expect(result.source).toBe("panel");
    expect(client.cmsGet).toHaveBeenCalledWith("/globals/o-nas?depth=1");
    expect(cache.cacheTag).toHaveBeenCalledWith("o-nas");
    expect(cache.cacheLife).toHaveBeenCalledWith(CMS_CACHE_LIFE);
    client.cmsGet.mockResolvedValue(voucher);
    expect((await getVoucherPage()).title).toBe("Voucher z panelu");
    expect(client.cmsGet).toHaveBeenCalledWith("/globals/voucher?depth=1");
    expect(cache.cacheTag).toHaveBeenCalledWith("voucher");
    client.cmsGet.mockResolvedValue(sklep);
    expect((await getShopPage()).title).toBe("Sklep z panelu");
    expect(client.cmsGet).toHaveBeenCalledWith("/globals/sklep?depth=1");
    expect(cache.cacheTag).toHaveBeenCalledWith("sklep");
  });

  it("awaria panelu daje treść z kodu na krótko", async () => {
    client.cmsGet.mockRejectedValue(new Error("sieć"));
    expect(await getAboutPageCached()).toEqual({ data: FALLBACK_ABOUT, source: "zapas" });
    expect(cache.cacheLife).toHaveBeenCalledWith(CMS_FAILURE_CACHE_LIFE);
  });

  it("bez panelu strony zwracają dzisiejsze treści", async () => {
    vi.stubEnv("CMS_URL", "");
    expect(await getAboutPage()).toMatchObject({
      title: "Z pasji, nie z przypadku",
      lead: "Pasja i profesjonalizm w każdym detalu",
      headerImage: { url: "/zdjecia/polerki-hero.webp" },
      image: { url: "/zdjecia/defender.webp", alt: "Czarny Land Rover Defender w studiu SHINE CAR 44", width: 2000, height: 1500 },
    });
    expect(await getVoucherPage()).toMatchObject({
      badge: null,
      title: "Voucher podarunkowy",
      heading: "Prezent dla kogoś, kto kocha swoje auto",
      homeTitle: "Podaruj detailing",
      cover: { url: "/zdjecia/voucher-okladka.webp" },
      inside: { url: "/zdjecia/voucher-srodek.webp" },
    });
    expect(await getShopPage()).toMatchObject({
      title: "Sklep SHINE CAR 44",
      tagline: "Shine. Protect. Repeat.",
      note: "Zamówienia, płatności i dostawy obsługuje sklep.",
    });
    expect(client.cmsGet).not.toHaveBeenCalled();
  });
});
