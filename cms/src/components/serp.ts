import { SITE } from "../../../src/data/site";

export const SERP_TITLE_MAX = 65;
export const SERP_DESCRIPTION_MAX = 160;

export function truncateForSerp(text: string, max: number): string {
  if (text.length <= max) return text;
  const head = text.slice(0, max + 1);
  const space = head.lastIndexOf(" ");
  const cut = space > 0 ? head.slice(0, space) : text.slice(0, max);
  return `${cut.replace(/[\s,.;:!?|-]+$/, "")}…`;
}

export function serpCrumbs(path: string): string {
  return [new URL(SITE.url).host, ...path.split("/").filter(Boolean)].join(" › ");
}

export function serpTitle(title: string, path: string): string {
  return path === "/" ? title : `${title}${SITE.titleSuffix}`;
}
