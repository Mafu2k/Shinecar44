import { ValidationError, type CollectionBeforeValidateHook, type GroupField } from "payload";
import { select, type SelectFieldValidation } from "payload/shared";
import { OFFERS_SLUG } from "../collections/Offers";
import { isSafeUrl } from "./cta";
import { STATIC_ROUTES } from "../../../src/data/site";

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

export type LinkKind = "brak" | "podstrona" | "oferta" | "telefon" | "adres";
type Link = {
  rodzaj?: LinkKind | null;
  sciezka?: string | null;
  oferta?: unknown;
  url?: string | null;
  etykieta?: string | null;
};

export function isSafeBarAddress(value: string): boolean {
  return isSafeUrl(value) && (value.startsWith("/") || /^https:\/\//i.test(value));
}

const LINK_FIELD: Record<LinkKind, keyof Link | null> = {
  brak: null,
  podstrona: "sciezka",
  oferta: "oferta",
  telefon: null,
  adres: "url",
};

export function sanitizeLinkValue(
  incoming: Link | null | undefined,
  original?: Link | null,
  path = "link.url",
): Link {
  const link: Link = incoming === null ? {} : { ...(original ?? {}), ...(incoming ?? {}) };
  const kind: LinkKind = link.rodzaj && link.rodzaj in LINK_FIELD ? link.rodzaj : "brak";
  const keep = LINK_FIELD[kind];
  const clean: Link = { rodzaj: kind, sciezka: null, oferta: null, url: null };
  if (keep) clean[keep] = link[keep] as never;
  if (typeof link.etykieta === "string") clean.etykieta = link.etykieta;

  const url = typeof clean.url === "string" ? clean.url : "";
  if (url) {
    if (!isSafeBarAddress(url)) throw new ValidationError({ errors: [{ path, message: ADDRESS_ERROR }] });
  }
  return clean;
}

export const sanitizeLinkHook =
  (name = "link"): CollectionBeforeValidateHook =>
  ({ data, originalDoc }) => {
    if (!data || !(name in data)) return data;
    const original = (originalDoc as Record<string, unknown> | undefined)?.[name] as Link | undefined;
    return { ...data, [name]: sanitizeLinkValue(data[name] as Link | null | undefined, original, `${name}.url`) };
  };

type LinkSibling = { rodzaj?: LinkKind | null } | undefined;

const requiredForKind =
  (kind: LinkKind, message: string) =>
  (value: unknown, { siblingData }: { siblingData: LinkSibling }) => {
    if (siblingData?.rodzaj !== kind) return true;
    const empty = value == null || value === "" || (Array.isArray(value) && value.length === 0);
    return empty ? message : true;
  };

const validatePath: SelectFieldValidation = (value, args) => {
  const required = requiredForKind("podstrona", "Wybierz podstronę, na którą ma prowadzić link.")(value, {
    siblingData: args.siblingData as LinkSibling,
  });
  return required === true ? select(value, args) : required;
};

export type LinkFieldOptions = {
  name?: string;
  label: string;
  required?: boolean;
  withLabel?: boolean;
};

export function linkField({ name = "link", label, required = false, withLabel = false }: LinkFieldOptions): GroupField {
  const kinds: { label: string; value: LinkKind }[] = [
    ...(required ? [] : [{ label: "Nigdzie", value: "brak" as const }]),
    { label: "Podstrona", value: "podstrona" },
    { label: "Oferta specjalna", value: "oferta" },
    { label: "Telefon do studia", value: "telefon" },
    { label: "Inny adres", value: "adres" },
  ];
  return {
    name,
    type: "group",
    label,
    admin: required
      ? { description: "Po kliknięciu klient przejdzie we wskazane miejsce." }
      : { description: "Opcjonalnie. Po kliknięciu klient przejdzie we wskazane miejsce." },
    fields: [
      {
        name: "rodzaj",
        type: "radio",
        label: "Dokąd prowadzi",
        defaultValue: required ? "podstrona" : "brak",
        required: true,
        options: kinds,
        admin: {
          layout: "horizontal",
          description: "„Telefon do studia”: Numer weźmiemy z Danych firmy, nie trzeba go wpisywać.",
        },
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
        validate: requiredForKind("oferta", "Wybierz ofertę, na którą ma prowadzić link."),
        admin: {
          description: "Link zniknie ze strony razem z ofertą, gdy ta się skończy.",
          condition: (_, sibling) => sibling?.rodzaj === "oferta",
        },
      },
      {
        name: "url",
        type: "text",
        label: "Adres",
        maxLength: 300,
        validate: requiredForKind("adres", "Wpisz adres."),
        admin: {
          description: "Do 300 znaków. Pełny, zaczynający się od https://, albo ścieżka na stronie, np. /voucher.",
          condition: (_, sibling) => sibling?.rodzaj === "adres",
        },
      },
      ...(withLabel
        ? [
            {
              name: "etykieta",
              type: "text" as const,
              label: "Napis na przycisku",
              maxLength: 30,
              admin: {
                description: "Opcjonalnie, do 30 znaków. Puste = strona użyje domyślnego napisu.",
                condition: (_: unknown, sibling: { rodzaj?: string } | undefined) =>
                  !!sibling?.rodzaj && sibling.rodzaj !== "brak",
              },
            },
          ]
        : []),
    ],
  };
}
