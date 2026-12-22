import type { Block, TextareaFieldValidation } from "payload";
import { textarea } from "payload/shared";
import { HOME } from "../../../src/content/home";
import { blockAdmin, blockBaseFields, blockLinkField } from "./shared";
import { arrayLabels } from "../fields/admin-labels";

const buttonRows = arrayLabels("Przycisk", "przycisk", "Przyciski");

export const HERO_BLOCK_SLUG = "naglowek";
export const HERO_TITLE_LINES_MESSAGE = "Tytuł może mieć najwyżej 2 linie.";

const validateTitle: TextareaFieldValidation = (value, options) => {
  if (typeof value === "string" && value.split(/\r?\n/).length > 2) return HERO_TITLE_LINES_MESSAGE;
  return textarea(value, options);
};

export const HeroBlock: Block = {
  slug: HERO_BLOCK_SLUG,
  labels: { singular: "Nagłówek główny", plural: "Nagłówki główne" },
  admin: blockAdmin(),
  fields: [
    ...blockBaseFields("czarne", ["czarne", "ciemne"]),
    {
      name: "zdjecie",
      type: "upload",
      relationTo: "media",
      label: "Zdjęcie w tle",
      required: true,
      admin: { description: "Duże zdjęcie na cały pierwszy ekran. Najlepiej poziome, co najmniej 2000 px szerokości." },
    },
    {
      name: "tytul",
      type: "textarea",
      label: "Tytuł",
      required: true,
      maxLength: 60,
      defaultValue: HOME.hero.title,
      validate: validateTitle,
      admin: { description: "Najważniejsze hasło strony. Do 60 znaków, najwyżej 2 linie (Enter łamie linię)." },
    },
    {
      name: "podtytul",
      type: "text",
      label: "Podtytuł",
      maxLength: 60,
      defaultValue: HOME.hero.subtitle,
      admin: { description: "Krótko, co robicie i gdzie, np. „Auto detailing w Knurowie”. Do 60 znaków." },
    },
    {
      name: "opis",
      type: "textarea",
      label: "Opis",
      maxLength: 220,
      defaultValue: HOME.hero.description,
      admin: { description: "Jedno lub dwa zdania pod tytułem. Do 220 znaków." },
    },
    {
      name: "przyciski",
      type: "array",
      label: "Przyciski",
      labels: buttonRows.labels,
      maxRows: 2,
      admin: { components: { RowLabel: buttonRows.rowLabel }, description: "Najwyżej 2 przyciski. Pierwszy jest czerwony, drugi obrysowany." },
      fields: [blockLinkField({ label: "Przycisk", withLabel: true })],
    },
  ],
};
