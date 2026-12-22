import type { CollectionConfig } from "payload";
import { SERVICE_PAGES as CODE_PAGES } from "../../../src/content/service-pages";
import { canReadPublishedForSite, canReadVersions, isEditor } from "../access";
import { pageList, pagePhoto, pageText } from "../fields/page";
import { seoField } from "../fields/seo";
import { DOCUMENT_PATHS } from "../lib/preview";
import { notifyHooks } from "../hooks/notify-site";
import { forcePublishedForSite } from "../hooks/site-published-only";

export const SERVICE_PAGES_SLUG = "podstrony-uslug";

const notify = notifyHooks([SERVICE_PAGES_SLUG]);

const SLUGS: readonly string[] = CODE_PAGES.map((page) => page.slug);

export const ServicePages: CollectionConfig = {
  slug: SERVICE_PAGES_SLUG,
  labels: { singular: "Podstrona usługi", plural: "Podstrony usług" },
  versions: { drafts: { autosave: { interval: 800 } }, maxPerDoc: 30 },
  admin: {
    useAsTitle: "naglowek",
    defaultColumns: ["naglowek", "adres", "_status"],
    description: "Teksty i zdjęcia 6 podstron usług. Cennik i nazwy w menu zostają bez zmian.",
  },
  hooks: {
    beforeOperation: [forcePublishedForSite],
    beforeChange: [notify.beforeChange],
    afterChange: [notify.afterChange],
    afterDelete: [notify.afterDelete],
  },
  access: {
    read: canReadPublishedForSite,
    readVersions: canReadVersions,
    create: () => false,
    update: isEditor,
    delete: () => false,
  },
  fields: [
    {
      name: "adres",
      type: "text",
      label: "Adres podstrony",
      required: true,
      unique: true,
      index: true,
      access: { update: () => false },
      validate: (value: string | null | undefined) => SLUGS.includes(value ?? "") || "Nieznana podstrona usługi.",
      admin: {
        readOnly: true,
        description: "Końcówka adresu po /uslugi/, np. „korekta-lakieru”. Nie można jej zmienić.",
      },
    },
    pagePhoto("zdjecie", "Zdjęcie w nagłówku", "Tło nagłówka strony i obrazek przy udostępnianiu linku."),
    pageText({ name: "naglowek", label: "Nagłówek", max: 90, hint: "Główny, duży tytuł strony." }),
    pageText({
      name: "wstep",
      label: "Wstęp",
      max: 300,
      hint: "Tekst pod nagłówkiem, widoczny też na liście usług.",
      multiline: true,
    }),
    pageList({
      name: "tresc",
      label: "Opis usługi",
      singular: "Akapit",
      plural: "Akapity",
      min: 1,
      max: 6,
      hint: "Od 1 do 6 akapitów nad cennikiem.",
      fields: [pageText({ name: "tekst", label: "Tekst", max: 900, hint: "Jeden akapit.", multiline: true })],
    }),
    pageList({
      name: "dlaKogo",
      label: "Kiedy warto",
      singular: "Punkt",
      plural: "Punkty",
      max: 8,
      hint: "Najwyżej 8 punktów obok opisu. Bez nich strona nie pokazuje tej ramki.",
      fields: [pageText({ name: "tekst", label: "Tekst", max: 120, hint: "Jeden punkt." })],
    }),
    pageList({
      name: "etapy",
      label: "Jak pracujemy",
      singular: "Etap",
      plural: "Etapy",
      max: 8,
      hint: "Najwyżej 8 kroków w kolejności. Bez nich strona nie pokazuje tej sekcji.",
      fields: [
        pageText({ name: "tytul", label: "Nazwa etapu", max: 60, hint: "Krótka nazwa kroku." }),
        pageText({ name: "tekst", label: "Opis", max: 400, hint: "Co dzieje się w tym kroku.", multiline: true }),
      ],
    }),
    pageList({
      name: "faq",
      label: "Najczęstsze pytania",
      singular: "Pytanie",
      plural: "Pytania",
      max: 10,
      hint: "Najwyżej 10 pytań. Bez nich strona nie pokazuje tej sekcji.",
      fields: [
        pageText({ name: "pytanie", label: "Pytanie", max: 150, hint: "Tak, jak pyta klient." }),
        pageText({ name: "odpowiedz", label: "Odpowiedź", max: 700, hint: "Krótka, konkretna odpowiedź.", multiline: true }),
      ],
    }),
    pageText({
      name: "sklep",
      label: "Zachęta do sklepu",
      max: 300,
      hint: "Tekst przy przycisku do sklepu na dole strony.",
      multiline: true,
    }),
    seoField({ path: DOCUMENT_PATHS["podstrony-uslug"] }),
  ],
};
