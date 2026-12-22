import type { Block } from "payload";
import { HOME } from "../../../src/content/home";
import { blockAdmin, blockBaseFields, blockLinkField, sectionTitleField } from "./shared";

export const AboutBlock: Block = {
  slug: "o-nas",
  labels: { singular: "O nas", plural: "O nas" },
  admin: blockAdmin(),
  fields: [
    ...blockBaseFields("sciana"),
    {
      name: "zdjecie",
      type: "upload",
      relationTo: "media",
      label: "Zdjęcie",
      admin: { description: "Opcjonalnie. Zdjęcie studia albo zespołu obok tekstu." },
    },
    sectionTitleField(HOME.about.title),
    {
      name: "akapity",
      type: "array",
      label: "Akapity",
      labels: { singular: "Akapit", plural: "Akapity" },
      required: true,
      minRows: 1,
      maxRows: 4,
      admin: { description: "Od 1 do 4 akapitów tekstu." },
      fields: [
        {
          name: "tekst",
          type: "textarea",
          label: "Tekst",
          required: true,
          maxLength: 600,
          admin: { description: "Do 600 znaków." },
        },
      ],
    },
    {
      name: "filary",
      type: "array",
      label: "Wyróżniki",
      labels: { singular: "Wyróżnik", plural: "Wyróżniki" },
      maxRows: 4,
      admin: { description: "Najwyżej 4 krótkie punkty z ptaszkiem, np. „Produkty premium”." },
      fields: [
        {
          name: "tytul",
          type: "text",
          label: "Wyróżnik",
          required: true,
          maxLength: 40,
          admin: { description: "Pogrubiony początek punktu. Do 40 znaków." },
        },
        {
          name: "tekst",
          type: "text",
          label: "Dopowiedzenie",
          maxLength: 80,
          admin: { description: "Opcjonalnie, do 80 znaków." },
        },
      ],
    },
    blockLinkField({ name: "przycisk", label: "Przycisk „Poznaj nas”" }),
  ],
};
