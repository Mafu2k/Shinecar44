import type { CollectionConfig } from "payload";
import { select, type SelectFieldValidation } from "payload/shared";
import { canReadPublishedForSite, canReadVersions, canTrashOrOwnerDelete, isEditor } from "../access";
import { ROUTE_OPTIONS, linkField, sanitizeLinkHook } from "../fields/link";
import { notifyHooks } from "../hooks/notify-site";
import { forcePublishedForSite } from "../hooks/site-published-only";
import { END_BEFORE_START_MESSAGE } from "./Offers";
import { newDocLabel } from "../fields/admin-labels";
import { DATE_TIME_PICKER } from "../fields/date";
import { hideDraftShells } from "../lib/draft-shells";

export { ADDRESS_ERROR, ROUTE_OPTIONS, isSafeBarAddress } from "../fields/link";

export const BARS_SLUG = "paski";

const notify = notifyHooks(["paski"]);

const validatePages: SelectFieldValidation = (value, args) => {
  const where = (args.siblingData as { gdzie?: string } | undefined)?.gdzie;
  if (where === "wybrane" && (!Array.isArray(value) || value.length === 0)) return PAGES_REQUIRED_MESSAGE;
  return select(value, args);
};

export const COUNTDOWN_NEEDS_END_MESSAGE = "Odliczanie wymaga daty końca.";
export const PAGES_REQUIRED_MESSAGE = "Wybierz co najmniej jedną stronę albo zaznacz „Na całej stronie”.";

