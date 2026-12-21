import { describe, expect, it } from "vitest";
import { signRevalidation } from "../src/lib/sign";

const VECTOR = "62404c600f4075b87a9e42e6d8d094f7acbbb59c7f36dd0f32bb0db596c48735";

describe("signRevalidation", () => {
  it("zwraca ustalony podpis dla wektora testowego", () => {
    expect(signRevalidation('{"tags":["oferty"]}', "sekret-testowy", 1766300000)).toBe(VECTOR);
  });

  it("zmiana treści, sekretu lub czasu zmienia podpis", () => {
    expect(signRevalidation('{"tags":["paski"]}', "sekret-testowy", 1766300000)).not.toBe(VECTOR);
    expect(signRevalidation('{"tags":["oferty"]}', "inny", 1766300000)).not.toBe(VECTOR);
    expect(signRevalidation('{"tags":["oferty"]}', "sekret-testowy", 1766300001)).not.toBe(VECTOR);
  });
});
