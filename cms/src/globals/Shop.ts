import { pageList, pageText } from "../fields/page";
import { seoField } from "../fields/seo";
import { DOCUMENT_PATHS } from "../lib/preview";
import { pageGlobal } from "./page-global";

export const SHOP_PAGE_SLUG = "sklep";

export const Shop = pageGlobal({
  slug: SHOP_PAGE_SLUG,
  label: "Sklep",
  tag: SHOP_PAGE_SLUG,
  fields: [
    pageText({ name: "tytul", label: "Tytuł strony", max: 60, hint: "Duży nagłówek na górze strony." }),
    pageText({
      name: "wstep",
      label: "Wstęp",
      max: 300,
      hint: "Tekst pod tytułem, widoczny też w sekcji sklepu na stronie głównej.",
      multiline: true,
    }),
    pageText({ name: "haslo", label: "Hasło", max: 60, hint: "Duży napis nad kategoriami, widoczny też na stronie głównej." }),
    pageList({
      name: "kategorie",
      label: "Kategorie",
      singular: "Kategoria",
      accusative: "kategorię",
      plural: "Kategorie",
      min: 1,
      max: 6,
      hint: "Od 1 do 6 kategorii. Każda prowadzi do sklepu.",
      fields: [
        pageText({ name: "nazwa", label: "Nazwa", max: 40, hint: "Nazwa kategorii." }),
        pageText({ name: "tekst", label: "Opis", max: 200, hint: "Co klient tam znajdzie.", multiline: true }),
      ],
    }),
    pageList({
      name: "dodatki",
      label: "Dodatkowe informacje",
      singular: "Informacja",
      accusative: "informację",
      plural: "Informacje",
      max: 6,
      hint: "Najwyżej 6 punktów z ptaszkiem. Bez nich strona nie pokazuje tej listy.",
      fields: [pageText({ name: "tekst", label: "Tekst", max: 100, hint: "Jeden punkt." })],
    }),
    pageText({
      name: "uwaga",
      label: "Uwaga na dole strony",
      max: 200,
      hint: "Pokazuje się po zdaniu z adresem sklepu.",
      multiline: true,
    }),
    seoField({ path: DOCUMENT_PATHS.sklep }),
  ],
});
