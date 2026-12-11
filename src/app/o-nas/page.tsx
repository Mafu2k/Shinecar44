import Image from "next/image";
import type { Metadata } from "next";
import { ABOUT } from "@/content/about";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { CtaBand } from "@/components/ui/CtaBand";
import { Reviews } from "@/components/reviews/Reviews";

export const metadata: Metadata = pageMetadata({
  title: "O nas: studio detailingu z pasji",
  description:
    "SHINE CAR 44 to studio detailingu w Knurowie, które wyrosło z pasji do aut. Profesjonalny sprzęt, produkty premium i podejście do każdego auta jak do własnego.",
  path: "/o-nas",
});

const crumbs = [
  { name: "Start", path: "/" },
  { name: "O nas", path: "/o-nas" },
];

export default function ONasPage() {
  return (
    <>
      <PageHeader crumbs={crumbs} title="Z pasji, nie z przypadku" lead={ABOUT.heading} image={{ src: "/zdjecia/polerki-hero.webp", alt: "" }} />
      <section className="surface-wall py-16 md:py-24">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 md:grid-cols-2 md:items-start md:px-8">
          <div className="prose-shine max-w-xl text-lg">
            {ABOUT.paragraphs.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
          </div>
          <Image
            src="/zdjecia/defender.webp"
            alt="Czarny Land Rover Defender w studiu SHINE CAR 44"
            width={2000}
            height={1500}
            sizes="(min-width: 768px) 50vw, 100vw"
            className="w-full shadow-[0_30px_60px_-20px_rgb(0_0_0/0.45)]"
          />
        </div>
        <div className="mx-auto mt-16 max-w-7xl px-5 md:px-8">
          <h2 className="sr-only">Na czym się opieramy</h2>
          <dl className="border-t-2 border-ink">
            {ABOUT.pillars.map((p) => (
              <div key={p.title} className="grid gap-1 border-b border-ink/15 py-6 md:grid-cols-[22rem_1fr] md:items-baseline md:gap-10">
                <dt className="display text-2xl md:text-3xl">{p.title}</dt>
                <dd className="text-lg text-graphite">{p.text}.</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <Reviews />
      <CtaBand />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
