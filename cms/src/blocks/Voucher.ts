import type { Block } from "payload";
import { blockAdmin, blockBaseFields } from "./shared";

export const VoucherBlock: Block = {
  slug: "voucher",
  labels: { singular: "Voucher", plural: "Vouchery" },
  admin: blockAdmin(),
  fields: [...blockBaseFields("ciemne")],
};
