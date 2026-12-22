import { SITE } from "@/data/site";
import type { CompanyData } from "@/content/company";
import { servicesOnPage, type ServicePage } from "@/content/service-pages";
import { priceSpanAcrossSizes } from "@/lib/pricing";
import type { Offer } from "@/lib/cms/offers";

const BUSINESS_ID = `${SITE.url}/#firma`;

const absolute = (path: string) => `${SITE.url}${path}`;

export function localBusinessJsonLd(company: CompanyData): object {
  const sameAs = Object.values(company.social);
  return {
    "@context": "https://schema.org",
    "@type": "AutoWash",
    "@id": BUSINESS_ID,
    name: SITE.name,
    description:
      "Studio auto detailingu w Knurowie: korekta lakieru, powłoki ceramiczne, pranie tapicerki, mycie detailingowe i folie PPF.",
    url: `${SITE.url}/`,
    image: absolute(SITE.ogImage),
    logo: absolute("/zdjecia/logo.png"),
    telephone: company.phoneHref.replace(/^tel:/, ""),
    email: company.email,
    priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      streetAddress: company.address.street,
      addressLocality: company.address.city,
      postalCode: company.address.postalCode,
      addressCountry: "PL",
    },
    geo: { "@type": "GeoCoordinates", latitude: SITE.geo.lat, longitude: SITE.geo.lng },
    hasMap: SITE.googleMapsUrl,
    areaServed: ["Knurów", "Gliwice", "Rybnik", "Mikołów", "Żory", "Orzesze"].map((name) => ({
      "@type": "City",
      name,
    })),
    ...(sameAs.length ? { sameAs } : {}),
    ...(company.hours.length
      ? {
          openingHoursSpecification: company.hours.map(({ dayOfWeek, from, to }) => ({
            "@type": "OpeningHoursSpecification",
            dayOfWeek,
            opens: from,
            closes: to,
          })),
        }
      : {}),
  };
}

export function websiteJsonLd(): object {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: `${SITE.url}/`,
    inLanguage: "pl-PL",
    publisher: { "@id": BUSINESS_ID },
  };
}

export function serviceJsonLd(page: ServicePage): object {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: page.h1,
    serviceType: page.keyword,
    description: page.lead,
    url: absolute(`/uslugi/${page.slug}`),
    provider: { "@id": BUSINESS_ID },
    areaServed: { "@type": "City", name: "Knurów" },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: page.navLabel,
      itemListElement: servicesOnPage(page.slug).map((service) => {
        const span = priceSpanAcrossSizes(service.id);
        return {
          "@type": "Offer",
          itemOffered: { "@type": "Service", name: service.name, description: service.desc },
          ...(span
            ? {
                priceSpecification: {
                  "@type": "PriceSpecification",
                  minPrice: span.min,
                  maxPrice: span.max,
                  priceCurrency: "PLN",
                },
              }
            : {}),
        };
      }),
    },
  };
}

const absoluteImage = (url: string) => (url.startsWith("/") && !url.startsWith("//") ? absolute(url) : url);

export function offerJsonLd(offer: Offer): object {
  return {
    "@context": "https://schema.org",
    "@type": "Offer",
    name: offer.title,
    description: offer.seo.description ?? offer.teaser,
    url: absolute(`/oferty/${offer.slug}`),
    image: absoluteImage(offer.image.url),
    seller: { "@type": "LocalBusiness", "@id": BUSINESS_ID, name: SITE.name, url: `${SITE.url}/` },
    ...(offer.startsAt ? { validFrom: offer.startsAt } : {}),
    ...(offer.endsAt ? { validThrough: offer.endsAt } : {}),
    ...(offer.price.kind === "bylo-jest" ? { price: String(offer.price.after), priceCurrency: "PLN" } : {}),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): object {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absolute(item.path),
    })),
  };
}

export function faqJsonLd(faq: ServicePage["faq"]): object {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

export function serializeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
