import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COMPANY_PHONE_HREF } from "@/content/company";
import fixture from "./fixtures/cms-strona-glowna.json";

const cache = vi.hoisted(() => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/cache", () => cache);
const client = vi.hoisted(() => ({ cmsGet: vi.fn() }));
vi.mock("@/lib/cms/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cms/client")>()),
  cmsGet: client.cmsGet,
}));

import { HOME } from "@/content/home";
import { FALLBACK_PROJECTS, type Project } from "@/lib/cms/projects";
import {
  DEFAULT_HOME_LAYOUT,
  HOME_CACHE_LIFE,
  HOME_FAILURE_CACHE_LIFE,
  HOME_QUERY,
  HOME_TAG,
  fetchHomeLayout,
  getHomeLayout,
  getHomeLayoutCached,
  headingIds,
  parseHomeLayout,
  pickHomeProjects,
  type HomeBlock,
} from "@/lib/cms/home";
import { isLinkActive } from "@/lib/cms/link";

const CMS = "https://panel.shinecar44.pl";
const KEY = "klucz-testowy";

type Raw = (typeof fixture.bloki)[number];
const withBlocks = (...bloki: unknown[]) => ({ ...structuredClone(fixture), bloki });
const of = <T extends HomeBlock["type"]>(blocks: HomeBlock[], type: T) =>
  blocks.find((b) => b.type === type) as Extract<HomeBlock, { type: T }>;

