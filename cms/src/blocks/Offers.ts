import type { Block } from "payload";
import { HOME } from "../../../src/content/home";
import { blockAdmin, blockBaseFields, sectionTitleField } from "./shared";

export const OffersBlock: Block = {
  slug: "oferty",
  labels: { singular: "Oferty specjalne", plural: "Oferty specjalne" },
  admin: blockAdmin(),
  fields: [
    ...blockBaseFields("czarne", ["czarne", "ciemne"]),
    sectionTitleField(HOME.offers.title),
    {
      name: "liczba",
      type: "number",
      label: "Ile ofert pokazać",
      required: true,
      min: 1,
      max: 6,
      defaultValue: HOME.offers.count,
      admin: {
        step: 1,
        description:
          "Od 1 do 6. Pokazują się aktywne oferty z zaznaczonym „na stronie głównej”. Bez takich ofert sekcja się nie pokaże.",
      },
    },
  ],
};
