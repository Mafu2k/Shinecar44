export const CMS_TIMEOUT_MS = 3000;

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

export async function cmsGet(path: string): Promise<unknown | null> {
  const base = cmsBaseUrl();
  const key = process.env.CMS_API_KEY?.trim();
  if (!base || !key) return null;

  const signal = AbortSignal.timeout(CMS_TIMEOUT_MS);
  const timedOut = new Promise<never>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
  timedOut.catch(() => {});

  try {
    const res = await Promise.race([
      fetch(`${base}/api${path}`, {
        headers: { Authorization: `uzytkownicy API-Key ${key}`, Accept: "application/json" },
        redirect: "error",
        signal,
      }),
      timedOut,
    ]);
    if (res.status !== 200) return null;
    return await Promise.race([res.json() as Promise<unknown>, timedOut]);
  } catch {
    return null;
  }
}
