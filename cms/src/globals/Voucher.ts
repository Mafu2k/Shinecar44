import { pageList, pagePhoto, pageText } from "../fields/page";
import { seoField } from "../fields/seo";
import { DOCUMENT_PATHS } from "../lib/preview";
import { pageGlobal } from "./page-global";

export const VOUCHER_PAGE_SLUG = "voucher";

export const Voucher = pageGlobal({
  slug: VOUCHER_PAGE_SLUG,
  label: "Voucher",
  tag: VOUCHER_PAGE_SLUG,
  fields: [
    pageText({ name: "tytul", label: "Tytuł strony", max: 60, hint: "Duży nagłówek na górze strony." }),
    pageText({ name: "wstep", label: "Wstęp", max: 200, hint: "Zdanie pod tytułem.", multiline: true }),
    pageText({
      name: "znaczek",
      label: "Znaczek",
      max: 30,
      hint: "Opcjonalnie. Krótkie hasło nad nagłówkiem sekcji, np. „Pomysł na prezent”. Puste pole nic nie pokazuje.",
      required: false,
    }),
    pagePhoto("okladka", "Okładka vouchera", "Widać ją na stronie Voucher i na stronie głównej."),
    pageText({ name: "naglowek", label: "Nagłówek sekcji", max: 60, hint: "Nagłówek obok okładki." }),
    pageText({ name: "tekst", label: "Opis", max: 600, hint: "Widoczny na stronie Voucher i na stronie głównej.", multiline: true }),
    pageList({
      name: "punkty",
      label: "Punkty z ptaszkiem",
      singular: "Punkt",
      plural: "Punkty",
      min: 1,
      max: 6,
      hint: "Od 1 do 6 krótkich punktów.",
      fields: [pageText({ name: "tekst", label: "Tekst", max: 100, hint: "Jeden punkt." })],
    }),
    pageText({ name: "uwaga", label: "Uwaga drobnym drukiem", max: 200, hint: "Warunki vouchera.", multiline: true }),
    pagePhoto("wnetrze", "Wnętrze vouchera", "Zdjęcie rozłożonej karty."),
    pageText({ name: "podpisWnetrza", label: "Podpis pod wnętrzem", max: 200, hint: "Co widać w środku.", multiline: true }),
    pageText({ name: "zachetaSklepu", label: "Zachęta do sklepu", max: 200, hint: "Tekst obok przycisku „Kup w sklepie”.", multiline: true }),
    pageText({
      name: "wiadomosc",
      label: "Wiadomość w formularzu",
      max: 200,
      hint: "Wpisuje się sama w formularzu po kliknięciu „Zamów voucher”.",
      multiline: true,
    }),
    pageText({
      name: "tytulNaStronieGlownej",
      label: "Nagłówek na stronie głównej",
      max: 60,
      hint: "Nagłówek sekcji vouchera na stronie głównej.",
    }),
    seoField({ path: DOCUMENT_PATHS.voucher }),
  ],
});
