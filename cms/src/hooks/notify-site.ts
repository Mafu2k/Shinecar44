import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from "payload";
import { notifySite } from "../lib/notify-site";

export function notifyHooks(tags: string[]) {
  const afterChange: CollectionAfterChangeHook = async ({ doc }) => {
    await notifySite(tags);
    return doc;
  };
  const afterDelete: CollectionAfterDeleteHook = async ({ doc }) => {
    await notifySite(tags);
    return doc;
  };
  return { afterChange, afterDelete };
}
