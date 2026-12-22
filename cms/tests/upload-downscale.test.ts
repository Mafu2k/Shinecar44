import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DOWNSCALE_MAX_EDGE,
  DOWNSCALE_QUALITY,
  DOWNSCALE_TARGET_BYTES,
  downscaleImage,
  encodeWithinBudget,
  needsDownscale,
  qualitySteps,
  targetSize,
  withExtension,
} from "../src/components/upload-downscale";

const MB = 1_000_000;

describe("zmniejszanie zdjęć: stałe", () => {
  it("ma ustalone wartości", () => {
    expect(DOWNSCALE_MAX_EDGE).toBe(2400);
    expect(DOWNSCALE_TARGET_BYTES).toBe(3_800_000);
    expect(DOWNSCALE_QUALITY).toBe(0.85);
  });
});

describe("targetSize", () => {
  it("zmniejsza poziome zdjęcie do 2400 px po dłuższym boku", () => {
    expect(targetSize(4032, 3024)).toEqual({ width: 2400, height: 1800 });
  });

  it("zmniejsza pionowe zdjęcie do 2400 px po dłuższym boku", () => {
    expect(targetSize(3024, 4032)).toEqual({ width: 1800, height: 2400 });
  });

  it("nie powiększa małego zdjęcia", () => {
    expect(targetSize(1200, 800)).toEqual({ width: 1200, height: 800 });
  });

  it("przyjmuje własny limit", () => {
    expect(targetSize(1000, 500, 500)).toEqual({ width: 500, height: 250 });
  });
});

describe("needsDownscale", () => {
  it("duży JPEG z telefonu: tak", () => {
    expect(needsDownscale({ type: "image/jpeg", size: 8 * MB }, { width: 4032, height: 3024 })).toBe(true);
  });

  it("mały JPEG: nie", () => {
    expect(needsDownscale({ type: "image/jpeg", size: 1 * MB }, { width: 1600, height: 1200 })).toBe(false);
  });

  it("GIF: nie", () => {
    expect(needsDownscale({ type: "image/gif", size: 8 * MB }, { width: 4032, height: 3024 })).toBe(false);
  });

  it("HEIC: nie", () => {
    expect(needsDownscale({ type: "image/heic", size: 8 * MB }, { width: 4032, height: 3024 })).toBe(false);
  });

  it("lekki, ale za szeroki PNG: tak", () => {
    expect(needsDownscale({ type: "image/png", size: 1 * MB }, { width: 3000, height: 1000 })).toBe(true);
  });

  it("ciężki WebP w dopuszczalnym rozmiarze: tak", () => {
    expect(needsDownscale({ type: "image/webp", size: 3_900_000 }, { width: 2000, height: 1500 })).toBe(true);
  });

  it("dokładnie na granicy: nie", () => {
    expect(
      needsDownscale({ type: "image/jpeg", size: DOWNSCALE_TARGET_BYTES }, { width: 2400, height: 1800 }),
    ).toBe(false);
  });
});

describe("withExtension", () => {
  it("podmienia rozszerzenie", () => {
    expect(withExtension("IMG_0001.HEIC", "jpg")).toBe("IMG_0001.jpg");
    expect(withExtension("a.b.png", "jpg")).toBe("a.b.jpg");
    expect(withExtension("logo.png", "png")).toBe("logo.png");
  });

  it("dopisuje rozszerzenie, gdy go brak", () => {
    expect(withExtension("zdjecie", "jpg")).toBe("zdjecie.jpg");
  });
});

describe("encodeWithinBudget", () => {
  it("schodzi z jakością od 0.85 do 0.7", () => {
    expect(qualitySteps()).toEqual([0.85, 0.8, 0.75, 0.7]);
  });

  it("zostaje przy 0.85, gdy plik mieści się w limicie", async () => {
    const encode = vi.fn(async (q: number) => new Blob([new Uint8Array(q === 0.85 ? 100 : 50)]));
    const blob = await encodeWithinBudget(encode, 1000);
    expect(blob?.size).toBe(100);
    expect(encode.mock.calls.map(([q]) => q)).toEqual([0.85]);
  });

  it("obniża jakość, dopóki plik jest za duży", async () => {
    const sizes: Record<number, number> = { 0.85: 5000, 0.8: 4000, 0.75: 900, 0.7: 800 };
    const encode = vi.fn(async (q: number) => new Blob([new Uint8Array(sizes[q] ?? 0)]));
    const blob = await encodeWithinBudget(encode, 1000);
    expect(blob?.size).toBe(900);
    expect(encode.mock.calls.map(([q]) => q)).toEqual([0.85, 0.8, 0.75]);
  });

  it("przy 0.7 kończy, nawet gdy plik wciąż jest za duży", async () => {
    const encode = vi.fn(async (q: number) => new Blob([new Uint8Array(Math.round(q * 10_000))]));
    const blob = await encodeWithinBudget(encode, 1000);
    expect(blob?.size).toBe(7000);
    expect(encode).toHaveBeenCalledTimes(4);
  });
});

describe("downscaleImage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("GIF zostaje bez zmian", async () => {
    const decode = vi.fn();
    vi.stubGlobal("createImageBitmap", decode);
    const gif = new File([new Uint8Array(10)], "anim.gif", { type: "image/gif" });
    expect(await downscaleImage(gif)).toBe(gif);
    expect(decode).not.toHaveBeenCalled();
  });

  it("plik, którego przeglądarka nie odczyta (np. HEIC udający JPEG), zostaje bez zmian", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn(async () => Promise.reject(new Error("decode"))));
    const jpeg = new File([new Uint8Array(10)], "IMG_0001.jpg", { type: "image/jpeg" });
    expect(await downscaleImage(jpeg)).toBe(jpeg);
  });

  it("bez obsługi dekodowania w przeglądarce plik zostaje bez zmian", async () => {
    vi.stubGlobal("createImageBitmap", undefined);
    const png = new File([new Uint8Array(10)], "logo.png", { type: "image/png" });
    expect(await downscaleImage(png)).toBe(png);
  });

  it("małe zdjęcie zostaje bez zmian", async () => {
    const close = vi.fn();
    vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ width: 1600, height: 1200, close })));
    const jpeg = new File([new Uint8Array(10)], "IMG_0002.jpg", { type: "image/jpeg" });
    expect(await downscaleImage(jpeg)).toBe(jpeg);
    expect(close).toHaveBeenCalled();
  });
});
