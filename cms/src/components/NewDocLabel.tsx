"use client";

import { useDocumentInfo, useFormFields } from "@payloadcms/ui";

export function NewDocLabel({ text, titleField }: { text: string; titleField?: string }) {
  const { id } = useDocumentInfo();
  const title = useFormFields(([fields]) => (titleField ? fields[titleField]?.value : undefined));
  if (id && (!titleField || title)) return null;
  return <p className="sc-new-doc">{text}</p>;
}
