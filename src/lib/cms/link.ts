import { z } from "zod";
import { isSafeHref, isoDateSchema } from "@/lib/cms/schemas";
import { isWithinWindow } from "@/lib/cms/schedule";

export type CmsLinkKind = "podstrona" | "oferta" | "telefon" | "adres";

type CmsLinkBase = { href: string; label: string | null };

export type CmsLink =
  | (CmsLinkBase & { kind: "podstrona" | "telefon" | "adres" })
  | (CmsLinkBase & { kind: "oferta"; startsAt: string | null; endsAt: string | null });

export type LinkResult = { status: "link"; link: CmsLink } | { status: "none" } | { status: "unsafe" };

export const BACKGROUND_CLASS: Record<"ciemne" | "sciana" | "czarne", string> = {
  ciemne: "bg-ink",
  sciana: "surface-wall",
  czarne: "bg-void",
};

export const rawLinkSchema = z
  .object({
    rodzaj: z.enum(["brak", "podstrona", "oferta", "telefon", "adres"]).catch("brak"),
    sciezka: z.string().nullish(),
    oferta: z.unknown().optional(),
    url: z.string().nullish(),
    etykieta: z.string().nullish(),
  })
  .nullish();

const rawLinkedOfferSchema = z.object({
  adres: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  od: isoDateSchema,
  do: isoDateSchema,
});

const MAX_LABEL = 30;

function phoneHref(value: string): string | null {
  const trimmed = value.trim();
  if (!/^\+?[0-9 ]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 6 || digits.length > 15) return null;
  return `tel:${trimmed.startsWith("+") ? "+" : ""}${digits}`;
}

function toLabel(value: string | null | undefined): string | null {
  const label = value?.trim() ?? "";
  return label && label.length <= MAX_LABEL ? label : null;
}

export function resolveCmsLink(raw: unknown): LinkResult {
  const parsed = rawLinkSchema.safeParse(raw);
  if (!parsed.success) return { status: "none" };
  const data = parsed.data;
  const label = toLabel(data?.etykieta);
  const link = (kind: "podstrona" | "telefon" | "adres", href: string | null): LinkResult =>
    href === null ? { status: "none" } : { status: "link", link: { kind, href, label } };

  switch (data?.rodzaj ?? "brak") {
    case "brak":
      return { status: "none" };
    case "podstrona": {
      const path = data?.sciezka ?? "";
      return link("podstrona", path.startsWith("/") && isSafeHref(path) ? path : null);
    }
    case "telefon":
      return link("telefon", data?.url ? phoneHref(data.url) : null);
    case "adres": {
      const url = data?.url ?? "";
      if (!url) return { status: "none" };
      return isSafeHref(url) ? link("adres", url) : { status: "unsafe" };
    }
    case "oferta": {
      const offer = rawLinkedOfferSchema.safeParse(data?.oferta);
      if (!offer.success) return { status: "unsafe" };
      return {
        status: "link",
        link: {
          kind: "oferta",
          href: `/oferty/${offer.data.adres}`,
          label,
          startsAt: offer.data.od,
          endsAt: offer.data.do,
        },
      };
    }
    default:
      return { status: "none" };
  }
}

export function toCmsLink(raw: unknown): CmsLink | null {
  const result = resolveCmsLink(raw);
  return result.status === "link" ? result.link : null;
}

export function isLinkActive(link: CmsLink, now: Date): boolean {
  return link.kind !== "oferta" || isWithinWindow(link.startsAt, link.endsAt, now);
}
