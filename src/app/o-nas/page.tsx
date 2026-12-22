import type { Metadata } from "next";
import { FALLBACK_ABOUT, getAboutPage } from "@/lib/cms/pages";
import { cmsImageUrl } from "@/lib/cms/schemas";
import { buildPageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { CtaBand } from "@/components/ui/CtaBand";
import { CmsPicture } from "@/components/CmsPicture";
import { Reviews } from "@/components/reviews/Reviews";

export async function generateMetadata(): Promise<Metadata> {
  const about = await getAboutPage();
  const header = cmsImageUrl(about.headerImage);
  return buildPageMetadata({
    seo: about.seo,
    defaults: {
      title: "O nas: studio detailingu z pasji",
      description:
        "SHINE CAR 44 to studio detailingu w Knurowie, które wyrosło z pasji do aut. Profesjonalny sprzęt, produkty premium i podejście do każdego auta jak do własnego.",
      image: header === FALLBACK_ABOUT.headerImage.url ? undefined : header,
    },
    path: "/o-nas",
  });
}

const crumbs = [
  { name: "Start", path: "/" },
  { name: "O nas", path: "/o-nas" },
];

export default async function ONasPage() {
  const about = await getAboutPage();
  const header = about.headerImage;
  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title={about.title}
        lead={about.lead}
        image={{ src: header.sizes.at(-1)?.url ?? header.url, alt: "", position: `${header.focalX}% ${header.focalY}%` }}
      />
      <section className="surface-wall py-16 md:py-24">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 md:grid-cols-2 md:items-start md:px-8">
          <div className="prose-shine max-w-xl text-lg">
            {about.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <CmsPicture
            image={about.image}
            sizes="(min-width: 768px) 50vw, 100vw"
            className="w-full shadow-[0_30px_60px_-20px_rgb(0_0_0/0.45)]"
          />
        </div>
        {about.pillars.length > 0 ? (
          <div className="mx-auto mt-16 max-w-7xl px-5 md:px-8">
            <h2 className="sr-only">Na czym się opieramy</h2>
            <dl className="border-t-2 border-ink">
              {about.pillars.map((p, i) => (
                <div key={i} className="grid gap-1 border-b border-ink/15 py-6 md:grid-cols-[22rem_1fr] md:items-baseline md:gap-10">
                  <dt className="display text-2xl md:text-3xl">{p.title}</dt>
                  {p.text ? (
                    <dd className="text-lg text-graphite">
                      {p.text}
                      {/[.!?…:]$/.test(p.text) ? null : "."}
                    </dd>
                  ) : null}
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </section>
      <Reviews />
      <CtaBand />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
