import type { Metadata } from "next";
import { SITE } from "@/data/site";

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
