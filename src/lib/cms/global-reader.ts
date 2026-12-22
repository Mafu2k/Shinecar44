import { cacheLife, cacheTag } from "next/cache";
import { cmsCacheLife, type CmsResult } from "@/lib/cms/cache";
import { cmsGet } from "@/lib/cms/client";
import { readWithSnapshot, type SnapshotKey } from "@/lib/cms/snapshot";

export async function readCmsResource<T>(options: {
  tag: string;
  path: string;
  draftPath: string;
  snapshotKey: SnapshotKey;
  parse: (json: unknown) => T | null;
  fallback: T;
}): Promise<CmsResult<T>> {
  cacheTag(options.tag);
  const result = await readWithSnapshot({
    panel: async () => {
      const json = await cmsGet(options.path);
      const data = json === null ? null : options.parse(json);
      if (data === null) throw new Error("Panel nie zwrócił treści.");
      return data;
    },
    draftPath: options.draftPath,
    key: options.snapshotKey,
    parse: options.parse,
    fallback: options.fallback,
  });
  cacheLife(cmsCacheLife(result.source));
  return result;
}
