import Image from "next/image";
import Link from "next/link";
import { SITE, shopLink } from "@/data/site";
import { formatHours, getCompanyData } from "@/lib/cms/company";
import { SERVICE_PAGES } from "@/content/service-pages";
import { CookieSettingsButton } from "@/components/analytics/CookieSettingsButton";
import { CurrentYear } from "@/components/layout/CurrentYear";
import { IconClock, IconFacebook, IconInstagram, IconMail, IconPhone, IconPin, IconTiktok } from "@/components/icons";

const SOCIAL = [
  { key: "facebook", label: "Facebook", Icon: IconFacebook },
  { key: "instagram", label: "Instagram", Icon: IconInstagram },
  { key: "tiktok", label: "TikTok", Icon: IconTiktok },
] as const;

export async function Footer() {
  const company = await getCompanyData();
  const hours = formatHours(company.hours);
  return (
    <footer className="bg-void pb-24 text-mist md:pb-0">
      <div className="light-rule" />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-2 md:px-8 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
        <div>
          <Image src="/zdjecia/logo.png" alt="SHINE CAR 44 Auto Detailing" width={804} height={192} className="h-10 w-auto" />
          <p className="mt-5 max-w-xs text-[0.95rem]">
            Studio detailingu w Knurowie. Do każdego auta podchodzimy tak, jakby było nasze.
          </p>
          <ul className="mt-6 flex gap-2">
            {SOCIAL.filter(({ key }) => company.social[key]).map(({ key, label, Icon }) => (
              <li key={key}>
                <a
                  href={company.social[key]}
                  target="_blank"
                  rel="noopener"
                  aria-label={`${label} (nowa karta)`}
                  className="grid size-11 place-items-center bg-steel text-xl text-white transition-colors hover:bg-red"
                >
                  <Icon />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label="Usługi">
          <h2 className="heading text-sm uppercase tracking-[0.08em] text-white">Usługi</h2>
          <ul className="mt-4 space-y-2.5 text-[0.95rem]">
            {SERVICE_PAGES.map((p) => (
              <li key={p.slug}>
                <Link href={`/uslugi/${p.slug}`} className="hover:text-white hover:underline">
                  {p.h1.replace(/ w Knurowie$/, "")}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Na skróty">
          <h2 className="heading text-sm uppercase tracking-[0.08em] text-white">Na skróty</h2>
          <ul className="mt-4 space-y-2.5 text-[0.95rem]">
            <li><Link href="/kalkulator" className="hover:text-white hover:underline">Cennik i kalkulator</Link></li>
            <li><Link href="/oferty" className="hover:text-white hover:underline">Oferty</Link></li>
            <li><Link href="/realizacje" className="hover:text-white hover:underline">Realizacje</Link></li>
            <li><Link href="/voucher" className="hover:text-white hover:underline">Voucher podarunkowy</Link></li>
            <li><Link href="/o-nas" className="hover:text-white hover:underline">O nas</Link></li>
            <li>
              <a href={shopLink("stopka")} target="_blank" rel="noopener" className="hover:text-white hover:underline">
                Sklep z chemią
              </a>
            </li>
            <li><Link href="/polityka-prywatnosci" className="hover:text-white hover:underline">Polityka prywatności</Link></li>
          </ul>
        </nav>

        <div>
          <h2 className="heading text-sm uppercase tracking-[0.08em] text-white">Kontakt</h2>
          <address className="mt-4 space-y-3 text-[0.95rem] not-italic">
            <a href={SITE.googleMapsUrl} target="_blank" rel="noopener" className="flex gap-3 hover:text-white">
              <IconPin className="mt-1 shrink-0 text-red-hot" />
              <span>{company.address.street}<br />{company.address.postalCode} {company.address.city}</span>
            </a>
            <a href={company.phoneHref} className="flex items-center gap-3 font-semibold text-white hover:text-red-hot">
              <IconPhone className="shrink-0 text-red-hot" />
              {company.phone}
            </a>
            <a href={company.emailHref} className="flex items-center gap-3 hover:text-white">
              <IconMail className="shrink-0 text-red-hot" />
              {company.email}
            </a>
            {hours.length ? (
              <div className="flex gap-3">
                <IconClock className="mt-1 shrink-0 text-red-hot" />
                <ul aria-label="Godziny otwarcia" className="tabular">
                  {hours.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </address>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-sm md:flex-row md:items-center md:justify-between md:px-8">
          <p>&copy; <CurrentYear /> {SITE.legalHint}. Wszystkie prawa zastrzeżone.</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>
              Projekt i realizacja:{" "}
              <a href={SITE.authorUrl} target="_blank" rel="noopener" className="text-white hover:underline">
                Łukasz Janicki
              </a>
            </span>
            <CookieSettingsButton />
          </p>
        </div>
      </div>
    </footer>
  );
}
