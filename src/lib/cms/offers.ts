import { cacheLife, cacheTag } from "next/cache";
import { VOUCHER } from "@/content/voucher";
import { cmsConfigured, cmsGet } from "@/lib/cms/client";
import { isWithinWindow } from "@/lib/cms/schedule";
import { docsListSchema, toOffer, type Offer } from "@/lib/cms/schemas";

export type { CmsImage, Cta, CtaKind, Offer, OfferPrice } from "@/lib/cms/schemas";

export const OFFERS_TAG = "oferty";

export const OFFERS_QUERY = "/oferty?where[_status][equals]=published&sort=_order&depth=1&limit=100";

export const FALLBACK_OFFERS: Offer[] = [
  {
    id: "zapas-voucher",
    slug: "voucher-podarunkowy",
    title: VOUCHER.title,
    teaser: VOUCHER.lead,
    bodyHtml: "",
    image: {
      url: VOUCHER.cover.src,
      alt: "Okładka vouchera podarunkowego SHINE CAR 44",
      width: VOUCHER.cover.width,
      height: VOUCHER.cover.height,
      focalX: 50,
      focalY: 50,
      sizes: [],
    },
    gallery: [],
    badge: VOUCHER.badge,
    price: { kind: "brak" },
    service: null,
    terms: null,
    cta: { kind: "link", href: "/voucher", label: "Szczegóły vouchera" },
    startsAt: null,
    endsAt: null,
    featured: true,
    seo: { title: null, description: null, image: null },
  },
];

export function parseOffers(json: unknown): Offer[] {
  const list = docsListSchema.safeParse(json);
  if (!list.success) return [];
  return list.data.docs.map(toOffer).filter((offer): offer is Offer => offer !== null);
}

export async function fetchOffers(): Promise<Offer[]> {
  if (!cmsConfigured()) return FALLBACK_OFFERS;
  const json = await cmsGet(OFFERS_QUERY);
  if (json === null || !docsListSchema.safeParse(json).success) {
    throw new Error("Panel nie zwrócił listy ofert.");
  }
  return parseOffers(json);
}

export async function getOffersCached(): Promise<Offer[]> {
  "use cache";
  cacheTag(OFFERS_TAG);
  cacheLife({ stale: 60, revalidate: 300, expire: 86400 });
  return fetchOffers();
}

export async function getOffers(): Promise<Offer[]> {
  try {
    return await getOffersCached();
  } catch {
    return FALLBACK_OFFERS;
  }
}

export async function getActiveOffers(now: Date): Promise<Offer[]> {
  const offers = await getOffers();
  return offers.filter((offer) => isWithinWindow(offer.startsAt, offer.endsAt, now));
}

export async function getOfferBySlug(slug: string): Promise<Offer | null> {
  const offers = await getOffers();
  return offers.find((offer) => offer.slug === slug) ?? null;
}
