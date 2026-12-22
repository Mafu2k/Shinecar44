import type { Block } from "payload";
import { HOME } from "../../../src/content/home";
import { blockAdmin, blockBaseFields, sectionTitleField } from "./shared";

export const ProjectsBlock: Block = {
  slug: "realizacje",
  labels: { singular: "Realizacje", plural: "Realizacje" },
  admin: blockAdmin(),
  fields: [
    ...blockBaseFields("ciemne"),
    sectionTitleField(HOME.projects.title),
    {
      name: "liczba",
      type: "number",
      label: "Ile realizacji pokazać",
      required: true,
      min: 2,
      max: 8,
      defaultValue: HOME.projects.count,
      admin: {
        step: 1,
        description:
          "Od 2 do 8. Najpierw realizacje z zaznaczonym „na stronie głównej”, w kolejności z listy realizacji.",
      },
    },
    {
      name: "uklad",
      type: "select",
      label: "Układ",
      required: true,
      defaultValue: "schodki",
      options: [
        { label: "Schodki (co druga niżej)", value: "schodki" },
        { label: "Równo", value: "rowno" },
      ],
      admin: { description: "Jak ułożyć zdjęcia na komputerze." },
    },
  ],
};
