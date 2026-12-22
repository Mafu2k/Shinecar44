import { randomUUID } from "node:crypto";
import { Forbidden, type Payload } from "payload";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  COMPANY_HOURS_ORDER_MESSAGE,
  COMPANY_PHONE_MESSAGE,
  COMPANY_POSTAL_MESSAGE,
  COMPANY_SLUG,
  SOCIAL_MESSAGES,
} from "../src/globals/CompanyData";
import type { User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

type ErrorWithData = { data?: { errors?: { path: string; message: string }[] } };

const company = (extra: Record<string, unknown> = {}) => ({
  telefon: "+48 537 897 951",
  email: "biuro@przyklad.pl",
  adres: { ulica: "ul. Testowa 1", ulicaKrotko: "ul. Testowa 1", kodPocztowy: "44-190", miasto: "Knurów" },
  godziny: [{ odDnia: "pn", doDnia: "pt", otwarcie: "08:00", zamkniecie: "18:00" }],
  social: { facebook: "https://www.facebook.com/shinecar44", instagram: "", tiktok: null },
  ...extra,
});

describe("global dane-firmy", () => {
  let payload: Payload;
  let owner: User;
  let editor: User;
  let site: User;

  const save = (data: Record<string, unknown>, user: User) =>
    payload.updateGlobal({ slug: COMPANY_SLUG, data: data as never, user, overrideAccess: false });
  const read = () => payload.findGlobal({ slug: COMPANY_SLUG, user: site, overrideAccess: false, depth: 0 });
  const errorsOf = async (promise: Promise<unknown>) =>
    ((await promise.catch((e: unknown) => e)) as ErrorWithData).data?.errors ?? [];
  const rejects = async (data: Record<string, unknown>, message: string) =>
    expect(await errorsOf(save(company(data), owner))).toEqual([expect.objectContaining({ message })]);

  beforeAll(async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    payload = await getTestPayload();
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@firma.test", password: "Kr0kodyl-na-felgach!", rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@firma.test", password: "Pianka-aktywna-na-szyby-7", rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    site = await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "strona@firma.test",
        password: "Odkurzacz-z-turbina-i-wosk-9",
        rola: "strona",
        enableAPIKey: true,
        apiKey: randomUUID(),
      },
      user: owner,
      overrideAccess: false,
    });
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it("właściciel zapisuje, strona i redaktor czytają", async () => {
    await save(company(), owner);
    expect(await read()).toMatchObject({ globalType: "dane-firmy", telefon: "+48 537 897 951" });
    const seen = await payload.findGlobal({ slug: COMPANY_SLUG, user: editor, overrideAccess: false });
    expect(seen.email).toBe("biuro@przyklad.pl");
  });

  it("redaktor i konto strony nie zapisują", async () => {
    await save(company(), owner);
    await expect(save(company({ telefon: "+48 600 000 000" }), editor)).rejects.toThrow(Forbidden);
    await expect(save(company({ telefon: "+48 600 000 000" }), site)).rejects.toThrow(Forbidden);
    expect((await read()).telefon).toBe("+48 537 897 951");
  });

  it("telefon: dziewięć cyfr, opcjonalnie +48, ze spacjami, myślnikami i nawiasami", async () => {
    for (const telefon of ["+48 537 897 951", "537-897-951", "(+48) 537 897 951"]) {
      await expect(save(company({ telefon }), owner)).resolves.toBeTruthy();
    }
    for (const telefon of ["537 89", "+49 537 897 951", "537 897 951 wew. 2"]) await rejects({ telefon }, COMPANY_PHONE_MESSAGE);
    expect(COMPANY_PHONE_MESSAGE).toBe("Wpisz numer w formacie +48 537 897 951.");
    expect((await errorsOf(save(company({ telefon: "" }), owner))).map((e) => e.path)).toEqual(["telefon"]);
  });

  it("e-mail i adres są sprawdzane", async () => {
    expect((await errorsOf(save(company({ email: "to nie adres" }), owner))).map((e) => e.path)).toEqual(["email"]);
    expect((await errorsOf(save(company({ email: `biuro@${"a".repeat(60)}.${"b".repeat(40)}.pl` }), owner))).map((e) => e.path)).toEqual([
      "email",
    ]);
    const adres = company().adres;
    await rejects({ adres: { ...adres, kodPocztowy: "44190" } }, COMPANY_POSTAL_MESSAGE);
    expect(COMPANY_POSTAL_MESSAGE).toBe("Kod pocztowy w formacie 44-190.");
    for (const [name, limit] of [
      ["ulica", 80],
      ["ulicaKrotko", 40],
      ["miasto", 40],
    ] as const) {
      const errors = await errorsOf(save(company({ adres: { ...adres, [name]: "a".repeat(limit + 1) } }), owner));
      expect(errors.map((e) => e.path)).toEqual([`adres.${name}`]);
    }
  });

  it("godziny: HH:MM, otwarcie przed zamknięciem, dni po kolei, najwyżej 7 wierszy", async () => {
    const row = { odDnia: "pn", doDnia: "pt", otwarcie: "08:00", zamkniecie: "18:00" };
    await rejects({ godziny: [{ ...row, otwarcie: "18:00", zamkniecie: "08:00" }] }, COMPANY_HOURS_ORDER_MESSAGE);
    await rejects({ godziny: [{ ...row, otwarcie: "08:00", zamkniecie: "08:00" }] }, COMPANY_HOURS_ORDER_MESSAGE);
    for (const godziny of [
      [{ ...row, otwarcie: "8:00" }],
      [{ ...row, zamkniecie: "24:30" }],
      [{ ...row, odDnia: "pt", doDnia: "pn" }],
      Array.from({ length: 8 }, () => row),
    ]) {
      expect(await errorsOf(save(company({ godziny }), owner))).not.toEqual([]);
    }
    await expect(save(company({ godziny: [{ ...row, odDnia: "so", doDnia: "so" }] }), owner)).resolves.toBeTruthy();
    await expect(save(company({ godziny: [] }), owner)).resolves.toBeTruthy();
  });

  it("social: tylko https i właściwa domena", async () => {
    const social = company().social;
    for (const [name, value] of [
      ["instagram", "http://evil.com"],
      ["instagram", "http://instagram.com/shine_car44"],
      ["instagram", "https://instagram.com.evil.com/x"],
      ["facebook", "https://evilfacebook.com/x"],
      ["tiktok", "https://www.instagram.com/x"],
    ] as const) {
      await rejects({ social: { ...social, [name]: value } }, SOCIAL_MESSAGES[name]);
    }
    await expect(
      save(
        company({
          social: {
            facebook: "https://www.facebook.com/profile.php?id=1",
            instagram: "https://instagram.com/a",
            tiktok: "https://www.tiktok.com/@a",
          },
        }),
        owner,
      ),
    ).resolves.toBeTruthy();
  });
});
