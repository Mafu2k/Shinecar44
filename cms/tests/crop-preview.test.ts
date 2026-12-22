import { describe, expect, it } from "vitest";
import { CROP_FRAMES, focalFromPoint, nudgeFocal, objectPositionFor } from "../src/components/crop-frames";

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

describe("ustawianie punktu ostrości stuknięciem", () => {
  const rect = { left: 20, top: 100, width: 350, height: 200 };

  it("zamienia miejsce stuknięcia na procenty szerokości i wysokości zdjęcia", () => {
    expect(focalFromPoint(20 + 87.5, 100 + 150, rect)).toEqual({ x: 25, y: 75 });
    expect(focalFromPoint(20 + 175, 100 + 100, rect)).toEqual({ x: 50, y: 50 });
  });

  it("zaokrągla do pełnych procent, tak jak zapisuje panel", () => {
    expect(focalFromPoint(20 + 100, 100 + 33, rect)).toEqual({ x: 29, y: 17 });
  });

  it("stuknięcie na krawędzi albo poza zdjęciem daje 0 albo 100", () => {
    expect(focalFromPoint(0, 400, rect)).toEqual({ x: 0, y: 100 });
    expect(focalFromPoint(500, 50, rect)).toEqual({ x: 100, y: 0 });
  });

  it("zdjęcie bez wymiarów daje środek", () => {
    expect(focalFromPoint(10, 10, { left: 0, top: 0, width: 0, height: 0 })).toEqual({ x: 50, y: 50 });
  });

  it("strzałki przesuwają punkt o 1%, z klawiszem Shift o 10%, w granicach zdjęcia", () => {
    expect(nudgeFocal({ x: 50, y: 50 }, "ArrowLeft", false)).toEqual({ x: 49, y: 50 });
    expect(nudgeFocal({ x: 50, y: 50 }, "ArrowDown", true)).toEqual({ x: 50, y: 60 });
    expect(nudgeFocal({ x: 95, y: 5 }, "ArrowRight", true)).toEqual({ x: 100, y: 5 });
    expect(nudgeFocal({ x: 95, y: 5 }, "ArrowUp", true)).toEqual({ x: 95, y: 0 });
    expect(nudgeFocal({ x: 50, y: 50 }, "Enter", false)).toBeNull();
  });
});
