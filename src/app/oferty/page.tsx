import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { getCompanyData } from "@/lib/cms/company";
import { getActiveOffers } from "@/lib/cms/offers";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { CtaBand } from "@/components/ui/CtaBand";
import { OfferGrid } from "@/components/offers/OfferGrid";
import { IconArrow, IconPhone } from "@/components/icons";

export const metadata: Metadata = pageMetadata({
  title: "Oferty specjalne i promocje",
  description:
    "Aktualne promocje studia SHINE CAR 44 w Knurowie: rabaty na detailing, pranie tapicerki, korektę lakieru i vouchery. Przy każdej ofercie podajemy termin i warunki.",
  path: "/oferty",
});

const crumbs = [
  { name: "Start", path: "/" },
  { name: "Oferty", path: "/oferty" },
];

async function ActiveOffers() {
  await connection();
  const now = new Date();
  const offers = await getActiveOffers(now);
  const { phoneHref } = await getCompanyData();

  if (offers.length === 0) {
    return (
      <div className="border border-white/15 p-8 md:p-12">
        <p className="heading max-w-2xl text-2xl md:text-3xl">Teraz nie mamy promocji. Zajrzyj do cennika albo zadzwoń.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/kalkulator" className="btn btn-red">
            Otwórz cennik <IconArrow />
          </Link>
          <a href={phoneHref} data-place="oferty-pusto" className="btn btn-ghost">
            <IconPhone /> Zadzwoń
          </a>
        </div>
      </div>
    );
  }

  return <OfferGrid offers={offers} now={now} headingLevel="h2" priority />;
}

export default function OffersPage() {
  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title="Oferty specjalne"
        lead="Promocje i rabaty, które teraz prowadzimy w studiu. Przy każdej ofercie piszemy, do kiedy obowiązuje i na jakich warunkach."
      />
      <section aria-label="Aktualne oferty" className="bg-ink py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <Suspense fallback={<div aria-busy="true" className="min-h-[32rem]" />}>
            <ActiveOffers />
          </Suspense>
        </div>
      </section>
      <CtaBand />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
