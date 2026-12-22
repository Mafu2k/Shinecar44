import { randomUUID } from "node:crypto";
import {
  APIError,
  Forbidden,
  handleEndpoints,
  LockedAuth,
  ValidationError,
  type Payload,
  type PayloadRequest,
} from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { canReadContent, isEditor, isOwner, isSiteReader } from "../src/access";
import type { User } from "../src/payload-types";
import { checkLoginRateLimit, clientIp } from "../src/security/login-rate-limit";
import { validateStrongPassword } from "../src/security/password";
import { getTestPayload } from "./helpers";

const OWNER_PASSWORD = "Kr0kodyl-na-felgach!";
const EDITOR_PASSWORD = "Pianka-aktywna-na-szyby-7";
const SITE_PASSWORD = "Odkurzacz-z-turbina-i-wosk-9";
const FORGOT_MESSAGE = "Hasła nie da się tu zresetować. Skontaktuj się z osobą, która założyła Ci konto.";
const RATE_LIMIT_MESSAGE = "Za dużo prób logowania. Spróbuj za kilka minut.";

let ipCounter = 0;
function newIp() {
  ipCounter += 1;
  return `203.0.113.${ipCounter}`;
}
function reqFrom(ip: string): Partial<PayloadRequest> {
  return { headers: new Headers({ "x-forwarded-for": `${ip}, 10.0.0.1` }) };
}

describe("validateStrongPassword", () => {
  it("odrzuca słabe hasło", () => {
    expect(validateStrongPassword("haslo123456", [])).toEqual(expect.any(String));
  });

  it("przyjmuje mocne hasło", () => {
    expect(validateStrongPassword("Kr0kodyl-na-felgach!", [])).toBe(true);
  });

  it("wymaga 12 znaków", () => {
    const result = validateStrongPassword("Kx9#vLq2!mZ", []);
    expect(result).toEqual(expect.any(String));
    expect(result).toContain("12 znaków");
  });

  it("odrzuca hasło zbudowane z danych użytkownika", () => {
    expect(
      validateStrongPassword("jan.kowalski@shinecar44.pl", ["jan.kowalski@shinecar44.pl"]),
    ).toEqual(expect.any(String));
  });
});

describe("funkcje dostępu", () => {
  const args = (user: Partial<User> | null) =>
    ({ req: { user: user && { ...user, collection: "uzytkownicy" } } }) as never;

  it.each([
    ["wlasciciel", true, true, false, true],
    ["redaktor", false, true, false, true],
    ["strona", false, false, true, true],
  ] as const)("rola %s", (rola, owner, editor, site, content) => {
    const user = { id: 1, rola };
    expect(isOwner(args(user))).toBe(owner);
    expect(isEditor(args(user))).toBe(editor);
    expect(isSiteReader(args(user))).toBe(site);
    expect(canReadContent(args(user))).toBe(content);
  });

  it("niezalogowany nie ma żadnego dostępu", () => {
    expect(isOwner(args(null))).toBe(false);
    expect(isEditor(args(null))).toBe(false);
    expect(isSiteReader(args(null))).toBe(false);
    expect(canReadContent(args(null))).toBe(false);
  });
});

