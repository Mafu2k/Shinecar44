import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCompanyData } from "@/lib/cms/company";
import { getServicePage, getServicePages } from "@/lib/cms/service-pages";
import { SERVICE_PAGES, servicePage, servicesOnPage } from "@/content/service-pages";
import { breadcrumbJsonLd, faqJsonLd, serviceJsonLd } from "@/lib/jsonld";
import { buildPageMetadata } from "@/lib/seo";
import { calculatorHref } from "@/lib/selection";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { CtaBand } from "@/components/ui/CtaBand";
import { PriceTable } from "@/components/services/PriceTable";
import { FaqList } from "@/components/services/FaqList";
import { ShopTeaser } from "@/components/services/ShopTeaser";
import { IconArrow, IconCheck, IconPhone } from "@/components/icons";

export const instant = false;

const STEP_COLUMNS = [
  "",
  "",
  "sm:grid-cols-2",
  "sm:grid-cols-2 lg:grid-cols-3",
  "sm:grid-cols-2 lg:grid-cols-4",
  "sm:grid-cols-2 lg:grid-cols-5",
  "sm:grid-cols-2 lg:grid-cols-3",
  "sm:grid-cols-2 lg:grid-cols-4",
  "sm:grid-cols-2 lg:grid-cols-4",
];

const STEP_LAST: Record<number, string> = {
  3: "sm:col-span-2 lg:col-span-1",
  5: "sm:col-span-2 lg:col-span-1",
  7: "sm:col-span-2",
};

export function generateStaticParams() {
  return SERVICE_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/uslugi/[slug]">): Promise<Metadata> {
  const known = servicePage((await params).slug);
  if (!known) return {};
  const page = await getServicePage(known.slug);
  return buildPageMetadata({
    seo: page.seo,
    defaults: { title: page.metaTitle, description: page.metaDescription, image: page.image.src },
    path: `/uslugi/${page.slug}`,
  });
}

export default async function ServicePageView({ params }: PageProps<"/uslugi/[slug]">) {
  const known = servicePage((await params).slug);
  if (!known) notFound();
  const pages = await getServicePages();
  const page = pages.find((p) => p.slug === known.slug)!;

  const { phoneHref } = await getCompanyData();
  const services = servicesOnPage(page.slug);
  const path = `/uslugi/${page.slug}`;
  const crumbs = [
    { name: "Start", path: "/" },
    { name: "Usługi", path: "/uslugi" },
    { name: page.navLabel, path },
  ];
  const related = page.related.map((slug) => pages.find((p) => p.slug === slug)!);
  const hasAside = page.forWhom.length > 0 || page.beforeAfterSlot;

  return (
    <>
      <PageHeader crumbs={crumbs} title={page.h1} lead={page.lead} image={page.image}>
        <a href={phoneHref} data-place={`usluga-${page.slug}`} className="btn btn-red">
          <IconPhone /> Zadzwoń
        </a>
        <Link href={calculatorHref(services.filter((s) => !s.individual).slice(0, 1).map((s) => s.id))} className="btn btn-ghost">
          Policz cenę <IconArrow />
        </Link>
      </PageHeader>

      <section className="surface-wall py-16 md:py-24" aria-labelledby="cennik">
        <div className={`mx-auto grid max-w-7xl gap-14 px-5 md:px-8 ${hasAside ? "lg:grid-cols-[1fr_22rem]" : ""}`}>
          <div>
            <div className="prose-shine max-w-3xl text-lg">
              {page.body.map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <h2 id="cennik" className="display mt-16 text-3xl md:text-4xl">Warianty i ceny</h2>
            <div className="mt-8">
              <PriceTable services={services} />
            </div>
          </div>
          {hasAside ? (
            <aside aria-labelledby={page.forWhom.length > 0 ? "dla-kogo" : undefined} className="lg:pt-2">
              {page.forWhom.length > 0 ? (
                <div className="bg-ink p-7 text-white">
                  <h2 id="dla-kogo" className="heading text-xl">Kiedy warto</h2>
                  <ul className="mt-5 space-y-3">
                    {page.forWhom.map((item, i) => (
                      <li key={i} className="flex gap-3 text-mist">
                        <IconCheck className="mt-1 shrink-0 text-red-hot" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {page.beforeAfterSlot ? (
                <section id="przed-po" aria-label="Porównanie przed i po" className="mt-6 border-2 border-dashed border-ink/25 p-7 text-graphite">
                  <p className="heading text-lg text-ink">Przed i po polerowaniu</p>
                  <p className="mt-2 text-sm">Wkrótce pokażemy tu porównanie maski przed korektą lakieru i po niej.</p>
                </section>
              ) : null}
            </aside>
          ) : null}
        </div>
      </section>

      {page.steps.length > 0 ? (
        <section className="bg-ink py-16 md:py-24" aria-labelledby="przebieg">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <h2 id="przebieg" className="display text-3xl md:text-5xl">Jak pracujemy</h2>
            <ol className={`mt-12 grid gap-px bg-white/10 ${STEP_COLUMNS[page.steps.length]}`}>
              {page.steps.map((step, i) => (
                <li key={i} className={`bg-ink p-6 lg:pt-8 ${i === page.steps.length - 1 ? (STEP_LAST[page.steps.length] ?? "") : ""}`}>
                  <span className="tabular text-sm font-bold text-red-hot">Krok {i + 1}</span>
                  <h3 className="heading mt-2 text-xl">{step.title}</h3>
                  <p className="mt-2 text-mist">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      {page.faq.length > 0 ? (
        <section className="surface-wall py-16 md:py-24" aria-labelledby="faq">
          <div className="mx-auto max-w-4xl px-5 md:px-8">
            <h2 id="faq" className="display text-3xl md:text-5xl">Najczęstsze pytania</h2>
            <div className="mt-10">
              <FaqList items={page.faq} />
            </div>
          </div>
        </section>
      ) : null}

      <section className="bg-ink py-16 md:py-24" aria-labelledby="powiazane">
        <div className="mx-auto max-w-7xl space-y-10 px-5 md:px-8">
          <div>
            <h2 id="powiazane" className="heading text-2xl">Często łączone z</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link href={`/uslugi/${r.slug}`} className="sweep group flex items-center justify-between gap-4 border border-white/15 p-6 hover:border-white/40">
                    <span>
                      <span className="display block text-2xl group-hover:text-red-hot">{r.navLabel}</span>
                      <span className="mt-1 block text-sm text-fog">{r.h1}</span>
                    </span>
                    <IconArrow className="shrink-0 text-2xl" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <ShopTeaser text={page.shopBlurb} campaign={`usluga-${page.slug}`} />
        </div>
      </section>

      <CtaBand />

      <JsonLd data={serviceJsonLd(page)} />
      {page.faq.length > 0 ? <JsonLd data={faqJsonLd(page.faq)} /> : null}
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
