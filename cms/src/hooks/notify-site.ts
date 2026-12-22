import { after } from "next/server";
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
  PayloadRequest,
} from "payload";
import { notifySite } from "../lib/notify-site";
import { scheduleSnapshot } from "../lib/snapshot";

function saveSnapshot(req: PayloadRequest) {
  const done = scheduleSnapshot(req.payload, req);
  try {
    after(() => done);
  } catch {
  }
}

export function notifyHooks(tags: string[]) {
  const afterChange: CollectionAfterChangeHook = async ({ doc, req }) => {
    await notifySite(tags);
    saveSnapshot(req);
    return doc;
  };
  const afterDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
    await notifySite(tags);
    saveSnapshot(req);
    return doc;
  };
  return { afterChange, afterDelete };
}

export function notifyGlobalHook(tags: string[]): GlobalAfterChangeHook {
  return async ({ doc, req }) => {
    await notifySite(tags);
    saveSnapshot(req);
    return doc;
  };
}
