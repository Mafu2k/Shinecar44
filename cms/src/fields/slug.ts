import type { CollectionSlug, Field } from "payload";
import { slugify } from "../lib/slugify";

export function slugField(collection: CollectionSlug, from: string): Field {
  return {
    name: "adres",
    type: "text",
    label: "Adres w internecie",
    unique: true,
    index: true,
    custom: { derived: true },
    admin: {
      description:
        "Końcówka adresu strony, np. „rabat-na-pranie”. Tworzy się sama z tytułu. Zmieniaj tylko, jeśli to naprawdę potrzebne: stary link przestanie działać.",
    },
    hooks: {
      beforeValidate: [
        async ({ value, siblingData, originalDoc, req }) => {
          const typed = typeof value === "string" ? slugify(value) : "";
          if (typed) return typed;
          const title = typeof siblingData?.[from] === "string" ? siblingData[from] : "";
          const base = slugify(title) || "oferta";
          const id = originalDoc?.id;
          for (let n = 1; n < 1000; n++) {
            const candidate = n === 1 ? base : `${base}-${n}`;
            const taken = await req.payload.find({
              collection,
              where: {
                and: [{ adres: { equals: candidate } }, ...(id ? [{ id: { not_equals: id } }] : [])],
              },
              limit: 1,
              depth: 0,
              pagination: false,
              trash: true,
              draft: true,
              req,
              overrideAccess: true,
            });
            if (taken.docs.length === 0) return candidate;
          }
          return base;
        },
      ],
    },
  };
}
