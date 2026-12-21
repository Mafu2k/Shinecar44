import { ValidationError, type CollectionBeforeValidateHook, type CollectionConfig } from "payload";
import { select, type SelectFieldValidation } from "payload/shared";
import { canReadPublishedForSite, canReadVersions, canTrashOrOwnerDelete, isEditor } from "../access";
import { isSafeUrl } from "../fields/cta";
import { notifyHooks } from "../hooks/notify-site";
import { forcePublishedForSite } from "../hooks/site-published-only";
import { END_BEFORE_START_MESSAGE, OFFERS_SLUG } from "./Offers";
import { STATIC_ROUTES } from "../../../src/data/site";

export const BARS_SLUG = "paski";

const notify = notifyHooks(["paski"]);

export const COUNTDOWN_NEEDS_END_MESSAGE = "Odliczanie wymaga daty końca.";
export const PAGES_REQUIRED_MESSAGE = "Wybierz co najmniej jedną stronę albo zaznacz „Na całej stronie”.";
export const PHONE_ERROR = "Numer telefonu może zawierać tylko cyfry, spacje i znak + na początku, np. +48 537 897 951.";
export const ADDRESS_ERROR =
  "Adres musi zaczynać się od https:// albo być ścieżką na tej stronie (zaczynać się od /).";

type Route = (typeof STATIC_ROUTES)[number] | "/oferty";

const ROUTE_LABELS = {
  "/": "Strona główna",
  "/uslugi": "Usługi",
  "/kalkulator": "Cennik (kalkulator)",
  "/realizacje": "Realizacje",
  "/voucher": "Voucher",
  "/sklep": "Sklep",
  "/kontakt": "Kontakt",
  "/o-nas": "O nas",
  "/polityka-prywatnosci": "Polityka prywatności",
  "/oferty": "Oferty specjalne",
} satisfies Record<Route, string>;

const ROUTES: Route[] = [...new Set<Route>([...STATIC_ROUTES, "/oferty"])];
export const ROUTE_OPTIONS = ROUTES.map((value) => ({ label: `${ROUTE_LABELS[value]} (${value})`, value }));

type LinkKind = "brak" | "podstrona" | "oferta" | "telefon" | "adres";
type Link = { rodzaj?: LinkKind | null; sciezka?: string | null; oferta?: unknown; url?: string | null };

export function isSafePhone(value: string): boolean {
  if (!/^\+?[0-9 ]+$/.test(value)) return false;
  const digits = value.replace(/\D/g, "").length;
  return digits >= 6 && digits <= 15;
}

