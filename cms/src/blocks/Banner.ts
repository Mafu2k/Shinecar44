import type { Block } from "payload";
import { blockAdmin, blockBaseFields, blockLinkField } from "./shared";

export const BannerBlock: Block = {
  slug: "baner",
  labels: { singular: "Baner", plural: "Banery" },
  admin: blockAdmin(),
  fields: [
    ...blockBaseFields("czarne"),
    {
      name: "zdjecie",
      type: "upload",
      relationTo: "media",
      label: "Zdjęcie",
      required: true,
      admin: {
        description:
          "Szerokie zdjęcie. Na komputerze baner jest panoramiczny, na telefonie pionowy, więc ustaw punkt ostrości na najważniejszym miejscu.",
      },
    },
    {
      name: "haslo",
      type: "text",
      label: "Hasło",
      required: true,
      maxLength: 60,
      admin: { description: "Duży napis na zdjęciu. Do 60 znaków." },
    },
    {
      name: "opis",
      type: "textarea",
      label: "Opis",
      maxLength: 160,
      admin: { description: "Opcjonalnie, jedno lub dwa zdania pod hasłem. Do 160 znaków." },
    },
    blockLinkField({ name: "przycisk", label: "Przycisk", withLabel: true }),
  ],
};
