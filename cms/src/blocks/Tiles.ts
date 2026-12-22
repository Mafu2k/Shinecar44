import type { Block, Condition } from "payload";
import { blockAdmin, blockBaseFields, blockLinkField } from "./shared";
import { arrayLabels } from "../fields/admin-labels";

const tileRows = arrayLabels("Kafelek", "kafelek", "Kafelki");

export const TILES_BLOCK_SLUG = "kafelki";

const onlyInMosaic: Condition = (_data, _sibling, { blockData }) =>
  (blockData as { uklad?: string } | undefined)?.uklad === "mozaika";

export const TilesBlock: Block = {
  slug: TILES_BLOCK_SLUG,
  labels: { singular: "Kafelki", plural: "Kafelki" },
  admin: blockAdmin(),
  fields: [
    ...blockBaseFields("ciemne"),
    {
      name: "tytul",
      type: "text",
      label: "Tytuł sekcji",
      maxLength: 70,
      admin: { description: "Opcjonalnie, do 70 znaków. Puste pole: sekcja bez tytułu, same kafelki." },
    },
    {
      name: "uklad",
      type: "select",
      label: "Układ",
      required: true,
      defaultValue: "kolumny-3",
      options: [
        { label: "2 kolumny", value: "kolumny-2" },
        { label: "3 kolumny", value: "kolumny-3" },
        { label: "4 kolumny", value: "kolumny-4" },
        { label: "Mozaika (kafelki zwykłe, szerokie i wysokie)", value: "mozaika" },
      ],
      admin: {
        description:
          "Liczba kolumn na komputerze. Na telefonie kafelki są jeden pod drugim. W mozaice każdy kafelek może być szeroki albo wysoki, a strona powiększy niektóre kafelki, żeby w siatce nie było pustych miejsc.",
      },
    },
    {
      name: "kafelki",
      type: "array",
      label: "Kafelki",
      labels: tileRows.labels,
      required: true,
      minRows: 2,
      maxRows: 12,
      admin: { components: { RowLabel: tileRows.rowLabel }, description: "Od 2 do 12 kafelków. Kafelek ze zdjęciem w koszu nie pokaże się na stronie." },
      fields: [
        {
          name: "zdjecie",
          type: "upload",
          relationTo: "media",
          label: "Zdjęcie",
          required: true,
          admin: { description: "Najlepiej pionowe. Strona przytnie je wokół punktu ostrości." },
        },
        {
          name: "tytul",
          type: "text",
          label: "Tytuł",
          required: true,
          maxLength: 50,
          admin: { description: "Do 50 znaków, np. „Powłoki ceramiczne”." },
        },
        {
          name: "tekst",
          type: "textarea",
          label: "Tekst",
          maxLength: 140,
          admin: { description: "Opcjonalnie, jedno zdanie pod tytułem. Do 140 znaków." },
        },
        blockLinkField({ name: "link", label: "Link kafelka" }),
        {
          name: "rozmiar",
          type: "select",
          label: "Rozmiar w mozaice",
          required: true,
          defaultValue: "zwykly",
          options: [
            { label: "Zwykły", value: "zwykly" },
            { label: "Szeroki (dwie kolumny)", value: "szeroki" },
            { label: "Wysoki (dwa rzędy)", value: "wysoki" },
          ],
          admin: {
            condition: onlyInMosaic,
            description:
              "Działa na komputerze i tablecie. Na telefonie każdy kafelek ma tę samą wielkość. Gdy kafelki nie wypełniają równo rzędów, strona powiększy któryś z nich, żeby w siatce nie było pustych miejsc. Żaden kafelek nie zrobi się mniejszy.",
          },
        },
      ],
    },
  ],
};
