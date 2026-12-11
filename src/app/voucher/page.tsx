import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { SITE, shopLink } from "@/data/site";
import { VOUCHER } from "@/content/voucher";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { IconArrow, IconBag, IconCheck, IconPhone } from "@/components/icons";

export const metadata: Metadata = pageMetadata({
  title: "Voucher podarunkowy na detailing",
  description:
    "Voucher na detailing auta w Knurowie: na wybraną usługę lub kwotę, w formie drukowanej karty. Zamów telefonicznie, przez formularz albo kup w sklepie.",
  path: "/voucher",
  image: VOUCHER.cover.src,
});

const crumbs = [
  { name: "Start", path: "/" },
  { name: "Voucher", path: "/voucher" },
];

export default function VoucherPage() {
  return (
    <>
      <PageHeader crumbs={crumbs} title={VOUCHER.title} lead={VOUCHER.lead}>
        <Link href="/kontakt?wiadomosc=voucher#formularz" className="btn btn-red">
          Zamów voucher <IconArrow />
        </Link>
        <a href={SITE.phoneHref} data-place="voucher" className="btn btn-ghost">
          <IconPhone /> Zadzwoń
        </a>
      </PageHeader>

      <section className="surface-wall py-16 md:py-24">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 md:grid-cols-2 md:items-center md:px-8">
          <Image
            src={VOUCHER.cover.src}
            alt="Okładka vouchera SHINE CAR 44 z logo na czarnym tle"
            width={VOUCHER.cover.width}
            height={VOUCHER.cover.height}
            sizes="(min-width: 768px) 45vw, 100vw"
            className="w-full max-w-lg -rotate-2 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.5)]"
          />
          <div>
            <h2 className="display text-3xl md:text-5xl">Prezent dla kogoś, kto kocha swoje auto</h2>
            <p className="mt-5 max-w-xl text-lg text-graphite">{VOUCHER.text}</p>
            <ul className="mt-8 space-y-3">
              {VOUCHER.points.map((p) => (
                <li key={p} className="flex gap-3 text-lg">
                  <IconCheck className="mt-1 shrink-0 text-red" /> {p}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-graphite">{VOUCHER.note}</p>
          </div>
        </div>
      </section>

      <section className="bg-ink py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <figure>
            <Image
              src={VOUCHER.inside.src}
              alt="Rozłożony voucher z polami na numer, datę ważności, dane obdarowanego i nazwę usługi"
              width={VOUCHER.inside.width}
              height={VOUCHER.inside.height}
              sizes="(min-width: 1280px) 1200px, 100vw"
              className="w-full"
            />
            <figcaption className="mt-4 text-fog">{VOUCHER.insideCaption}</figcaption>
          </figure>
          <div className="mt-12 flex flex-col gap-5 border border-white/15 bg-coal p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
            <p className="flex gap-4 text-mist">
              <IconBag className="mt-1 shrink-0 text-2xl text-red-hot" /> {VOUCHER.shopHint}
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
