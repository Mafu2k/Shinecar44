import { createHmac } from "node:crypto";

export function signRevalidation(body: string, secret: string, timestamp: number): string {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}
