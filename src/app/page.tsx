import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { getHomeLayout } from "@/lib/cms/home";
import { HomeBlocks } from "@/components/home/HomeBlocks";

export const metadata: Metadata = pageMetadata({
  title: "SHINE CAR 44: auto detailing Knurów, korekta lakieru, ceramika, pranie tapicerki",
  description:
    "Studio auto detailingu w Knurowie. Korekta lakieru, powłoki ceramiczne, pranie tapicerki, mycie detailingowe i folie PPF. Sprawdź ceny w kalkulatorze.",
  path: "/",
  absoluteTitle: true,
});

export default async function Home() {
  return <HomeBlocks blocks={await getHomeLayout()} />;
}
