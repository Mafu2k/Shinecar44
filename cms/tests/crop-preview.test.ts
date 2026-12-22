import { describe, expect, it } from "vitest";
import { CROP_FRAMES, objectPositionFor } from "../src/components/crop-frames";

describe("podgląd kadrów zdjęcia", () => {
  it("ma cztery ramki w ustalonej kolejności", () => {
    expect(CROP_FRAMES.map((f) => [f.id, f.label, f.ratio])).toEqual([
      ["naglowek", "Nagłówek strony", 16 / 9],
      ["kafelek", "Kafelek i oferta", 4 / 5],
      ["kwadrat", "Kwadrat", 1],
      ["telefon", "Telefon pionowo", 9 / 16],
    ]);
  });

  it("zamienia punkt ostrości na object-position", () => {
    expect(objectPositionFor(30, 70)).toBe("30% 70%");
  });

  it("bez punktu ostrości celuje w środek", () => {
    expect(objectPositionFor(null, undefined)).toBe("50% 50%");
  });

  it("przycina wartości do 0–100", () => {
    expect(objectPositionFor(-5, 140)).toBe("0% 100%");
  });
});
