import Link from "next/link";
import type { Metadata } from "next";
import { shopLink } from "@/data/site";
import { getCompanyData } from "@/lib/cms/company";
import { getVoucherPage } from "@/lib/cms/pages";
import { cmsImageUrl } from "@/lib/cms/schemas";
import { buildPageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { CmsPicture } from "@/components/CmsPicture";
import { IconArrow, IconBag, IconCheck, IconPhone } from "@/components/icons";

export async function generateMetadata(): Promise<Metadata> {
  const voucher = await getVoucherPage();
  return buildPageMetadata({
    seo: voucher.seo,
    defaults: {
      title: "Voucher podarunkowy na detailing",
      description:
        "Voucher na detailing auta w Knurowie: na wybraną usługę lub kwotę, w formie drukowanej karty. Zamów telefonicznie, przez formularz albo kup w sklepie.",
      image: cmsImageUrl(voucher.cover),
    },
    path: "/voucher",
  });
}

const crumbs = [
  { name: "Start", path: "/" },
  { name: "Voucher", path: "/voucher" },
];

export default async function VoucherPage() {
  const [{ phoneHref }, voucher] = await Promise.all([getCompanyData(), getVoucherPage()]);
  return (
    <>
      <PageHeader crumbs={crumbs} title={voucher.title} lead={voucher.lead}>
        <Link href="/kontakt?wiadomosc=voucher#formularz" className="btn btn-red">
          Zamów voucher <IconArrow />
        </Link>
        <a href={phoneHref} data-place="voucher" className="btn btn-ghost">
          <IconPhone /> Zadzwoń
        </a>
      </PageHeader>

      <section className="surface-wall py-16 md:py-24">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 md:grid-cols-2 md:items-center md:px-8">
          <CmsPicture
            image={voucher.cover}
            sizes="(min-width: 768px) 45vw, 100vw"
            className="w-full max-w-lg -rotate-2 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.5)]"
          />
          <div>
            {voucher.badge ? <p className="mb-3 font-semibold text-red-deep">{voucher.badge}</p> : null}
            <h2 className="display text-3xl md:text-5xl">{voucher.heading}</h2>
            <p className="mt-5 max-w-xl text-lg text-graphite">{voucher.text}</p>
            <ul className="mt-8 space-y-3">
              {voucher.points.map((p, i) => (
                <li key={i} className="flex gap-3 text-lg">
                  <IconCheck className="mt-1 shrink-0 text-red" /> {p}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-graphite">{voucher.note}</p>
          </div>
        </div>
      </section>

      <section className="bg-ink py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <figure>
            <CmsPicture image={voucher.inside} sizes="(min-width: 1280px) 1200px, 100vw" className="w-full" />
            <figcaption className="mt-4 text-fog">{voucher.insideCaption}</figcaption>
          </figure>
          <div className="mt-12 flex flex-col gap-5 border border-white/15 bg-coal p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
            <p className="flex gap-4 text-mist">
              <IconBag className="mt-1 shrink-0 text-2xl text-red-hot" /> {voucher.shopHint}
            </p>
            <a href={shopLink("voucher")} target="_blank" rel="noopener" data-place="voucher" className="btn btn-ghost shrink-0">
              Kup w sklepie <IconArrow />
            </a>
          </div>
        </div>
      </section>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
