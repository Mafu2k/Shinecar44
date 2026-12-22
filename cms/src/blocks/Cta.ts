import type { Block } from "payload";
import { HOME } from "../../../src/content/home";
import { blockAdmin, blockBaseFields, sectionTitleField } from "./shared";

export const CtaBlock: Block = {
  slug: "zacheta",
  labels: { singular: "Pasek zachęty", plural: "Paski zachęty" },
  admin: blockAdmin(),
  fields: [
    ...blockBaseFields("czerwone", ["czerwone", "ciemne", "czarne"]),
    sectionTitleField(HOME.cta.title),
    {
      name: "tekst",
      type: "textarea",
      label: "Tekst",
      maxLength: 200,
      defaultValue: HOME.cta.text,
      admin: { description: "Zdanie pod tytułem. Do 200 znaków. Przyciski (kalkulator i telefon) są stałe." },
    },
  ],
};
