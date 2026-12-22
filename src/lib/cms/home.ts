import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { HOME } from "@/content/home";
import { COMPANY_PHONE_HREF } from "@/content/company";
import { CMS_CACHE_LIFE, CMS_FAILURE_CACHE_LIFE, cmsCacheLife, type CmsResult } from "@/lib/cms/cache";
import { cmsConfigured, cmsGet } from "@/lib/cms/client";
import { toCmsLink, type CmsLink } from "@/lib/cms/link";
import type { Project } from "@/lib/cms/projects";
import { optionalText, readSeo, toCmsImage, type CmsImage, type PageSeo } from "@/lib/cms/schemas";
import { readWithSnapshot } from "@/lib/cms/snapshot";

export type { CmsImage } from "@/lib/cms/schemas";

export const HOME_TAG = "strona-glowna";

export const HOME_QUERY = "/globals/strona-glowna?depth=1";

export const HOME_DRAFT_QUERY = "/globals/strona-glowna?depth=1&draft=true";

export type HomeBackground = "ciemne" | "sciana" | "czarne" | "czerwone";

type BlockBase = { id: string; background: HomeBackground };

export type HeroBlock = BlockBase & {
  type: "hero";
  image: CmsImage;
  title: string;
  subtitle: string | null;
  description: string | null;
  buttons: CmsLink[];
  imagePosition: { mobile: string; desktop: string };
};
export type ServicesBlock = BlockBase & { type: "services"; title: string };
export type OffersBlock = BlockBase & { type: "offers"; title: string; count: number };
export type AboutBlock = BlockBase & {
  type: "about";
  image: CmsImage | null;
  title: string;
  paragraphs: string[];
  pillars: { title: string; text: string | null }[];
  button: CmsLink | null;
};
export type ProjectsBlock = BlockBase & {
  type: "projects";
  title: string;
  count: number;
  layout: "staggered" | "even";
};
export type CtaBlock = BlockBase & { type: "cta"; title: string; text: string };
export type ReviewsBlock = BlockBase & { type: "reviews" };
export type VoucherBlock = BlockBase & { type: "voucher" };
export type ShopBlock = BlockBase & { type: "shop" };

export type TileSize = "normal" | "wide" | "tall";
export type Tile = { image: CmsImage; title: string; text: string | null; link: CmsLink | null; size: TileSize };
export type TilesLayout = "columns-2" | "columns-3" | "columns-4" | "mosaic";
export type TilesBlock = BlockBase & {
  type: "tiles";
  title: string | null;
  layout: TilesLayout;
  tiles: Tile[];
};
export type ImageTextBlock = BlockBase & {
  type: "imageText";
  image: CmsImage | null;
  side: "left" | "right";
  title: string;
  paragraphs: string[];
  button: CmsLink | null;
};
export type BannerBlock = BlockBase & {
  type: "banner";
  image: CmsImage;
  headline: string;
  description: string | null;
  button: CmsLink | null;
};

export type HomeBlock =
  | HeroBlock
  | ServicesBlock
  | OffersBlock
  | AboutBlock
  | ProjectsBlock
  | CtaBlock
  | ReviewsBlock
  | VoucherBlock
  | ShopBlock
  | TilesBlock
  | ImageTextBlock
  | BannerBlock;

export type HomeBlockType = HomeBlock["type"];

function localImage(image: { src: string; width: number; height: number; alt: string }): CmsImage {
  return { url: image.src, alt: image.alt, width: image.width, height: image.height, focalX: 50, focalY: 50, sizes: [] };
}

function defaultButton(button: (typeof HOME.hero.buttons)[number]): CmsLink {
  return button.kind === "telefon"
    ? { kind: "telefon", href: COMPANY_PHONE_HREF, label: button.label }
    : { kind: "podstrona", href: button.path, label: button.label };
}

export const DEFAULT_HOME_LAYOUT: HomeBlock[] = [
  {
    id: "domyslny-naglowek",
    type: "hero",
    background: "czarne",
    image: localImage(HOME.hero.image),
    title: HOME.hero.title,
    subtitle: HOME.hero.subtitle,
    description: HOME.hero.description,
    buttons: HOME.hero.buttons.map(defaultButton),
    imagePosition: { mobile: "62% center", desktop: "center" },
  },
  { id: "domyslne-uslugi", type: "services", background: "ciemne", title: HOME.services.title },
  { id: "domyslne-oferty", type: "offers", background: "czarne", title: HOME.offers.title, count: HOME.offers.count },
  {
    id: "domyslne-o-nas",
    type: "about",
    background: "sciana",
    image: localImage(HOME.about.image),
    title: HOME.about.title,
    paragraphs: [...HOME.about.paragraphs],
    pillars: HOME.about.pillars.map(({ title, text }) => ({ title, text })),
    button: { kind: "podstrona", href: HOME.about.path, label: null },
  },
  {
    id: "domyslne-realizacje",
    type: "projects",
    background: "ciemne",
    title: HOME.projects.title,
    count: HOME.projects.count,
    layout: "staggered",
  },
  { id: "domyslna-zacheta", type: "cta", background: "czerwone", title: HOME.cta.title, text: HOME.cta.text },
  { id: "domyslne-opinie", type: "reviews", background: "sciana" },
  { id: "domyslny-voucher", type: "voucher", background: "ciemne" },
  { id: "domyslny-sklep", type: "shop", background: "ciemne" },
];

