export const SITE = {
  name: "SHINE CAR 44",
  titleSuffix: " | SHINE CAR 44 Knurów",
  legalHint: "SHINECAR 44 Detailing",
  url: "https://shinecar44.pl",
  geo: { lat: 50.2188297, lng: 18.6577724 },
  googleMapsUrl:
    "https://www.google.com/maps/place/SHINE+CAR+44+%7C+Myjnia+knur%C3%B3w+%7C+Pranie+Tapicerki/@50.2185775,18.6562478,15.75z/data=!4m6!3m5!1s0x4711374d1685dfd3:0x404e6b684a684c4a!8m2!3d50.2188297!4d18.6577724!16s%2Fg%2F11yggf7ks_",
  shopUrl: "https://sklep.shinecar44.pl/",
  authorUrl: "https://lukaszjanicki.dev/",
  ogImage: "/zdjecia/lexus_strona_www_2026.jpg",
} as const;

export function shopLink(campaign: string): string {
  const params = new URLSearchParams({
    utm_source: "shinecar44.pl",
    utm_medium: "referral",
    utm_campaign: campaign,
  });
  return `${SITE.shopUrl}?${params.toString()}`;
}

export const STATIC_ROUTES = [
  "/",
  "/uslugi",
  "/kalkulator",
  "/oferty",
  "/realizacje",
  "/voucher",
  "/sklep",
  "/kontakt",
  "/o-nas",
  "/polityka-prywatnosci",
] as const;

export type NavItem = { label: string; href: string };

export const NAV: readonly NavItem[] = [
  { label: "Usługi", href: "/uslugi" },
  { label: "Cennik", href: "/kalkulator" },
  { label: "Oferty", href: "/oferty" },
  { label: "Realizacje", href: "/realizacje" },
  { label: "Voucher", href: "/voucher" },
  { label: "O nas", href: "/o-nas" },
  { label: "Kontakt", href: "/kontakt" },
  { label: "Sklep", href: "/sklep" },
];
