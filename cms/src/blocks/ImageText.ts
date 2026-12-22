import type { Block } from "payload";
import { blockAdmin, blockBaseFields, blockLinkField } from "./shared";
import { arrayLabels } from "../fields/admin-labels";

const paragraphRows = arrayLabels("Akapit", "akapit", "Akapity");

export const ImageTextBlock: Block = {
  slug: "zdjecie-z-tekstem",
  dbName: "zdjecie_tekst",
  labels: { singular: "Zdjęcie z tekstem", plural: "Zdjęcia z tekstem" },
  admin: blockAdmin(),
  fields: [
    ...blockBaseFields("ciemne"),
    {
      name: "zdjecie",
      type: "upload",
      relationTo: "media",
      label: "Zdjęcie",
      required: true,
      admin: { description: "Zdjęcie obok tekstu. Na telefonie jest nad tekstem." },
    },
    {
      name: "strona",
      type: "radio",
      label: "Zdjęcie po której stronie",
      required: true,
      defaultValue: "lewo",
      options: [
        { label: "Po lewej", value: "lewo" },
        { label: "Po prawej", value: "prawo" },
      ],
      admin: { layout: "horizontal", description: "Dotyczy komputera i tabletu." },
    },
    {
      name: "tytul",
      type: "text",
      label: "Tytuł",
      required: true,
      maxLength: 70,
      admin: { description: "Do 70 znaków." },
    },
    {
      name: "akapity",
      type: "array",
      label: "Akapity",
      labels: paragraphRows.labels,
      required: true,
      minRows: 1,
      maxRows: 4,
      admin: { components: { RowLabel: paragraphRows.rowLabel }, description: "Od 1 do 4 akapitów tekstu." },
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
    blockLinkField({ name: "przycisk", label: "Przycisk pod tekstem", withLabel: true }),
  ],
};