const DARK: HomeBackground[] = ["ciemne", "czarne"];
const ALL: HomeBackground[] = ["ciemne", "sciana", "czarne"];

const BACKGROUNDS: Record<HomeBlockType, { allowed: HomeBackground[]; fallback: HomeBackground }> = {
  hero: { allowed: DARK, fallback: "czarne" },
  services: { allowed: DARK, fallback: "ciemne" },
  offers: { allowed: DARK, fallback: "czarne" },
  about: { allowed: ALL, fallback: "sciana" },
  projects: { allowed: ALL, fallback: "ciemne" },
  cta: { allowed: ["czerwone", ...DARK], fallback: "czerwone" },
  reviews: { allowed: ALL, fallback: "sciana" },
  voucher: { allowed: ALL, fallback: "ciemne" },
  shop: { allowed: ALL, fallback: "ciemne" },
  tiles: { allowed: ALL, fallback: "ciemne" },
  imageText: { allowed: ALL, fallback: "ciemne" },
  banner: { allowed: ALL, fallback: "czarne" },
};

const BLOCK_TYPE: Record<string, HomeBlockType> = {
  naglowek: "hero",
  uslugi: "services",
  oferty: "offers",
  "o-nas": "about",
  realizacje: "projects",
  zacheta: "cta",
  opinie: "reviews",
  voucher: "voucher",
  sklep: "shop",
  kafelki: "tiles",
  "zdjecie-z-tekstem": "imageText",
  baner: "banner",
};

const rawBlockSchema = z.object({
  id: z.union([z.string().min(1), z.number()]).transform(String),
  blockType: z.string(),
  ukryty: z.boolean().nullish(),
  tlo: z.unknown().optional(),
});

const countSchema = (min: number, max: number, fallback: number) =>
  z.number().int().min(min).max(max).nullish().catch(fallback).transform((n) => n ?? fallback);

const heroSchema = z.object({
  zdjecie: z.unknown().optional(),
  tytul: z.string().trim().min(1),
  podtytul: optionalText,
  opis: optionalText,
  przyciski: z.array(z.object({ link: z.unknown().optional() }).nullish()).nullish().catch(null),
});
const titledSchema = z.object({ tytul: optionalText.catch(null) });
const countedSchema = (min: number, max: number, fallback: number) =>
  titledSchema.extend({ liczba: countSchema(min, max, fallback) });
const aboutSchema = titledSchema.extend({
  zdjecie: z.unknown().optional(),
  akapity: z.array(z.object({ tekst: optionalText }).nullish()).nullish().catch(null),
  filary: z
    .array(z.object({ tytul: optionalText, tekst: optionalText }).nullish())
    .nullish()
    .catch(null),
  przycisk: z.unknown().optional(),
});
const projectsSchema = countedSchema(2, 8, HOME.projects.count).extend({
  uklad: z.enum(["schodki", "rowno"]).nullish().catch(null),
});
const ctaSchema = titledSchema.extend({ tekst: optionalText.catch(null) });

const MIN_TILES = 2;
const MAX_TILES = 12;
const TILES_LAYOUT: Record<string, TilesLayout> = {
  "kolumny-2": "columns-2",
  "kolumny-3": "columns-3",
  "kolumny-4": "columns-4",
  mozaika: "mosaic",
};
const TILE_SIZE: Record<string, TileSize> = { zwykly: "normal", szeroki: "wide", wysoki: "tall" };

const tileSchema = z.object({
  zdjecie: z.unknown().optional(),
  tytul: z.string().trim().min(1),
  tekst: optionalText.catch(null),
  link: z.unknown().optional(),
  rozmiar: z.string().nullish().catch(null),
});
const tilesSchema = titledSchema.extend({
  uklad: z.string().nullish().catch(null),
  kafelki: z.array(z.unknown()).nullish().catch(null),
});
const imageTextSchema = z.object({
  zdjecie: z.unknown().optional(),
  strona: z.string().nullish().catch(null),
  tytul: z.string().trim().min(1),
  akapity: z.array(z.object({ tekst: optionalText }).nullish()).nullish().catch(null),
  przycisk: z.unknown().optional(),
});
const bannerSchema = z.object({
  zdjecie: z.unknown().optional(),
  haslo: z.string().trim().min(1),
  opis: optionalText.catch(null),
  przycisk: z.unknown().optional(),
});

