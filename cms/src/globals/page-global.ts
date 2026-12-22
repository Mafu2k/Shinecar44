import type { Field, GlobalConfig } from "payload";
import { canReadContent, canReadPublishedForSite, canReadVersions, isEditor, isOwner } from "../access";
import { notifyGlobalHook } from "../hooks/notify-site";
import { publishedGlobalForSite } from "../hooks/site-published-only";

type PageGlobalOptions = {
  slug: string;
  label: string;
  tag: string;
  fields: Field[];
  ownerOnly?: boolean;
  drafts?: boolean;
};

export function pageGlobal({ slug, label, tag, fields, ownerOnly = false, drafts = true }: PageGlobalOptions): GlobalConfig {
  const notify = notifyGlobalHook([tag]);
  return {
    slug,
    label,
    versions: drafts ? { drafts: { autosave: { interval: 800 } }, max: 30 } : undefined,
    hooks: {
      beforeRead: drafts ? [publishedGlobalForSite] : undefined,
      beforeChange: [notify.beforeChange],
      afterChange: [notify.afterChange],
    },
    access: {
      read: drafts ? canReadPublishedForSite : canReadContent,
      readVersions: canReadVersions,
      update: ownerOnly ? isOwner : isEditor,
    },
    fields,
  };
}
