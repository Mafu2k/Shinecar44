import { describe, expect, it } from "vitest";
import { VOUCHER } from "@/content/voucher";
import { CONTACT_MESSAGE_MAX, initialContactMessage } from "@/lib/contact";

describe("initialContactMessage", () => {
  it("keeps the voucher order text for ?wiadomosc=voucher", () => {
    expect(initialContactMessage("voucher")).toBe(VOUCHER.orderMessage);
    expect(initialContactMessage("voucher", "Chcę voucher z panelu.")).toBe("Chcę voucher z panelu.");
  });

  it("uses any other value as the message itself, trimmed", () => {
    expect(initialContactMessage("  Pytanie o ofertę  ")).toBe("Pytanie o ofertę");
  });

  it("starts empty without a value", () => {
    expect(initialContactMessage(null)).toBe("");
    expect(initialContactMessage("   ")).toBe("");
  });

  it("caps the text at 500 characters", () => {
    expect(CONTACT_MESSAGE_MAX).toBe(500);
    expect(initialContactMessage("a".repeat(800))).toHaveLength(500);
  });
});
