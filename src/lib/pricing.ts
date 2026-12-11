import { SERVICES, SIZE_IDS, SIZES, type ServiceId, type SizeId } from "@/data/services";

export type PriceRange = { min: number; max: number };

export type QuoteTotal = { min: number; max: number; pricedCount: number; hasIndividual: boolean };

function round10(value: number): number {
  return Math.round(value / 10) * 10;
}

export function priceFor(id: ServiceId, size: SizeId): PriceRange | null {
  const service = SERVICES[id];
  if (service.individual) return null;
  if (id === "komplet") return { ...SIZES[size].komplet };

  const { minMult, maxMult } = SIZES[size];
  const a = service.minBySize?.[size] ?? service.min * minMult;
  const b = service.max * maxMult;
  return { min: round10(Math.min(a, b)), max: round10(Math.max(a, b)) };
}

export function formatRange({ min, max }: PriceRange): string {
  return min === max ? `${min} zł` : `${min}–${max} zł`;
}

export function quoteTotal(ids: readonly ServiceId[], size: SizeId): QuoteTotal {
  let min = 0;
  let max = 0;
  let pricedCount = 0;
  let hasIndividual = false;
  for (const id of ids) {
    const price = priceFor(id, size);
    if (!price) {
      hasIndividual = true;
      continue;
    }
    min += price.min;
    max += price.max;
    pricedCount += 1;
  }
  return { min, max, pricedCount, hasIndividual };
}

export function formatTotal({ min, max, pricedCount, hasIndividual }: QuoteTotal): string {
  if (pricedCount === 0) return hasIndividual ? "Wycena indywidualna" : "0 zł";
  const sum = min === max ? `${min} zł` : `od ${min} do ${max} zł`;
  return hasIndividual ? `${sum} + wycena indyw.` : sum;
}

export function priceSpanAcrossSizes(id: ServiceId): PriceRange | null {
  const prices = SIZE_IDS.map((size) => priceFor(id, size)).filter((p): p is PriceRange => p !== null);
  if (prices.length === 0) return null;
  return {
    min: Math.min(...prices.map((p) => p.min)),
    max: Math.max(...prices.map((p) => p.max)),
  };
}
