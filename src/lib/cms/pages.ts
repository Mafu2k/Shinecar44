import { z } from "zod";
import { ABOUT } from "@/content/about";
import { SHOP } from "@/content/shop";
import { VOUCHER } from "@/content/voucher";
import type { CmsResult } from "@/lib/cms/cache";
import { readCmsResource } from "@/lib/cms/global-reader";
import { readSeo, toCmsImage, type CmsImage, type PageSeo } from "@/lib/cms/schemas";

export type AboutPage = {
  seo?: PageSeo;
  headerImage: CmsImage;
  title: string;
  lead: string;
  paragraphs: string[];
  pillars: { title: string; text: string | null }[];
  image: CmsImage;
};

export type VoucherPage = {
  seo?: PageSeo;
  badge: string | null;
  title: string;
  lead: string;
  heading: string;
  text: string;
  points: string[];
  note: string;
  cover: CmsImage;
  inside: CmsImage;
  insideCaption: string;
  message: string;
  shopHint: string;
  homeTitle: string;
};

export type ShopPage = {
  seo?: PageSeo;
  title: string;
  tagline: string;
  lead: string;
  categories: { name: string; text: string | null }[];
  extras: string[];
  note: string;
};

function localImage(image: { src: string; width: number; height: number }, alt: string): CmsImage {
  return { url: image.src, alt, width: image.width, height: image.height, focalX: 50, focalY: 50, sizes: [] };
}

export const FALLBACK_ABOUT: AboutPage = {
  headerImage: localImage(ABOUT.headerImage, ""),
  title: ABOUT.title,
  lead: ABOUT.heading,
  paragraphs: [...ABOUT.paragraphs],
  pillars: ABOUT.pillars.map(({ title, text }) => ({ title, text })),
  image: localImage(ABOUT.image, ABOUT.image.alt),
};

export const FALLBACK_VOUCHER: VoucherPage = {
  badge: null,
  title: VOUCHER.title,
  lead: VOUCHER.lead,
  heading: VOUCHER.heading,
  text: VOUCHER.text,
  points: [...VOUCHER.points],
  note: VOUCHER.note,
  cover: localImage(VOUCHER.cover, VOUCHER.cover.alt),
  inside: localImage(VOUCHER.inside, VOUCHER.inside.alt),
  insideCaption: VOUCHER.insideCaption,
  message: VOUCHER.orderMessage,
  shopHint: VOUCHER.shopHint,
  homeTitle: VOUCHER.homeTitle,
};

export const FALLBACK_SHOP: ShopPage = {
  title: SHOP.title,
  tagline: SHOP.tagline,
  lead: SHOP.lead,
  categories: SHOP.categories.map(({ name, text }) => ({ name, text })),
  extras: [...SHOP.extras],
  note: SHOP.note,
};

export const line = (max: number) => z.string().trim().min(1).max(max).optional().catch(undefined);
export const rows = z.array(z.unknown()).optional().catch(undefined);

export function toRows<T>(raw: unknown[], schema: z.ZodType<T>, max: number): T[] {
  return raw
    .flatMap((row) => {
      const parsed = schema.safeParse(row);
      return parsed.success ? [parsed.data] : [];
    })
    .slice(0, max);
}

export function toTexts(raw: unknown[], maxLength: number, maxRows: number): string[] {
  const schema = z.object({ tekst: z.string().trim().min(1).max(maxLength) });
  return toRows(raw, schema, maxRows).map((row) => row.tekst);
}

export const orFallback = <T>(list: T[], fallback: T[]) => (list.length > 0 ? list : fallback);

const aboutSchema = z.object({
  globalType: z.literal("o-nas"),
  seo: z.unknown().optional(),
  zdjecieNaglowka: z.unknown().optional(),
  tytul: line(70),
  wstep: line(200),
  akapity: rows,
  filary: rows,
  zdjecie: z.unknown().optional(),
});

const pillarSchema = z.object({ tytul: z.string().trim().min(1).max(40), tekst: line(80) });

export function parseAboutPage(json: unknown): AboutPage | null {
  const parsed = aboutSchema.safeParse(json);
  if (!parsed.success) return null;
  const doc = parsed.data;
  if (doc.tytul === undefined && doc.wstep === undefined) return FALLBACK_ABOUT;
  const fallback = FALLBACK_ABOUT;
  return {
    ...readSeo(doc.seo),
    headerImage: toCmsImage(doc.zdjecieNaglowka) ?? fallback.headerImage,
    title: doc.tytul ?? fallback.title,
    lead: doc.wstep ?? fallback.lead,
    paragraphs: orFallback(toTexts(doc.akapity ?? [], 600, 4), fallback.paragraphs),
    pillars: doc.filary
      ? toRows(doc.filary, pillarSchema, 4).map((row) => ({ title: row.tytul, text: row.tekst ?? null }))
      : fallback.pillars,
    image: toCmsImage(doc.zdjecie) ?? fallback.image,
  };
}

