import { afterEach, describe, expect, it, vi } from "vitest";
import oNas from "./fixtures/cms-o-nas.json";
import podstrony from "./fixtures/cms-podstrony-uslug.json";
import sklep from "./fixtures/cms-sklep.json";
import home from "./fixtures/cms-strona-glowna.json";
import voucher from "./fixtures/cms-voucher.json";

const cache = vi.hoisted(() => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/cache", () => cache);
const client = vi.hoisted(() => ({ cmsGet: vi.fn() }));
vi.mock("@/lib/cms/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cms/client")>()),
  cmsGet: client.cmsGet,
}));

import { generateMetadata as aboutMetadata } from "@/app/o-nas/page";
import { generateMetadata as homeMetadata } from "@/app/page";
import { generateMetadata as shopMetadata } from "@/app/sklep/page";
import { generateMetadata as serviceMetadata } from "@/app/uslugi/[slug]/page";
import { generateMetadata as voucherMetadata } from "@/app/voucher/page";
import { SITE } from "@/data/site";
import { getHomeLayout, parseHomeLayout } from "@/lib/cms/home";

const obrazek = { id: 5, url: "/api/media/file/udostepnianie.webp", alt: "", width: 1200, height: 630, sizes: {} };
const seo = { tytul: "Tytuł z panelu", opis: "Opis z panelu.", obrazek };

function panel(bySlug: Record<string, unknown>) {
  vi.stubEnv("CMS_URL", "https://panel.example");
  vi.stubEnv("CMS_API_KEY", "klucz");
  client.cmsGet.mockImplementation(async (path: string) => bySlug[path.split("?")[0]!] ?? null);
}

const images = (meta: { openGraph?: unknown }) => (meta.openGraph as { images: { url: string }[] }).images;
const service = () => serviceMetadata({ params: Promise.resolve({ slug: "korekta-lakieru" }), searchParams: Promise.resolve({}) });

describe("metadane stron", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    client.cmsGet.mockReset();
  });

  it("bez panelu są dzisiejsze", async () => {
    vi.stubEnv("CMS_URL", "");
    const about = await aboutMetadata();
    expect(about.title).toBe("O nas: studio detailingu z pasji");
    expect(images(about)).toEqual([{ url: SITE.ogImage }]);
    const gift = await voucherMetadata();
    expect(gift.title).toBe("Voucher podarunkowy na detailing");
    expect(images(gift)).toEqual([{ url: "/zdjecia/voucher-okladka.webp" }]);
    expect((await shopMetadata()).title).toBe("Sklep z chemią detailingową");
    expect((await homeMetadata()).title).toEqual({
      absolute: "SHINE CAR 44: auto detailing Knurów, korekta lakieru, ceramika, pranie tapicerki",
    });
    expect(images(await service())).toEqual([{ url: "/zdjecia/miata_strona_www_2026.jpg" }]);
  });

  it("pola zakładki zastępują tytuł, opis i obrazek na każdej stronie", async () => {
    panel({
      "/globals/strona-glowna": { ...home, seo },
      "/globals/o-nas": { ...oNas, seo },
      "/globals/voucher": { ...voucher, seo },
      "/globals/sklep": { ...sklep, seo },
      "/podstrony-uslug": { docs: [{ ...podstrony.docs[0], adres: "korekta-lakieru", seo }] },
    });
    for (const meta of [await aboutMetadata(), await voucherMetadata(), await shopMetadata(), await service()]) {
      expect(meta.title).toBe("Tytuł z panelu");
      expect(meta.description).toBe("Opis z panelu.");
      expect(images(meta)).toEqual([{ url: "https://panel.example/api/media/file/udostepnianie.webp" }]);
    }
    expect((await homeMetadata()).title).toEqual({ absolute: "Tytuł z panelu" });
    expect((await getHomeLayout()).map((b) => b.id)).toEqual(parseHomeLayout(home).map((b) => b.id));
  });

  it("bez obrazka w zakładce używa głównego zdjęcia strony z panelu", async () => {
    const zdjecie = { ...obrazek, url: "/api/media/file/naglowek.webp" };
    panel({
      "/globals/o-nas": { ...oNas, zdjecieNaglowka: zdjecie },
      "/globals/voucher": voucher,
      "/podstrony-uslug": { docs: [{ ...podstrony.docs[0], adres: "korekta-lakieru", zdjecie }] },
    });
    const photo = [{ url: "https://panel.example/api/media/file/naglowek.webp" }];
    expect(images(await aboutMetadata())).toEqual(photo);
    expect(images(await service())).toEqual(photo);
    expect(images(await voucherMetadata())).toEqual([{ url: "https://panel.example/api/media/file/voucher-okladka.webp" }]);
  });

  it("błędne pola zakładki dają wartości z kodu", async () => {
    panel({ "/globals/sklep": { ...sklep, seo: { tytul: "a".repeat(66), opis: "  ", obrazek: 5 } } });
    const shop = await shopMetadata();
    expect(shop.title).toBe("Sklep z chemią detailingową");
    expect(shop.description).toContain("Sklep SHINE CAR 44");
    expect(images(shop)).toEqual([{ url: SITE.ogImage }]);
  });
});
