import { type Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { LAST_OWNER_MESSAGE } from "../src/collections/Users";
import type { User } from "../src/payload-types";
import { getTestPayload } from "./helpers";

const PASSWORD = "Kr0kodyl-na-felgach!";

describe("ostatni właściciel", () => {
  let payload: Payload;
  let owner: User;

  const as = (user: User) => ({ user, overrideAccess: false });
  const messageOf = async (promise: Promise<unknown>) => {
    const error = (await promise.catch((e: unknown) => e)) as {
      message?: string;
      data?: { errors?: { message: string }[] };
    };
    return [error?.message, ...(error?.data?.errors ?? []).map((e) => e.message)].join(" | ");
  };
  const owners = async () =>
    (await payload.count({ collection: "uzytkownicy", where: { rola: { equals: "wlasciciel" } } })).totalDocs;

  beforeAll(async () => {
    payload = await getTestPayload();
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@ostatni.test", password: PASSWORD, rola: "wlasciciel" },
    });
  });

  it("jedyny właściciel nie zmieni sobie roli", async () => {
    for (const rola of ["redaktor", "strona"] as const) {
      const message = await messageOf(
        payload.update({ collection: "uzytkownicy", id: owner.id, data: { rola }, ...as(owner) }),
      );
      expect(message).toContain(LAST_OWNER_MESSAGE);
    }
    expect(await owners()).toBe(1);
  });

  it("jedynego właściciela nie da się usunąć (pojedynczo ani zbiorczo)", async () => {
    expect(
      await messageOf(payload.delete({ collection: "uzytkownicy", id: owner.id, ...as(owner) })),
    ).toContain(LAST_OWNER_MESSAGE);
    expect(
      await messageOf(
        payload.delete({ collection: "uzytkownicy", where: { rola: { equals: "wlasciciel" } }, ...as(owner) }),
      ),
    ).toContain(LAST_OWNER_MESSAGE);
    expect(await owners()).toBe(1);
  });

  it("zbiorcza zmiana roli albo usunięcie wszystkich właścicieli jest odrzucane w całości", async () => {
    await payload.create({
      collection: "uzytkownicy",
      data: { email: "drugi@ostatni.test", password: PASSWORD, rola: "wlasciciel" },
      ...as(owner),
    });
    const all = { rola: { equals: "wlasciciel" as const } };
    expect(
      await messageOf(
        payload.update({ collection: "uzytkownicy", where: all, data: { rola: "redaktor" }, ...as(owner) }),
      ),
    ).toContain(LAST_OWNER_MESSAGE);
    expect(
      await messageOf(payload.delete({ collection: "uzytkownicy", where: all, ...as(owner) })),
    ).toContain(LAST_OWNER_MESSAGE);
    expect(await owners()).toBe(2);
  });

  it("gdy jest drugi właściciel, jednego można zdegradować albo usunąć", async () => {
    const third = await payload.create({
      collection: "uzytkownicy",
      data: { email: "trzeci@ostatni.test", password: PASSWORD, rola: "wlasciciel" },
      ...as(owner),
    });
    const updated = await payload.update({
      collection: "uzytkownicy",
      id: third.id,
      data: { rola: "redaktor" },
      ...as(owner),
    });
    expect(updated.rola).toBe("redaktor");
    await payload.update({ collection: "uzytkownicy", id: third.id, data: { rola: "wlasciciel" }, ...as(owner) });
    await payload.delete({ collection: "uzytkownicy", id: third.id, ...as(owner) });
    expect(await owners()).toBe(2);
  });
});
