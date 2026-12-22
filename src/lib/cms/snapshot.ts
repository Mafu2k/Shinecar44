import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { CMS_CACHE_LIFE, type CmsResult } from "@/lib/cms/cache";
import { cmsConfigured, fetchJson, snapshotUrl } from "@/lib/cms/client";

export { snapshotUrl };

export type Snapshot = {
  version: 1;
  generatedAt: string;
  oferty: unknown;
  paski: unknown;
  realizacje: unknown;
  "strona-glowna": unknown;
};

export type SnapshotKey = Exclude<keyof Snapshot, "version" | "generatedAt">;

export const SNAPSHOT_TIMEOUT_MS = 2000;

export const SNAPSHOT_TAG = "migawka";

const snapshotSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string(),
  oferty: z.unknown(),
  paski: z.unknown(),
  realizacje: z.unknown(),
  "strona-glowna": z.unknown(),
});

export async function getSnapshot(): Promise<Snapshot | null> {
  "use cache";
  cacheTag(SNAPSHOT_TAG);
  cacheLife(CMS_CACHE_LIFE);
  const url = snapshotUrl();
  if (!url) return null;
  const parsed = snapshotSchema.safeParse(await fetchJson(url, {}, SNAPSHOT_TIMEOUT_MS));
  if (!parsed.success) throw new Error("Migawka treści jest niedostępna.");
  return parsed.data as Snapshot;
}

export async function snapshotPart<K extends keyof Snapshot>(key: K): Promise<Snapshot[K] | null> {
  try {
    const snapshot = await getSnapshot();
    return snapshot?.[key] ?? null;
  } catch {
    return null;
  }
}

export async function readWithSnapshot<T>(options: {
  panel: () => Promise<T>;
  key: SnapshotKey;
  parse: (json: unknown) => T | null;
  fallback: T;
}): Promise<CmsResult<T>> {
  if (cmsConfigured()) {
    try {
      return { data: await options.panel(), source: "panel" };
    } catch {
    }
  }
  const part = await snapshotPart(options.key);
  const data = part === null ? null : options.parse(part);
  return data === null ? { data: options.fallback, source: "zapas" } : { data, source: "migawka" };
}
