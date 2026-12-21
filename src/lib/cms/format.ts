import type { OfferPrice } from "@/lib/cms/schemas";

const TIME_ZONE = "Europe/Warsaw";

const dayMonth = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", timeZone: TIME_ZONE });
const wholeNumber = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 0 });
const withGrosze = new Intl.NumberFormat("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatDateWarsaw(iso: string): string {
  return dayMonth.format(new Date(iso));
}

function zl(amount: number): string {
  const formatter = Number.isInteger(amount) ? wholeNumber : withGrosze;
  return `${formatter.format(amount)} zł`;
}

export function offerPriceLabel(price: OfferPrice): { main: string; before?: string } | null {
  switch (price.kind) {
    case "procent":
      return { main: `-${price.percent}%` };
    case "kwota":
      return { main: `-${zl(price.amount)}` };
    case "bylo-jest":
      return { main: zl(price.after), before: zl(price.before) };
    case "brak":
      return null;
  }
}

export function endsSoonLabel(days: number | null): string | null {
  if (days === null || days >= 7) return null;
  if (days === 0) return "kończy się w ciągu doby";
  return `kończy się za ${days} ${days === 1 ? "dzień" : "dni"}`;
}
