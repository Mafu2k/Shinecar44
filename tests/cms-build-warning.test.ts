import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from "next/constants";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config";

const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

beforeEach(() => {
  warn.mockClear();
  vi.stubEnv("CMS_URL", "https://panel.shinecar44.pl");
  vi.stubEnv("CMS_API_KEY", "klucz-testowy");
  vi.stubEnv("CMS_SNAPSHOT_URL", "");
  vi.stubEnv("SHINECAR_MIGAWKA_OSTRZEZENIE", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const build = () => (nextConfig as unknown as (phase: string) => unknown)(PHASE_PRODUCTION_BUILD);

describe("ostrzeżenie przy budowaniu bez CMS_SNAPSHOT_URL", () => {
  it("panel ustawiony, migawki brak: jedna linia ostrzeżenia po polsku, budowanie idzie dalej", () => {
    const config = build();
    expect(config).toMatchObject({ cacheComponents: true });
    expect(warn).toHaveBeenCalledTimes(1);
    const message = String(warn.mock.calls[0]![0]);
    expect(message).toContain("CMS_SNAPSHOT_URL");
    expect(message).toContain("treści zapasowe");
    expect(message).not.toContain("\n");
    build();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("z adresem migawki, bez panelu albo poza budowaniem: bez ostrzeżenia", () => {
    vi.stubEnv("CMS_SNAPSHOT_URL", "https://abc.public.blob.vercel-storage.com/migawka/tresci.json");
    build();
    vi.stubEnv("CMS_SNAPSHOT_URL", "");
    vi.stubEnv("CMS_API_KEY", "");
    build();
    vi.stubEnv("CMS_API_KEY", "klucz-testowy");
    vi.stubEnv("CMS_URL", "");
    build();
    vi.stubEnv("CMS_URL", "https://panel.shinecar44.pl");
    for (const phase of [PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_SERVER]) {
      (nextConfig as unknown as (phase: string) => unknown)(phase);
    }
    expect(warn).not.toHaveBeenCalled();
  });
});
