import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { getHomeLayout, getHomeSeo } from "@/lib/cms/home";
import { HomeBlocks } from "@/components/home/HomeBlocks";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    seo: await getHomeSeo(),
    defaults: {
      title: "SHINE CAR 44: auto detailing Knurów, korekta lakieru, ceramika, pranie tapicerki",
      description:
        "Studio auto detailingu w Knurowie. Korekta lakieru, powłoki ceramiczne, pranie tapicerki, mycie detailingowe i folie PPF. Sprawdź ceny w kalkulatorze.",
      absoluteTitle: true,
    },
    path: "/",
  });
}

export default async function Home() {
  return <HomeBlocks blocks={await getHomeLayout()} />;
}
