import { revalidateTag } from "next/cache";
import { z } from "zod";
import { verifyRevalidation } from "@/lib/cms/verify";

const REVALIDATE_TAGS = [
  "oferty",
  "paski",
  "realizacje",
  "strona-glowna",
  "dane-firmy",
  "o-nas",
  "voucher",
  "sklep",
  "podstrony-uslug",
] as const;

const MAX_BODY_BYTES = 4096;

const bodySchema = z.object({ tags: z.array(z.string().max(64)).max(20) });

const unauthorized = () => Response.json({ ok: false }, { status: 401 });

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret?.trim()) return unauthorized();

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return unauthorized();
  const body = await request.text().catch(() => null);
  if (body === null || Buffer.byteLength(body) > MAX_BODY_BYTES) return unauthorized();

  const ok = verifyRevalidation(
    body,
    request.headers.get("x-shine-timestamp"),
    request.headers.get("x-shine-signature"),
    secret,
    Math.floor(Date.now() / 1000),
  );
  if (!ok) return unauthorized();

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return unauthorized();
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return unauthorized();

  const tags = REVALIDATE_TAGS.filter((tag) => parsed.data.tags.includes(tag));
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return Response.json({ ok: true });
}
