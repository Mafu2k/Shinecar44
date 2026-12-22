import type { Block } from "payload";
import { HOME } from "../../../src/content/home";
import { blockAdmin, blockBaseFields, sectionTitleField } from "./shared";

export const ServicesBlock: Block = {
  slug: "uslugi",
  labels: { singular: "Usługi", plural: "Usługi" },
  admin: blockAdmin(),
  fields: [...blockBaseFields("ciemne", ["ciemne", "czarne"]), sectionTitleField(HOME.services.title)],
};