const voucherSchema = z.object({
  globalType: z.literal("voucher"),
  seo: z.unknown().optional(),
  znaczek: line(30),
  tytul: line(60),
  wstep: line(200),
  naglowek: line(60),
  tekst: line(600),
  punkty: rows,
  uwaga: line(200),
  okladka: z.unknown().optional(),
  wnetrze: z.unknown().optional(),
  podpisWnetrza: line(200),
  wiadomosc: line(200),
  zachetaSklepu: line(200),
  tytulNaStronieGlownej: line(60),
});

export function parseVoucherPage(json: unknown): VoucherPage | null {
  const parsed = voucherSchema.safeParse(json);
  if (!parsed.success) return null;
  const doc = parsed.data;
  const fallback = FALLBACK_VOUCHER;
  return {
    ...readSeo(doc.seo),
    badge: doc.znaczek ?? fallback.badge,
    title: doc.tytul ?? fallback.title,
    lead: doc.wstep ?? fallback.lead,
    heading: doc.naglowek ?? fallback.heading,
    text: doc.tekst ?? fallback.text,
    points: orFallback(toTexts(doc.punkty ?? [], 100, 6), fallback.points),
    note: doc.uwaga ?? fallback.note,
    cover: toCmsImage(doc.okladka) ?? fallback.cover,
    inside: toCmsImage(doc.wnetrze) ?? fallback.inside,
    insideCaption: doc.podpisWnetrza ?? fallback.insideCaption,
    message: doc.wiadomosc ?? fallback.message,
    shopHint: doc.zachetaSklepu ?? fallback.shopHint,
    homeTitle: doc.tytulNaStronieGlownej ?? fallback.homeTitle,
  };
}

const shopSchema = z.object({
  globalType: z.literal("sklep"),
  seo: z.unknown().optional(),
  tytul: line(60),
  haslo: line(60),
  wstep: line(300),
  kategorie: rows,
  dodatki: rows,
  uwaga: line(200),
});

const categorySchema = z.object({ nazwa: z.string().trim().min(1).max(40), tekst: line(200) });

export function parseShopPage(json: unknown): ShopPage | null {
  const parsed = shopSchema.safeParse(json);
  if (!parsed.success) return null;
  const doc = parsed.data;
  if (doc.tytul === undefined && doc.wstep === undefined) return FALLBACK_SHOP;
  const fallback = FALLBACK_SHOP;
  const categories = toRows(doc.kategorie ?? [], categorySchema, 6).map((row) => ({ name: row.nazwa, text: row.tekst ?? null }));
  return {
    ...readSeo(doc.seo),
    title: doc.tytul ?? fallback.title,
    tagline: doc.haslo ?? fallback.tagline,
    lead: doc.wstep ?? fallback.lead,
    categories: orFallback(categories, fallback.categories),
    extras: doc.dodatki ? toTexts(doc.dodatki, 100, 6) : fallback.extras,
    note: doc.uwaga ?? fallback.note,
  };
}

export async function getAboutPageCached(): Promise<CmsResult<AboutPage>> {
  "use cache";
  return readCmsResource({
    tag: "o-nas",
    path: "/globals/o-nas?depth=1",
    draftPath: "/globals/o-nas?depth=1&draft=true",
    snapshotKey: "o-nas",
    parse: parseAboutPage,
    fallback: FALLBACK_ABOUT,
  });
}

export async function getVoucherPageCached(): Promise<CmsResult<VoucherPage>> {
  "use cache";
  return readCmsResource({
    tag: "voucher",
    path: "/globals/voucher?depth=1",
    draftPath: "/globals/voucher?depth=1&draft=true",
    snapshotKey: "voucher",
    parse: parseVoucherPage,
    fallback: FALLBACK_VOUCHER,
  });
}

export async function getShopPageCached(): Promise<CmsResult<ShopPage>> {
  "use cache";
  return readCmsResource({
    tag: "sklep",
    path: "/globals/sklep?depth=1",
    draftPath: "/globals/sklep?depth=1&draft=true",
    snapshotKey: "sklep",
    parse: parseShopPage,
    fallback: FALLBACK_SHOP,
  });
}

export async function getAboutPage(): Promise<AboutPage> {
  return (await getAboutPageCached()).data;
}

export async function getVoucherPage(): Promise<VoucherPage> {
  return (await getVoucherPageCached()).data;
}

export async function getShopPage(): Promise<ShopPage> {
  return (await getShopPageCached()).data;
}
