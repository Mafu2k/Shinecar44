import { lexicalHTMLField } from "@payloadcms/richtext-lexical";
import { ValidationError, type CollectionConfig, type FieldHook } from "payload";
import { canReadPublishedForSite, canReadVersions, canTrashOrOwnerDelete, isEditor } from "../access";
import { ctaField, isSafeUrl, LINK_ERROR } from "../fields/cta";
import { seoField } from "../fields/seo";
import { DOCUMENT_PATHS } from "../lib/preview";
import { notifyHooks } from "../hooks/notify-site";
import { forcePublishedForSite } from "../hooks/site-published-only";
import { slugField } from "../fields/slug";
import { CATEGORY_PAGE, type ServicePageSlug } from "../../../src/data/services";
import { newDocLabel } from "../fields/admin-labels";
import { DATE_TIME_PICKER } from "../fields/date";
import { hideDraftShells } from "../lib/draft-shells";

export const OFFERS_SLUG = "oferty";

const notify = notifyHooks(["oferty", "paski", "strona-glowna"]);

export const END_BEFORE_START_MESSAGE = "Data końca musi być późniejsza niż data początku.";

const SERVICE_LABELS = {
  "czyszczenie-wnetrza": "Wnętrze",
  "mycie-detailingowe": "Mycie",
  "korekta-lakieru": "Polerowanie",
  "powloki-ceramiczne": "Ochrona",
  "folie-ppf": "Folie",
  pakiety: "Pakiety",
} satisfies Record<ServicePageSlug, string>;

const SERVICE_OPTIONS = [...new Set(Object.values(CATEGORY_PAGE))].map((slug) => ({
  label: SERVICE_LABELS[slug],
  value: slug,
}));

type Sibling = { rodzaj?: string; bylo?: number | null } | undefined;

const num = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

const rejectUnsafeLinks: FieldHook = ({ value }) => {
  const stack: unknown[] = [value];
  while (stack.length) {
    const node = stack.pop();
    if (!node || typeof node !== "object") continue;
    const obj = node as Record<string, unknown>;
    if (obj.type === "link" || obj.type === "autolink") {
      const fields = (obj.fields ?? {}) as { url?: unknown; linkType?: unknown };
      if (fields.linkType === "internal" || typeof fields.url !== "string" || !isSafeUrl(fields.url)) {
        throw new ValidationError({
          errors: [{ path: "opis", message: LINK_ERROR }],
        });
      }
    }
    for (const child of Object.values(obj)) {
      if (child && typeof child === "object") stack.push(child);
    }
  }
  return value;
};

