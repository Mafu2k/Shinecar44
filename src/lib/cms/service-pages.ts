import { z } from "zod";
import { SERVICE_PAGES, type ServicePage } from "@/content/service-pages";
import type { ServicePageSlug } from "@/data/services";
import type { CmsResult } from "@/lib/cms/cache";
import { readCmsResource } from "@/lib/cms/global-reader";
import { line, orFallback, rows, toRows, toTexts } from "@/lib/cms/pages";
import { docsListSchema, readSeo, toCmsImage, type PageSeo } from "@/lib/cms/schemas";

export type PanelServicePage = ServicePage & { seo?: PageSeo };

const docSchema = z.object({
  adres: z.string(),
  seo: z.unknown().optional(),
  zdjecie: z.unknown().optional(),
  naglowek: line(90),
  wstep: line(300),
  tresc: rows,
  dlaKogo: rows,
  etapy: rows,
  faq: rows,
  sklep: line(300),
});

const stepSchema = z.object({ tytul: z.string().trim().min(1).max(60), tekst: z.string().trim().min(1).max(400) });

const faqSchema = z.object({ pytanie: z.string().trim().min(1).max(150), odpowiedz: z.string().trim().min(1).max(700) });

type Doc = z.infer<typeof docSchema>;

function headerImage(raw: unknown): ServicePage["image"] | null {
  const image = toCmsImage(raw);
  if (!image) return null;
  return {
    src: image.sizes.at(-1)?.url ?? image.url,
    alt: image.alt,
    position: `${image.focalX}% ${image.focalY}%`,
  };
}

function withPanel(base: ServicePage, doc: Doc): PanelServicePage {
  return {
    ...base,
    ...readSeo(doc.seo),
    image: headerImage(doc.zdjecie) ?? base.image,
    h1: doc.naglowek ?? base.h1,
    lead: doc.wstep ?? base.lead,
    body: orFallback(toTexts(doc.tresc ?? [], 900, 6), base.body),
    forWhom: doc.dlaKogo ? toTexts(doc.dlaKogo, 120, 8) : base.forWhom,
    steps: doc.etapy ? toRows(doc.etapy, stepSchema, 8).map((row) => ({ title: row.tytul, text: row.tekst })) : base.steps,
    faq: doc.faq ? toRows(doc.faq, faqSchema, 10).map((row) => ({ q: row.pytanie, a: row.odpowiedz })) : base.faq,
    shopBlurb: doc.sklep ?? base.shopBlurb,
  };
}

export function parseServicePages(json: unknown): PanelServicePage[] | null {
  const list = docsListSchema.safeParse(json);
  if (!list.success) return null;
  const docs = list.data.docs.flatMap((raw) => {
    const parsed = docSchema.safeParse(raw);
    return parsed.success ? [parsed.data] : [];
  });
  return SERVICE_PAGES.map((base) => {
    const doc = docs.find((entry) => entry.adres === base.slug);
    return doc ? withPanel(base, doc) : base;
  });
}

export async function getServicePagesCached(): Promise<CmsResult<readonly PanelServicePage[]>> {
  "use cache";
  return readCmsResource<readonly PanelServicePage[]>({
    tag: "podstrony-uslug",
    path: "/podstrony-uslug?where[_status][equals]=published&depth=1&limit=100&draft=false",
    draftPath: "/podstrony-uslug?depth=1&limit=100&draft=true",
    snapshotKey: "podstrony-uslug",
    parse: parseServicePages,
    fallback: SERVICE_PAGES,
  });
}

export async function getServicePages(): Promise<readonly PanelServicePage[]> {
  return (await getServicePagesCached()).data;
}

export async function getServicePage(slug: ServicePageSlug): Promise<PanelServicePage> {
  return (await getServicePages()).find((page) => page.slug === slug)!;
}
