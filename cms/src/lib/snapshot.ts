import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, head, put } from "@vercel/blob";
import type { Payload, PayloadRequest } from "payload";
import { USERS_SLUG } from "../collections/Users";
import type { User } from "../payload-types";

export type Snapshot = {
  version: 1;
  generatedAt: string;
  oferty: unknown;
  paski: unknown;
  realizacje: unknown;
  "strona-glowna": unknown;
  "dane-firmy"?: unknown;
  "o-nas"?: unknown;
  voucher?: unknown;
  sklep?: unknown;
  "podstrony-uslug"?: unknown;
};

export const SNAPSHOT_PATH = "migawka/tresci.json";

export const SNAPSHOT_FILE = "tresci.json";

export const SNAPSHOT_DEBOUNCE_MS = 1000;

export const SNAPSHOT_READ_TIMEOUT_MS = 5000;

const COMMIT_WAIT_MS = 10_000;

const COLLECTIONS = ["oferty", "paski", "realizacje"] as const;

const PAGE_GLOBALS = ["dane-firmy", "o-nas", "voucher", "sklep"] as const;

const SERVICE_PAGES = "podstrony-uslug";

const SITE_READER = { id: 0, collection: USERS_SLUG, rola: "strona", _strategy: "api-key" } as unknown as User;

export async function buildSnapshot(payload: Payload, req?: PayloadRequest): Promise<Snapshot> {
  const read = () => ({
    overrideAccess: false,
    user: SITE_READER,
    req: req ? { transactionID: req.transactionID } : undefined,
  });
  const [oferty, paski, realizacje] = await Promise.all(
    COLLECTIONS.map((collection) =>
      payload.find({
        collection,
        where: { _status: { equals: "published" } },
        sort: "_order",
        depth: 1,
        limit: 100,
        draft: false,
        ...read(),
      }),
    ),
  );
  const readGlobal = (slug: string) =>
    payload.findGlobal({ slug: slug as never, depth: 1, draft: false, ...read() });
  const home = await readGlobal("strona-glowna");
  const snapshot: Snapshot = {
    version: 1,
    generatedAt: new Date().toISOString(),
    oferty,
    paski,
    realizacje,
    "strona-glowna": home,
  };
  for (const slug of PAGE_GLOBALS) {
    if (payload.config.globals.some((global) => (global.slug as string) === slug)) snapshot[slug] = await readGlobal(slug);
  }
  if (Object.hasOwn(payload.collections, SERVICE_PAGES)) {
    snapshot[SERVICE_PAGES] = await payload.find({
      collection: SERVICE_PAGES as never,
      where: { _status: { equals: "published" } },
      depth: 1,
      limit: 100,
      draft: false,
      ...read(),
    });
  }
  return snapshot;
}

export function snapshotTarget(): "blob" | "plik" | null {
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  if (process.env.SNAPSHOT_LOCAL_DIR?.trim()) return "plik";
  return null;
}

const localDir = () => path.resolve(process.env.SNAPSHOT_LOCAL_DIR!.trim());

async function readStoredSnapshot(abortSignal: AbortSignal): Promise<string | null> {
  const target = snapshotTarget();
  if (target === "plik") return readFile(path.join(localDir(), SNAPSHOT_FILE), "utf8");
  if (target !== "blob") return null;
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  const { url } = await head(SNAPSHOT_PATH, { token, abortSignal });
  const stored = await get(`${url}?v=${Date.now()}`, { access: "public", token, abortSignal });
  return stored?.stream ? new Response(stored.stream).text() : null;
}

const contentHash = (snapshot: object) =>
  createHash("sha256").update(JSON.stringify({ ...snapshot, generatedAt: "" })).digest("hex");

async function storedHash(): Promise<string | null> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(null);
    }, SNAPSHOT_READ_TIMEOUT_MS);
  });
  try {
    const body = await Promise.race([readStoredSnapshot(controller.signal), timedOut]);
    return body === null ? null : contentHash(JSON.parse(body) as object);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function writeIfChanged(payload: Payload): Promise<void> {
  const snapshot = await buildSnapshot(payload);
  if ((await storedHash()) === contentHash(snapshot)) return;
  await writeSnapshot(snapshot);
}

export async function writeSnapshot(snapshot: Snapshot): Promise<void> {
  const target = snapshotTarget();
  if (target === null) return;
  const body = JSON.stringify(snapshot);
  if (target === "blob") {
    await put(SNAPSHOT_PATH, body, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
      contentType: "application/json",
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return;
  }
  const dir = localDir();
  await mkdir(dir, { recursive: true });
  const temp = path.join(dir, `${SNAPSHOT_FILE}.${process.pid}.tmp`);
  await writeFile(temp, body);
  await rename(temp, path.join(dir, SNAPSHOT_FILE));
}

type QueueOptions = {
  run: () => Promise<void>;
  debounceMs?: number;
};

export type SnapshotQueue = {
  schedule: (req?: PayloadRequest) => Promise<void>;
  idle: () => Promise<void>;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForCommit(requests: Iterable<PayloadRequest>): Promise<void> {
  const deadline = Date.now() + COMMIT_WAIT_MS;
  for (const req of requests) {
    while (req.transactionID !== undefined && req.transactionID !== null && Date.now() < deadline) {
      await sleep(25);
    }
  }
}

export function createSnapshotQueue({ run, debounceMs = SNAPSHOT_DEBOUNCE_MS }: QueueOptions): SnapshotQueue {
  let pending: Set<PayloadRequest> | null = null;
  let loop: Promise<void> | null = null;

  async function drain() {
    try {
      while (pending) {
        await sleep(debounceMs);
        const requests = pending;
        pending = null;
        await waitForCommit(requests);
        try {
          await run();
        } catch (error) {
          console.warn(`[panel] Nie udało się zapisać migawki treści: ${error instanceof Error ? error.name : "błąd"}.`);
        }
      }
    } finally {
      loop = null;
    }
  }

  return {
    schedule(req) {
      pending ??= new Set();
      if (req) pending.add(req);
      loop ??= drain();
      return loop;
    },
    idle: () => loop ?? Promise.resolve(),
  };
}

let queue: SnapshotQueue | null = null;
let queuedPayload: Payload | null = null;

export function scheduleSnapshot(payload: Payload, req?: PayloadRequest): Promise<void> {
  if (snapshotTarget() === null) return Promise.resolve();
  queuedPayload = payload;
  queue ??= createSnapshotQueue({ run: () => writeIfChanged(queuedPayload!) });
  return queue.schedule(req);
}

export function snapshotIdle(): Promise<void> {
  return queue?.idle() ?? Promise.resolve();
}