function toTile(raw: unknown, layout: TilesLayout): Tile | null {
  const data = tileSchema.safeParse(raw);
  if (!data.success) return null;
  const image = toCmsImage(data.data.zdjecie);
  if (!image) return null;
  return {
    image,
    title: data.data.tytul,
    text: data.data.tekst,
    link: toCmsLink(data.data.link),
    size: layout === "mosaic" ? (TILE_SIZE[data.data.rozmiar ?? ""] ?? "normal") : "normal",
  };
}

function nonEmptyParagraphs(rows: ({ tekst: string | null } | null | undefined)[] | null | undefined): string[] {
  return (rows ?? [])
    .map((row) => row?.tekst)
    .filter((text): text is string => Boolean(text))
    .slice(0, 4);
}

type Base = { id: string; background: HomeBackground };

function toBlock(type: HomeBlockType, base: Base, raw: unknown): HomeBlock | null {
  switch (type) {
    case "hero": {
      const data = heroSchema.safeParse(raw);
      if (!data.success) return null;
      const image = toCmsImage(data.data.zdjecie);
      if (!image) return null;
      const position = `${image.focalX}% ${image.focalY}%`;
      return {
        ...base,
        type,
        image,
        title: data.data.tytul.split(/\r?\n/).slice(0, 2).join("\n"),
        subtitle: data.data.podtytul,
        description: data.data.opis,
        buttons: (data.data.przyciski ?? [])
          .map((row) => toCmsLink(row?.link))
          .filter((link): link is CmsLink => link !== null)
          .slice(0, 2),
        imagePosition: { mobile: position, desktop: position },
      };
    }
    case "services": {
      const data = titledSchema.safeParse(raw);
      return data.success ? { ...base, type, title: data.data.tytul ?? HOME.services.title } : null;
    }
    case "offers": {
      const data = countedSchema(1, 6, HOME.offers.count).safeParse(raw);
      return data.success
        ? { ...base, type, title: data.data.tytul ?? HOME.offers.title, count: data.data.liczba }
        : null;
    }
    case "about": {
      const data = aboutSchema.safeParse(raw);
      if (!data.success) return null;
      const paragraphs = nonEmptyParagraphs(data.data.akapity);
      if (paragraphs.length === 0) return null;
      return {
        ...base,
        type,
        image: toCmsImage(data.data.zdjecie),
        title: data.data.tytul ?? HOME.about.title,
        paragraphs,
        pillars: (data.data.filary ?? [])
          .filter((row) => Boolean(row?.tytul))
          .slice(0, 4)
          .map((row) => ({ title: row!.tytul!, text: row!.tekst })),
        button: toCmsLink(data.data.przycisk),
      };
    }
    case "projects": {
      const data = projectsSchema.safeParse(raw);
      if (!data.success) return null;
      return {
        ...base,
        type,
        title: data.data.tytul ?? HOME.projects.title,
        count: data.data.liczba,
        layout: data.data.uklad === "rowno" ? "even" : "staggered",
      };
    }
    case "cta": {
      const data = ctaSchema.safeParse(raw);
      if (!data.success) return null;
      return { ...base, type, title: data.data.tytul ?? HOME.cta.title, text: data.data.tekst ?? HOME.cta.text };
    }
    case "reviews":
    case "voucher":
    case "shop":
      return { ...base, type };
    case "tiles": {
      const data = tilesSchema.safeParse(raw);
      if (!data.success) return null;
      const layout = TILES_LAYOUT[data.data.uklad ?? ""] ?? "columns-3";
      const tiles = (data.data.kafelki ?? [])
        .map((row) => toTile(row, layout))
        .filter((tile): tile is Tile => tile !== null)
        .slice(0, MAX_TILES);
      if (tiles.length < MIN_TILES) return null;
      return { ...base, type, title: data.data.tytul, layout, tiles };
    }
    case "imageText": {
      const data = imageTextSchema.safeParse(raw);
      if (!data.success) return null;
      const paragraphs = nonEmptyParagraphs(data.data.akapity);
      if (paragraphs.length === 0) return null;
      return {
        ...base,
        type,
        image: toCmsImage(data.data.zdjecie),
        side: data.data.strona === "prawo" ? "right" : "left",
        title: data.data.tytul,
        paragraphs,
        button: toCmsLink(data.data.przycisk),
      };
    }
    case "banner": {
      const data = bannerSchema.safeParse(raw);
      if (!data.success) return null;
      const image = toCmsImage(data.data.zdjecie);
      if (!image) return null;
      return {
        ...base,
        type,
        image,
        headline: data.data.haslo,
        description: data.data.opis,
        button: toCmsLink(data.data.przycisk),
      };
    }
  }
}

