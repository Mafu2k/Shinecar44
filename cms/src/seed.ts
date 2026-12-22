import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";
import { VOUCHER } from "../../src/content/voucher";
import { GALLERY, type GalleryItem } from "../../src/content/gallery";
import { HOME } from "../../src/content/home";
import { SITE } from "../../src/data/site";

const VOUCHER_SLUG = "voucher-podarunkowy";
const COVER_ALT = "Okładka vouchera podarunkowego SHINE CAR 44";
const SITE_EMAIL = "strona@shinecar44.local";

export type SeedOptions = { siteApiKey?: string };

const SITE_PUBLIC_DIR = fileURLToPath(new URL("../../public/", import.meta.url));

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export function projectImageAlt(item: Pick<GalleryItem, "vehicle" | "title">): string {
  return `${item.vehicle} po usłudze: ${item.title.toLowerCase()}`;
}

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

async function ensureMediaFromPublic(payload: Payload, publicPath: string, alt: string): Promise<number> {
  const existing = await payload.find({
    collection: "media",
    where: { alt: { equals: alt } },
    limit: 1,
    depth: 0,
    trash: true,
    overrideAccess: true,
  });
  if (existing.docs[0]) return existing.docs[0].id;

  const file = path.join(SITE_PUBLIC_DIR, publicPath.replace(/^\/+/, ""));
  const mimetype = MIME_BY_EXT[path.extname(file).toLowerCase()];
  if (!mimetype) throw new Error(`Nieobsługiwany typ zdjęcia w seedzie: ${publicPath}`);
  const data = await readFile(file);
  const media = await payload.create({
    collection: "media",
    data: { alt },
    file: { data, mimetype, name: path.basename(file), size: data.length },
    overrideAccess: true,
  });
  return media.id;
}

async function seedProjects(payload: Payload): Promise<number> {
  let created = 0;
  for (const item of GALLERY) {
    const existing = await payload.find({
      collection: "realizacje",
      where: { tytul: { equals: item.title } },
      limit: 1,
      depth: 0,
      trash: true,
      draft: true,
      overrideAccess: true,
    });
    if (existing.docs.length > 0) continue;
    const photo = await ensureMediaFromPublic(payload, item.image, projectImageAlt(item));
    await payload.create({
      collection: "realizacje",
      data: {
        tytul: item.title,
        auto: item.vehicle,
        zdjecia: [photo],
        uslugi: item.services.map((nazwa) => ({ nazwa })),
        naGlownej: true,
        _status: "published",
      },
      overrideAccess: true,
    });
    created += 1;
  }
  return created;
}

function homeButton(button: (typeof HOME.hero.buttons)[number]) {
  return button.kind === "telefon"
    ? { rodzaj: "telefon" as const, url: SITE.phone, etykieta: button.label }
    : { rodzaj: "podstrona" as const, sciezka: button.path, etykieta: button.label };
}

async function seedHomePage(payload: Payload): Promise<boolean> {
  const current = await payload.findGlobal({ slug: "strona-glowna", draft: true, depth: 0, overrideAccess: true });
  if ((current.bloki ?? []).length > 0) return false;

  const heroImage = await ensureMediaFromPublic(payload, HOME.hero.image.src, HOME.hero.image.alt);
  const aboutImage = await ensureMediaFromPublic(payload, HOME.about.image.src, HOME.about.image.alt);
  await payload.updateGlobal({
    slug: "strona-glowna",
    data: {
      _status: "published",
      bloki: [
        {
          blockType: "naglowek",
          tlo: "czarne",
          zdjecie: heroImage,
          tytul: HOME.hero.title,
          podtytul: HOME.hero.subtitle,
          opis: HOME.hero.description,
          przyciski: HOME.hero.buttons.map((button) => ({ link: homeButton(button) })),
        },
        { blockType: "uslugi", tlo: "ciemne", tytul: HOME.services.title },
        { blockType: "oferty", tlo: "czarne", tytul: HOME.offers.title, liczba: HOME.offers.count },
        {
          blockType: "o-nas",
          tlo: "sciana",
          zdjecie: aboutImage,
          tytul: HOME.about.title,
          akapity: HOME.about.paragraphs.map((tekst) => ({ tekst })),
          filary: HOME.about.pillars.map(({ title, text }) => ({ tytul: title, tekst: text })),
          przycisk: { rodzaj: "podstrona", sciezka: HOME.about.path },
        },
        {
          blockType: "realizacje",
          tlo: "ciemne",
          tytul: HOME.projects.title,
          liczba: HOME.projects.count,
          uklad: "schodki",
        },
        { blockType: "zacheta", tlo: "czerwone", tytul: HOME.cta.title, tekst: HOME.cta.text },
        { blockType: "opinie", tlo: "sciana" },
        { blockType: "voucher", tlo: "ciemne" },
        { blockType: "sklep", tlo: "ciemne" },
      ],
    },
    overrideAccess: true,
  });
  return true;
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
): Promise<{ created: number; projects: number; home: boolean }> {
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

  const projects = await seedProjects(payload);
  const home = await seedHomePage(payload);

  if (options.siteApiKey) await ensureSiteAccount(payload, options.siteApiKey);

  return { created, projects, home };
}

if (!process.env.VITEST) {
  const { getPayload } = await import("payload");
  const { default: config } = await import("./payload.config");
  const payload = await getPayload({ config });
  try {
    const { created, projects, home } = await seed(payload);
    console.log(
      `Seed zakończony. Utworzono ofert: ${created}, realizacji: ${projects}, układ strony głównej: ${home ? "tak" : "już był"}.`,
    );
  } finally {
    const { snapshotIdle } = await import("./lib/snapshot");
    await snapshotIdle();
    await payload.destroy();
  }
}
