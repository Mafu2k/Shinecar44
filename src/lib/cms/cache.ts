import { cmsConfigured } from "@/lib/cms/client";

export const CMS_CACHE_LIFE = { stale: 60, revalidate: 300, expire: 86400 } as const;

export const CMS_FAILURE_CACHE_LIFE = { stale: 60, revalidate: 30, expire: 300 } as const;

export type CmsSource = "panel" | "migawka" | "zapas";

export interface CmsResult<T> {
  data: T;
  source: CmsSource;
}

export function cmsCacheLife(source: CmsSource): typeof CMS_CACHE_LIFE | typeof CMS_FAILURE_CACHE_LIFE {
  return source === "panel" || !cmsConfigured() ? CMS_CACHE_LIFE : CMS_FAILURE_CACHE_LIFE;
}