export function isSafeBarAddress(value: string): boolean {
  return isSafeUrl(value) && (value.startsWith("/") || /^https:\/\//i.test(value));
}

const LINK_FIELD: Record<LinkKind, keyof Link | null> = {
  brak: null,
  podstrona: "sciezka",
  oferta: "oferta",
  telefon: "url",
  adres: "url",
};

const sanitizeLink: CollectionBeforeValidateHook = ({ data, originalDoc }) => {
  if (!data || !("link" in data)) return data;
  const incoming = data.link as Link | null | undefined;
  const link: Link = incoming === null ? {} : { ...((originalDoc?.link as Link | undefined) ?? {}), ...(incoming ?? {}) };
  const kind: LinkKind = link.rodzaj && link.rodzaj in LINK_FIELD ? link.rodzaj : "brak";
  const keep = LINK_FIELD[kind];
  const clean: Link = { rodzaj: kind, sciezka: null, oferta: null, url: null };
  if (keep) clean[keep] = link[keep] as never;

  const url = typeof clean.url === "string" ? clean.url : "";
  if (url) {
    const error =
      kind === "telefon" ? (isSafePhone(url) ? null : PHONE_ERROR) : isSafeBarAddress(url) ? null : ADDRESS_ERROR;
    if (error) throw new ValidationError({ errors: [{ path: "link.url", message: error }] });
  }
  return { ...data, link: clean };
};

type LinkSibling = { rodzaj?: LinkKind | null } | undefined;

const requiredForKind =
  (kind: LinkKind | LinkKind[], message: string) =>
  (value: unknown, { siblingData }: { siblingData: LinkSibling }) => {
    const kinds = Array.isArray(kind) ? kind : [kind];
    if (!siblingData?.rodzaj || !kinds.includes(siblingData.rodzaj)) return true;
    const empty = value == null || value === "" || (Array.isArray(value) && value.length === 0);
    return empty ? message : true;
  };

const validatePath: SelectFieldValidation = (value, args) => {
  const required = requiredForKind("podstrona", "Wybierz podstronę, na którą ma prowadzić pasek.")(value, {
    siblingData: args.siblingData as LinkSibling,
  });
  return required === true ? select(value, args) : required;
};

const validatePages: SelectFieldValidation = (value, args) => {
  const where = (args.siblingData as { gdzie?: string } | undefined)?.gdzie;
  if (where === "wybrane" && (!Array.isArray(value) || value.length === 0)) return PAGES_REQUIRED_MESSAGE;
  return select(value, args);
};

export const Bars: CollectionConfig = {
  slug: BARS_SLUG,
  labels: { singular: "Pasek ogłoszeń", plural: "Paski ogłoszeń" },
  orderable: true,
  trash: true,
  versions: { drafts: true, maxPerDoc: 25 },
  admin: {
    useAsTitle: "tekst",
    defaultColumns: ["tekst", "kolor", "animacja", "od", "do", "_status"],
    description:
      "Paski z krótkim ogłoszeniem u samej góry strony. Kilka aktywnych pasków zmienia się po kolei, w kolejności z tej listy.",
  },
  hooks: {
    beforeOperation: [forcePublishedForSite],
    beforeValidate: [sanitizeLink],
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
            {
              name: "link",
              type: "group",
              label: "Link",
              admin: { description: "Opcjonalnie. Po kliknięciu w pasek klient przejdzie we wskazane miejsce." },
              fields: [
                {
                  name: "rodzaj",
                  type: "radio",
                  label: "Dokąd prowadzi pasek",
                  defaultValue: "brak",
                  required: true,
                  options: [
                    { label: "Nigdzie", value: "brak" },
                    { label: "Podstrona", value: "podstrona" },
                    { label: "Oferta specjalna", value: "oferta" },
                    { label: "Telefon do studia", value: "telefon" },
                    { label: "Inny adres", value: "adres" },
                  ],
                  admin: { layout: "horizontal" },
                },
                {
                  name: "sciezka",
                  type: "select",
                  label: "Podstrona",
                  options: ROUTE_OPTIONS,
                  validate: validatePath,
                  admin: { condition: (_, sibling) => sibling?.rodzaj === "podstrona" },
                },
                {
                  name: "oferta",
                  type: "relationship",
                  relationTo: OFFERS_SLUG,
                  label: "Oferta",
                  validate: requiredForKind("oferta", "Wybierz ofertę, na którą ma prowadzić pasek."),
                  admin: {
                    description: "Pasek zniknie ze strony razem z ofertą, gdy ta się skończy.",
                    condition: (_, sibling) => sibling?.rodzaj === "oferta",
                  },
                },
                {
                  name: "url",
                  type: "text",
                  label: "Numer telefonu albo adres",
                  maxLength: 300,
                  validate: requiredForKind(["telefon", "adres"], "Wpisz numer telefonu albo adres."),
                  admin: {
                    description:
                      "Telefon: same cyfry, spacje i + na początku, np. +48 537 897 951. Adres: pełny, zaczynający się od https://, albo ścieżka na stronie, np. /voucher.",
                    condition: (_, sibling) => sibling?.rodzaj === "telefon" || sibling?.rodzaj === "adres",
                  },
                },
              ],
            },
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
                    date: { pickerAppearance: "dayAndTime" },
                  },
                },
                {
                  name: "do",
                  type: "date",
                  label: "Widoczny do",
                  admin: {
                    width: "50%",
                    description: "Puste = pasek stały. O tej godzinie pasek znika ze strony.",
                    date: { pickerAppearance: "dayAndTime" },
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
