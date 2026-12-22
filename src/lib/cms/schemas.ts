import sanitizeHtml from "sanitize-html";
import { z } from "zod";
import { FALLBACK_COMPANY } from "@/content/company";
import { shopLink } from "@/data/site";
import { absoluteCmsUrl } from "@/lib/cms/client";

export type CmsImage = {
  url: string;
  alt: string;
  width: number;
  height: number;
  focalX: number;
  focalY: number;
  sizes: { width: number; url: string }[];
};

export type PageSeo = { title: string | null; description: string | null; image: CmsImage | null };

export type OfferPrice =
  | { kind: "brak" }
  | { kind: "procent"; percent: number }
  | { kind: "kwota"; amount: number }
  | { kind: "bylo-jest"; before: number; after: number };

export type CtaKind = "telefon" | "formularz" | "sklep" | "link";
export type Cta = { kind: CtaKind; href: string; label: string };

export type Offer = {
  id: string;
  slug: string;
  title: string;
  teaser: string;
  bodyHtml: string;
  image: CmsImage;
  gallery: CmsImage[];
  badge: string | null;
  price: OfferPrice;
  service: string | null;
  terms: string | null;
  cta: Cta | null;
  startsAt: string | null;
  endsAt: string | null;
  featured: boolean;
  seo: PageSeo;
};

const positive = z.number().positive();
const dimension = z.number().int().positive();

const rawSize = z.object({
  url: z.string().nullish(),
  width: z.number().nullish(),
  height: z.number().nullish(),
});

export const rawMediaSchema = z.object({
  url: z.string().min(1),
  alt: z.string().nullish(),
  width: dimension,
  height: dimension,
  focalX: z.number().min(0).max(100).nullish(),
  focalY: z.number().min(0).max(100).nullish(),
  sizes: z.record(z.string(), rawSize.nullish()).nullish(),
});

export function toCmsImage(raw: unknown): CmsImage | null {
  const parsed = rawMediaSchema.safeParse(raw);
  if (!parsed.success) return null;
  const media = parsed.data;
  const url = absoluteCmsUrl(media.url);
  if (!url) return null;

  const byUrl = new Map<string, number>();
  for (const size of Object.values(media.sizes ?? {})) {
    if (!size?.url || !size.width || !Number.isInteger(size.width) || size.width <= 0) continue;
    const sizeUrl = absoluteCmsUrl(size.url);
    if (sizeUrl && !byUrl.has(sizeUrl)) byUrl.set(sizeUrl, size.width);
  }
  const sizes = [...byUrl].map(([u, width]) => ({ width, url: u })).sort((a, b) => a.width - b.width);

  return {
    url,
    alt: media.alt?.trim() ?? "",
    width: media.width,
    height: media.height,
    focalX: media.focalX ?? 50,
    focalY: media.focalY ?? 50,
    sizes,
  };
}

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "strong", "em", "ul", "ol", "li", "br", "a"],
  allowedAttributes: { a: ["href"] },
  allowedSchemes: ["https", "tel"],
  allowedSchemesAppliedToAttributes: ["href"],
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  transformTags: {
    a: (tagName, attribs): sanitizeHtml.Tag => {
      const href = attribs.href;
      return href && isSafeHref(href) ? { tagName, attribs: { href } } : { tagName: "span", attribs: {} };
    },
  },
};

export function sanitizeBodyHtml(html: string | null | undefined): string {
  if (!html) return "";
  return sanitizeHtml(html, SANITIZE_OPTIONS);
}

