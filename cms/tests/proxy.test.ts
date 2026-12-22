import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { proxy } from "../src/proxy";
import { isPanelSegment } from "../src/security/panel-guard";

const req = (path: string) => new NextRequest(`http://localhost:3100${path}`);

describe("proxy", () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each(["/", "/admin", "/admin/login", "/xyz", "/api", "/studio-lokalnyX", "/_vercel/inne"])(
    "zwraca 404 dla %s",
    (path) => {
      expect(proxy(req(path)).status).toBe(404);
    },
  );

  it.each(["/studio-lokalny", "/studio-lokalny/login", "/api/uzytkownicy", "/_next/static/x.js", "/_vercel/insights/script.js"])(
    "przepuszcza %s",
    (path) => {
      const res = proxy(req(path));
      expect(res.status).toBe(200);
      if (!path.startsWith("/_next/") && !path.startsWith("/_vercel/")) {
        expect(res.headers.get("x-pathname")).toBe(path);
        expect(res.headers.get("x-middleware-request-x-pathname")).toBe(path);
      }
    },
  );

  it.each(["/studio-lokalny/collections/oferty", "/api/oferty"])(
    "nie pokazuje panelowi ciasteczek podglądu strony, więc ich nie kasuje (%s)",
    (path) => {
      const request = new NextRequest(`http://localhost:3100${path}`, {
        headers: { cookie: "__prerender_bypass=abc; payload-token=t; __next_preview_data=def" },
      });
      const res = proxy(request);
      expect(res.headers.get("x-middleware-request-cookie")).toBe("payload-token=t");
      expect(res.headers.get("set-cookie")).toBeNull();
    },
  );

  it("przy PANEL_PATH=/admin blokuje wszystko poza /_next/", () => {
    vi.stubEnv("PANEL_PATH", "/admin");
    expect(proxy(req("/admin")).status).toBe(404);
    expect(proxy(req("/api/x")).status).toBe(404);
    expect(proxy(req("/_next/static/x.js")).status).toBe(200);
  });

  it("przy pustym PANEL_PATH blokuje wszystko poza /_next/", () => {
    vi.stubEnv("PANEL_PATH", "");
    expect(proxy(req("/studio-lokalny")).status).toBe(404);
    expect(proxy(req("/_next/x")).status).toBe(200);
  });
});

describe("isPanelSegment", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("akceptuje tylko segment z PANEL_PATH", () => {
    expect(isPanelSegment("studio-lokalny")).toBe(true);
    expect(isPanelSegment("admin")).toBe(false);
    expect(isPanelSegment("xyz")).toBe(false);
    expect(isPanelSegment("")).toBe(false);
  });

  it("zwraca false przy błędnym PANEL_PATH", () => {
    vi.stubEnv("PANEL_PATH", "/admin");
    expect(isPanelSegment("admin")).toBe(false);
  });
});
