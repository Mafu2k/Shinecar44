import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { CtaBand } from "@/components/ui/CtaBand";
import { ServiceIndex } from "@/components/services/ServiceIndex";

export const metadata: Metadata = pageMetadata({
  title: "Usługi detailingowe w Knurowie",
  description:
    "Wszystkie usługi SHINE CAR 44 w Knurowie: czyszczenie wnętrza, pranie tapicerki, mycie detailingowe, korekta lakieru, powłoki ceramiczne, folie PPF i pakiety.",
  path: "/uslugi",
});

const crumbs = [
  { name: "Start", path: "/" },
  { name: "Usługi", path: "/uslugi" },
];

export default function UslugiPage() {
  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title="Usługi detailingowe w Knurowie"
        lead="Wybierz, czym mamy się zająć. Przy każdej usłudze znajdziesz warianty, orientacyjne ceny dla trzech rozmiarów auta i odpowiedzi na najczęstsze pytania."
      />
      <section className="bg-ink py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <ServiceIndex headingLevel="h2" />
        </div>
      </section>
      <CtaBand />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
