import { createHmac } from "node:crypto";
import { STATIC_ROUTES } from "../../../src/data/site";

export const PREVIEW_TTL_SEC = 600;

export const URL_STEP_SEC = 60;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type DocumentPath = string | ((data: { adres: string }) => string);

export const DOCUMENT_PATHS = {
  "strona-glowna": "/",
  "o-nas": "/o-nas",
  voucher: "/voucher",
  sklep: "/sklep",
  oferty: ({ adres }: { adres: string }) => `/oferty/${adres}`,
  "podstrony-uslug": ({ adres }: { adres: string }) => `/uslugi/${adres}`,
  realizacje: "/realizacje",
  paski: "/",
} satisfies Record<string, DocumentPath>;

export const PREVIEW_COLLECTIONS = ["oferty", "paski", "realizacje", "podstrony-uslug"];

export const PREVIEW_GLOBALS = ["strona-glowna", "o-nas", "voucher", "sklep"];

export const PREVIEW_BREAKPOINTS = [
  { name: "telefon", label: "Telefon", width: 390, height: 844 },
  { name: "komputer", label: "Komputer", width: 1280, height: 800 },
];

const BAR_PAGES: ReadonlySet<string> = new Set([...STATIC_ROUTES, "/oferty"]);

function barPath(data: Record<string, unknown>): string {
  const first = Array.isArray(data.strony) ? data.strony[0] : undefined;
  return data.gdzie === "wybrane" && typeof first === "string" && BAR_PAGES.has(first) ? first : DOCUMENT_PATHS.paski;
}

export function documentPath(slug: string, data: Record<string, unknown>): string | null {
  if (slug === "paski") return barPath(data);
  if (!Object.hasOwn(DOCUMENT_PATHS, slug)) return null;
  const path: DocumentPath = DOCUMENT_PATHS[slug as keyof typeof DOCUMENT_PATHS];
  if (typeof path === "string") return path;
  return typeof data.adres === "string" && SLUG.test(data.adres) ? path({ adres: data.adres }) : null;
}

export function signPreviewPath(path: string, secret: string, now: number = Date.now()): string {
  const expires = String(Math.floor(now / 1000 / URL_STEP_SEC) * URL_STEP_SEC + PREVIEW_TTL_SEC);
  const signature = createHmac("sha256", secret).update(`podglad.${expires}.${path}`).digest("hex");
  return new URLSearchParams({ sciezka: path, wazne: expires, podpis: signature }).toString();
}

function siteOrigin(): string | null {
  try {
    const url = new URL(process.env.SITE_URL?.trim() ?? "");
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

export function livePreviewUrl({ slug, data }: { slug: string; data: Record<string, unknown> }): string | null {
  const secret = process.env.PREVIEW_SECRET?.trim();
  const origin = siteOrigin();
  const path = documentPath(slug, data);
  if (!secret || !origin || path === null) return null;
  return `${origin}/api/podglad?${signPreviewPath(path, secret)}`;
}
