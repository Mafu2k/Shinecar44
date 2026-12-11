import { Suspense } from "react";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { Calculator } from "@/components/calculator/Calculator";

export const metadata: Metadata = pageMetadata({
  title: "Cennik i kalkulator detailingu",
  description:
    "Policz orientacyjną cenę detailingu w Knurowie: pranie tapicerki, mycie, korekta lakieru, powłoki ceramiczne i PPF. Wybierz rozmiar auta i usługi, wyślij wycenę.",
  path: "/kalkulator",
});

const crumbs = [
  { name: "Start", path: "/" },
  { name: "Cennik", path: "/kalkulator" },
];

async function CalculatorForRequest({ searchParams }: { searchParams: Promise<unknown> }) {
  await searchParams;
  return <Calculator />;
}

export default function KalkulatorPage({ searchParams }: PageProps<"/kalkulator">) {
  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title="Cennik i kalkulator"
        lead="Wybierz rozmiar auta i zaznacz usługi. Ceny są orientacyjne: dokładną wycenę podamy po obejrzeniu auta."
      />
      <section className="surface-wall py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <Suspense fallback={<p className="text-graphite">Ładowanie kalkulatora…</p>}>
            <CalculatorForRequest searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
