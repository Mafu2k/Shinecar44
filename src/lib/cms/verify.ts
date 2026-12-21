import { createHmac, timingSafeEqual } from "node:crypto";

export const SIGNATURE_WINDOW_SEC = 300;

const TIMESTAMP = /^\d{1,12}$/;
const SIGNATURE = /^[0-9a-f]{64}$/i;

export function verifyRevalidation(
  body: string,
  timestamp: string | null,
  signature: string | null,
  secret: string,
  nowSec: number,
): boolean {
  if (!secret || !timestamp || !signature) return false;
  if (!TIMESTAMP.test(timestamp) || !SIGNATURE.test(signature)) return false;
  if (Math.abs(nowSec - Number(timestamp)) > SIGNATURE_WINDOW_SEC) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
