import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const IV_LEN = 12;
const TAG_LEN = 16;
const RETENTION_DAYS = 30;

function keyBytes(keyB64: string): Buffer {
  const key = Buffer.from(keyB64, "base64");
  if (key.length !== 32) {
    throw new Error("BACKUP_KEY musi być kluczem base64 o długości dokładnie 32 bajty.");
  }
  return key;
}

export function encryptBackup(json: string, keyB64: string): Buffer {
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv("aes-256-gcm", keyBytes(keyB64), iv);
  const data = Buffer.concat([cipher.update(json, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]);
}

export function decryptBackup(buf: Buffer, keyB64: string): string {
  if (buf.length < IV_LEN + TAG_LEN) throw new Error("Kopia jest uszkodzona.");
  const decipher = createDecipheriv("aes-256-gcm", keyBytes(keyB64), buf.subarray(0, IV_LEN));
  decipher.setAuthTag(buf.subarray(IV_LEN, IV_LEN + TAG_LEN));
  return Buffer.concat([decipher.update(buf.subarray(IV_LEN + TAG_LEN)), decipher.final()]).toString("utf8");
}

export function backupsToDelete(names: string[], now: Date): string[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const cutoff = today - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  return names.filter((name) => {
    const match = /^kopie\/(\d{4})-(\d{2})-(\d{2})(?:-[^/]*)?\.bin$/.exec(name);
    if (!match) return false;
    const time = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return !Number.isNaN(time) && time < cutoff;
  });
}
