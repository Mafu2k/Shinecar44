import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { servicePage } from "@/content/service-pages";
import { getServicePage } from "@/lib/cms/service-pages";
import { isDraftMode } from "@/lib/cms/draft";
import { getOfferBySlug, getOffers, isOfferViewable } from "@/lib/cms/offers";
import { breadcrumbJsonLd, offerJsonLd } from "@/lib/jsonld";
import { buildPageMetadata } from "@/lib/seo";
import { cmsImageUrl } from "@/lib/cms/schemas";
import { JsonLd } from "@/components/JsonLd";
import { CmsPicture } from "@/components/CmsPicture";
import { PageHeader } from "@/components/ui/PageHeader";
import { OfferActions } from "@/components/offers/OfferActions";
import { OfferDeadline } from "@/components/offers/OfferDeadline";
import { OfferPrice } from "@/components/offers/OfferPrice";

export const instant = false;

export async function generateStaticParams() {
  const offers = await getOffers();
  return offers.length ? offers.map((offer) => ({ slug: offer.slug })) : [{ slug: "brak-ofert" }];
}

export async function generateMetadata({ params }: PageProps<"/oferty/[slug]">): Promise<Metadata> {
  const offer = await getOfferBySlug((await params).slug);
  if (!offer) return {};
  return buildPageMetadata({
    seo: offer.seo,
    defaults: { title: offer.title, description: offer.teaser, image: cmsImageUrl(offer.image) },
    path: `/oferty/${offer.slug}`,
  });
}

export default function OfferPage({ params }: PageProps<"/oferty/[slug]">) {
  return (
    <Suspense fallback={<OfferFallback />}>
      <ActiveOffer params={params} />
    </Suspense>
  );
}

function OfferFallback() {
  return (
    <section aria-busy="true" className="bg-ink pt-28 md:pt-36">
      <div className="mx-auto min-h-[24rem] max-w-7xl px-5 md:px-8" />
    </section>
  );
}

async function ActiveOffer({ params }: Pick<PageProps<"/oferty/[slug]">, "params">) {
  const offer = await getOfferBySlug((await params).slug);
  if (!offer) notFound();
  await connection();
  const now = new Date();
  if (!isOfferViewable(offer, now, await isDraftMode())) notFound();

  const path = `/oferty/${offer.slug}`;
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Oferty", path: "/oferty" },
    { name: offer.title, path },
  ];
  const known = offer.service ? servicePage(offer.service) : undefined;
  const service = known ? await getServicePage(known.slug) : undefined;
  const place = `oferta-${offer.slug}`;
  const hasDetails = offer.bodyHtml !== "" || offer.terms !== null;

  return (
    <>
      <PageHeader crumbs={crumbs} title={offer.title}>
        <OfferActions cta={offer.cta} place={place} />
      </PageHeader>

      <section className="surface-wall py-16 md:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-16 md:px-8">
          <div className="relative aspect-[4/5] self-start overflow-hidden bg-steel">
            <CmsPicture image={offer.image} sizes="(min-width: 768px) 42vw, 100vw" priority className="h-full w-full" />
            {offer.badge ? <span className="tag absolute top-4 left-4 max-w-[calc(100%-2rem)]">{offer.badge}</span> : null}
          </div>

          <div className="md:self-center">
            <p className="max-w-xl text-xl md:text-2xl">{offer.teaser}</p>
            <OfferPrice price={offer.price} tone="light" className="mt-8 text-5xl" />
            <OfferDeadline endsAt={offer.endsAt} now={now} tone="light" className="mt-3 text-lg" />

            {offer.bodyHtml ? (
              <div
                className="prose-shine mt-10 max-w-xl text-lg text-graphite [&>*+*]:mt-4 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
                dangerouslySetInnerHTML={{ __html: offer.bodyHtml }}
              />
            ) : null}

            {service ? (
              <p className="mt-8 text-graphite">
                Dotyczy usługi:{" "}
                <Link href={`/uslugi/${service.slug}`} className="font-semibold text-ink underline hover:text-red-deep">
                  {service.h1.replace(/ w Knurowie$/, "")}
                </Link>
              </p>
            ) : null}

            {offer.terms ? (
              <div className="mt-10 max-w-xl border-t border-ink/15 pt-6">
                <h2 className="heading text-lg">Warunki oferty</h2>
                <p className="mt-2 whitespace-pre-line text-graphite">{offer.terms}</p>
              </div>
            ) : null}

            {hasDetails ? (
              <div className="mt-10 flex flex-wrap gap-3">
                <OfferActions cta={offer.cta} place={place} secondary="btn-ink" />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {offer.gallery.length ? (
        <section aria-labelledby="zdjecia" className="bg-ink py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <h2 id="zdjecia" className="display text-3xl md:text-5xl">Zdjęcia</h2>
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {offer.gallery.map((image) => (
                <li key={image.url} className="aspect-[4/3] overflow-hidden bg-steel">
                  <CmsPicture image={image} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" className="h-full w-full" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <JsonLd data={offerJsonLd(offer)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