export function isSafeHref(value: string): boolean {
  if (value !== value.trim() || /[\s\u0000-\u001f]/.test(value)) return false;
  if (value.startsWith("/")) return !value.startsWith("//") && !value.startsWith("/\\");
  if (/^tel:\+?[0-9 ()-]{3,30}$/i.test(value)) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export const DEFAULT_CTA_LABELS: Record<CtaKind, string> = {
  telefon: "Zadzwoń",
  formularz: "Napisz do nas",
  sklep: "Kup w sklepie",
  link: "Zobacz szczegóły",
};

export const rawCtaSchema = z
  .object({
    rodzaj: z.enum(["telefon", "formularz", "sklep", "link"]).nullish(),
    wiadomosc: z.string().nullish(),
    url: z.string().nullish(),
    etykieta: z.string().nullish(),
  })
  .nullish();

export function toCta(raw: z.infer<typeof rawCtaSchema>, campaign: string): Cta | null {
  const kind = raw?.rodzaj;
  if (!kind) return null;
  const label = raw.etykieta?.trim() || DEFAULT_CTA_LABELS[kind];
  switch (kind) {
    case "telefon":
      return { kind, href: FALLBACK_COMPANY.phoneHref, label };
    case "formularz": {
      const message = raw.wiadomosc?.trim();
      const query = message ? `?wiadomosc=${encodeURIComponent(message)}` : "";
      return { kind, href: `/kontakt${query}#formularz`, label };
    }
    case "sklep":
      return { kind, href: shopLink(campaign), label };
    case "link": {
      const url = raw.url ?? "";
      return isSafeHref(url) ? { kind, href: url, label } : null;
    }
  }
}

export const rawPriceSchema = z
  .object({
    rodzaj: z.enum(["brak", "procent", "kwota", "bylo-jest"]).nullish(),
    procent: z.number().nullish(),
    kwota: z.number().nullish(),
    bylo: z.number().nullish(),
    jest: z.number().nullish(),
  })
  .nullish();

const isPositive = (n: number | null | undefined): n is number => positive.safeParse(n).success;

export function toOfferPrice(raw: z.infer<typeof rawPriceSchema>): OfferPrice {
  switch (raw?.rodzaj) {
    case "procent":
      return isPositive(raw.procent) && raw.procent < 100 ? { kind: "procent", percent: raw.procent } : { kind: "brak" };
    case "kwota":
      return isPositive(raw.kwota) ? { kind: "kwota", amount: raw.kwota } : { kind: "brak" };
    case "bylo-jest":
      return isPositive(raw.bylo) && isPositive(raw.jest) && raw.jest < raw.bylo
        ? { kind: "bylo-jest", before: raw.bylo, after: raw.jest }
        : { kind: "brak" };
    default:
      return { kind: "brak" };
  }
}

export const isoDateSchema = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)))
  .nullish()
  .transform((value) => value ?? null);

export const optionalText = z
  .string()
  .nullish()
  .transform((value) => value?.trim() || null);

export const cmsImageUrl = (image: CmsImage) => image.sizes.at(-1)?.url ?? image.url;

const seoText = (max: number) => z.string().trim().min(1).max(max).optional().catch(undefined);

const pageSeoSchema = z.object({ tytul: seoText(65), opis: seoText(160), obrazek: z.unknown().optional() });

export function readSeo(raw: unknown): { seo?: PageSeo } {
  const parsed = pageSeoSchema.safeParse(raw);
  if (!parsed.success) return {};
  const seo: PageSeo = {
    title: parsed.data.tytul ?? null,
    description: parsed.data.opis ?? null,
    image: toCmsImage(parsed.data.obrazek),
  };
  return seo.title || seo.description || seo.image ? { seo } : {};
}

export const rawOfferSchema = z.object({
  id: z.union([z.number(), z.string().min(1)]).transform(String),
  tytul: z.string().trim().min(1),
  adres: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  zajawka: z.string().trim().min(1),
  opisHtml: z.string().nullish(),
  zdjecie: z.unknown(),
  galeria: z.array(z.unknown()).nullish(),
  etykieta: optionalText,
  cena: rawPriceSchema,
  usluga: optionalText,
  warunki: optionalText,
  przycisk: rawCtaSchema,
  od: isoDateSchema,
  do: isoDateSchema,
  naGlownej: z.boolean().nullish(),
  seo: z
    .object({ tytul: optionalText, opis: optionalText, obrazek: z.unknown().optional() })
    .nullish(),
});

export function toOffer(raw: unknown): Offer | null {
  const parsed = rawOfferSchema.safeParse(raw);
  if (!parsed.success) return null;
  const doc = parsed.data;
  const image = toCmsImage(doc.zdjecie);
  if (!image) return null;
  return {
    id: doc.id,
    slug: doc.adres,
    title: doc.tytul,
    teaser: doc.zajawka,
    bodyHtml: sanitizeBodyHtml(doc.opisHtml),
    image,
    gallery: (doc.galeria ?? []).map(toCmsImage).filter((img): img is CmsImage => img !== null),
    badge: doc.etykieta,
    price: toOfferPrice(doc.cena),
    service: doc.usluga,
    terms: doc.warunki,
    cta: toCta(doc.przycisk, `oferta-${doc.adres}`),
    startsAt: doc.od,
    endsAt: doc.do,
    featured: doc.naGlownej ?? false,
    seo: {
      title: doc.seo?.tytul ?? null,
      description: doc.seo?.opis ?? null,
      image: toCmsImage(doc.seo?.obrazek),
    },
  };
}

export const docsListSchema = z.object({ docs: z.array(z.unknown()) });
