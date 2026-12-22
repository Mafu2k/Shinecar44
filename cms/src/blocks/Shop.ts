import type { Block } from "payload";
import { blockAdmin, blockBaseFields } from "./shared";

export const ShopBlock: Block = {
  slug: "sklep",
  labels: { singular: "Sklep", plural: "Sklep" },
  admin: blockAdmin(),
  fields: [...blockBaseFields("ciemne")],
};
