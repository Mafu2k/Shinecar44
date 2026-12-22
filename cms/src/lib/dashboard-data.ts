import type { CollectionSlug, GlobalSlug, PayloadRequest, Where } from "payload";
import { isWithinWindow } from "../../../src/lib/cms/schedule";
import type { Role } from "../access";
import { draftShellIds } from "./draft-shells";

export type ActiveOffer = { title: string; endsAt: string | null; href: string };
export type ActiveBar = { text: string; endsAt: string | null; href: string };
export type DraftLink = { label: string; href: string; changedAt: string };
export type DashboardData = {
  activeOffers: ActiveOffer[];
  activeBars: ActiveBar[];
  drafts: DraftLink[];
  moreDrafts: number;
  failed: { active: boolean; drafts: boolean };
};
export type Tile = { label: string; hint: string; href: string };

const LIMIT = 50;
const DRAFT_LIMIT = 8;
const UNTITLED = "bez nazwy";

type Drafts = { items: { label: string; href: string; updatedAt: string }[]; total: number };

const DRAFT_COLLECTIONS = [
  { slug: "oferty", prefix: "Oferta", title: "tytul", trash: true },
  { slug: "paski", prefix: "Pasek", title: "tekst", trash: true },
  { slug: "realizacje", prefix: "Realizacja", title: "tytul", trash: true },
  { slug: "podstrony-uslug", prefix: "Podstrona usługi", title: "naglowek", trash: false },
] as const;

const DRAFT_GLOBALS = [
  { slug: "strona-glowna", label: "Strona główna" },
  { slug: "o-nas", label: "O nas" },
  { slug: "voucher", label: "Voucher" },
  { slug: "sklep", label: "Sklep" },
] as const;

const warsaw = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function dashboardTiles(role: Role | null | undefined, adminRoute: string): Tile[] {
  const tiles: Tile[] = [
    { label: "Dodaj ofertę", hint: "Promocja albo oferta specjalna", href: `${adminRoute}/collections/oferty/create` },
    { label: "Dodaj pasek", hint: "Krótkie ogłoszenie u góry strony", href: `${adminRoute}/collections/paski/create` },
    { label: "Zmień zdjęcie", hint: "Biblioteka zdjęć i kadry", href: `${adminRoute}/collections/media` },
    { label: "Ułóż stronę główną", hint: "Sekcje, kolejność i teksty", href: `${adminRoute}/globals/strona-glowna` },
    { label: "Dodaj realizację", hint: "Auto, zdjęcia i wykonane prace", href: `${adminRoute}/collections/realizacje/create` },
  ];
  if (role === "wlasciciel") {
    tiles.push({ label: "Dane firmy", hint: "Telefon, adres i godziny", href: `${adminRoute}/globals/dane-firmy` });
  }
  tiles.push({ label: "Instrukcja", hint: "Jak to zrobić, krok po kroku", href: `${adminRoute}/instrukcja` });
  return tiles;
}

async function activeDocs(req: PayloadRequest, collection: "oferty" | "paski", title: "tytul" | "tekst", now: Date) {
  const iso = now.toISOString();
  const where: Where = {
    and: [
      { _status: { equals: "published" } },
      { or: [{ od: { exists: false } }, { od: { less_than_equal: iso } }] },
      { or: [{ do: { exists: false } }, { do: { greater_than_equal: iso } }] },
    ],
  };
  const { docs } = await req.payload.find({
    collection,
    where,
    sort: "_order",
    limit: LIMIT,
    pagination: false,
    depth: 0,
    select: { [title]: true, od: true, do: true },
    overrideAccess: false,
    req,
  });
  const adminRoute = req.payload.config.routes.admin;
  return (docs as unknown as (Record<string, unknown> & { id: number; od?: string | null; do?: string | null })[])
    .filter((doc) => isWithinWindow(doc.od ?? null, doc.do ?? null, now))
    .map((doc) => ({
      name: String(doc[title] ?? "") || UNTITLED,
      endsAt: doc.do ? warsaw.format(new Date(doc.do)) : null,
      href: `${adminRoute}/collections/${collection}/${doc.id}`,
    }));
}

async function publishedIds(req: PayloadRequest, collection: CollectionSlug): Promise<(number | string)[]> {
  const { docs } = await req.payload.find({
    collection,
    where: { _status: { equals: "published" } },
    pagination: false,
    depth: 0,
    select: {},
    overrideAccess: false,
    req,
  });
  return docs.map((doc) => doc.id);
}