export const Offers: CollectionConfig = {
  slug: OFFERS_SLUG,
  labels: { singular: "Oferta specjalna", plural: "Oferty specjalne" },
  orderable: true,
  trash: true,
  versions: { drafts: { autosave: { interval: 800 } }, maxPerDoc: 25 },
  admin: {
    useAsTitle: "tytul",
    baseFilter: hideDraftShells("oferty"),
    components: { edit: { beforeDocumentControls: newDocLabel("Nowa oferta", "tytul") } },
    defaultColumns: ["tytul", "od", "do", "naGlownej", "_status"],
  },
  hooks: {
    beforeOperation: [forcePublishedForSite],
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
      name: "tytul",
      type: "text",
      label: "Tytuł",
      required: true,
      maxLength: 70,
      admin: { description: "Nazwa oferty widoczna dla klientów, do 70 znaków." },
    },
    slugField(OFFERS_SLUG, "tytul"),
    {
      name: "zajawka",
      type: "textarea",
      label: "Krótki opis",
      required: true,
      maxLength: 160,
      admin: { description: "Jedno–dwa zdania na kafelku oferty, do 160 znaków." },
    },
    {
      name: "opis",
      type: "richText",
      label: "Pełny opis",
      hooks: { beforeValidate: [rejectUnsafeLinks] },
      admin: {
        description:
          "Szczegóły oferty. Linki mogą prowadzić tylko pod adres https://, numer telefonu (tel:) albo na stronę w serwisie (zaczynając od /).",
      },
    },
    lexicalHTMLField({ htmlFieldName: "opisHtml", lexicalFieldName: "opis" }),
    {
      name: "zdjecie",
      type: "upload",
      relationTo: "media",
      label: "Zdjęcie",
      required: true,
      admin: { description: "Główne zdjęcie oferty. Wybierz z biblioteki albo wgraj nowe." },
    },
    {
      name: "galeria",
      type: "upload",
      relationTo: "media",
      hasMany: true,
      label: "Dodatkowe zdjęcia",
      admin: { description: "Kolejne zdjęcia pokazywane na stronie oferty. Możesz nie dodawać żadnych." },
    },
    {
      name: "etykieta",
      type: "text",
      label: "Etykieta na zdjęciu",
      maxLength: 30,
      admin: { description: "Krótki napis na rogu kafelka, np. „Tylko w grudniu”. Do 30 znaków." },
    },
    {
      name: "cena",
      type: "group",
      label: "Cena lub rabat",
      admin: { description: "Wybierz, jak pokazać korzyść. „Bez ceny” pokazuje samą ofertę." },
      fields: [
        {
          name: "rodzaj",
          type: "select",
          label: "Sposób pokazania",
          defaultValue: "brak",
          required: true,
          options: [
            { label: "Bez ceny", value: "brak" },
            { label: "Rabat procentowy", value: "procent" },
            { label: "Rabat kwotowy", value: "kwota" },
            { label: "Była cena i nowa cena", value: "bylo-jest" },
          ],
          admin: { description: "Od tego zależy, jakie pola pokażą się niżej." },
        },
        {
          name: "procent",
          type: "number",
          label: "Rabat w procentach",
          admin: {
            description: "Liczba od 1 do 90, np. 20 oznacza „-20%”.",
            condition: (_, sibling) => sibling?.rodzaj === "procent",
          },
          validate: (value: number | null | undefined, { siblingData }: { siblingData: Sibling }) => {
            if (siblingData?.rodzaj !== "procent") return true;
            if (!num(value) || !Number.isInteger(value) || value < 1 || value > 90) {
              return "Rabat musi być liczbą całkowitą od 1 do 90.";
            }
            return true;
          },
        },
        {
          name: "kwota",
          type: "number",
          label: "Rabat w złotych",
          admin: {
            description: "Kwota rabatu w złotych, np. 100 oznacza „-100 zł”.",
            condition: (_, sibling) => sibling?.rodzaj === "kwota",
          },
          validate: (value: number | null | undefined, { siblingData }: { siblingData: Sibling }) => {
            if (siblingData?.rodzaj !== "kwota") return true;
            return (num(value) && value > 0) || "Podaj rabat większy od zera.";
          },
        },
        {
          name: "bylo",
          type: "number",
          label: "Cena przed obniżką (zł)",
          admin: {
            description: "Dawna cena, która będzie przekreślona.",
            condition: (_, sibling) => sibling?.rodzaj === "bylo-jest",
          },
          validate: (value: number | null | undefined, { siblingData }: { siblingData: Sibling }) => {
            if (siblingData?.rodzaj !== "bylo-jest") return true;
            return (num(value) && value > 0) || "Podaj dawną cenę większą od zera.";
          },
        },
        {
          name: "jest",
          type: "number",
          label: "Cena teraz (zł)",
          admin: {
            description: "Nowa, niższa cena.",
            condition: (_, sibling) => sibling?.rodzaj === "bylo-jest",
          },
          validate: (value: number | null | undefined, { siblingData }: { siblingData: Sibling }) => {
            if (siblingData?.rodzaj !== "bylo-jest") return true;
            if (!num(value) || value <= 0) return "Podaj nową cenę większą od zera.";
            if (num(siblingData.bylo) && value >= siblingData.bylo) {
              return "Nowa cena musi być niższa niż dawna.";
            }
            return true;
          },
        },
      ],
    },
    {
      name: "usluga",
      type: "select",
      label: "Powiązana usługa",
      options: SERVICE_OPTIONS,
      admin: { description: "Opcjonalnie. Oferta pojawi się też przy tej usłudze na stronie." },
    },
    {
      name: "warunki",
      type: "textarea",
      label: "Warunki oferty",
      maxLength: 300,
      admin: { description: "Drobny druk, np. „Nie łączy się z innymi promocjami.” Do 300 znaków." },
    },
    ctaField("przycisk", "Przycisk"),
    {
      name: "od",
      type: "date",
      label: "Widoczna od",
      admin: {
        description: "Od kiedy oferta ma być widoczna. Puste = od razu po opublikowaniu.",
        date: { ...DATE_TIME_PICKER },
      },
    },
    {
      name: "do",
      type: "date",
      label: "Widoczna do",
      admin: {
        description: "Do której godziny oferta ma być widoczna. Puste = oferta stała.",
        date: { ...DATE_TIME_PICKER },
      },
      validate: (value: string | Date | null | undefined, { siblingData }: { siblingData: { od?: string | Date | null } }) => {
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
    {
      name: "naGlownej",
      type: "checkbox",
      label: "Pokaż na stronie głównej",
      defaultValue: false,
      admin: { description: "Zaznacz, aby oferta była widoczna także na stronie głównej." },
    },
    seoField({ path: DOCUMENT_PATHS.oferty }),
  ],
};

