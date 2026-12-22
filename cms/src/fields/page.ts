import type { Field } from "payload";
import { arrayLabels } from "./admin-labels";

type TextOptions = { name: string; label: string; max: number; hint: string; multiline?: boolean; required?: boolean };

export function pageText({ name, label, max, hint, multiline = false, required = true }: TextOptions): Field {
  const field = { name, label, required, maxLength: max, admin: { description: `${hint} Do ${max} znaków.` } };
  return multiline ? { ...field, type: "textarea" } : { ...field, type: "text" };
}

export function pagePhoto(name: string, label: string, hint: string): Field {
  return {
    name,
    type: "upload",
    relationTo: "media",
    label,
    admin: { description: `${hint} Puste pole zostawia obecne zdjęcie. Kadr ustawisz punktem ostrości w bibliotece zdjęć.` },
  };
}

type ListOptions = {
  name: string;
  label: string;
  singular: string;
  accusative?: string;
  plural: string;
  min?: number;
  max: number;
  hint: string;
  fields: Field[];
};

export function pageList({ name, label, singular, accusative, plural, min = 0, max, hint, fields }: ListOptions): Field {
  const rows = arrayLabels(singular, accusative ?? singular.toLowerCase(), plural);
  return {
    name,
    type: "array",
    label,
    labels: rows.labels,
    required: min > 0,
    minRows: min || undefined,
    maxRows: max,
    admin: { description: hint, components: { RowLabel: rows.rowLabel } },
    fields,
  };
}
