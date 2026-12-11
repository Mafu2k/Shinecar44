import { afterEach, describe, expect, it } from "vitest";
import { track } from "@/lib/analytics";

const g = globalThis as { window?: { dataLayer?: unknown[] } };

describe("track", () => {
  afterEach(() => {
    delete g.window;
  });

  it("pushes a business event to the dataLayer", () => {
    g.window = { dataLayer: [] };
    track("shop_click", { place: "footer" });
    expect(g.window.dataLayer).toEqual([{ event: "shop_click", place: "footer" }]);
  });

  it("creates the dataLayer when GTM has not loaded yet", () => {
    g.window = {};
    track("phone_click");
    expect(g.window.dataLayer).toEqual([{ event: "phone_click" }]);
  });

  it("does nothing on the server", () => {
    expect(() => track("form_submit")).not.toThrow();
  });
});
