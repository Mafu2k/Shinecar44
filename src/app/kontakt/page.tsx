import { Suspense } from "react";
import type { Metadata } from "next";
import { SITE } from "@/data/site";
import { formatHours, getCompanyData } from "@/lib/cms/company";
import { getVoucherPage } from "@/lib/cms/pages";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { ContactForm } from "@/components/contact/ContactForm";
import { IconClock, IconFacebook, IconInstagram, IconMail, IconPhone, IconPin, IconTiktok } from "@/components/icons";

export async function generateMetadata(): Promise<Metadata> {
  const { address, phone } = await getCompanyData();
  return pageMetadata({
    title: "Kontakt i dojazd: detailing Knurów",
    description: `Umów detailing w Knurowie: ${address.street}. Zadzwoń ${phone}, napisz lub wyślij wycenę z kalkulatora.`,
    path: "/kontakt",
  });
}

const crumbs = [
  { name: "Start", path: "/" },
  { name: "Kontakt", path: "/kontakt" },
];

async function ContactFormForRequest({ searchParams }: { searchParams: Promise<unknown> }) {
  await searchParams;
  const { message } = await getVoucherPage();
  return <ContactForm voucherMessage={message} />;
}

const SOCIAL = [
  { key: "facebook", label: "Facebook", Icon: IconFacebook },
  { key: "instagram", label: "Instagram", Icon: IconInstagram },
  { key: "tiktok", label: "TikTok", Icon: IconTiktok },
] as const;

export default async function KontaktPage({ searchParams }: PageProps<"/kontakt">) {
  const company = await getCompanyData();
  const hours = formatHours(company.hours);
  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title="Kontakt i dojazd"
        lead="Najszybciej umówisz się telefonicznie. Możesz też zostawić wiadomość, oddzwonimy."
      >
        <a href={company.phoneHref} data-place="kontakt-naglowek" className="btn btn-red">
          <IconPhone /> {company.phone}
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
                    {company.address.street}
                    <br />
                    {company.address.postalCode} {company.address.city}
                  </span>
                </li>
                <li>
                  <a href={company.phoneHref} data-place="kontakt" className="flex items-center gap-3 hover:text-red-hot">
                    <IconPhone className="shrink-0 text-red-hot" /> {company.phone}
                  </a>
                </li>
                <li>
                  <a href={company.emailHref} className="flex items-center gap-3 break-all hover:text-red-hot">
                    <IconMail className="shrink-0 text-red-hot" /> {company.email}
                  </a>
                </li>
                {hours.length ? (
                  <li className="flex gap-3">
                    <IconClock className="mt-1 shrink-0 text-red-hot" />
                    <div>
                      <p className="font-semibold">Godziny otwarcia</p>
                      <ul className="tabular">
                        {hours.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  </li>
                ) : null}
              </ul>
              <ul className="mt-6 flex gap-2" aria-label="Media społecznościowe">
                {SOCIAL.filter(({ key }) => company.social[key]).map(({ key, label, Icon }) => (
                  <li key={key}>
                    <a
                      href={company.social[key]}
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
                src={company.mapEmbedUrl}
                title={`Mapa dojazdu do ${SITE.name}, ${company.address.street}, ${company.address.city}`}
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
