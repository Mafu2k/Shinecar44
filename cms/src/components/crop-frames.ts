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

export type FocalPoint = { x: number; y: number };

type Rect = { left: number; top: number; width: number; height: number };

const percentOf = (offset: number, size: number) => Math.round(clamp((offset / size) * 100));

export function focalFromPoint(clientX: number, clientY: number, rect: Rect): FocalPoint {
  if (!(rect.width > 0) || !(rect.height > 0)) return { x: 50, y: 50 };
  return { x: percentOf(clientX - rect.left, rect.width), y: percentOf(clientY - rect.top, rect.height) };
}

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function nudgeFocal(focal: FocalPoint, key: string, large: boolean): FocalPoint | null {
  const step = ARROWS[key];
  if (!step) return null;
  const size = large ? 10 : 1;
  return { x: clamp(focal.x + step[0] * size), y: clamp(focal.y + step[1] * size) };
}
