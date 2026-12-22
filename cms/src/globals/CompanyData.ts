import type { EmailFieldValidation, Field, TextFieldSingleValidation } from "payload";
import { email, text } from "payload/shared";
import { pageGlobal } from "./page-global";
import { arrayLabels } from "../fields/admin-labels";

const hourRows = arrayLabels("Przedział", "przedział", "przedziały");

export const COMPANY_SLUG = "dane-firmy";
export const COMPANY_PHONE_MESSAGE = "Wpisz numer w formacie +48 537 897 951.";
export const COMPANY_EMAIL_MESSAGE = "Adres e-mail może mieć najwyżej 100 znaków.";
export const COMPANY_POSTAL_MESSAGE = "Kod pocztowy w formacie 44-190.";
export const COMPANY_HOUR_MESSAGE = "Godzina w formacie 08:00.";
export const COMPANY_HOURS_ORDER_MESSAGE = "Godzina otwarcia musi być wcześniejsza niż zamknięcia.";
export const COMPANY_DAYS_ORDER_MESSAGE = "Dzień końcowy nie może być wcześniejszy niż początkowy.";
export const SOCIAL_MESSAGES = {
  facebook: "Wklej pełny adres profilu z facebook.com, zaczynający się od https://.",
  instagram: "Wklej pełny adres profilu z instagram.com, zaczynający się od https://.",
  tiktok: "Wklej pełny adres profilu z tiktok.com, zaczynający się od https://.",
} as const;

const DAY_OPTIONS = [
  { label: "poniedziałek", value: "pn" },
  { label: "wtorek", value: "wt" },
  { label: "środa", value: "sr" },
  { label: "czwartek", value: "cz" },
  { label: "piątek", value: "pt" },
  { label: "sobota", value: "so" },
  { label: "niedziela", value: "nd" },
];

const PHONE = /^(\+48)?\d{9}$/;
const POSTAL = /^\d{2}-\d{3}$/;
const HOUR = /^([01]\d|2[0-3]):[0-5]\d$/;

const matching =
  (test: (value: string, sibling: Record<string, unknown>) => true | string): TextFieldSingleValidation =>
  (value, options) => {
    const base = text(value, options);
    if (base !== true || !value) return base;
    return test(value, (options.siblingData ?? {}) as Record<string, unknown>);
  };

const validateEmail: EmailFieldValidation = async (value, options) =>
  value && value.length > 100 ? COMPANY_EMAIL_MESSAGE : email(value, options);

const day = (name: string, label: string, description: string): Field => ({
  name,
  type: "select",
  label,
  required: true,
  options: DAY_OPTIONS,
  admin: { width: "25%", description },
});

const validateLastDay = (value: unknown, sibling: unknown) => {
  const index = (key: unknown) => DAY_OPTIONS.findIndex((option) => option.value === key);
  if (!value) return "Wybierz dzień.";
  return index(value) < index((sibling as { odDnia?: unknown } | undefined)?.odDnia) ? COMPANY_DAYS_ORDER_MESSAGE : true;
};

const hour = (name: string, label: string, description: string, validate: TextFieldSingleValidation): Field => ({
  name,
  type: "text",
  label,
  required: true,
  maxLength: 5,
  validate,
  admin: { width: "25%", description, placeholder: "08:00" },
});

const addressLine = (name: string, label: string, maxLength: number, description: string): Field => ({
  name,
  type: "text",
  label,
  required: true,
  maxLength,
  admin: { description },
});

const social = (name: keyof typeof SOCIAL_MESSAGES, label: string): Field => ({
  name,
  type: "text",
  label,
  maxLength: 200,
  validate: matching((value) => {
    const domain = `${name}.com`;
    try {
      const url = new URL(value);
      const host = url.hostname === domain || url.hostname.endsWith(`.${domain}`);
      return url.protocol === "https:" && host && !url.username && !url.password ? true : SOCIAL_MESSAGES[name];
    } catch {
      return SOCIAL_MESSAGES[name];
    }
  }),
  admin: { description: `Opcjonalnie, do 200 znaków. Puste pole ukrywa ikonę ${label} na stronie.` },
});

export const CompanyData = pageGlobal({
  slug: COMPANY_SLUG,
  label: "Dane firmy",
  tag: COMPANY_SLUG,
  ownerOnly: true,
  drafts: false,
  fields: [
    {
      name: "telefon",
      type: "text",
      label: "Telefon",
      required: true,
      maxLength: 20,
      validate: matching((value) => (PHONE.test(value.replace(/[\s()-]/g, "")) ? true : COMPANY_PHONE_MESSAGE)),
      admin: {
        description:
          "Do 20 znaków, np. +48 537 897 951. Ten numer widać w nagłówku, stopce, na stronie Kontakt i pod przyciskami „Zadzwoń”.",
      },
    },
    {
      name: "email",
      type: "email",
      label: "E-mail",
      required: true,
      validate: validateEmail,
      admin: { description: "Adres, na który piszą klienci. Do 100 znaków." },
    },
    {
      name: "adres",
      type: "group",
      label: "Adres studia",
      admin: { description: "Widoczny na stronie i w Google. Z niego powstaje też mapa na stronie Kontakt." },
      fields: [
        addressLine("ulica", "Ulica i numer", 80, "Pełna nazwa, do 80 znaków."),
        addressLine("ulicaKrotko", "Ulica skrótowo", 40, "Do 40 znaków. Pokazuje się pod nagłówkiem strony głównej."),
        {
          name: "kodPocztowy",
          type: "text",
          label: "Kod pocztowy",
          required: true,
          maxLength: 6,
          validate: matching((value) => (POSTAL.test(value) ? true : COMPANY_POSTAL_MESSAGE)),
          admin: { description: "6 znaków, np. 44-190." },
        },
        addressLine("miasto", "Miasto", 40, "Do 40 znaków."),
      ],
    },
    {
      name: "godziny",
      type: "array",
      label: "Godziny otwarcia",
      labels: hourRows.labels,
      maxRows: 7,
      admin: { components: { RowLabel: hourRows.rowLabel },
        description: "Do 7 wierszy, np. od poniedziałku do piątku 08:00–18:00. Bez wierszy strona nie pokazuje godzin.",
      },
      fields: [
        {
          type: "row",
          fields: [
            day("odDnia", "Od dnia", "Pierwszy dzień."),
            {
              ...day("doDnia", "Do dnia", "Ten sam, jeśli to jeden dzień."),
              validate: (value: unknown, { siblingData }: { siblingData: unknown }) => validateLastDay(value, siblingData),
            } as Field,
            hour(
              "otwarcie",
              "Otwarcie",
              "5 znaków, np. 08:00.",
              matching((value) => (HOUR.test(value) ? true : COMPANY_HOUR_MESSAGE)),
            ),
            hour(
              "zamkniecie",
              "Zamknięcie",
              "5 znaków, np. 18:00.",
              matching((value, sibling) => {
                if (!HOUR.test(value)) return COMPANY_HOUR_MESSAGE;
                const opens = sibling.otwarcie;
                return typeof opens === "string" && HOUR.test(opens) && opens >= value ? COMPANY_HOURS_ORDER_MESSAGE : true;
              }),
            ),
          ],
        },
      ],
    },
    {
      name: "social",
      type: "group",
      label: "Media społecznościowe",
      admin: { description: "Adresy profili studia. Ikony pokazują się w stopce i na stronie Kontakt." },
      fields: [social("facebook", "Facebook"), social("instagram", "Instagram"), social("tiktok", "TikTok")],
    },
  ],
});
