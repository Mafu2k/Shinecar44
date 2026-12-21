import { Suspense } from "react";
import type { Metadata } from "next";
import { SITE } from "@/data/site";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { ContactForm } from "@/components/contact/ContactForm";
import { IconFacebook, IconInstagram, IconMail, IconPhone, IconPin, IconTiktok } from "@/components/icons";

export const metadata: Metadata = pageMetadata({
  title: "Kontakt i dojazd: detailing Knurów",
  description: `Umów detailing w Knurowie: ${SITE.address.street}. Zadzwoń ${SITE.phone}, napisz lub wyślij wycenę z kalkulatora.`,
  path: "/kontakt",
});

const crumbs = [
  { name: "Start", path: "/" },
  { name: "Kontakt", path: "/kontakt" },
];

async function ContactFormForRequest({ searchParams }: { searchParams: Promise<unknown> }) {
  await searchParams;
  return <ContactForm />;
}

export default function KontaktPage({ searchParams }: PageProps<"/kontakt">) {
  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title="Kontakt i dojazd"
        lead="Najszybciej umówisz się telefonicznie. Możesz też zostawić wiadomość, oddzwonimy."
      >
        <a href={SITE.phoneHref} data-place="kontakt-naglowek" className="btn btn-red">
          <IconPhone /> {SITE.phone}
        </a>
      </PageHeader>

      <section className="surface-wall py-14 md:py-20">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 md:px-8 lg:grid-cols-[1.2fr_1fr]">
          <div id="formularz" className="scroll-mt-[calc(7rem+var(--bar-h,0px))]">
            <h2 className="display text-3xl md:text-4xl">Napisz do nas</h2>
            <div className="mt-8">
              <Suspense fallback={null}>
                <ContactFormForRequest searchParams={searchParams} />
              </Suspense>
            </div>
          </div>

          <div className="space-y-8">
            <address className="bg-ink p-7 text-white not-italic md:p-8">
              <h2 className="heading text-xl">{SITE.name}</h2>
              <ul className="mt-5 space-y-4">
                <li className="flex gap-3">
                  <IconPin className="mt-1 shrink-0 text-red-hot" />
                  <span>
                    {SITE.address.street}
                    <br />
                    {SITE.address.postalCode} {SITE.address.city}
                  </span>
                </li>
                <li>
                  <a href={SITE.phoneHref} data-place="kontakt" className="flex items-center gap-3 hover:text-red-hot">
                    <IconPhone className="shrink-0 text-red-hot" /> {SITE.phone}
                  </a>
                </li>
                <li>
                  <a href={SITE.emailHref} className="flex items-center gap-3 break-all hover:text-red-hot">
                    <IconMail className="shrink-0 text-red-hot" /> {SITE.email}
                  </a>
                </li>
              </ul>
              <ul className="mt-6 flex gap-2" aria-label="Media społecznościowe">
                {[
                  { href: SITE.social.facebook, label: "Facebook", Icon: IconFacebook },
                  { href: SITE.social.instagram, label: "Instagram", Icon: IconInstagram },
                  { href: SITE.social.tiktok, label: "TikTok", Icon: IconTiktok },
                ].map(({ href, label, Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener"
                      aria-label={label}
                      className="grid size-11 place-items-center border border-white/20 text-lg hover:border-red hover:bg-red"
                    >
                      <Icon />
                    </a>
                  </li>
                ))}
              </ul>
            </address>

            <div>
              <iframe
                src={SITE.mapEmbedUrl}
                title={`Mapa dojazdu do ${SITE.name}, ${SITE.address.street}, ${SITE.address.city}`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="aspect-[4/3] w-full border-0 grayscale-[0.4]"
              />
              <a
                href={SITE.googleMapsUrl}
                target="_blank"
                rel="noopener"
                className="mt-3 inline-block font-semibold underline"
              >
                Otwórz w Mapach Google
              </a>
            </div>
          </div>
        </div>
      </section>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
