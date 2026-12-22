import { cacheLife, cacheTag } from "next/cache";
import { VOUCHER } from "@/content/voucher";
import { cmsCacheLife, type CmsResult } from "@/lib/cms/cache";
import { cmsConfigured, cmsGet } from "@/lib/cms/client";
import { readWithSnapshot } from "@/lib/cms/snapshot";
import { isWithinWindow } from "@/lib/cms/schedule";
import { docsListSchema, toOffer, type Offer } from "@/lib/cms/schemas";

export type { CmsImage, Cta, CtaKind, Offer, OfferPrice } from "@/lib/cms/schemas";

export const OFFERS_TAG = "oferty";

export const OFFERS_QUERY = "/oferty?where[_status][equals]=published&sort=_order&depth=1&limit=100";

export const OFFERS_DRAFT_QUERY = "/oferty?sort=_order&depth=1&limit=100&draft=true";

export const FALLBACK_OFFERS: Offer[] = [
  {
    id: "zapas-voucher",
    slug: "voucher-podarunkowy",
    title: VOUCHER.title,
    teaser: VOUCHER.lead,
    bodyHtml: "",
    image: {
      url: VOUCHER.cover.src,
      alt: VOUCHER.cover.offerAlt,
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

function parseOffersList(json: unknown): Offer[] | null {
  return docsListSchema.safeParse(json).success ? parseOffers(json) : null;
}

export async function fetchOffers(): Promise<Offer[]> {
  if (!cmsConfigured()) return FALLBACK_OFFERS;
  const offers = parseOffersList(await cmsGet(OFFERS_QUERY));
  if (offers === null) throw new Error("Panel nie zwrócił listy ofert.");
  return offers;
}

export async function getOffersCached(): Promise<CmsResult<Offer[]>> {
  "use cache";
  cacheTag(OFFERS_TAG);
  const result = await readWithSnapshot({
    panel: fetchOffers,
    draftPath: OFFERS_DRAFT_QUERY,
    key: "oferty",
    parse: parseOffersList,
    fallback: FALLBACK_OFFERS,
  });
  cacheLife(cmsCacheLife(result.source));
  return result;
}

export async function getOffers(): Promise<Offer[]> {
  return (await getOffersCached()).data;
}

export function isOfferViewable(offer: Pick<Offer, "startsAt" | "endsAt">, now: Date, preview: boolean): boolean {
  return preview || isWithinWindow(offer.startsAt, offer.endsAt, now);
}

export async function getActiveOffers(now: Date): Promise<Offer[]> {
  const offers = await getOffers();
  return offers.filter((offer) => isWithinWindow(offer.startsAt, offer.endsAt, now));
}

export async function getOfferBySlug(slug: string): Promise<Offer | null> {
  const offers = await getOffers();
  return offers.find((offer) => offer.slug === slug) ?? null;
}
