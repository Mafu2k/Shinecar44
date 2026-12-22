import type { Block } from "payload";
import { blockAdmin, blockBaseFields } from "./shared";

export const ReviewsBlock: Block = {
  slug: "opinie",
  labels: { singular: "Opinie klientów", plural: "Opinie klientów" },
  admin: blockAdmin(),
  fields: [...blockBaseFields("sciana")],
};
