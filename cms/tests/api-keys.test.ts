import { randomUUID } from "node:crypto";
import { ValidationError, type Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { API_KEY_ROLE_MESSAGE } from "../src/collections/Users";
import type { User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

const PASSWORD = "Kr0kodyl-na-felgach!";

type ErrorWithData = { data?: { errors?: { path: string; message: string }[] } };

describe("klucze API tylko dla konta strony", () => {
  let payload: Payload;
  let owner: User;

  const byKey = async (key: string) =>
    (await payload.auth({ headers: new Headers({ Authorization: `uzytkownicy API-Key ${key}` }) })).user;
  const asOwner = { user: undefined as unknown as User, overrideAccess: false };
  const errorsOf = async (promise: Promise<unknown>) => {
    const error = await promise.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ValidationError);
    return (error as ErrorWithData).data?.errors ?? [];
  };

  beforeAll(async () => {
    payload = await getTestPayload();
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@klucze.test", password: PASSWORD, rola: "wlasciciel" },
    });
    asOwner.user = owner;
  });

  it("właściciel nie włączy klucza API na swoim koncie", async () => {
    const key = randomUUID();
    const errors = await errorsOf(
      payload.update({
        collection: "uzytkownicy",
        id: owner.id,
        data: { enableAPIKey: true, apiKey: key },
        ...asOwner,
      }),
    );
    expect(errors).toEqual([{ path: "enableAPIKey", message: API_KEY_ROLE_MESSAGE }]);
    expect(await byKey(key)).toBeNull();
  });

  it("nie da się utworzyć redaktora ani właściciela z kluczem API", async () => {
    for (const rola of ["redaktor", "wlasciciel"] as const) {
      const key = randomUUID();
      const errors = await errorsOf(
        payload.create({
          collection: "uzytkownicy",
          data: { email: `${rola}@klucze.test`, password: PASSWORD, rola, enableAPIKey: true, apiKey: key },
          ...asOwner,
        }),
      );
      expect(errors).toEqual([{ path: "enableAPIKey", message: API_KEY_ROLE_MESSAGE }]);
      expect(await byKey(key)).toBeNull();
    }
    await expect(
      payload.create({
        collection: "uzytkownicy",
        data: { email: "skrypt@klucze.test", password: PASSWORD, rola: "redaktor", enableAPIKey: true, apiKey: randomUUID() },
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("konto strony z kluczem działa, a po zmianie roli klucz znika", async () => {
    const key = randomUUID();
    const site = await payload.create({
      collection: "uzytkownicy",
      data: { email: "strona@klucze.test", password: PASSWORD, rola: "strona", enableAPIKey: true, apiKey: key },
      ...asOwner,
    });
    expect((await byKey(key))?.id).toBe(site.id);

    await payload.update({ collection: "uzytkownicy", id: site.id, data: { rola: "redaktor" }, ...asOwner });
    const fresh = await payload.findByID({ collection: "uzytkownicy", id: site.id, showHiddenFields: true });
    expect(fresh.enableAPIKey ?? false).toBe(false);
    expect(fresh.apiKey ?? null).toBeNull();
    expect(await byKey(key)).toBeNull();
  });

  it("klucz pozostawiony w bazie na koncie innym niż strona nie loguje", async () => {
    const key = randomUUID();
    const site = await payload.create({
      collection: "uzytkownicy",
      data: { email: "dawna-strona@klucze.test", password: PASSWORD, rola: "strona", enableAPIKey: true, apiKey: key },
      ...asOwner,
    });
    expect((await byKey(key))?.id).toBe(site.id);
    for (const rola of ["wlasciciel", "redaktor"] as const) {
      await payload.db.updateOne({ collection: "uzytkownicy", id: site.id, data: { rola } });
      expect(await byKey(key)).toBeNull();
    }
  });
});
