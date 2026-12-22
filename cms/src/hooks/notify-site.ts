import { after } from "next/server";
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  GlobalAfterChangeHook,
  GlobalBeforeChangeHook,
  PayloadRequest,
} from "payload";
import { notifySite } from "../lib/notify-site";
import { scheduleSnapshot } from "../lib/snapshot";

const PUBLISHED = "published";

type Doc = { id?: number | string; _status?: unknown } | null | undefined;

function saveSnapshot(req: PayloadRequest) {
  const done = scheduleSnapshot(req.payload, req);
  try {
    after(() => done);
  } catch {
  }
}

async function publish(tags: string[], req: PayloadRequest) {
  await notifySite(tags);
  saveSnapshot(req);
}

const liveKey = (slug: string, id?: number | string) => `notifyWasLive:${slug}:${id ?? ""}`;

async function collectionIsLive(req: PayloadRequest, collection: string, id: number | string) {
  const doc = await req.payload.db.findOne<{ id: number; _status?: string }>({
    collection: collection as never,
    where: { id: { equals: id } },
    req,
  });
  return doc?._status === PUBLISHED;
}

async function globalIsLive(req: PayloadRequest, slug: string) {
  const doc = await req.payload.db.findGlobal<{ _status?: string }>({ slug, req });
  return doc?._status === PUBLISHED;
}

async function changesSite(
  doc: Doc,
  previousDoc: Doc,
  wasLive: unknown,
  isLive: () => Promise<boolean>,
): Promise<boolean> {
  if (doc?._status === PUBLISHED) return true;
  const before = typeof wasLive === "boolean" ? wasLive : previousDoc?._status === PUBLISHED;
  return before && !(await isLive());
}

export function notifyHooks(tags: string[]) {
  const beforeChange: CollectionBeforeChangeHook = async ({ collection, data, originalDoc, req }) => {
    const id = (originalDoc as Doc)?.id;
    if (collection.versions?.drafts && id !== undefined && data._status !== PUBLISHED) {
      req.context[liveKey(collection.slug, id)] = await collectionIsLive(req, collection.slug, id);
    }
    return data;
  };
  const afterChange: CollectionAfterChangeHook = async ({ collection, doc, previousDoc, req }) => {
    const key = liveKey(collection.slug, doc.id);
    const wasLive = req.context[key];
    delete req.context[key];
    const changed =
      !collection.versions?.drafts ||
      (await changesSite(doc, previousDoc, wasLive, () => collectionIsLive(req, collection.slug, doc.id)));
    if (changed) await publish(tags, req);
    return doc;
  };
  const afterDelete: CollectionAfterDeleteHook = async ({ collection, doc, req }) => {
    if (!collection.versions?.drafts || (doc as Doc)?._status === PUBLISHED) await publish(tags, req);
    return doc;
  };
  return { beforeChange, afterChange, afterDelete };
}

export function notifyGlobalHook(tags: string[]) {
  const beforeChange: GlobalBeforeChangeHook = async ({ data, global, req }) => {
    if (global.versions?.drafts && data._status !== PUBLISHED) {
      req.context[liveKey(global.slug)] = await globalIsLive(req, global.slug);
    }
    return data;
  };
  const afterChange: GlobalAfterChangeHook = async ({ doc, global, previousDoc, req }) => {
    const key = liveKey(global.slug);
    const wasLive = req.context[key];
    delete req.context[key];
    const changed =
      !global.versions?.drafts ||
      req.context.isRestoringVersion === true ||
      (await changesSite(doc, previousDoc, wasLive, () => globalIsLive(req, global.slug)));
    if (changed) await publish(tags, req);
    return doc;
  };
  return { beforeChange, afterChange };
}