export const Bars: CollectionConfig = {
  slug: BARS_SLUG,
  labels: { singular: "Pasek ogłoszeń", plural: "Paski ogłoszeń" },
  orderable: true,
  trash: true,
  versions: { drafts: { autosave: { interval: 800 } }, maxPerDoc: 25 },
  admin: {
    useAsTitle: "tekst",
    baseFilter: hideDraftShells("paski"),
    components: { edit: { beforeDocumentControls: newDocLabel("Nowy pasek ogłoszeń", "tekst") } },
    defaultColumns: ["tekst", "kolor", "animacja", "od", "do", "_status"],
    description:
      "Paski z krótkim ogłoszeniem u samej góry strony. Kilka aktywnych pasków zmienia się po kolei, w kolejności z tej listy.",
  },
  hooks: {
    beforeOperation: [forcePublishedForSite],
    beforeValidate: [sanitizeLinkHook("link")],
    beforeChange: [notify.beforeChange],
    afterChange: [notify.afterChange],
    afterDelete: [notify.afterDelete],
  },
  access: {
    read: canReadPublishedForSite,
    readVersions: canReadVersions,
    create: isEditor,
    update: isEditor,
    delete: canTrashOrOwnerDelete,
  },
  fields: [
    {
      name: "podglad",
      type: "ui",
      label: "Podgląd paska",
      admin: {
        components: { Field: "/components/BarPreview#BarPreview" },
        disableListColumn: true,
      },
    },
    {
      type: "tabs",
      tabs: [
        {
          label: "Treść",
          fields: [
            {
              name: "tekst",
              type: "text",
              label: "Tekst ogłoszenia",
              required: true,
              maxLength: 90,
              admin: {
                description: "Krótko i konkretnie, np. „Rabat 10% na pranie tapicerki do niedzieli”. Do 90 znaków.",
              },
            },
            linkField({ label: "Link" }),
            {
              name: "ikona",
              type: "radio",
              label: "Ikona przed tekstem",
              defaultValue: "brak",
              required: true,
              options: [
                { label: "Bez ikony", value: "brak" },
                { label: "Procent", value: "procent" },
                { label: "Prezent", value: "prezent" },
                { label: "Zegar", value: "zegar" },
                { label: "Telefon", value: "telefon" },
              ],
              admin: { layout: "horizontal" },
            },
          ],
        },
        {
          label: "Wygląd i ruch",
          fields: [
            {
              name: "kolor",
              type: "radio",
              label: "Kolor paska",
              defaultValue: "czerwony",
              required: true,
              options: [
                { label: "Czerwony", value: "czerwony" },
                { label: "Czarny", value: "czarny" },
                { label: "Biały", value: "bialy" },
                { label: "Grafitowy", value: "grafit" },
              ],
              admin: { layout: "horizontal", description: "Czerwony najmocniej przyciąga uwagę. Biały ma ciemny tekst." },
            },
            {
              name: "animacja",
              type: "radio",
              label: "Animacja",
              defaultValue: "przewijanie",
              required: true,
              options: [
                { label: "Przewijanie (tekst jedzie w poziomie)", value: "przewijanie" },
                { label: "Przenikanie (łagodne pojawienie się)", value: "przenikanie" },
                { label: "Wjazd z boku", value: "wjazd" },
                { label: "Pulsowanie tła", value: "pulsowanie" },
                { label: "Bez animacji", value: "brak" },
              ],
              admin: {
                description:
                  "Zobacz efekt w podglądzie powyżej. Osoby, które wyłączyły animacje w telefonie, zobaczą pasek bez ruchu.",
              },
            },
            {
              name: "tempo",
              type: "radio",
              label: "Tempo przewijania",
              defaultValue: "normalne",
              required: true,
              options: [
                { label: "Wolne", value: "wolne" },
                { label: "Normalne", value: "normalne" },
                { label: "Szybkie", value: "szybkie" },
              ],
              admin: {
                layout: "horizontal",
                condition: (data) => data?.animacja === "przewijanie",
              },
            },
            {
              name: "zamykany",
              type: "checkbox",
              label: "Klient może zamknąć pasek (przycisk ×)",
              defaultValue: true,
              admin: {
                description: "Zamknięty pasek nie wraca, dopóki nie zmienisz jego treści.",
              },
            },
          ],
        },
        {
          label: "Kiedy i gdzie",
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "od",
                  type: "date",
                  label: "Widoczny od",
                  admin: {
                    width: "50%",
                    description: "Puste = od razu po opublikowaniu.",
                    date: { ...DATE_TIME_PICKER },
                  },
                },
                {
                  name: "do",
                  type: "date",
                  label: "Widoczny do",
                  admin: {
                    width: "50%",
                    description: "Puste = pasek stały. O tej godzinie pasek znika ze strony.",
                    date: { ...DATE_TIME_PICKER },
                  },
                  validate: (
                    value: string | Date | null | undefined,
                    { siblingData }: { siblingData: { od?: string | Date | null } },
                  ) => {
                    if (!value) return true;
                    const end = new Date(value).getTime();
                    if (Number.isNaN(end)) return "Wybierz poprawną datę i godzinę.";
                    if (siblingData?.od) {
                      const start = new Date(siblingData.od).getTime();
                      if (!Number.isNaN(start) && end <= start) return END_BEFORE_START_MESSAGE;
                    }
                    return true;
                  },
                },
              ],
            },
            {
              name: "odliczanie",
              type: "checkbox",
              label: "Pokaż odliczanie do końca",
              defaultValue: false,
              admin: { description: "Na pasku pojawi się np. „Do końca: 2 dni 4 h”. Wymaga daty „Widoczny do”." },
              validate: (value: boolean | null | undefined, { siblingData }: { siblingData: { do?: unknown } }) =>
                value && !siblingData?.do ? COUNTDOWN_NEEDS_END_MESSAGE : true,
            },
            {
              name: "gdzie",
              type: "radio",
              label: "Gdzie pokazać pasek",
              defaultValue: "wszedzie",
              required: true,
              options: [
                { label: "Na całej stronie", value: "wszedzie" },
                { label: "Tylko na wybranych stronach", value: "wybrane" },
              ],
              admin: { layout: "horizontal" },
            },
            {
              name: "strony",
              type: "select",
              hasMany: true,
              label: "Wybrane strony",
              options: ROUTE_OPTIONS,
              validate: validatePages,
              admin: {
                description: "„Oferty specjalne” obejmuje też strony pojedynczych ofert.",
                condition: (data) => data?.gdzie === "wybrane",
              },
            },
          ],
        },
      ],
    },
  ],
};
