import { APIError, type Payload } from "payload";

export const LOGIN_ATTEMPTS_SLUG = "proby-logowania";
export const LOGIN_WINDOW_MS = 10 * 60 * 1000;
export const MAX_LOGIN_ATTEMPTS_PER_IP = 10;
export const UNKNOWN_IP = "nieznane";

export function clientIp(headers: Headers | undefined): string {
  const first = headers?.get("x-forwarded-for")?.split(",")[0]?.trim();
  return first || UNKNOWN_IP;
}

export async function checkLoginRateLimit(payload: Payload, ip: string, now: Date): Promise<void> {
  const windowStart = new Date(now.getTime() - LOGIN_WINDOW_MS).toISOString();

  await payload.db.deleteMany({
    collection: LOGIN_ATTEMPTS_SLUG,
    where: { at: { less_than: windowStart } },
  });

  await payload.create({
    collection: LOGIN_ATTEMPTS_SLUG,
    data: { ip, at: now.toISOString() },
    overrideAccess: true,
  });

  const recent = await payload.count({
    collection: LOGIN_ATTEMPTS_SLUG,
    where: { and: [{ ip: { equals: ip } }, { at: { greater_than: windowStart } }] },
    overrideAccess: true,
  });
  if (recent.totalDocs > MAX_LOGIN_ATTEMPTS_PER_IP) {
    throw new APIError("Za dużo prób logowania. Spróbuj za kilka minut.", 429, null, true);
  }
}