async function withoutShells(
  req: PayloadRequest,
  slug: (typeof DRAFT_COLLECTIONS)[number]["slug"],
  title: string,
): Promise<Where | null> {
  if (slug !== "podstrony-uslug") {
    const shells = await draftShellIds(req, slug);
    return shells.length ? { parent: { not_in: shells } } : null;
  }
  const published = await publishedIds(req, slug as CollectionSlug);
  const titled: Where = { and: [{ [`version.${title}`]: { exists: true } }, { [`version.${title}`]: { not_equals: "" } }] };
  return published.length ? { or: [titled, { parent: { in: published } }] } : titled;
}

async function collectionDrafts(
  req: PayloadRequest,
  { slug, prefix, title, trash }: (typeof DRAFT_COLLECTIONS)[number],
): Promise<Drafts> {
  const conditions: Where[] = [{ latest: { equals: true } }, { "version._status": { equals: "draft" } }];
  const visible = await withoutShells(req, slug, title);
  if (visible) conditions.push(visible);
  if (trash) conditions.push({ "version.deletedAt": { exists: false } });
  const { docs, totalDocs } = await req.payload.findVersions({
    collection: slug as CollectionSlug,
    where: { and: conditions },
    sort: "-updatedAt",
    limit: DRAFT_LIMIT,
    depth: 0,
    select: { parent: true, updatedAt: true, version: { [title]: true } },
    overrideAccess: false,
    req,
  });
  const adminRoute = req.payload.config.routes.admin;
  const items = (docs as unknown as { parent: number; updatedAt: string; version?: Record<string, unknown> }[]).map(
    (doc) => ({
      label: `${prefix}: ${String(doc.version?.[title] ?? "") || UNTITLED}`,
      href: `${adminRoute}/collections/${slug}/${doc.parent}`,
      updatedAt: doc.updatedAt,
    }),
  );
  return { items, total: totalDocs };
}

async function globalDraft(req: PayloadRequest, { slug, label }: (typeof DRAFT_GLOBALS)[number]): Promise<Drafts> {
  const { docs } = await req.payload.findGlobalVersions({
    slug: slug as GlobalSlug,
    where: { and: [{ latest: { equals: true } }, { "version._status": { equals: "draft" } }] },
    limit: 1,
    pagination: false,
    depth: 0,
    select: { updatedAt: true },
    overrideAccess: false,
    req,
  });
  const href = `${req.payload.config.routes.admin}/globals/${slug}`;
  const items = (docs as unknown as { updatedAt: string }[]).map((doc) => ({ label, href, updatedAt: doc.updatedAt }));
  return { items, total: items.length };
}

function awaitsTotp(req: PayloadRequest): boolean {
  const custom = req.payload.config.custom as {
    totp?: { pluginOptions?: { disabled?: boolean; disableAccessWrapper?: boolean } };
  };
  const options = custom?.totp?.pluginOptions;
  if (!options || options.disabled || options.disableAccessWrapper) return false;
  return (req.user as { _strategy?: string } | null)?._strategy !== "totp";
}

async function settle<T>(req: PayloadRequest, queries: Promise<T>[]): Promise<{ values: T[]; failed: boolean }> {
  const results = await Promise.allSettled(queries);
  for (const result of results) {
    if (result.status === "rejected") {
      req.payload.logger.error({ err: result.reason, msg: "Pulpit: nie udało się wczytać listy." });
    }
  }
  return {
    values: results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : [])),
    failed: results.some((result) => result.status === "rejected"),
  };
}

export async function getDashboardData(req: PayloadRequest, now: Date): Promise<DashboardData> {
  if (awaitsTotp(req)) {
    return { activeOffers: [], activeBars: [], drafts: [], moreDrafts: 0, failed: { active: true, drafts: true } };
  }
  const [offers, bars, sources] = await Promise.all([
    settle(req, [activeDocs(req, "oferty", "tytul", now)]),
    settle(req, [activeDocs(req, "paski", "tekst", now)]),
    settle(req, [
      ...DRAFT_GLOBALS.map((entry) => globalDraft(req, entry)),
      ...DRAFT_COLLECTIONS.map((entry) => collectionDrafts(req, entry)),
    ]),
  ]);
  const drafts = sources.values
    .flatMap((source) => source.items)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, DRAFT_LIMIT)
    .map(({ label, href, updatedAt }) => ({ label, href, changedAt: warsaw.format(new Date(updatedAt)) }));
  return {
    activeOffers: offers.values.flat().map(({ name, ...rest }) => ({ title: name, ...rest })),
    activeBars: bars.values.flat().map(({ name, ...rest }) => ({ text: name, ...rest })),
    drafts,
    moreDrafts: sources.values.reduce((sum, source) => sum + source.total, 0) - drafts.length,
    failed: { active: offers.failed || bars.failed, drafts: sources.failed },
  };
}