beforeEach(() => {
  vi.stubEnv("CMS_URL", CMS);
  vi.stubEnv("CMS_API_KEY", KEY);
  client.cmsGet.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("parseHomeLayout", () => {
  it("zachowuje kolejność, pomija ukryte, nieznane i nagłówek bez zdjęcia", () => {
    const blocks = parseHomeLayout(fixture);
    expect(blocks.map((b) => b.type)).toEqual([
      "hero",
      "services",
      "about",
      "projects",
      "cta",
      "offers",
      "voucher",
      "shop",
      "tiles",
      "tiles",
      "imageText",
      "banner",
    ]);
    expect(blocks.map((b) => b.id)).not.toContain("blok-opinie-ukryte");
    expect(blocks.map((b) => b.id)).not.toContain("blok-naglowek-bez-zdjecia");
  });

  it("nagłówek: zdjęcie z panelu, punkt ostrości, przyciski bez niebezpiecznego linku", () => {
    const hero = of(parseHomeLayout(fixture), "hero");
    expect(hero).toMatchObject({
      id: "blok-naglowek",
      background: "czarne",
      title: "Lakier jak\nz salonu",
      subtitle: "Studio detailingu w Knurowie",
      description: "Korekta, ceramika i folie PPF.",
      imagePosition: { mobile: "30% 70%", desktop: "30% 70%" },
    });
    expect(hero.image.url).toBe(`${CMS}/api/media/file/hala.webp`);
    expect(hero.image.alt).toBe("Hala studia z autem na podnośniku");
    expect(hero.buttons).toEqual([
      { kind: "telefon", href: COMPANY_PHONE_HREF, label: null },
      {
        kind: "oferta",
        href: "/oferty/zimowa-ceramika",
        label: "Zimowa oferta",
        startsAt: "2026-12-01T00:00:00.000Z",
        endsAt: "2027-01-31T23:00:00.000Z",
      },
    ]);
  });

  it("pozostałe bloki: tytuły, liczby, układ, tło i wartości domyślne", () => {
    const blocks = parseHomeLayout(fixture);
    expect(of(blocks, "services")).toEqual({
      id: "blok-uslugi",
      type: "services",
      background: "czarne",
      title: "Co robimy",
    });
    expect(of(blocks, "about")).toEqual({
      id: "blok-o-nas",
      type: "about",
      background: "ciemne",
      image: null,
      title: "Kim jesteśmy",
      paragraphs: ["Pierwszy akapit.", "Drugi akapit."],
      pillars: [
        { title: "Sprzęt", text: "Najnowszy" },
        { title: "Chemia", text: null },
      ],
      button: { kind: "adres", href: "https://www.instagram.com/shine_car44/", label: null },
    });
    expect(of(blocks, "projects")).toMatchObject({ background: "sciana", title: "Nasze auta", count: 2, layout: "even" });
    expect(of(blocks, "cta")).toMatchObject({
      background: "czarne",
      title: "Zadzwoń po termin",
      text: "Oddzwonimy jeszcze dziś.",
    });
    expect(of(blocks, "offers")).toMatchObject({ background: "czarne", title: HOME.offers.title, count: 2 });
    expect(of(blocks, "voucher")).toEqual({ id: "blok-voucher", type: "voucher", background: "ciemne" });
    expect(of(blocks, "shop")).toEqual({ id: "blok-sklep", type: "shop", background: "ciemne" });
  });

  it("tło spoza wariantów bloku wraca do domyślnego, liczby poza zakresem do domyślnych", () => {
    const raw = fixture.bloki as Raw[];
    const blocks = parseHomeLayout(
      withBlocks(
        { ...raw.find((b) => b.blockType === "uslugi"), tlo: "sciana" },
        { ...raw.find((b) => b.blockType === "zacheta"), tlo: "czerwone" },
        { ...raw.find((b) => b.blockType === "oferty"), liczba: 99 },
        { ...raw.find((b) => b.blockType === "realizacje"), liczba: 1, uklad: "krzywo" },
      ),
    );
    expect(blocks.map((b) => b.background)).toEqual(["ciemne", "czerwone", "czarne", "sciana"]);
    expect(of(blocks, "offers").count).toBe(HOME.offers.count);
    expect(of(blocks, "projects")).toMatchObject({ count: HOME.projects.count, layout: "staggered" });
  });

  it("blok „O nas” bez żadnego akapitu jest pomijany; zły kształt odpowiedzi daje pustą listę", () => {
    const about = (fixture.bloki as Raw[]).find((b) => b.blockType === "o-nas")!;
    expect(parseHomeLayout(withBlocks({ ...about, akapity: [{ tekst: " " }] }))).toEqual([]);
    expect(parseHomeLayout(null)).toEqual([]);
    expect(parseHomeLayout({ bloki: "nie lista" })).toEqual([]);
    expect(parseHomeLayout(withBlocks(null, 5, { blockType: "naglowek" }))).toEqual([]);
  });

  it("układ z samymi ukrytymi blokami daje pustą listę, a getHomeLayout układ domyślny", async () => {
    const hidden = withBlocks(...(fixture.bloki as Raw[]).map((b) => ({ ...b, ukryty: true })));
    expect(parseHomeLayout(hidden)).toEqual([]);
    client.cmsGet.mockResolvedValue(hidden);
    expect(await getHomeLayout()).toBe(DEFAULT_HOME_LAYOUT);
  });
});

describe("nowe bloki: kafelki, zdjęcie z tekstem, baner", () => {
  const tilesOf = (blocks: HomeBlock[]) =>
    blocks.filter((b): b is Extract<HomeBlock, { type: "tiles" }> => b.type === "tiles");

  it("mozaika: kafelek ze zdjęciem w koszu pominięty, rozmiar z panelu, zły rozmiar to zwykły", () => {
    const [mosaic] = tilesOf(parseHomeLayout(fixture));
    expect(mosaic).toMatchObject({
      id: "blok-kafelki-mozaika",
      type: "tiles",
      background: "sciana",
      title: "Czym się zajmujemy",
      layout: "mosaic",
    });
    expect(mosaic!.tiles.map((t) => t.title)).toEqual(["Powłoki ceramiczne", "Pranie wnętrza", "Folia PPF"]);
    expect(mosaic!.tiles.map((t) => t.size)).toEqual(["wide", "tall", "normal"]);
    const [first, second, third] = mosaic!.tiles;
    expect(first!.image).toMatchObject({ url: `${CMS}/api/media/file/ceramika.webp`, alt: "Powłoka ceramiczna na masce", focalX: 40, focalY: 30 });
    expect(first!.text).toBe("Twarda warstwa ochronna na lata.");
    expect(first!.link).toEqual({ kind: "podstrona", href: "/uslugi", label: null });
    expect(second!.link).toMatchObject({ kind: "oferta", href: "/oferty/zimowa-ceramika", endsAt: "2027-01-31T23:00:00.000Z" });
    expect(second!.text).toBeNull();
    expect(third!.link).toBeNull();
  });

  it("rozmiar kafelka poza mozaiką jest ignorowany", () => {
    const [, columns] = tilesOf(parseHomeLayout(fixture));
    expect(columns).toMatchObject({ id: "blok-kafelki-kolumny", layout: "columns-2", title: null, background: "ciemne" });
    expect(columns!.tiles.map((t) => t.size)).toEqual(["normal", "normal"]);
    expect(columns!.tiles[1]!.link).toEqual({ kind: "telefon", href: COMPANY_PHONE_HREF, label: null });
  });

  it("blok kafelków z mniej niż 2 poprawnymi kafelkami jest pomijany", () => {
    expect(parseHomeLayout(fixture).map((b) => b.id)).not.toContain("blok-kafelki-za-malo");
    const mosaic = (fixture.bloki as Raw[]).find((b) => b.id === "blok-kafelki-mozaika") as Raw & { kafelki: unknown[] };
    const oneLeft = { ...mosaic, kafelki: mosaic.kafelki.slice(0, 2) };
    expect(parseHomeLayout(withBlocks(oneLeft))).toEqual([]);
    expect(parseHomeLayout(withBlocks({ ...mosaic, kafelki: null }))).toEqual([]);
  });

  it("układ spoza listy to trzy kolumny, a więcej niż 12 kafelków jest przycinane", () => {
    const columns = (fixture.bloki as Raw[]).find((b) => b.id === "blok-kafelki-kolumny") as Raw & { kafelki: unknown[] };
    const many = Array.from({ length: 14 }, (_, i) => ({ ...(columns.kafelki[0] as object), id: `n${i}` }));
    const [block] = tilesOf(parseHomeLayout(withBlocks({ ...columns, uklad: "kolumny-9", kafelki: many })));
    expect(block!.layout).toBe("columns-3");
    expect(block!.tiles).toHaveLength(12);
  });

  it("zdjęcie z tekstem: strona, akapity bez pustych, przycisk z napisem", () => {
    const block = of(parseHomeLayout(fixture), "imageText");
    expect(block).toMatchObject({
      id: "blok-zdjecie-z-tekstem",
      background: "sciana",
      side: "right",
      title: "Jak pracujemy",
      paragraphs: ["Najpierw oględziny.", "Potem wycena."],
      button: { kind: "podstrona", href: "/kontakt", label: "Umów oględziny" },
    });
    expect(block.image).toMatchObject({ alt: "Studio od środka", focalX: 20, focalY: 60 });
    const raw = (fixture.bloki as Raw[]).find((b) => b.id === "blok-zdjecie-z-tekstem")!;
    const noPhoto = of(parseHomeLayout(withBlocks({ ...raw, zdjecie: 99, strona: "gora" })), "imageText");
    expect(noPhoto).toMatchObject({ image: null, side: "left" });
    expect(parseHomeLayout(withBlocks({ ...raw, akapity: [{ tekst: "" }] }))).toEqual([]);
    expect(parseHomeLayout(withBlocks({ ...raw, tytul: " " }))).toEqual([]);
  });

  it("baner: zdjęcie, hasło, opis i przycisk do oferty; baner bez zdjęcia jest pomijany", () => {
    const blocks = parseHomeLayout(fixture);
    expect(blocks.map((b) => b.id)).not.toContain("blok-baner-w-koszu");
    const banner = of(blocks, "banner");
    expect(banner).toMatchObject({
      id: "blok-baner",
      background: "czarne",
      headline: "Zima nie musi boleć",
      description: "Zabezpiecz lakier przed solą.",
      button: { kind: "oferta", href: "/oferty/zimowa-ceramika", label: "Sprawdź ofertę" },
    });
    expect(banner.image).toMatchObject({ url: `${CMS}/api/media/file/zima.webp`, focalX: 70, focalY: 40 });
    const raw = (fixture.bloki as Raw[]).find((b) => b.id === "blok-baner")!;
    expect(parseHomeLayout(withBlocks({ ...raw, haslo: "" }))).toEqual([]);
  });

  it("identyfikatory nagłówków nowych bloków", () => {
    const blocks = parseHomeLayout(fixture);
    const ids = headingIds(blocks);
    expect(ids.slice(-4)).toEqual(["kafelki-tytul", "kafelki-tytul-2", "zdjecie-tekst-tytul", "baner-tytul"]);
  });
});

describe("DEFAULT_HOME_LAYOUT", () => {
  it("ma dzisiejsze sekcje w dzisiejszej kolejności", () => {
    expect(DEFAULT_HOME_LAYOUT.map((b) => b.type)).toEqual([
      "hero",
      "services",
      "offers",
      "about",
      "projects",
      "cta",
      "reviews",
      "voucher",
      "shop",
    ]);
    expect(DEFAULT_HOME_LAYOUT.map((b) => b.background)).toEqual([
      "czarne",
      "ciemne",
      "czarne",
      "sciana",
      "ciemne",
      "czerwone",
      "sciana",
      "ciemne",
      "ciemne",
    ]);
  });

  it("ma dzisiejsze teksty i zdjęcia z public/zdjecia", () => {
    const hero = of(DEFAULT_HOME_LAYOUT, "hero");
    expect(hero).toMatchObject({
      title: "Każde auto\njak własne.",
      subtitle: "Auto detailing w Knurowie",
      imagePosition: { mobile: "62% center", desktop: "center" },
    });
    expect(hero.image).toMatchObject({ url: "/zdjecia/polerki-hero.webp", width: 2400, height: 1309, sizes: [] });
    expect(hero.buttons).toEqual([
      { kind: "telefon", href: COMPANY_PHONE_HREF, label: "Zadzwoń" },
      { kind: "podstrona", href: "/kalkulator", label: "Sprawdź cenę" },
    ]);
    expect(of(DEFAULT_HOME_LAYOUT, "services").title).toBe("Od prania foteli po folię na lakier");
    expect(of(DEFAULT_HOME_LAYOUT, "offers")).toMatchObject({ title: "Oferty specjalne", count: 3 });
    const about = of(DEFAULT_HOME_LAYOUT, "about");
    expect(about.image?.url).toBe("/zdjecia/studio.webp");
    expect(about.title).toBe("Pasja i profesjonalizm w każdym detalu");
    expect(about.button).toEqual({ kind: "podstrona", href: "/o-nas", label: null });
    expect(of(DEFAULT_HOME_LAYOUT, "projects")).toMatchObject({ title: "Ostatnio w studiu", count: 4, layout: "staggered" });
    expect(of(DEFAULT_HOME_LAYOUT, "cta").title).toBe("Policz orientacyjną cenę dla swojego auta");
  });
});

describe("odczyt układu", () => {
  it("pyta panel o opublikowany global z tagiem strona-glowna", async () => {
    client.cmsGet.mockResolvedValue(fixture);
    const result = await getHomeLayoutCached();
    expect(client.cmsGet).toHaveBeenCalledWith(HOME_QUERY);
    expect(HOME_QUERY).toBe("/globals/strona-glowna?depth=1");
    expect(HOME_TAG).toBe("strona-glowna");
    expect(cache.cacheTag).toHaveBeenCalledWith("strona-glowna");
    expect(cache.cacheLife).toHaveBeenCalledTimes(1);
    expect(cache.cacheLife).toHaveBeenCalledWith(HOME_CACHE_LIFE);
    expect(HOME_CACHE_LIFE).toEqual({ stale: 60, revalidate: 300, expire: 86400 });
    expect(result.source).toBe("panel");
    expect(result.data[0]!.type).toBe("hero");
    expect(await getHomeLayout()).toEqual(result.data);
  });

  it("awaria panelu: wynik z cache to zapas z krótkim czasem życia, a nie błąd", async () => {
    for (const failure of [
      () => client.cmsGet.mockResolvedValue(null),
      () => client.cmsGet.mockResolvedValue("nie obiekt"),
      () => client.cmsGet.mockRejectedValue(new Error("sieć")),
    ]) {
      failure();
      cache.cacheLife.mockClear();
      cache.cacheTag.mockClear();
      await expect(fetchHomeLayout()).rejects.toThrow();
      const result = await getHomeLayoutCached();
      expect(result).toEqual({ data: DEFAULT_HOME_LAYOUT, source: "zapas" });
      expect(cache.cacheTag).toHaveBeenCalledWith("strona-glowna");
      expect(cache.cacheLife).toHaveBeenLastCalledWith(HOME_FAILURE_CACHE_LIFE);
      expect(await getHomeLayout()).toBe(DEFAULT_HOME_LAYOUT);
    }
  });

  it("krótki czas życia zapasu nie wyrzuca strony z prerenderu", () => {
    expect(HOME_FAILURE_CACHE_LIFE.revalidate).toBe(30);
    expect(HOME_FAILURE_CACHE_LIFE.revalidate).toBeGreaterThan(0);
    expect(HOME_FAILURE_CACHE_LIFE.expire).toBeGreaterThanOrEqual(300);
    expect(HOME_FAILURE_CACHE_LIFE.expire).toBeLessThan(HOME_CACHE_LIFE.expire);
    expect(HOME_FAILURE_CACHE_LIFE.stale).toBeGreaterThanOrEqual(30);
  });

  it("nieopublikowany global (pusty dokument) daje układ domyślny", async () => {
    client.cmsGet.mockResolvedValue({ globalType: "strona-glowna" });
    expect(await getHomeLayout()).toBe(DEFAULT_HOME_LAYOUT);
  });

  it("bez skonfigurowanego panelu: układ domyślny bez zapytania", async () => {
    vi.stubEnv("CMS_URL", "");
    expect(await fetchHomeLayout()).toBe(DEFAULT_HOME_LAYOUT);
    expect(client.cmsGet).not.toHaveBeenCalled();
  });
});

describe("pomocnicze", () => {
  const project = (id: string, featured: boolean): Project => ({ ...FALLBACK_PROJECTS[0]!, id, featured });

  it("realizacje na głównej: najpierw zaznaczone, potem pozostałe, każde w kolejności z panelu, najwyżej liczba", () => {
    const list = [project("a", false), project("b", true), project("c", false), project("d", true), project("e", true)];
    expect(pickHomeProjects(list, 2).map((p) => p.id)).toEqual(["b", "d"]);
    expect(pickHomeProjects(list, 4).map((p) => p.id)).toEqual(["b", "d", "e", "a"]);
    expect(pickHomeProjects(list, 8).map((p) => p.id)).toEqual(["b", "d", "e", "a", "c"]);
    const two = [project("a", false), project("b", true), project("c", false), project("d", true)];
    expect(pickHomeProjects(two, 4).map((p) => p.id)).toEqual(["b", "d", "a", "c"]);
    const none = list.map((p) => ({ ...p, featured: false }));
    expect(pickHomeProjects(none, 2).map((p) => p.id)).toEqual(["a", "b"]);
    expect(pickHomeProjects([], 4)).toEqual([]);
  });

  it("identyfikatory nagłówków są dzisiejsze i unikalne przy powtórzonych blokach", () => {
    const blocks = [
      ...DEFAULT_HOME_LAYOUT,
      { id: "x", type: "services", background: "ciemne", title: "Drugie usługi" },
      { id: "y", type: "reviews", background: "sciana" },
    ] as HomeBlock[];
    expect(headingIds(blocks)).toEqual([
      null,
      "uslugi-tytul",
      "oferty-tytul",
      "pasja-tytul",
      "realizacje-tytul",
      null,
      "opinie-tytul",
      "voucher-tytul",
      "sklep-tytul",
      "uslugi-tytul-2",
      "opinie-tytul-2",
    ]);
  });

  it("link do oferty działa tylko w jej oknie; inne linki zawsze", () => {
    const offer = of(parseHomeLayout(fixture), "hero").buttons[1]!;
    expect(isLinkActive(offer, new Date("2026-12-21T12:00:00Z"))).toBe(true);
    expect(isLinkActive(offer, new Date("2026-11-30T12:00:00Z"))).toBe(false);
    expect(isLinkActive(offer, new Date("2027-02-01T12:00:00Z"))).toBe(false);
    expect(isLinkActive({ kind: "podstrona", href: "/", label: null }, new Date(0))).toBe(true);
  });
});
