import { DEFAULT_SIZE, SERVICES, isServiceId, isSizeId, type ServiceId, type SizeId } from "@/data/services";
import { formatRange, priceFor } from "@/lib/pricing";
import { calculatorHref } from "@/lib/selection";

export type Recommendation = { ids: ServiceId[]; size: SizeId };

export type RecommendationCard = {
  id: ServiceId;
  name: string;
  price: string;
  pageHref: string;
  calculatorHref: string;
};

const MAX_CARDS = 4;

export function sanitizeRecommendation(input: unknown): Recommendation {
  const raw = (input ?? {}) as { ids?: unknown; rozmiar?: unknown };
  const list = Array.isArray(raw.ids) ? raw.ids : [];
  const ids = [...new Set(list.filter(isServiceId))].slice(0, MAX_CARDS);
  return { ids, size: isSizeId(raw.rozmiar) ? raw.rozmiar : DEFAULT_SIZE };
}

export function toCards({ ids, size }: Recommendation): RecommendationCard[] {
  return ids.map((id) => {
    const price = priceFor(id, size);
    return {
      id,
      name: SERVICES[id].name,
      price: price ? formatRange(price) : "wycena indywidualna",
      pageHref: `/uslugi/${SERVICES[id].page}`,
      calculatorHref: calculatorHref([id], size),
    };
  });
}
