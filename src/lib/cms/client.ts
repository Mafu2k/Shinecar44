export const CMS_TIMEOUT_MS = 8000;

export function cmsBaseUrl(): string | null {
  const raw = process.env.CMS_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function cmsConfigured(): boolean {
  return cmsBaseUrl() !== null && Boolean(process.env.CMS_API_KEY?.trim());
}

export function snapshotUrl(): string | null {
  const raw = process.env.CMS_SNAPSHOT_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export const MISSING_SNAPSHOT_WARNING =
  "Uwaga: strona czyta treść z panelu (CMS_URL, CMS_API_KEY), ale brak CMS_SNAPSHOT_URL. Gdy panel nie odpowie, strona pokaże treści zapasowe zamiast ostatniej opublikowanej wersji. Ustaw CMS_SNAPSHOT_URL (cms/README.md).";

export function missingSnapshotWarning(): string | null {
  return cmsConfigured() && snapshotUrl() === null ? MISSING_SNAPSHOT_WARNING : null;
}

export function absoluteCmsUrl(url: string): string | null {
  const base = cmsBaseUrl();
  if (url.startsWith("/") && !url.startsWith("//")) return base ? `${base}${url}` : null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null;
  } catch {
    return null;
  }
}

export async function fetchJson(url: string, headers: Record<string, string>, timeoutMs: number): Promise<unknown | null> {
  const signal = AbortSignal.timeout(timeoutMs);
  const timedOut = new Promise<never>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
  timedOut.catch(() => {});

  try {
    const res = await Promise.race([
      fetch(url, { headers: { ...headers, Accept: "application/json" }, redirect: "error", signal }),
      timedOut,
    ]);
    if (res.status !== 200) return null;
    return await Promise.race([res.json() as Promise<unknown>, timedOut]);
  } catch {
    return null;
  }
}

export async function cmsGet(path: string): Promise<unknown | null> {
  const base = cmsBaseUrl();
  const key = process.env.CMS_API_KEY?.trim();
  if (!base || !key) return null;
  return fetchJson(`${base}/api${path}`, { Authorization: `uzytkownicy API-Key ${key}` }, CMS_TIMEOUT_MS);
}

export function previewSecret(): string | null {
  return process.env.PREVIEW_SECRET?.trim() || null;
}

export function cmsPreviewConfigured(): boolean {
  return cmsBaseUrl() !== null && Boolean(process.env.CMS_PREVIEW_API_KEY?.trim()) && previewSecret() !== null;
}

export async function cmsPreviewGet(path: string): Promise<unknown | null> {
  const base = cmsBaseUrl();
  const key = process.env.CMS_PREVIEW_API_KEY?.trim();
  if (!base || !key) return null;
  return fetchJson(`${base}/api${path}`, { Authorization: `uzytkownicy API-Key ${key}` }, CMS_TIMEOUT_MS);
}
