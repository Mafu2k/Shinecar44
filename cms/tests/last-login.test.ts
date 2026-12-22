import { type Payload, type PayloadRequest } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

const PASSWORD = "Kr0kodyl-na-felgach!";
const reqFrom = (ip: string): Partial<PayloadRequest> => ({
  headers: new Headers({ "x-forwarded-for": `${ip}, 10.0.0.1` }),
});

describe("ostatnie logowanie", () => {
  let payload: Payload;
  let owner: User;
  let editor: User;

  beforeAll(async () => {
    payload = await getTestPayload();
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@logowanie.test", password: PASSWORD, rola: "wlasciciel" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@logowanie.test", password: PASSWORD, rola: "redaktor" },
    });
  });

  it("nowe konto nie ma daty logowania", () => {
    expect(editor.ostatnieLogowanie ?? null).toBeNull();
  });

  it("udane logowanie zapisuje datę", async () => {
    const before = Date.now();
    await payload.login({
      collection: "uzytkownicy",
      data: { email: editor.email, password: PASSWORD },
      req: reqFrom("198.51.100.21"),
    });
    const fresh = await payload.findByID({ collection: "uzytkownicy", id: editor.id });
    expect(fresh.ostatnieLogowanie).toBeTruthy();
    expect(new Date(fresh.ostatnieLogowanie as string).getTime()).toBeGreaterThanOrEqual(before - 1000);
  });

  it("nieudane logowanie nie zmienia daty", async () => {
    const stored = (await payload.findByID({ collection: "uzytkownicy", id: editor.id })).ostatnieLogowanie;
    await expect(
      payload.login({
        collection: "uzytkownicy",
        data: { email: editor.email, password: "zle-haslo-zle-haslo" },
        req: reqFrom("198.51.100.22"),
      }),
    ).rejects.toThrow();
    const after = (await payload.findByID({ collection: "uzytkownicy", id: editor.id })).ostatnieLogowanie;
    expect(after).toBe(stored);
  });

  it("nikt nie wpisze daty ręcznie, nawet właściciel", async () => {
    const stored = (await payload.findByID({ collection: "uzytkownicy", id: editor.id })).ostatnieLogowanie;
    for (const user of [owner, editor]) {
      await payload.update({
        collection: "uzytkownicy",
        id: editor.id,
        data: { ostatnieLogowanie: "2000-01-01T00:00:00.000Z" },
        user,
        overrideAccess: false,
      });
    }
    const after = (await payload.findByID({ collection: "uzytkownicy", id: editor.id })).ostatnieLogowanie;
    expect(after).toBe(stored);
  });
});
