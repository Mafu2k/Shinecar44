import type { Metadata } from "next";
import { SITE } from "@/data/site";
import { cmsImageUrl, type PageSeo } from "@/lib/cms/schemas";

type PageMeta = { title: string; description: string; path: string; image?: string; absoluteTitle?: boolean };

export function pageMetadata({ title, description, path, image, absoluteTitle }: PageMeta): Metadata {
  const images = [{ url: image ?? SITE.ogImage }];
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "pl_PL",
      siteName: SITE.name,
      url: path,
      title,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

type PageDefaults = Omit<PageMeta, "path">;

export function buildPageMetadata({ seo, defaults, path }: { seo?: PageSeo; defaults: PageDefaults; path: string }): Metadata {
  return pageMetadata({
    ...defaults,
    path,
    title: seo?.title ?? defaults.title,
    description: seo?.description ?? defaults.description,
    image: seo?.image ? cmsImageUrl(seo.image) : defaults.image,
  });
}
