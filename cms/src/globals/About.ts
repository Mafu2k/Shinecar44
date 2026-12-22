import { pageList, pagePhoto, pageText } from "../fields/page";
import { seoField } from "../fields/seo";
import { DOCUMENT_PATHS } from "../lib/preview";
import { pageGlobal } from "./page-global";

export const ABOUT_SLUG = "o-nas";

export const About = pageGlobal({
  slug: ABOUT_SLUG,
  label: "O nas",
  tag: ABOUT_SLUG,
  fields: [
    pagePhoto("zdjecieNaglowka", "Zdjęcie w nagłówku", "Przyciemnione tło za tytułem strony."),
    pageText({ name: "tytul", label: "Tytuł strony", max: 70, hint: "Duży nagłówek na górze strony." }),
    pageText({ name: "wstep", label: "Wstęp", max: 200, hint: "Zdanie pod tytułem.", multiline: true }),
    pageList({
      name: "akapity",
      label: "Akapity",
      singular: "Akapit",
      plural: "Akapity",
      min: 1,
      max: 4,
      hint: "Od 1 do 4 akapitów o studiu.",
      fields: [pageText({ name: "tekst", label: "Tekst", max: 600, hint: "Jeden akapit.", multiline: true })],
    }),
    pagePhoto("zdjecie", "Zdjęcie obok tekstu", "Studio, zespół albo auto."),
    pageList({
      name: "filary",
      label: "Na czym się opieramy",
      singular: "Punkt",
      plural: "Punkty",
      max: 4,
      hint: "Najwyżej 4 punkty pod tekstem. Bez punktów strona nie pokazuje tej listy.",
      fields: [
        pageText({ name: "tytul", label: "Hasło", max: 40, hint: "Krótka nazwa punktu." }),
        pageText({ name: "tekst", label: "Opis", max: 80, hint: "Jedno zdanie, bez kropki na końcu." }),
      ],
    }),
    seoField({ path: DOCUMENT_PATHS["o-nas"] }),
  ],
});
