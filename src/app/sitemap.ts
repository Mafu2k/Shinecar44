import type { MetadataRoute } from "next";
import { SITE, STATIC_ROUTES } from "@/data/site";
import { SERVICE_PAGES } from "@/content/service-pages";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries = STATIC_ROUTES.map((path) => ({
    url: `${SITE.url}${path}`,
    changeFrequency: "monthly" as const,
    priority: path === "/" ? 1 : 0.6,
  }));
  const serviceEntries = SERVICE_PAGES.map((page) => ({
    url: `${SITE.url}/uslugi/${page.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.9,
  }));
  return [...staticEntries, ...serviceEntries];
}
