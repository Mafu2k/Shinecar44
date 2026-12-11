import { SERVICES, SIZES } from "@/data/services";
import { formatRange, formatTotal, priceFor, quoteTotal } from "@/lib/pricing";
import { requiredBy, type CalcState } from "@/lib/selection";

export const QUOTE_STORAGE_KEY = "shinecar44:quote";

export function buildQuoteText({ size, checked }: CalcState): string {
  if (checked.length === 0) return "";
  const locked = requiredBy(checked);
  const lines = checked.map((id) => {
    const price = priceFor(id, size);
    const mark = locked.has(id) ? " (wymagane)" : "";
    return `- ${SERVICES[id].name}${mark}: ${price ? formatRange(price) : "wycena indywidualna"}`;
  });
  return [
    `Rozmiar auta: ${SIZES[size].label}`,
    ...lines,
    `Wycena: ${formatTotal(quoteTotal(checked, size))}`,
  ].join("\n");
}

const QUOTE_EVENT = "shinecar44:quote-change";

export function readQuote(): string {
  return sessionStorage.getItem(QUOTE_STORAGE_KEY) ?? "";
}

export function saveQuote(text: string): void {
  sessionStorage.setItem(QUOTE_STORAGE_KEY, text);
  window.dispatchEvent(new Event(QUOTE_EVENT));
}

export function clearQuote(): void {
  sessionStorage.removeItem(QUOTE_STORAGE_KEY);
  window.dispatchEvent(new Event(QUOTE_EVENT));
}

export function subscribeQuote(onChange: () => void): () => void {
  window.addEventListener(QUOTE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(QUOTE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