describe("konta, role i logowanie", () => {
  let payload: Payload;
  let owner: User;
  let editor: User;
  let site: User;
  let siteUser: User;
  const siteApiKey = randomUUID();

  beforeAll(async () => {
    payload = await getTestPayload();
    owner = await payload.create({
      collection: "uzytkownicy",
      data: { email: "wlasciciel@example.com", password: OWNER_PASSWORD, rola: "redaktor" },
    });
    editor = await payload.create({
      collection: "uzytkownicy",
      data: { email: "redaktor@example.com", password: EDITOR_PASSWORD, rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    site = await payload.create({
      collection: "uzytkownicy",
      data: {
        email: "strona@example.com",
        password: SITE_PASSWORD,
        rola: "strona",
        enableAPIKey: true,
        apiKey: siteApiKey,
      },
      user: owner,
      overrideAccess: false,
    });
    const auth = await payload.auth({
      headers: new Headers({ Authorization: `uzytkownicy API-Key ${siteApiKey}` }),
    });
    siteUser = auth.user as User;
  });

  it("konfiguracja: uzytkownicy jako konta panelu, TOTP z wymuszeniem", () => {
    expect(payload.config.admin.user).toBe("uzytkownicy");
    const auth = payload.collections.uzytkownicy.config.auth;
    expect(auth.maxLoginAttempts).toBe(5);
    expect(auth.lockTime).toBe(900000);
    expect(auth.tokenExpiration).toBe(28800);
    expect(auth.useAPIKey).toBe(true);
    expect(auth.cookies.sameSite).toBe("Lax");
    expect(payload.config.custom?.totp?.pluginOptions).toMatchObject({
      collection: "uzytkownicy",
      forceSetup: true,
      totp: { issuer: "SHINE CAR 44" },
      forceWhiteBackgroundOnQrCode: true,
      disabled: true,
    });
  });

  it("pierwsze konto dostaje rolę właściciela", () => {
    expect(owner.rola).toBe("wlasciciel");
    expect(editor.rola).toBe("redaktor");
  });

  it("odrzuca słabe hasło przy tworzeniu konta", async () => {
    const error = await payload
      .create({
        collection: "uzytkownicy",
        data: { email: "slabe@example.com", password: "haslo123456", rola: "redaktor" },
        user: owner,
        overrideAccess: false,
      })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).data.errors[0]?.path).toBe("password");
  });

  it("odrzuca słabe hasło przy zmianie hasła", async () => {
    await expect(
      payload.update({
        collection: "uzytkownicy",
        id: editor.id,
        data: { password: "redaktor@example.com" },
        user: owner,
        overrideAccess: false,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("odrzuca słabe hasło przy resecie hasła", async () => {
    const token = randomUUID().replaceAll("-", "");
    await payload.db.updateOne({
      collection: "uzytkownicy",
      id: editor.id,
      data: {
        resetPasswordToken: token,
        resetPasswordExpiration: new Date(Date.now() + 3_600_000).toISOString(),
      },
    });
    await expect(
      payload.resetPassword({
        collection: "uzytkownicy",
        data: { token, password: "haslo123456" },
        overrideAccess: true,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    const result = await payload.login({
      collection: "uzytkownicy",
      data: { email: "redaktor@example.com", password: EDITOR_PASSWORD },
      req: reqFrom(newIp()),
    });
    expect(result.user?.id).toBe(editor.id);
  });

  it("po 5 błędnych hasłach blokuje konto także dla poprawnego hasła", async () => {
    const email = "blokada@example.com";
    await payload.create({
      collection: "uzytkownicy",
      data: { email, password: EDITOR_PASSWORD, rola: "redaktor" },
      user: owner,
      overrideAccess: false,
    });
    const ip = newIp();
    for (let i = 0; i < 5; i += 1) {
      await expect(
        payload.login({
          collection: "uzytkownicy",
          data: { email, password: "zle-haslo-zle-haslo" },
          req: reqFrom(ip),
        }),
      ).rejects.toThrow();
    }
    await expect(
      payload.login({
        collection: "uzytkownicy",
        data: { email, password: EDITOR_PASSWORD },
        req: reqFrom(ip),
      }),
    ).rejects.toBeInstanceOf(LockedAuth);
  });

  it("redaktor dostaje 403 na liście kont, ale widzi swoje konto", async () => {
    const error = await payload
      .find({ collection: "uzytkownicy", user: editor, overrideAccess: false })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Forbidden);
    expect((error as Forbidden).status).toBe(403);

    const self = await payload.findByID({
      collection: "uzytkownicy",
      id: editor.id,
      user: editor,
      overrideAccess: false,
    });
    expect(self.email).toBe("redaktor@example.com");

    await expect(
      payload.findByID({
        collection: "uzytkownicy",
        id: owner.id,
        user: editor,
        overrideAccess: false,
      }),
    ).rejects.toThrow();
  });

  it("właściciel widzi wszystkie konta", async () => {
    const result = await payload.find({
      collection: "uzytkownicy",
      user: owner,
      overrideAccess: false,
    });
    expect(result.totalDocs).toBeGreaterThanOrEqual(3);
  });

  it("nikt poza właścicielem nie może skorzystać z „Nie pamiętam hasła”", async () => {
    const logError = vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);
    const response = await handleEndpoints({
      config: payload.config,
      request: new Request("http://localhost:3100/api/uzytkownicy/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "wlasciciel@example.com" }),
      }),
    });
    expect(response.status).toBe(403);
    expect(JSON.stringify(await response.json())).toContain(FORGOT_MESSAGE);
    expect(logError).toHaveBeenCalled();
    logError.mockRestore();

    await expect(
      payload.forgotPassword({
        collection: "uzytkownicy",
        data: { email: "wlasciciel@example.com" },
        disableEmail: true,
      }),
    ).rejects.toMatchObject({ status: 403, message: FORGOT_MESSAGE });

    const fresh = await payload.findByID({
      collection: "uzytkownicy",
      id: owner.id,
      showHiddenFields: true,
    });
    expect(fresh.resetPasswordToken ?? null).toBeNull();
  });

  describe("zmiana własnego konta", () => {
    const email = "zmiana@example.com";
    let self: User;

    beforeAll(async () => {
      self = await payload.create({
        collection: "uzytkownicy",
        data: { email, password: EDITOR_PASSWORD, rola: "redaktor", imie: "Anna Nowak" },
        user: owner,
        overrideAccess: false,
      });
    });

    it("redaktor zmienia własne hasło i loguje się nowym", async () => {
      const newPassword = "Glinka-lakiernicza-po-myjni-4";
      await payload.update({
        collection: "uzytkownicy",
        id: self.id,
        data: { password: newPassword },
        user: self,
        overrideAccess: false,
      });
      const result = await payload.login({
        collection: "uzytkownicy",
        data: { email, password: newPassword },
        req: reqFrom(newIp()),
      });
      expect(result.user?.id).toBe(self.id);
      await expect(
        payload.login({
          collection: "uzytkownicy",
          data: { email, password: EDITOR_PASSWORD },
          req: reqFrom(newIp()),
        }),
      ).rejects.toThrow();
    });

    it("własne hasło też musi być mocne", async () => {
      await expect(
        payload.update({
          collection: "uzytkownicy",
          id: self.id,
          data: { password: "haslo123456" },
          user: self,
          overrideAccess: false,
        }),
      ).rejects.toBeInstanceOf(ValidationError);
    });

    it("redaktor nie zmienia sobie e-maila, imienia, roli ani klucza API", async () => {
      const key = randomUUID();
      await payload
        .update({
          collection: "uzytkownicy",
          id: self.id,
          data: {
            email: "przejety@example.com",
            imie: "Ktoś Inny",
            rola: "wlasciciel",
            enableAPIKey: true,
            apiKey: key,
          },
          user: self,
          overrideAccess: false,
        })
        .catch(() => undefined);

      const fresh = await payload.findByID({ collection: "uzytkownicy", id: self.id });
      expect(fresh.email).toBe(email);
      expect(fresh.imie).toBe("Anna Nowak");
      expect(fresh.rola).toBe("redaktor");
      expect(fresh.enableAPIKey ?? false).toBe(false);
      const byKey = await payload.auth({
        headers: new Headers({ Authorization: `uzytkownicy API-Key ${key}` }),
      });
      expect(byKey.user).toBeNull();
    });

    it("redaktor nie zmienia cudzego konta", async () => {
      const error = await payload
        .update({
          collection: "uzytkownicy",
          id: editor.id,
          data: { password: "Glinka-lakiernicza-po-myjni-5" },
          user: self,
          overrideAccess: false,
        })
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(Forbidden);
      expect((error as Forbidden).status).toBe(403);
    });

    it("konto strony nie zmienia nawet własnego hasła", async () => {
      await expect(
        payload.update({
          collection: "uzytkownicy",
          id: siteUser.id,
          data: { password: "Glinka-lakiernicza-po-myjni-6" },
          user: siteUser,
          overrideAccess: false,
        }),
      ).rejects.toBeInstanceOf(Forbidden);
    });

    it("właściciel zmienia dane i rolę innego konta", async () => {
      const updated = await payload.update({
        collection: "uzytkownicy",
        id: self.id,
        data: { imie: "Anna Kowalska", rola: "wlasciciel" },
        user: owner,
        overrideAccess: false,
      });
      expect(updated.imie).toBe("Anna Kowalska");
      expect(updated.rola).toBe("wlasciciel");
    });
  });

  it("konto strony loguje się kluczem API i nie wchodzi do panelu", () => {
    expect(siteUser.id).toBe(site.id);
    expect(siteUser.rola).toBe("strona");
    const adminAccess = payload.collections.uzytkownicy.config.access.admin;
    expect(adminAccess?.({ req: { user: siteUser } } as never)).toBe(false);
    expect(adminAccess?.({ req: { user: editor } } as never)).toBe(true);
  });

  it("konto strony nie może tworzyć ani zmieniać niczego w żadnej kolekcji", async () => {
    const slugs = payload.config.collections
      .map((c) => c.slug)
      .filter((slug) => !slug.startsWith("payload-"));
    expect(slugs).toContain("uzytkownicy");
    expect(slugs).toContain("proby-logowania");

    for (const slug of slugs) {
      await expect(
        payload.create({ collection: slug, data: {}, user: siteUser, overrideAccess: false }),
        `create w ${slug}`,
      ).rejects.toBeInstanceOf(Forbidden);
      await expect(
        payload.update({
          collection: slug,
          where: { id: { exists: true } },
          data: {},
          user: siteUser,
          overrideAccess: false,
        }),
        `update w ${slug}`,
      ).rejects.toBeInstanceOf(Forbidden);
    }
  });

  it("logowanie liczy próby z jednego IP, także te nieudane", async () => {
    const ip = newIp();
    for (let i = 0; i < 10; i += 1) {
      await expect(
        payload.login({
          collection: "uzytkownicy",
          data: { email: "nie-ma-takiego@example.com", password: "cokolwiek-cokolwiek" },
          req: reqFrom(ip),
        }),
      ).rejects.not.toMatchObject({ status: 429 });
    }
    const error = await payload
      .login({
        collection: "uzytkownicy",
        data: { email: "redaktor@example.com", password: EDITOR_PASSWORD },
        req: reqFrom(ip),
      })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(APIError);
    expect(error).toMatchObject({ status: 429, message: RATE_LIMIT_MESSAGE });

    const ok = await payload.login({
      collection: "uzytkownicy",
      data: { email: "redaktor@example.com", password: EDITOR_PASSWORD },
      req: reqFrom(newIp()),
    });
    expect(ok.user?.id).toBe(editor.id);
  });

  it("próby logowania nie są dostępne przez API", async () => {
    await expect(
      payload.find({ collection: "proby-logowania", user: owner, overrideAccess: false }),
    ).rejects.toBeInstanceOf(Forbidden);
  });
});

describe("clientIp", () => {
  it("bierze pierwszą pozycję x-forwarded-for", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }))).toBe(
      "203.0.113.9",
    );
  });

  it("bez nagłówka zwraca „nieznane”", () => {
    expect(clientIp(new Headers())).toBe("nieznane");
    expect(clientIp(new Headers({ "x-forwarded-for": " " }))).toBe("nieznane");
  });
});

describe("checkLoginRateLimit", () => {
  let payload: Payload;
  beforeAll(async () => {
    payload = await getTestPayload();
  });

  it("przepuszcza 10 prób w 10 minut, 11. dostaje 429", async () => {
    const ip = "198.51.100.10";
    const start = Date.now();
    for (let i = 0; i < 10; i += 1) {
      await checkLoginRateLimit(payload, ip, new Date(start + i * 50_000));
    }
    const error = await checkLoginRateLimit(payload, ip, new Date(start + 540_000)).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(APIError);
    expect(error).toMatchObject({ status: 429, message: RATE_LIMIT_MESSAGE });

    await expect(
      checkLoginRateLimit(payload, "198.51.100.11", new Date(start + 540_000)),
    ).resolves.toBeUndefined();
  });

  it("równoległe próby z jednego IP nie omijają limitu", async () => {
    const ip = "198.51.100.30";
    const now = new Date();
    const results = await Promise.allSettled(
      Array.from({ length: 15 }, () => checkLoginRateLimit(payload, ip, now)),
    );
    const rejected = results.filter((r) => r.status === "rejected");
    expect(results.filter((r) => r.status === "fulfilled").length).toBeLessThanOrEqual(10);
    expect(rejected.length).toBeGreaterThanOrEqual(5);
    for (const r of rejected) {
      expect((r as PromiseRejectedResult).reason).toMatchObject({
        status: 429,
        message: RATE_LIMIT_MESSAGE,
      });
    }
  });

  it("nie liczy prób sprzed 11 minut i je usuwa", async () => {
    const ip = "198.51.100.20";
    const now = Date.now();
    const old = new Date(now - 11 * 60_000);
    for (let i = 0; i < 10; i += 1) {
      await checkLoginRateLimit(payload, ip, old);
    }
    await expect(checkLoginRateLimit(payload, ip, new Date(now))).resolves.toBeUndefined();

    const left = await payload.count({
      collection: "proby-logowania",
      where: { ip: { equals: ip } },
    });
    expect(left.totalDocs).toBe(1);
  });
});
