import { draftMode } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import type { CmsResult } from "@/lib/cms/cache";
import { cmsPreviewConfigured, cmsPreviewGet } from "@/lib/cms/client";

export async function isDraftMode(): Promise<boolean> {
  try {
    return (await draftMode()).isEnabled;
  } catch (error) {
    unstable_rethrow(error);
    return false;
  }
}

export async function readDraft<T>(options: {
  path: string;
  parse: (json: unknown) => T | null;
  fallback: T;
}): Promise<CmsResult<T> | null> {
  if (!cmsPreviewConfigured() || !(await isDraftMode())) return null;
  const json = await cmsPreviewGet(options.path);
  const data = json === null ? null : options.parse(json);
  return data === null ? { data: options.fallback, source: "zapas" } : { data, source: "panel" };
}
