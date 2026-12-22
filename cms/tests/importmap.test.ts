import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.join(__dirname, "..");
const importMap = readFileSync(path.join(root, "src/app/(payload)/[panel]/importMap.js"), "utf8");
const scripts = (JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as { scripts: Record<string, string> })
  .scripts;

describe("zapisana mapa komponentów panelu", () => {
  it.each([
    "payload-totp/rsc#TOTPField",
    "payload-totp/rsc#TOTPProvider",
    "payload-totp/rsc#TOTPSetup",
    "payload-totp/rsc#TOTPVerify",
  ])("zawiera komponent TOTP %s", (specifier) => {
    expect(importMap).toContain(`"${specifier}":`);
  });

  it("zawiera podgląd paska", () => {
    expect(importMap).toContain('"/components/BarPreview#BarPreview":');
  });

  it("zawiera podgląd kadrów zdjęcia", () => {
    expect(importMap).toContain('"/components/CropPreview#CropPreview":');
  });

  it("zawiera etykietę wiersza sekcji strony głównej", () => {
    expect(importMap).toContain('"/components/BlockRowLabel#BlockRowLabel":');
  });

  it("zawiera zmniejszanie zdjęć przed wysłaniem", () => {
    expect(importMap).toContain('"/components/UploadDownscaleProvider#UploadDownscaleProvider":');
  });

  it("skrypty generujące zawsze działają z włączonym TOTP", () => {
    expect(scripts["generate:importmap"]).toMatch(/\bTOTP_DISABLED= payload generate:importmap$/);
    expect(scripts["generate:types"]).toMatch(/\bTOTP_DISABLED= payload generate:types$/);
  });

  it("przy wyłączonym TOTP `next dev` nie nadpisuje mapy", async () => {
    expect(process.env.TOTP_DISABLED).toBe("1");
    const config = await (await import("../src/payload.config")).default;
    expect(config.admin.importMap.autoGenerate).toBe(false);
  });
});

describe("mapa komponentów porównania wersji", () => {
  it("zawiera pominięcie pola kolejności", () => {
    expect(importMap).toContain('"/components/HiddenDiff#HiddenDiff":');
  });
});
