import { VOUCHER } from "@/content/voucher";

export const CONTACT_MESSAGE_MAX = 500;

export function initialContactMessage(topic: string | null, voucherMessage: string = VOUCHER.orderMessage): string {
  if (topic === "voucher") return voucherMessage;
  const text = topic?.trim() ?? "";
  return Array.from(text).slice(0, CONTACT_MESSAGE_MAX).join("").trim();
}
