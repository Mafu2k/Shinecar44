import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { seed } from "../src/seed";
import { VOUCHER } from "../../src/content/voucher";
import { GALLERY } from "../../src/content/gallery";
import { HOME } from "../../src/content/home";
import { getTestPayload } from "./helpers";

describe("seed", () => {
  let payload: Payload;

  beforeAll(async () => {
    payload = await getTestPayload();
  });

  const findVouchers = () =>
    payload.find({
      collection: "oferty",
      where: { adres: { equals: "voucher-podarunkowy" } },
      trash: true,
      draft: true,
      depth: 1,
      limit: 5,
      overrideAccess: true,
    });

  it("tworzy ofertę vouchera dokładnie raz, także przy ponownym uruchomieniu", async () => {
    const first = await seed(payload);
    expect(first).toEqual({ created: 1, projects: GALLERY.length, home: true });
    expect(await seed(payload)).toMatchObject({ created: 0, home: false });

    const { docs } = await findVouchers();
    expect(docs).toHaveLength(1);
    const offer = docs[0]!;
    expect(offer.tytul).toBe(VOUCHER.title);
    expect(offer.zajawka).toBe(VOUCHER.lead);
    expect(offer.zajawka.length).toBeLessThanOrEqual(160);
    expect(offer.etykieta).toBe(VOUCHER.badge);
    expect(offer.cena.rodzaj).toBe("brak");
    expect(offer.przycisk).toMatchObject({ rodzaj: "link", url: "/voucher", etykieta: "Szczegóły vouchera" });
    expect(offer.od).toBeFalsy();
    expect(offer.do).toBeFalsy();
    expect(offer.naGlownej).toBe(true);
    expect(offer._status).toBe("published");
    expect(typeof offer.zdjecie).toBe("object");
    expect((offer.zdjecie as { alt: string }).alt).toBe("Okładka vouchera podarunkowego SHINE CAR 44");

    const media = await payload.find({
      collection: "media",
      where: { alt: { equals: "Okładka vouchera podarunkowego SHINE CAR 44" } },
      overrideAccess: true,
    });
    expect(media.totalDocs).toBe(1);
  });

  it("nie tworzy duplikatu, gdy oferta jest w koszu", async () => {
    const { docs } = await findVouchers();
    await payload.update({
      collection: "oferty",
      id: docs[0]!.id,
      data: { deletedAt: new Date().toISOString() },
      trash: true,
      overrideAccess: true,
    });
    expect((await findVouchers()).docs[0]?.deletedAt).toBeTruthy();
    expect((await seed(payload)).created).toBe(0);
    expect((await findVouchers()).docs).toHaveLength(1);
  });

  const findProjects = () =>
    payload.find({
      collection: "realizacje",
      trash: true,
      draft: true,
      depth: 1,
      sort: "_order",
      limit: 50,
      overrideAccess: true,
    });

  it("tworzy realizacje z galerii dokładnie raz, ze zdjęciami wgranymi do biblioteki", async () => {
    expect((await seed(payload)).projects).toBe(0);

    const { docs } = await findProjects();
    expect(docs.map((d) => d.tytul)).toEqual(GALLERY.map((g) => g.title));
    for (const [i, doc] of docs.entries()) {
      const item = GALLERY[i]!;
      expect(doc.auto).toBe(item.vehicle);
      expect(doc.uslugi?.map((u) => u.nazwa)).toEqual(item.services);
      expect(doc.naGlownej).toBe(true);
      expect(doc._status).toBe("published");
      expect(doc.zdjecia).toHaveLength(1);
      const media = doc.zdjecia![0] as { alt: string; mimeType: string; width: number };
      expect(typeof media).toBe("object");
      expect(media.mimeType).toBe("image/webp");
      expect(media.alt).toBe(`${item.vehicle} po usłudze: ${item.title.toLowerCase()}`);
    }
    const media = await payload.count({ collection: "media", overrideAccess: true });
    expect(media.totalDocs).toBe(GALLERY.length + 3);
  });

  it("publikuje dzisiejszy układ strony głównej ze zdjęciami w bibliotece", async () => {
    const home = await payload.findGlobal({ slug: "strona-glowna", depth: 1, overrideAccess: true });
    expect(home._status).toBe("published");
    const blocks = home.bloki;
    expect(blocks.map((b) => b.blockType)).toEqual([
      "naglowek",
      "uslugi",
      "oferty",
      "o-nas",
      "realizacje",
      "zacheta",
      "opinie",
      "voucher",
      "sklep",
    ]);
    const hero = blocks[0] as Extract<(typeof blocks)[number], { blockType: "naglowek" }>;
    expect(hero).toMatchObject({ tytul: HOME.hero.title, podtytul: HOME.hero.subtitle, opis: HOME.hero.description });
    expect(hero.przyciski?.map((p) => p.link)).toEqual([
      expect.objectContaining({ rodzaj: "telefon", url: "+48 537 897 951", etykieta: "Zadzwoń" }),
      expect.objectContaining({ rodzaj: "podstrona", sciezka: "/kalkulator", etykieta: "Sprawdź cenę" }),
    ]);
    expect(hero.zdjecie).toMatchObject({ alt: HOME.hero.image.alt, mimeType: "image/webp" });
    const about = blocks[3] as Extract<(typeof blocks)[number], { blockType: "o-nas" }>;
    expect(about.akapity?.map((a) => a.tekst)).toEqual([...HOME.about.paragraphs]);
    expect(about.filary).toHaveLength(HOME.about.pillars.length);
    expect(about.zdjecie).toMatchObject({ alt: HOME.about.image.alt });
    expect(blocks.every((b) => b.ukryty === false)).toBe(true);
  });

  it("nie tworzy duplikatu realizacji, gdy jest w koszu", async () => {
    const { docs } = await findProjects();
    await payload.update({
      collection: "realizacje",
      id: docs[0]!.id,
      data: { deletedAt: new Date().toISOString() },
      trash: true,
      overrideAccess: true,
    });
    expect((await seed(payload)).projects).toBe(0);
    expect((await findProjects()).totalDocs).toBe(GALLERY.length);
  });

  it("zakłada konto strony tylko z podanym kluczem, bez duplikatów", async () => {
    const key = "klucz-testowy-seed-0123456789abcdef";
    const find = () =>
      payload.find({
        collection: "uzytkownicy",
        where: { email: { equals: "strona@shinecar44.local" } },
        overrideAccess: true,
      });
    await seed(payload, {});
    expect((await find()).totalDocs).toBe(0);

    await seed(payload, { siteApiKey: key });
    expect((await find()).totalDocs).toBe(0);

    await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@seed.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
      overrideAccess: true,
    });

    await seed(payload, { siteApiKey: key });
    await seed(payload, { siteApiKey: key });
    const { docs, totalDocs } = await find();
    expect(totalDocs).toBe(1);
    expect(docs[0]?.rola).toBe("strona");
    expect(docs[0]?.enableAPIKey).toBe(true);
  });
});
