import { timingSafeEqual } from "node:crypto";
import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, list, put } from "@vercel/blob";
import type { Endpoint } from "payload";
import { backupsToDelete, encryptBackup } from "../lib/backup";
import { deleteDraftShells } from "../lib/draft-shells";

const COLLECTIONS = ["oferty", "paski", "realizacje", "podstrony-uslug", "media"] as const;
const GLOBALS = ["strona-glowna", "o-nas", "voucher", "sklep", "dane-firmy"] as const;

function tokenMatches(header: string | null, secret: string): boolean {
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(header ?? "");
  if (actual.length !== expected.length) {
    timingSafeEqual(expected, expected);
    return false;
  }
  return timingSafeEqual(actual, expected);
}

export const backupEndpoint: Endpoint = {
  path: "/kopia",
  method: "get",
  handler: async (req) => {
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret || !tokenMatches(req.headers.get("authorization"), cronSecret)) {
      return new Response(null, { status: 401 });
    }
    const backupKey = process.env.BACKUP_KEY;
    if (!backupKey) {
      return Response.json({ error: "Kopia nie jest skonfigurowana." }, { status: 500 });
    }

    const now = new Date();
    try {
      await deleteDraftShells(req.payload, now);
    } catch {
      req.payload.logger.error("Kopia: nie udało się usunąć pustych szkiców, kopia jest robiona dalej.");
    }
    const data: Record<string, unknown> = {};
    for (const collection of COLLECTIONS) {
      const result = await req.payload.find({
        collection,
        overrideAccess: true,
        pagination: false,
        trash: true,
        depth: 0,
        ...(collection === "media" ? {} : { draft: true }),
      });
      data[collection] = result.docs;
    }
    for (const global of GLOBALS) {
      data[global] = await req.payload.findGlobal({ slug: global, overrideAccess: true, depth: 0, draft: true });
    }
    const encrypted = encryptBackup(JSON.stringify({ wykonano: now.toISOString(), ...data }), backupKey);
    const name = `kopie/${now.toISOString().slice(0, 10)}.bin`;

    const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
    let removed = 0;
    if (blobToken) {
      await put(name, encrypted, { access: "public", addRandomSuffix: true, token: blobToken });
      const { blobs } = await list({ prefix: "kopie/", token: blobToken });
      const old = backupsToDelete(blobs.map((b) => b.pathname), now);
      if (old.length) await del(blobs.filter((b) => old.includes(b.pathname)).map((b) => b.url), { token: blobToken });
      removed = old.length;
    } else {
      const dir = path.resolve(process.env.BACKUP_LOCAL_DIR || path.join(process.cwd(), "kopie"));
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, path.basename(name)), encrypted);
      const old = backupsToDelete((await readdir(dir)).map((f) => `kopie/${f}`), now);
      for (const file of old) await unlink(path.join(dir, path.basename(file)));
      removed = old.length;
    }
    return Response.json({ ok: true, usuniete: removed });
  },
};
