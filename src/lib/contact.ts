import { VOUCHER } from "@/content/voucher";

export const CONTACT_MESSAGE_MAX = 500;

export function initialContactMessage(topic: string | null): string {
  if (topic === "voucher") return VOUCHER.orderMessage;
  const text = topic?.trim() ?? "";
  return Array.from(text).slice(0, CONTACT_MESSAGE_MAX).join("").trim();
}
