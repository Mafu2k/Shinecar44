const LEGACY_TARGETS: Record<string, string> = {
  home: "/",
  services: "/uslugi",
  calculator: "/kalkulator",
  gallery: "/realizacje",
  reviews: "/#opinie",
  about: "/o-nas",
  contact: "/kontakt",
  promotions: "/voucher",
};

export function legacyHashTarget(hash: string): string | null {
  return LEGACY_TARGETS[hash.replace(/^#/, "")] ?? null;
}
