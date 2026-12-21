import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Forbidden, type Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

const PASSWORD = "Kr0kodyl-na-felgach!";

describe("oferty z wymuszonym TOTP", () => {
  let payload: Payload;
  let session: User;
  let site: User;
  const siteKey = randomUUID();

  beforeAll(async () => {
    vi.stubEnv("TOTP_DISABLED", "0");
    payload = await getTestPayload();
    expect(payload.config.custom?.totp?.pluginOptions.disabled).toBe(false);

    await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@totp-oferty.test", password: PASSWORD, rola: "redaktor" },
    });
    await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "strona@totp-oferty.test",
        password: PASSWORD,
        rola: "strona",
        enableAPIKey: true,
        apiKey: siteKey,
      },
    });
    const data = readFileSync(path.join(__dirname, "fixtures", "ok.jpg"));
    const photo = await payload.create({
      collection: "media",
      data: { alt: "Auto" },
      file: { data, name: "ok.jpg", mimetype: "image/jpeg", size: data.length },
      overrideAccess: true,
    });
    await payload.create({
      collection: "oferty",
      data: { tytul: "Jawna", zajawka: "Opis.", zdjecie: photo.id, _status: "published" },
      draft: false as never,
      overrideAccess: true,
    });

    const { token } = await payload.login({
      collection: "uzytkownicy",
      data: { email: "redaktor@totp-oferty.test", password: PASSWORD },
    });
    const auth = (authorization: string) =>
      payload.auth({ headers: new Headers({ Authorization: authorization }) });
    session = (await auth(`JWT ${token}`)).user as User;
    site = (await auth(`uzytkownicy API-Key ${siteKey}`)).user as User;
  });

  it("zalogowany bez skonfigurowanego TOTP nie czyta ofert", async () => {
    expect(session.hasTotp).toBe(false);
    await expect(
      payload.find({ collection: "oferty", user: session, overrideAccess: false }),
    ).rejects.toBeInstanceOf(Forbidden);
  });

  it("strona z kluczem API czyta opublikowane oferty", async () => {
    const list = await payload.find({
      collection: "oferty",
      draft: false,
      user: site,
      overrideAccess: false,
    });
    expect(list.docs.map((d) => d.tytul)).toEqual(["Jawna"]);
  });
});
