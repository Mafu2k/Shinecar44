import type { Metadata } from "next";
import { shopLink } from "@/data/site";
import { getShopPage } from "@/lib/cms/pages";
import { buildPageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { IconArrow, IconCheck } from "@/components/icons";

export async function generateMetadata(): Promise<Metadata> {
  const shop = await getShopPage();
  return buildPageMetadata({
    seo: shop.seo,
    defaults: {
      title: "Sklep z chemią detailingową",
      description:
        "Sklep SHINE CAR 44: zestawy do pielęgnacji auta, chemia Elite Detailer, akcesoria i vouchery. Te same produkty, których używamy w studiu w Knurowie.",
    },
    path: "/sklep",
  });
}

const crumbs = [
  { name: "Start", path: "/" },
  { name: "Sklep", path: "/sklep" },
];

export default async function SklepPage() {
  const shop = await getShopPage();
  return (
    <>
      <PageHeader crumbs={crumbs} title={shop.title} lead={shop.lead}>
        <a href={shopLink("sklep-naglowek")} target="_blank" rel="noopener" data-place="sklep-naglowek" className="btn btn-red">
          Przejdź do sklepu <IconArrow />
        </a>
      </PageHeader>

      <section className="surface-wall py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <p className="display text-4xl text-red-deep md:text-6xl">{shop.tagline}</p>
          <ul className="mt-12 border-t-2 border-ink">
            {shop.categories.map((c, i) => (
              <li key={i} className="border-b border-ink/15">
                <a
                  href={shopLink(`sklep-${c.name.toLowerCase()}`)}
                  target="_blank"
                  rel="noopener"
                  data-place="sklep-kategoria"
                  className="group grid gap-2 py-7 md:grid-cols-[16rem_1fr_auto] md:items-center md:gap-10"
                >
                  <h2 className="display text-3xl group-hover:text-red-deep">{c.name}</h2>
                  <p className="text-lg text-graphite">{c.text}</p>
                  <IconArrow className="hidden text-2xl transition-transform group-hover:translate-x-1 md:block" />
                </a>
              </li>
            ))}
          </ul>
          {shop.extras.length > 0 ? (
            <ul className="mt-12 grid gap-4 md:grid-cols-3">
              {shop.extras.map((e, i) => (
                <li key={i} className="flex gap-3 text-lg">
                  <IconCheck className="mt-1 shrink-0 text-red" /> {e}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-10 text-sm text-graphite">
            {`Sklep działa pod adresem sklep.shinecar44.pl i otwiera się w nowej karcie. ${shop.note}`}
          </p>
        </div>
      </section>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
