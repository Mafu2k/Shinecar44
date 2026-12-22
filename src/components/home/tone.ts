import { BACKGROUND_CLASS } from "@/lib/cms/link";
import type { HomeBackground } from "@/lib/cms/home";

export const HOME_BACKGROUND_CLASS: Record<HomeBackground, string> = { ...BACKGROUND_CLASS, czerwone: "bg-red" };

export function toneFor(background: HomeBackground) {
  const light = background === "sciana";
  return {
    light,
    muted: light ? "text-graphite" : "text-mist",
    subtle: light ? "text-graphite" : "text-fog",
    link: light ? "text-graphite hover:text-ink" : "text-mist hover:text-white",
    secondaryButton: light ? "btn-ink" : "btn-ghost",
  };
}
