import type { Metadata } from "next";
import { GALLERY } from "@/content/gallery";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { CtaBand } from "@/components/ui/CtaBand";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";

export const metadata: Metadata = pageMetadata({
  title: "Realizacje: korekta lakieru, ceramika, PPF",
  description:
    "Zobacz auta, które przeszły przez nasze studio w Knurowie: korekta lakieru, powłoki, woski, folie PPF i pranie tapicerki. Lista prac przy każdym aucie.",
  path: "/realizacje",
});

const crumbs = [
  { name: "Start", path: "/" },
  { name: "Realizacje", path: "/realizacje" },
];

export default function RealizacjePage() {
  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title="Realizacje"
        lead="Kilka aut, które ostatnio wyjechały z naszego studia, razem z listą tego, co przy nich zrobiliśmy."
      />
      <section className="bg-ink py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <GalleryGrid items={GALLERY} />
        </div>
      </section>
      <CtaBand title="Twoje auto może być następne" />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
