import { describe, expect, it } from "vitest";
import { legacyHashTarget } from "@/lib/legacy-hash";

describe("legacyHashTarget", () => {
  it.each([
    ["#services", "/uslugi"],
    ["#calculator", "/kalkulator"],
    ["#gallery", "/realizacje"],
    ["#reviews", "/#opinie"],
    ["#about", "/o-nas"],
    ["#contact", "/kontakt"],
    ["#promotions", "/voucher"],
    ["#home", "/"],
  ])("%s → %s", (hash, target) => {
    expect(legacyHashTarget(hash)).toBe(target);
  });

  it("ignores hashes that already exist on the new site", () => {
    expect(legacyHashTarget("#opinie")).toBeNull();
    expect(legacyHashTarget("")).toBeNull();
  });
});
