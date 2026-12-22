import type { Block, CheckboxField, Field, FieldHook, GroupField, TextField } from "payload";
import { BLOCK_ROW_LABEL_COMPONENT } from "../components/block-row-label";
import { backgroundField, type Background } from "../fields/background";
import { linkField, sanitizeLinkValue, type LinkFieldOptions } from "../fields/link";

export function blockAdmin(): NonNullable<Block["admin"]> {
  return { disableBlockName: true, components: { Label: BLOCK_ROW_LABEL_COMPONENT } };
}

export function blockBaseFields(defaultBackground: Background, allowed?: Background[]): Field[] {
  const hidden: CheckboxField = {
    name: "ukryty",
    type: "checkbox",
    label: "Ukryj na stronie",
    defaultValue: false,
    admin: { description: "Zaznacz, aby schować sekcję bez usuwania jej z układu." },
  };
  return [hidden, backgroundField(defaultBackground, allowed)];
}

export function sectionTitleField(defaultValue: string, maxLength = 70): TextField {
  return {
    name: "tytul",
    type: "text",
    label: "Tytuł sekcji",
    maxLength,
    defaultValue,
    admin: { description: `Do ${maxLength} znaków. Puste pole: strona pokaże tytuł „${defaultValue}”.` },
  };
}

type LinkValue = Parameters<typeof sanitizeLinkValue>[0];

const sanitizeBlockLink: FieldHook = ({ value, previousValue, path }) => {
  if (value === undefined) return value;
  return sanitizeLinkValue(value as LinkValue, previousValue as LinkValue, [...path, "url"].join("."));
};

export function blockLinkField(options: LinkFieldOptions): GroupField {
  return { ...linkField(options), hooks: { beforeValidate: [sanitizeBlockLink] } } as GroupField;
}
