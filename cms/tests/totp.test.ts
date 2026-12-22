import { randomUUID } from "node:crypto";
import { Forbidden, type Payload } from "payload";
import { totpAccess } from "payload-totp";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { canReadContent } from "../src/access";
import type { User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

const PASSWORD = "Kr0kodyl-na-felgach!";

describe("TOTP z wymuszoną konfiguracją", () => {
  let payload: Payload;
  let ownerSession: User;
  let siteUser: User;
  const siteKey = randomUUID();

  beforeAll(async () => {
    vi.stubEnv("TOTP_DISABLED", "0");
    payload = await getTestPayload();
    expect(payload.config.custom?.totp?.pluginOptions.disabled).toBe(false);

    await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "wlasciciel@example.com",
        password: PASSWORD,
        rola: "wlasciciel",
      },
    });
    await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@example.com", password: PASSWORD, rola: "redaktor" },
    });
    await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "strona@example.com",
        password: PASSWORD,
        rola: "strona",
        enableAPIKey: true,
        apiKey: siteKey,
      },
    });

    const { token } = await payload.login({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@example.com", password: PASSWORD },
    });
    const auth = (authorization: string) =>
      payload.auth({ headers: new Headers({ Authorization: authorization }) });
    ownerSession = (await auth(`JWT ${token}`)).user as User;
    siteUser = (await auth(`uzytkownicy API-Key ${siteKey}`)).user as User;
  });

  it("właściciel bez skonfigurowanego TOTP nie dostaje danych", async () => {
    expect(ownerSession.rola).toBe("wlasciciel");
    expect(ownerSession.hasTotp).toBe(false);

    const list = await payload.find({
      collection: "uzytkownicy",
      user: ownerSession,
      overrideAccess: false,
    });
    expect(list.docs.map((d) => d.email)).toEqual(["wlasciciel@example.com"]);

    await expect(
      payload.create({
        collection: "uzytkownicy",
        data: { email: "nowy@example.com", password: PASSWORD, rola: "redaktor" },
        user: ownerSession,
        overrideAccess: false,
      }),
    ).rejects.toBeInstanceOf(Forbidden);

    const readContent = totpAccess(canReadContent);
    await expect(readContent({ req: { payload, user: ownerSession } } as never)).resolves.toBe(
      false,
    );
  });

  it("klucz API strony działa mimo wymuszonego TOTP", async () => {
    expect(siteUser.rola).toBe("strona");
    const readContent = totpAccess(canReadContent);
    await expect(readContent({ req: { payload, user: siteUser } } as never)).resolves.toBe(true);

    const self = await payload.findByID({
      collection: "uzytkownicy",
      id: siteUser.id,
      user: siteUser,
      overrideAccess: false,
    });
    expect(self.email).toBe("strona@example.com");
  });

  it("klucz API nie podlega wymuszeniu TOTP, dlatego ma go tylko konto strony", async () => {
    await expect(
      payload.update({
        collection: "uzytkownicy",
        id: ownerSession.id,
        data: { enableAPIKey: true, apiKey: randomUUID() },
      }),
    ).rejects.toMatchObject({
      data: { errors: [{ path: "enableAPIKey", message: "Klucz API może mieć tylko konto strony albo podglądu." }] },
    });
  });
});
