import { afterEach, describe, expect, it, vi } from "vitest";
import { panelPath } from "../src/payload.config";
import { securityHeaders } from "../src/security/headers";
import { totpDisabled } from "../src/security/totp";

describe("panelPath", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("rzuca dla pustej wartości", () => {
    vi.stubEnv("PANEL_PATH", "");
    expect(() => panelPath()).toThrow();
  });

  it("rzuca dla /admin (także z ukośnikiem na końcu)", () => {
    vi.stubEnv("PANEL_PATH", "/admin");
    expect(() => panelPath()).toThrow();
    vi.stubEnv("PANEL_PATH", "/admin/");
    expect(() => panelPath()).toThrow();
  });

  it("rzuca, gdy ścieżka nie zaczyna się od ukośnika", () => {
    vi.stubEnv("PANEL_PATH", "studio");
    expect(() => panelPath()).toThrow();
  });

  it("zwraca ścieżkę z env", () => {
    expect(panelPath()).toBe("/studio-lokalny");
  });
});

describe("konfiguracja Payload", () => {
  it("jest zabezpieczona i po polsku", async () => {
    const { default: config } = await import("../src/payload.config");
    const c = await config;
    expect(c.graphQL.disable).toBe(true);
    expect(c.routes.admin).toBe(process.env.PANEL_PATH);
    expect(c.cors).toEqual([]);
    expect(c.csrf).toEqual([process.env.PANEL_URL]);
    expect(c.i18n.fallbackLanguage).toBe("pl");
    expect(Object.keys(c.i18n.supportedLanguages ?? {})).toEqual(["pl"]);
    expect(c.admin.meta?.robots).toBe("noindex, nofollow");
    expect(c.admin.meta?.titleSuffix).toBe(" | Panel SHINE CAR 44");
  });

  it("nie pokazuje zakładki API w żadnym formularzu", async () => {
    const { default: config } = await import("../src/payload.config");
    const c = await config;
    const own = [...c.collections, ...c.globals].filter(
      (entity) => !entity.slug.startsWith("payload-") && entity.admin?.hidden !== true,
    );
    expect(own.map((entity) => entity.slug)).toEqual(expect.arrayContaining(["oferty", "media", "uzytkownicy", "dane-firmy"]));
    for (const entity of own) expect(entity.admin?.hideAPIURL, entity.slug).toBe(true);
  });
});

describe("securityHeaders", () => {
  const headers = securityHeaders("https://panel.example");
  const get = (k: string) => headers.find((h) => h.key === k)?.value ?? "";

  it("ustawia nagłówki ochronne", () => {
    expect(get("X-Frame-Options")).toBe("DENY");
    expect(get("Referrer-Policy")).toBe("same-origin");
    expect(get("Strict-Transport-Security")).toContain("max-age=63072000");
    expect(get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("CSP blokuje osadzanie w ramkach", () => {
    expect(get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
  });
});

describe("totpDisabled", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("wyłącza TOTP tylko poza produkcją", () => {
    expect(totpDisabled({ NODE_ENV: "development", TOTP_DISABLED: "1" })).toBe(true);
    expect(totpDisabled({ NODE_ENV: "test", TOTP_DISABLED: "1" })).toBe(true);
    expect(totpDisabled({ NODE_ENV: "development", TOTP_DISABLED: "0" })).toBe(false);
    expect(totpDisabled({ NODE_ENV: "development" })).toBe(false);
    expect(totpDisabled({ NODE_ENV: "production" })).toBe(false);
  });

  it("w produkcji z ustawionym TOTP_DISABLED rzuca błąd", () => {
    expect(() => totpDisabled({ NODE_ENV: "production", TOTP_DISABLED: "1" })).toThrow(
      /TOTP_DISABLED/,
    );
    expect(() => totpDisabled({ NODE_ENV: "production", TOTP_DISABLED: "0" })).toThrow(
      /TOTP_DISABLED/,
    );
  });

  it("konfiguracja nie buduje się w produkcji z TOTP_DISABLED", async () => {
    vi.resetModules();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TOTP_DISABLED", "1");
    await expect(import("../src/payload.config")).rejects.toThrow(/TOTP_DISABLED/);
  });
});

type AnyField = { type?: string; name?: string; fields?: AnyField[]; tabs?: { fields: AnyField[] }[]; blocks?: { fields: AnyField[] }[]; admin?: { date?: Record<string, unknown> } };

function pickerFields(fields: AnyField[]): AnyField[] {
  return fields.flatMap((field) => [
    ...(field.type === "date" && field.admin?.date?.pickerAppearance ? [field] : []),
    ...pickerFields(field.fields ?? []),
    ...(field.tabs ?? []).flatMap((tab) => pickerFields(tab.fields)),
    ...(field.blocks ?? []).flatMap((block) => pickerFields(block.fields)),
  ]);
}

describe("daty w panelu", () => {
  it("są po polsku, w formacie 24-godzinnym", async () => {
    const { default: config } = await import("../src/payload.config");
    const c = await config;
    expect(c.admin.dateFormat).toBe("dd.MM.yyyy, HH:mm");
    const pickers = [...c.collections, ...c.globals].flatMap((entity) => pickerFields(entity.fields as AnyField[]));
    expect(pickers.length).toBeGreaterThanOrEqual(4);
    for (const field of pickers) {
      expect(field.admin?.date).toMatchObject({ displayFormat: "dd.MM.yyyy, HH:mm", timeFormat: "HH:mm" });
    }
  });
});

describe("porównanie wersji", () => {
  it("nie pokazuje technicznego pola kolejności", async () => {
    const { default: config } = await import("../src/payload.config");
    const c = await config;
    const orderFields = c.collections.flatMap((collection) =>
      (collection.fields as { name?: string; admin?: { components?: { Diff?: unknown } } }[]).filter((field) => field.name === "_order"),
    );
    expect(orderFields.length).toBeGreaterThan(0);
    for (const field of orderFields) expect(field.admin?.components?.Diff).toBe("/components/HiddenDiff#HiddenDiff");
  });
});
