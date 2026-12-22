import type { Metadata } from "next";
import { getCompanyData } from "@/lib/cms/company";
import { pageMetadata } from "@/lib/seo";
import { PageHeader } from "@/components/ui/PageHeader";
import { CookieSettingsButton } from "@/components/analytics/CookieSettingsButton";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Polityka prywatności",
    description: "Jak SHINE CAR 44 przetwarza dane osobowe i pliki cookie na stronie shinecar44.pl.",
    path: "/polityka-prywatnosci",
  }),
  robots: { index: false, follow: true },
};

function Todo({ children }: { children: string }) {
  return <mark className="bg-red/15 px-1 text-red-deep">[do uzupełnienia: {children}]</mark>;
}

const crumbs = [
  { name: "Start", path: "/" },
  { name: "Polityka prywatności", path: "/polityka-prywatnosci" },
];

export default async function PolitykaPage() {
  const company = await getCompanyData();
  return (
    <>
      <PageHeader crumbs={crumbs} title="Polityka prywatności" />
      <section className="surface-wall py-14 md:py-20">
        <article className="prose-shine mx-auto max-w-3xl px-5 text-lg md:px-8">
          <h2>Administrator danych</h2>
          <p>
            Administratorem danych osobowych jest <Todo>pełna nazwa firmy</Todo>, NIP <Todo>NIP</Todo>, z siedzibą:{" "}
            <Todo>adres siedziby</Todo>. Kontakt w sprawie danych: <a href={company.emailHref}>{company.email}</a>, tel.{" "}
            <a href={company.phoneHref}>{company.phone}</a>.
          </p>

          <h2>Formularz kontaktowy</h2>
          <p>
            Imię i nazwisko, telefon, opcjonalnie e-mail, treść wiadomości oraz wycenę z kalkulatora przetwarzamy, żeby
            odpowiedzieć na zapytanie i przygotować ofertę (art. 6 ust. 1 lit. b i f RODO). Wiadomość trafia do nas
            przez usługę Web3Forms, która przekazuje ją na naszą skrzynkę e-mail. Dane przechowujemy przez czas potrzebny
            do obsługi zapytania i ewentualnej realizacji usługi.
          </p>

          <h2>Asystent wyboru usługi</h2>
          <p>
            Treść rozmowy z asystentem jest przesyłana do dostawcy modelu językowego przez Vercel AI Gateway, żeby
            wygenerować odpowiedź. Nie zapisujemy rozmów na naszych serwerach. Prosimy nie wpisywać w rozmowie danych
            osobowych.
          </p>

          <h2>Pliki cookie i analityka</h2>
          <p>
            Pliki niezbędne działają zawsze. Analityczne (Google Analytics przez Google Tag Manager) i marketingowe
            (np. piksel Meta) uruchamiamy dopiero po twojej zgodzie. Statystyki odwiedzin zbiera też Cloudflare Web
            Analytics, które nie używa plików cookie. Mapa na stronie kontaktu pochodzi z Map Google.
          </p>
          <p>
            <CookieSettingsButton className="font-semibold underline" />
          </p>

          <h2>Twoje prawa</h2>
          <p>
            Masz prawo dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania, przeniesienia oraz
            sprzeciwu. Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych. W sprawie danych napisz na{" "}
            <a href={company.emailHref}>{company.email}</a>.
          </p>
        </article>
      </section>
    </>
  );
}
