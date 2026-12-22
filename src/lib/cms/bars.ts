import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { cmsCacheLife, type CmsResult } from "@/lib/cms/cache";
import { cmsConfigured, cmsGet } from "@/lib/cms/client";
import { readWithSnapshot } from "@/lib/cms/snapshot";
import { isWithinWindow } from "@/lib/cms/schedule";
import { rawLinkSchema, resolveCmsLink } from "@/lib/cms/link";
import { docsListSchema, isoDateSchema } from "@/lib/cms/schemas";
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

export const BARS_DRAFT_QUERY = "/paski?sort=_order&depth=1&limit=100&draft=true";

const versionSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/)
  .refine((value) => !Number.isNaN(Date.parse(value)));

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

const later = (a: string | null, b: string | null) => (a === null ? b : b === null ? a : Date.parse(a) >= Date.parse(b) ? a : b);
const earlier = (a: string | null, b: string | null) => (a === null ? b : b === null ? a : Date.parse(a) <= Date.parse(b) ? a : b);

function resolveBarLink(raw: unknown, window: Window): { href: string | null; window: Window } | "odrzuc" {
  const result = resolveCmsLink(raw);
  if (result.status === "unsafe") return "odrzuc";
  if (result.status === "none") return { href: null, window };
  const { link } = result;
  if (link.kind !== "oferta") return { href: link.href, window };
  return {
    href: link.href,
    window: { startsAt: later(window.startsAt, link.startsAt), endsAt: earlier(window.endsAt, link.endsAt) },
  };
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

  const link = resolveBarLink(doc.link, { startsAt: doc.od, endsAt: doc.do });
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

function parseBarsList(json: unknown): Bar[] | null {
  return docsListSchema.safeParse(json).success ? parseBars(json) : null;
}

export async function fetchBars(): Promise<Bar[]> {
  if (!cmsConfigured()) return [];
  const bars = parseBarsList(await cmsGet(BARS_QUERY));
  if (bars === null) throw new Error("Panel nie zwrócił listy pasków.");
  return bars;
}

export function dropEnded(bars: Bar[], now: Date): Bar[] {
  return bars.filter((bar) => isWithinWindow(null, bar.endsAt, now));
}

export async function getBarsCached(): Promise<CmsResult<Bar[]>> {
  "use cache";
  cacheTag(BARS_TAG);
  const result = await readWithSnapshot<Bar[]>({
    panel: fetchBars,
    draftPath: BARS_DRAFT_QUERY,
    key: "paski",
    parse: parseBarsList,
    fallback: [],
  });
  cacheLife(cmsCacheLife(result.source));
  return { ...result, data: dropEnded(result.data, new Date()) };
}

export async function getBars(): Promise<Bar[]> {
  return (await getBarsCached()).data;
}
