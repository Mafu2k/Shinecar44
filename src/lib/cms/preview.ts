import { createHmac, timingSafeEqual } from "node:crypto";
import { SERVICE_PAGES } from "../../content/service-pages";
import { STATIC_ROUTES } from "../../data/site";

export const PREVIEW_TTL_SEC = 600;

const EXPIRES = /^\d{1,12}$/;
const SIGNATURE = /^[0-9a-f]{64}$/;
const OFFER_PATH = /^\/oferty\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_PATH_LENGTH = 120;

const ROUTES: ReadonlySet<string> = new Set([
  ...STATIC_ROUTES,
  ...SERVICE_PAGES.map((page) => `/uslugi/${page.slug}`),
]);

export function isPreviewPath(path: string): boolean {
  if (path.length > MAX_PATH_LENGTH) return false;
  return ROUTES.has(path) || OFFER_PATH.test(path);
}

export function previewSignature(path: string, expires: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(`podglad.${expires}.${path}`).digest();
}

export type PreviewLink = { path: string; expired: boolean };

export function checkPreviewLink(params: URLSearchParams, secret: string, now: number = Date.now()): PreviewLink | null {
  const path = params.get("sciezka");
  const expires = params.get("wazne");
  const signature = params.get("podpis");
  if (!secret || path === null || expires === null || signature === null) return null;
  if (!EXPIRES.test(expires) || !SIGNATURE.test(signature)) return null;
  if (!timingSafeEqual(previewSignature(path, expires, secret), Buffer.from(signature, "hex"))) return null;
  if (!isPreviewPath(path)) return null;
  const remaining = Number(expires) * 1000 - now;
  if (remaining > PREVIEW_TTL_SEC * 1000) return null;
  return { path, expired: remaining < 0 };
}

export function verifyPreviewPath(params: URLSearchParams, secret: string, now: number = Date.now()): string | null {
  const link = checkPreviewLink(params, secret, now);
  return link === null || link.expired ? null : link.path;
}
