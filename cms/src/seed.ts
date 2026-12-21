import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";
import { VOUCHER } from "../../src/content/voucher";

const VOUCHER_SLUG = "voucher-podarunkowy";
const COVER_ALT = "Okładka vouchera podarunkowego SHINE CAR 44";
const SITE_EMAIL = "strona@shinecar44.local";

export type SeedOptions = { siteApiKey?: string };

async function ensureCover(payload: Payload): Promise<number> {
  const existing = await payload.find({
    collection: "media",
    where: { alt: { equals: COVER_ALT } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  if (existing.docs[0]) return existing.docs[0].id;

  const data = await readFile(fileURLToPath(new URL("../../public/zdjecia/voucher-okladka.webp", import.meta.url)));
  const media = await payload.create({
    collection: "media",
    data: { alt: COVER_ALT },
    file: { data, mimetype: "image/webp", name: "voucher-okladka.webp", size: data.length },
    overrideAccess: true,
  });
  return media.id;
}

async function ensureSiteAccount(payload: Payload, apiKey: string): Promise<void> {
  const existing = await payload.find({
    collection: "uzytkownicy",
    where: { email: { equals: SITE_EMAIL } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  if (existing.docs[0]) return;
  const owners = await payload.count({
    collection: "uzytkownicy",
    where: { rola: { equals: "wlasciciel" } },
    overrideAccess: true,
  });
  if (owners.totalDocs === 0) {
    console.warn("Pominięto konto strony: najpierw załóż konto właściciela w panelu, potem uruchom seed ponownie.");
    return;
  }
  const site = await payload.create({
    collection: "uzytkownicy",
    data: {
      email: SITE_EMAIL,
      password: `Aa1!${randomBytes(32).toString("base64url")}`,
      rola: "strona",
      enableAPIKey: true,
      apiKey,
    },
    overrideAccess: true,
  });
  if (site.rola !== "strona") throw new Error("Konto strony dostało nieprawidłową rolę.");
}

export async function seed(
  payload: Payload,
  options: SeedOptions = { siteApiKey: process.env.SEED_SITE_API_KEY },
): Promise<{ created: number }> {
  let created = 0;

  const existing = await payload.find({
    collection: "oferty",
    where: { adres: { equals: VOUCHER_SLUG } },
    limit: 1,
    depth: 0,
    trash: true,
    draft: true,
    overrideAccess: true,
  });
  if (existing.docs.length === 0) {
    const zdjecie = await ensureCover(payload);
    await payload.create({
      collection: "oferty",
      data: {
        tytul: VOUCHER.title,
        adres: VOUCHER_SLUG,
        zajawka: VOUCHER.lead,
        zdjecie,
        etykieta: VOUCHER.badge,
        cena: { rodzaj: "brak" },
        przycisk: { rodzaj: "link", url: "/voucher", etykieta: "Szczegóły vouchera" },
        naGlownej: true,
        _status: "published",
      },
      overrideAccess: true,
    });
    created += 1;
  }

  if (options.siteApiKey) await ensureSiteAccount(payload, options.siteApiKey);

  return { created };
}

if (!process.env.VITEST) {
  const { getPayload } = await import("payload");
  const { default: config } = await import("./payload.config");
  const payload = await getPayload({ config });
  try {
    const { created } = await seed(payload);
    console.log(`Seed zakończony. Utworzono ofert: ${created}.`);
  } finally {
    await payload.destroy();
  }
}
