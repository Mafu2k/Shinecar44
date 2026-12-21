import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { SITE } from "@/data/site";
import { ABOUT } from "@/content/about";
import { GALLERY } from "@/content/gallery";
import { VOUCHER } from "@/content/voucher";
import { SHOP } from "@/content/shop";
import { pageMetadata } from "@/lib/seo";
import { getActiveOffers } from "@/lib/cms/offers";
import { OfferGrid } from "@/components/offers/OfferGrid";
import { ServiceIndex } from "@/components/services/ServiceIndex";
import { ShopTeaser } from "@/components/services/ShopTeaser";
import { Reviews } from "@/components/reviews/Reviews";
import { CtaBand } from "@/components/ui/CtaBand";
import { IconArrow, IconCheck, IconPhone, IconPin } from "@/components/icons";

export const metadata: Metadata = pageMetadata({
  title: "SHINE CAR 44: auto detailing Knurów, korekta lakieru, ceramika, pranie tapicerki",
  description:
    "Studio auto detailingu w Knurowie. Korekta lakieru, powłoki ceramiczne, pranie tapicerki, mycie detailingowe i folie PPF. Sprawdź ceny w kalkulatorze.",
  path: "/",
  absoluteTitle: true,
});

async function FeaturedOffers() {
  await connection();
  const now = new Date();
  const offers = (await getActiveOffers(now)).filter((offer) => offer.featured).slice(0, 3);
  if (offers.length === 0) return null;

  return (
    <section aria-labelledby="oferty-tytul" className="bg-void py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 id="oferty-tytul" className="display text-4xl md:text-6xl">Oferty specjalne</h2>
          <Link href="/oferty" className="inline-flex items-center gap-2 font-semibold text-mist hover:text-white">
            Wszystkie oferty <IconArrow />
          </Link>
        </div>
        <div className="mt-12">
          <OfferGrid offers={offers} now={now} />
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <section className="relative isolate flex min-h-[calc(100svh-var(--bar-h,0px))] flex-col justify-end overflow-hidden bg-void">
        <Image
          src="/zdjecia/polerki-hero.webp"
          alt="Dwie polerki rotacyjne w czerwonym świetle studia SHINE CAR 44"
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover object-[62%_center] md:object-center"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-void via-void/70 to-void/20 md:bg-linear-to-r md:from-void md:via-void/75 md:to-transparent" />
        <div aria-hidden="true" className="inspection-light" />

        <div className="mx-auto w-full max-w-7xl px-5 pt-32 pb-28 md:px-8 md:pb-16">
          <h1 className="max-w-4xl">
            <span className="display block text-[3.1rem] sm:text-7xl lg:text-[6rem]">
              Każde auto
              <br />
              jak własne.
            </span>
            <span className="heading mt-5 block text-xl text-mist md:text-2xl">Auto detailing w Knurowie</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-mist">
            Korekta lakieru, powłoki ceramiczne, pranie tapicerki i folie PPF. Robimy to z pasji, która zaczęła się od
            własnych aut.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={SITE.phoneHref} data-place="hero" className="btn btn-red">
              <IconPhone /> Zadzwoń
            </a>
            <Link href="/kalkulator" className="btn btn-ghost">
              Sprawdź cenę <IconArrow />
            </Link>
          </div>
          <p className="mt-8 flex items-center gap-2 text-sm text-fog">
            <IconPin className="text-red-hot" /> {SITE.address.streetShort}, {SITE.address.city}
          </p>
        </div>
      </section>

      <section aria-labelledby="uslugi-tytul" className="bg-ink py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <h2 id="uslugi-tytul" className="display max-w-3xl text-4xl md:text-6xl">
              Od prania foteli po folię na lakier
            </h2>
            <Link href="/kalkulator" className="inline-flex items-center gap-2 font-semibold text-mist hover:text-white">
              Pełny cennik <IconArrow />
            </Link>
          </div>
          <div className="mt-12">
            <ServiceIndex />
          </div>
        </div>
      </section>

      <Suspense fallback={null}>
        <FeaturedOffers />
      </Suspense>

      <section aria-labelledby="pasja-tytul" className="surface-wall overflow-hidden">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-2 md:items-center md:px-8 md:py-28">
          <div className="relative order-last md:order-first">
            <Image
              src="/zdjecia/studio.webp"
              alt="Studio SHINE CAR 44 z czerwonym neonem i autem przygotowanym do detailingu"
              width={1672}
              height={941}
              sizes="(min-width: 768px) 50vw, 100vw"
              className="w-full shadow-[0_30px_60px_-20px_rgb(0_0_0/0.45)]"
            />
          </div>
          <div>
            <h2 id="pasja-tytul" className="display text-4xl md:text-5xl">{ABOUT.heading}</h2>
            <div className="prose-shine mt-6 max-w-xl text-lg text-graphite">
              {ABOUT.paragraphs.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
            </div>
            <ul className="mt-8 space-y-3">
              {ABOUT.pillars.map((p) => (
                <li key={p.title} className="flex gap-3">
                  <IconCheck className="mt-1 shrink-0 text-xl text-red" />
                  <span><strong>{p.title}.</strong> {p.text}.</span>
                </li>
              ))}
            </ul>
            <Link href="/o-nas" className="btn btn-ink mt-8">Poznaj nas <IconArrow /></Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="realizacje-tytul" className="bg-ink py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <h2 id="realizacje-tytul" className="display text-4xl md:text-6xl">Ostatnio w studiu</h2>
            <Link href="/realizacje" className="inline-flex items-center gap-2 font-semibold text-mist hover:text-white">
              Wszystkie realizacje <IconArrow />
            </Link>
          </div>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GALLERY.map((g, i) => (
              <li key={g.image} className={i % 2 ? "lg:mt-16" : ""}>
                <Link href="/realizacje" className="group block">
                  <div className="sweep aspect-[4/5] overflow-hidden bg-steel">
                    <Image
                      src={g.image}
                      alt={`${g.vehicle}: ${g.title.toLowerCase()}`}
                      width={g.width}
                      height={g.height}
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                  <p className="heading mt-4 text-lg">{g.vehicle}</p>
                  <p className="text-sm text-fog">{g.title}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand />

      <Reviews />

      <section aria-labelledby="voucher-tytul" className="bg-ink py-20 md:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 md:grid-cols-[1fr_1.1fr] md:items-center md:px-8">
          <Image
            src={VOUCHER.cover.src}
            alt="Okładka vouchera podarunkowego SHINE CAR 44"
            width={VOUCHER.cover.width}
            height={VOUCHER.cover.height}
            sizes="(min-width: 768px) 45vw, 100vw"
            className="w-full max-w-md -rotate-2 shadow-[0_30px_60px_-15px_rgb(0_0_0/0.7)]"
          />
          <div>
            <h2 id="voucher-tytul" className="display text-4xl md:text-5xl">Podaruj detailing</h2>
            <p className="mt-5 max-w-lg text-lg text-mist">{VOUCHER.text}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/kontakt?wiadomosc=voucher#formularz" className="btn btn-red">Zamów voucher</Link>
              <Link href="/voucher" className="btn btn-ghost">Szczegóły <IconArrow /></Link>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="sklep-tytul" className="bg-ink pb-20 md:pb-28">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <h2 id="sklep-tytul" className="sr-only">Sklep</h2>
          <ShopTeaser text={`${SHOP.lead} ${SHOP.tagline}`} campaign="strona-glowna" />
        </div>
      </section>
    </>
  );
}
