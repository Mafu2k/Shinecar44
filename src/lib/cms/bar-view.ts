import { isWithinWindow } from "@/lib/cms/schedule";

export type BarIcon = "brak" | "procent" | "prezent" | "zegar" | "telefon";
export type BarColor = "czerwony" | "czarny" | "bialy" | "grafit";
export type BarAnimation = "przewijanie" | "przenikanie" | "wjazd" | "pulsowanie" | "brak";
export type BarSpeed = "wolne" | "normalne" | "szybkie";

export type Bar = {
  id: string;
  version: string;
  text: string;
  href: string | null;
  icon: BarIcon;
  color: BarColor;
  animation: BarAnimation;
  speed: BarSpeed;
  countdown: boolean;
  startsAt: string | null;
  endsAt: string | null;
  paths: string[] | "all";
  dismissible: boolean;
};

export const BAR_HEIGHT_PX = 40;

export const BAR_ROTATE_MS = 6_000;

const MARQUEE_MS: Record<BarSpeed, number> = { wolne: 40_000, normalne: 25_000, szybkie: 15_000 };

export function matchesPath(paths: Bar["paths"], path: string): boolean {
  if (paths === "all") return true;
  return paths.some((p) => (p === "/" ? path === "/" : path === p || path.startsWith(`${p}/`)));
}

export function barsForPath(bars: Bar[], path: string, now: Date): Bar[] {
  return bars.filter((bar) => isWithinWindow(bar.startsAt, bar.endsAt, now) && matchesPath(bar.paths, path));
}

export function dismissKey(bar: Pick<Bar, "id" | "version">): string {
  return `pasek:${bar.id}:${bar.version}`;
}

export function formatCountdown(ms: number): string {
  if (!(ms > 0)) return "";
  const minutes = Math.floor(ms / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) return `${days} ${days === 1 ? "dzień" : "dni"} ${hours} h`;
  if (hours > 0) return `${hours} h ${mins} min`;
  return `${Math.max(mins, 1)} min`;
}

export function barDwellMs(bar: Bar, reducedMotion: boolean): number {
  if (bar.animation === "przewijanie" && !reducedMotion) return Math.max(MARQUEE_MS[bar.speed], BAR_ROTATE_MS);
  return BAR_ROTATE_MS;
}
