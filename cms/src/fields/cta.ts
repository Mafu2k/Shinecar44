import { ValidationError, type Field, type FieldHook, type TextFieldSingleValidation } from "payload";

export const LINK_ERROR =
  "Adres musi zaczynać się od https:// albo tel:, albo być ścieżką na tej stronie (zaczynać się od /).";

export function isSafeUrl(value: string): boolean {
  const url = value.trim();
  if (url !== value || /[\s\u0000-\u001f]/.test(url)) return false;
  if (url.startsWith("/")) return !url.startsWith("//") && !url.startsWith("/\\");
  if (/^tel:\+?[0-9 ()-]{3,30}$/i.test(url)) return true;
  if (!/^https:\/\//i.test(url)) return false;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

const validateUrl: TextFieldSingleValidation = (value, { siblingData }) => {
  const kind = (siblingData as { rodzaj?: string } | undefined)?.rodzaj;
  if (kind !== "link") return true;
  if (!value) return "Wpisz adres, do którego ma prowadzić przycisk.";
  return isSafeUrl(value) || LINK_ERROR;
};

const rejectUnsafeUrlInDrafts: FieldHook = ({ value, siblingData, path }) => {
  const kind = (siblingData as { rodzaj?: string } | undefined)?.rodzaj;
  if (kind === "link" && typeof value === "string" && value !== "" && !isSafeUrl(value)) {
    throw new ValidationError({ errors: [{ path: path.join("."), message: LINK_ERROR }] });
  }
  return value;
};

export function ctaField(name: string, label: string): Field {
  return {
    name,
    type: "group",
    label,
    admin: { description: "Przycisk pod opisem. Zostaw „Bez przycisku”, jeśli nie jest potrzebny." },
    fields: [
      {
        name: "rodzaj",
        type: "select",
        label: "Co ma robić przycisk",
        options: [
          { label: "Zadzwonić do studia", value: "telefon" },
          { label: "Otworzyć formularz kontaktowy", value: "formularz" },
          { label: "Przenieść do sklepu", value: "sklep" },
          { label: "Przenieść pod wskazany adres", value: "link" },
        ],
        admin: { description: "Wybierz, co się stanie po kliknięciu." },
      },
      {
        name: "wiadomosc",
        type: "textarea",
        label: "Wstępna wiadomość w formularzu",
        maxLength: 300,
        admin: {
          description: "Ten tekst pojawi się w formularzu, np. „Chcę skorzystać z oferty”.",
          condition: (_, sibling) => sibling?.rodzaj === "formularz",
        },
      },
      {
        name: "url",
        type: "text",
        label: "Adres przycisku",
        validate: validateUrl,
        hooks: { beforeValidate: [rejectUnsafeUrlInDrafts] },
        admin: {
          description: "Pełny adres zaczynający się od https:// albo ścieżka na stronie, np. /uslugi.",
          condition: (_, sibling) => sibling?.rodzaj === "link",
        },
      },
      {
        name: "etykieta",
        type: "text",
        label: "Napis na przycisku",
        maxLength: 30,
        admin: { description: "Do 30 znaków. Puste = napis domyślny dla wybranego rodzaju." },
      },
    ],
  };
}
