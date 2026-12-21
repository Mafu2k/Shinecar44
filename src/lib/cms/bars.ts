import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { cmsConfigured, cmsGet } from "@/lib/cms/client";
import { isWithinWindow } from "@/lib/cms/schedule";
import { docsListSchema, isSafeHref, isoDateSchema } from "@/lib/cms/schemas";
import type { Bar } from "@/lib/cms/bar-view";

export {
  BAR_HEIGHT_PX,
  BAR_ROTATE_MS,
  barDwellMs,
  barsForPath,
  dismissKey,
  formatCountdown,
  matchesPath,
} from "@/lib/cms/bar-view";
export type { Bar, BarAnimation, BarColor, BarIcon, BarSpeed } from "@/lib/cms/bar-view";

export const BARS_TAG = "paski";

export const BARS_QUERY = "/paski?where[_status][equals]=published&sort=_order&depth=1&limit=100";

const versionSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/)
  .refine((value) => !Number.isNaN(Date.parse(value)));

const rawLinkSchema = z
  .object({
    rodzaj: z.enum(["brak", "podstrona", "oferta", "telefon", "adres"]).catch("brak"),
    sciezka: z.string().nullish(),
    oferta: z.unknown(),
    url: z.string().nullish(),
  })
  .nullish();

const rawLinkedOfferSchema = z.object({
  adres: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  od: isoDateSchema,
  do: isoDateSchema,
});

const rawBarSchema = z.object({
  id: z
    .union([z.number().int().nonnegative(), z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)])
    .transform(String),
  tekst: z.string().trim().min(1),
  link: rawLinkSchema,
  ikona: z.enum(["brak", "procent", "prezent", "zegar", "telefon"]).catch("brak"),
  kolor: z.enum(["czerwony", "czarny", "bialy", "grafit"]).catch("czerwony"),
  animacja: z.enum(["przewijanie", "przenikanie", "wjazd", "pulsowanie", "brak"]).catch("przewijanie"),
  tempo: z.enum(["wolne", "normalne", "szybkie"]).catch("normalne"),
  zamykany: z.boolean().nullish(),
  od: isoDateSchema,
  do: isoDateSchema,
  odliczanie: z.boolean().nullish(),
  gdzie: z.enum(["wszedzie", "wybrane"]).catch("wszedzie"),
  strony: z.array(z.string()).nullish(),
  updatedAt: versionSchema,
});

type Window = { startsAt: string | null; endsAt: string | null };

function phoneHref(value: string): string | null {
  const trimmed = value.trim();
  if (!/^\+?[0-9 ]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 6 || digits.length > 15) return null;
  return `tel:${trimmed.startsWith("+") ? "+" : ""}${digits}`;
}

const later = (a: string | null, b: string | null) => (a === null ? b : b === null ? a : Date.parse(a) >= Date.parse(b) ? a : b);
const earlier = (a: string | null, b: string | null) => (a === null ? b : b === null ? a : Date.parse(a) <= Date.parse(b) ? a : b);

function resolveLink(raw: z.infer<typeof rawLinkSchema>, window: Window): { href: string | null; window: Window } | "odrzuc" {
  const keep = (href: string | null) => ({ href, window });
  switch (raw?.rodzaj ?? "brak") {
    case "brak":
      return keep(null);
    case "podstrona": {
      const path = raw?.sciezka ?? "";
      return keep(path.startsWith("/") && isSafeHref(path) ? path : null);
    }
    case "telefon":
      return keep(raw?.url ? phoneHref(raw.url) : null);
    case "adres": {
      const url = raw?.url ?? "";
      if (!url) return keep(null);
      return isSafeHref(url) ? keep(url) : "odrzuc";
    }
    case "oferta": {
      const offer = rawLinkedOfferSchema.safeParse(raw?.oferta);
      if (!offer.success) return "odrzuc";
      return {
        href: `/oferty/${offer.data.adres}`,
        window: { startsAt: later(window.startsAt, offer.data.od), endsAt: earlier(window.endsAt, offer.data.do) },
      };
    }
  }
}

function toBar(raw: unknown): Bar | null {
  const parsed = rawBarSchema.safeParse(raw);
  if (!parsed.success) return null;
  const doc = parsed.data;

  let paths: Bar["paths"] = "all";
  if (doc.gdzie === "wybrane") {
    paths = (doc.strony ?? []).filter((p) => p.startsWith("/") && !p.startsWith("//"));
    if (paths.length === 0) return null;
  }

  const link = resolveLink(doc.link, { startsAt: doc.od, endsAt: doc.do });
  if (link === "odrzuc") return null;

  return {
    id: doc.id,
    version: doc.updatedAt,
    text: doc.tekst,
    href: link.href,
    icon: doc.ikona,
    color: doc.kolor,
    animation: doc.animacja,
    speed: doc.tempo,
    countdown: (doc.odliczanie ?? false) && link.window.endsAt !== null,
    startsAt: link.window.startsAt,
    endsAt: link.window.endsAt,
    paths,
    dismissible: doc.zamykany ?? true,
  };
}

export function parseBars(json: unknown): Bar[] {
  const list = docsListSchema.safeParse(json);
  if (!list.success) return [];
  return list.data.docs.map(toBar).filter((bar): bar is Bar => bar !== null);
}

export async function fetchBars(): Promise<Bar[]> {
  if (!cmsConfigured()) return [];
  const json = await cmsGet(BARS_QUERY);
  if (json === null || !docsListSchema.safeParse(json).success) {
    throw new Error("Panel nie zwrócił listy pasków.");
  }
  return parseBars(json);
}

export function dropEnded(bars: Bar[], now: Date): Bar[] {
  return bars.filter((bar) => isWithinWindow(null, bar.endsAt, now));
}

export async function getBarsCached(): Promise<Bar[]> {
  "use cache";
  cacheTag(BARS_TAG);
  cacheLife({ stale: 60, revalidate: 300, expire: 86400 });
  return dropEnded(await fetchBars(), new Date());
}

export async function getBars(): Promise<Bar[]> {
  try {
    return await getBarsCached();
  } catch {
    return [];
  }
}
