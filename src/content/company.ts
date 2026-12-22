export type CompanyData = {
  phone: string;
  phoneHref: string;
  email: string;
  emailHref: string;
  address: { street: string; streetShort: string; postalCode: string; city: string };
  hours: { days: string; from: string; to: string; dayOfWeek: string[] }[];
  social: { facebook?: string; instagram?: string; tiktok?: string };
  mapEmbedUrl: string;
};

export const COMPANY_PHONE_HREF = "tel:";

export function companyHref(href: string, phoneHref: string): string {
  return href === COMPANY_PHONE_HREF ? phoneHref : href;
}

export function mapEmbedUrl({ street, postalCode, city }: CompanyData["address"]): string {
  const query = encodeURIComponent(`${street.replace(/^ul\.\s*/i, "")}, ${postalCode} ${city}, Polska`)
    .replace(/%20/g, "+")
    .replace(/%2C/g, ",");
  return `https://maps.google.com/maps?q=${query}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
}

const address = {
  street: "ul. Thomasa Woodrowa Wilsona 55",
  streetShort: "ul. T.W. Wilsona 55",
  postalCode: "44-190",
  city: "Knurów",
};

export const FALLBACK_COMPANY: CompanyData = {
  phone: "+48 537 897 951",
  phoneHref: "tel:+48537897951",
  email: "shine44car@gmail.com",
  emailHref: "mailto:shine44car@gmail.com",
  address,
  hours: [],
  social: {
    facebook: "https://www.facebook.com/profile.php?id=61579642982437",
    instagram: "https://www.instagram.com/shine_car44/",
    tiktok: "https://www.tiktok.com/@shine_car44",
  },
  mapEmbedUrl: mapEmbedUrl(address),
};