function toHomeBlock(raw: unknown): HomeBlock | null {
  const parsed = rawBlockSchema.safeParse(raw);
  if (!parsed.success || parsed.data.ukryty === true) return null;
  const type = BLOCK_TYPE[parsed.data.blockType];
  if (!type) return null;
  const { allowed, fallback } = BACKGROUNDS[type];
  const tlo = parsed.data.tlo;
  const background = allowed.find((value) => value === tlo) ?? fallback;
  return toBlock(type, { id: parsed.data.id, background }, raw);
}

const rawHomeSchema = z.object({ bloki: z.array(z.unknown()).nullish() });

export function parseHomeLayout(json: unknown): HomeBlock[] {
  const parsed = rawHomeSchema.safeParse(json);
  if (!parsed.success) return [];
  return (parsed.data.bloki ?? []).map(toHomeBlock).filter((block): block is HomeBlock => block !== null);
}

export type HomeDocument = { blocks: HomeBlock[]; seo?: PageSeo };

const DEFAULT_HOME_DOCUMENT: HomeDocument = { blocks: DEFAULT_HOME_LAYOUT };

function parseHomeDocument(json: unknown): HomeDocument | null {
  if (json === null || typeof json !== "object" || Array.isArray(json)) return null;
  return { blocks: parseHomeLayout(json), ...readSeo((json as { seo?: unknown }).seo) };
}

async function fetchHomeDocument(): Promise<HomeDocument> {
  if (!cmsConfigured()) return DEFAULT_HOME_DOCUMENT;
  const document = parseHomeDocument(await cmsGet(HOME_QUERY));
  if (document === null) throw new Error("Panel nie zwrócił układu strony głównej.");
  return document;
}

export async function fetchHomeLayout(): Promise<HomeBlock[]> {
  return (await fetchHomeDocument()).blocks;
}

export const HOME_CACHE_LIFE = CMS_CACHE_LIFE;

export const HOME_FAILURE_CACHE_LIFE = CMS_FAILURE_CACHE_LIFE;

export async function getHomeDocumentCached(): Promise<CmsResult<HomeDocument>> {
  "use cache";
  cacheTag(HOME_TAG);
  const result = await readWithSnapshot({
    panel: fetchHomeDocument,
    draftPath: HOME_DRAFT_QUERY,
    key: "strona-glowna",
    parse: parseHomeDocument,
    fallback: DEFAULT_HOME_DOCUMENT,
  });
  cacheLife(cmsCacheLife(result.source));
  return result;
}

export async function getHomeLayoutCached(): Promise<CmsResult<HomeBlock[]>> {
  const { data, source } = await getHomeDocumentCached();
  return { data: data.blocks, source };
}

export async function getHomeLayout(): Promise<HomeBlock[]> {
  const { data } = await getHomeLayoutCached();
  return data.length > 0 ? data : DEFAULT_HOME_LAYOUT;
}

export async function getHomeSeo(): Promise<PageSeo | undefined> {
  return (await getHomeDocumentCached()).data.seo;
}

export function pickHomeProjects(projects: readonly Project[], count: number): Project[] {
  const featured = projects.filter((project) => project.featured);
  const rest = projects.filter((project) => !project.featured);
  return [...featured, ...rest].slice(0, count);
}

const HEADING_ID: Record<HomeBlockType, string | null> = {
  hero: null,
  services: "uslugi-tytul",
  offers: "oferty-tytul",
  about: "pasja-tytul",
  projects: "realizacje-tytul",
  cta: null,
  reviews: "opinie-tytul",
  voucher: "voucher-tytul",
  shop: "sklep-tytul",
  tiles: "kafelki-tytul",
  imageText: "zdjecie-tekst-tytul",
  banner: "baner-tytul",
};

export function headingIds(blocks: readonly HomeBlock[]): (string | null)[] {
  const seen = new Map<HomeBlockType, number>();
  return blocks.map((block) => {
    const base = HEADING_ID[block.type];
    if (!base) return null;
    const n = (seen.get(block.type) ?? 0) + 1;
    seen.set(block.type, n);
    return n === 1 ? base : `${base}-${n}`;
  });
}
