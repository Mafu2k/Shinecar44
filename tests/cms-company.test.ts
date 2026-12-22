import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cache = vi.hoisted(() => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/cache", () => cache);
const client = vi.hoisted(() => ({ cmsGet: vi.fn() }));
vi.mock("@/lib/cms/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cms/client")>()),
  cmsGet: client.cmsGet,
}));

import { FALLBACK_COMPANY } from "@/content/company";
import { CMS_CACHE_LIFE, CMS_FAILURE_CACHE_LIFE } from "@/lib/cms/cache";
import {
  COMPANY_QUERY,
  COMPANY_TAG,
  formatHours,
  getCompanyData,
  getCompanyDataCached,
  parseCompany,
} from "@/lib/cms/company";
import { localBusinessJsonLd } from "@/lib/jsonld";

const fixture = {
  globalType: "dane-firmy",
  telefon: "537-897-951",
  email: "biuro@przyklad.pl",
  adres: { ulica: "ul. Nowa 2", ulicaKrotko: "ul. Nowa 2", kodPocztowy: "44-100", miasto: "Gliwice" },
  godziny: [
    { id: "a", odDnia: "pn", doDnia: "pt", otwarcie: "08:00", zamkniecie: "18:00" },
    { id: "b", odDnia: "so", doDnia: "so", otwarcie: "09:00", zamkniecie: "14:00" },
  ],
  social: { facebook: "https://www.facebook.com/nowy", instagram: null, tiktok: "" },
};

type JsonLdData = Record<string, unknown>;

beforeEach(() => {
  vi.stubEnv("CMS_URL", "https://panel.shinecar44.pl");
  vi.stubEnv("CMS_API_KEY", "klucz-testowy");
  client.cmsGet.mockReset();
  cache.cacheLife.mockClear();
  cache.cacheTag.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("parseCompany", () => {
  it("składa numer, e-mail, adres, mapę i godziny z dokumentu panelu", () => {
    const company = parseCompany(fixture)!;
    expect(company.phone).toBe("+48 537 897 951");
    expect(company.phoneHref).toBe("tel:+48537897951");
    expect(company.emailHref).toBe("mailto:biuro@przyklad.pl");
    expect(company.address).toEqual({ street: "ul. Nowa 2", streetShort: "ul. Nowa 2", postalCode: "44-100", city: "Gliwice" });
    expect(company.mapEmbedUrl).toBe(
      "https://maps.google.com/maps?q=Nowa+2,+44-100+Gliwice,+Polska&t=&z=16&ie=UTF8&iwloc=&output=embed",
    );
    expect(company.social).toEqual({ facebook: "https://www.facebook.com/nowy" });
    expect(company.hours[0]).toEqual({
      days: "pn–pt",
      from: "08:00",
      to: "18:00",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    });
    expect(company.hours[1]).toMatchObject({ days: "sob", dayOfWeek: ["Saturday"] });
  });

  it("puste i błędne pola biorą wartość z kodu, błędne wiersze i linki znikają", () => {
    const company = parseCompany({
      globalType: "dane-firmy",
      telefon: "537 89",
      email: "nie adres",
      adres: { ulica: " ", kodPocztowy: "44190", miasto: null },
      godziny: [
        null,
        { odDnia: "pn", doDnia: "xx", otwarcie: "08:00", zamkniecie: "18:00" },
        { odDnia: "pn", doDnia: "pt", otwarcie: "18:00", zamkniecie: "08:00" },
      ],
      social: { facebook: "javascript:alert(1)", instagram: "http://instagram.com/a" },
    })!;
    expect(company).toEqual({ ...FALLBACK_COMPANY, hours: [], social: {} });
  });

  it("nigdy niezapisany global to dane z kodu, a obca odpowiedź to brak danych", () => {
    expect(parseCompany({ globalType: "dane-firmy" })).toEqual(FALLBACK_COMPANY);
    expect(parseCompany(null)).toBeNull();
    expect(parseCompany({ errors: [] })).toBeNull();
    expect(parseCompany([])).toBeNull();
  });

  it("dane z kodu są takie jak dotąd", () => {
    expect(FALLBACK_COMPANY).toMatchObject({
      phone: "+48 537 897 951",
      phoneHref: "tel:+48537897951",
      email: "shine44car@gmail.com",
      emailHref: "mailto:shine44car@gmail.com",
      address: {
        street: "ul. Thomasa Woodrowa Wilsona 55",
        streetShort: "ul. T.W. Wilsona 55",
        postalCode: "44-190",
        city: "Knurów",
      },
      hours: [],
      social: {
        facebook: "https://www.facebook.com/profile.php?id=61579642982437",
        instagram: "https://www.instagram.com/shine_car44/",
        tiktok: "https://www.tiktok.com/@shine_car44",
      },
      mapEmbedUrl:
        "https://maps.google.com/maps?q=Thomasa+Woodrowa+Wilsona+55,+44-190+Knur%C3%B3w,+Polska&t=&z=16&ie=UTF8&iwloc=&output=embed",
    });
  });
});

describe("godziny", () => {
  it("formatHours łączy dni z godzinami", () => {
    expect(formatHours(parseCompany(fixture)!.hours)).toEqual(["pn–pt 08:00–18:00", "sob 09:00–14:00"]);
    expect(formatHours([])).toEqual([]);
  });

  it("JSON-LD ma openingHoursSpecification tylko z godzinami", () => {
    expect(localBusinessJsonLd(FALLBACK_COMPANY) as JsonLdData).not.toHaveProperty("openingHoursSpecification");
    expect(localBusinessJsonLd({ ...FALLBACK_COMPANY, social: {} }) as JsonLdData).not.toHaveProperty("sameAs");
    const data = localBusinessJsonLd(parseCompany(fixture)!) as JsonLdData;
    expect(data.telephone).toBe("+48537897951");
    expect((data.openingHoursSpecification as object[])[1]).toEqual({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Saturday"],
      opens: "09:00",
      closes: "14:00",
    });
  });
});

describe("odczyt danych firmy", () => {
  it("pyta panel o global z tagiem dane-firmy", async () => {
    client.cmsGet.mockResolvedValue(fixture);
    const result = await getCompanyDataCached();
    expect(client.cmsGet).toHaveBeenCalledWith(COMPANY_QUERY);
    expect(COMPANY_QUERY).toBe("/globals/dane-firmy?depth=0");
    expect(cache.cacheTag).toHaveBeenCalledWith(COMPANY_TAG);
    expect(cache.cacheLife).toHaveBeenCalledWith(CMS_CACHE_LIFE);
    expect(result.source).toBe("panel");
    expect(await getCompanyData()).toEqual(result.data);
  });

  it("awaria panelu daje dane z kodu na krótko", async () => {
    client.cmsGet.mockRejectedValue(new Error("sieć"));
    expect(await getCompanyDataCached()).toEqual({ data: FALLBACK_COMPANY, source: "zapas" });
    expect(cache.cacheLife).toHaveBeenCalledWith(CMS_FAILURE_CACHE_LIFE);
  });

  it("bez panelu: dane z kodu bez zapytania", async () => {
    vi.stubEnv("CMS_URL", "");
    expect(await getCompanyData()).toBe(FALLBACK_COMPANY);
    expect(client.cmsGet).not.toHaveBeenCalled();
  });
});
