export const CROP_FRAMES = [
  { id: "naglowek", label: "Nagłówek strony", ratio: 16 / 9 },
  { id: "kafelek", label: "Kafelek i oferta", ratio: 4 / 5 },
  { id: "kwadrat", label: "Kwadrat", ratio: 1 },
  { id: "telefon", label: "Telefon pionowo", ratio: 9 / 16 },
] as const;

const clamp = (value: number | null | undefined): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) return 50;
  return Math.min(100, Math.max(0, value));
};

export function objectPositionFor(focalX: number | null | undefined, focalY: number | null | undefined): string {
  return `${clamp(focalX)}% ${clamp(focalY)}%`;
}

export function focalPercent(value: number | null | undefined): number {
  return clamp(value);
}
