import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { seed } from "../src/seed";
import { VOUCHER } from "../../src/content/voucher";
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
    expect((await seed(payload)).created).toBe(1);
    expect((await seed(payload)).created).toBe(0);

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
