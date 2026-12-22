import type { Field } from "payload";
import type { DocumentPath } from "../lib/preview";

export function seoField({ path }: { path: DocumentPath }): Field {
  const pagePath = typeof path === "string" ? path : path({ adres: "{adres}" });
  return {
    type: "collapsible",
    label: "Wygląd w Google",
    admin: {
      initCollapsed: true,
      description: "Nie musisz tego wypełniać.",
    },
    fields: [
      {
        name: "seo",
        type: "group",
        label: false,
        admin: { hideGutter: true },
        fields: [
          {
            name: "tytul",
            type: "text",
            label: "Tytuł w wyszukiwarce",
            maxLength: 65,
            admin: { description: "Do 65 znaków. Pokazuje się jako niebieski nagłówek w wynikach Google." },
          },
          {
            name: "opis",
            type: "textarea",
            label: "Opis w wyszukiwarce",
            maxLength: 160,
            admin: { description: "Do 160 znaków. Krótko: co klient znajdzie na tej stronie." },
          },
          {
            name: "obrazek",
            type: "upload",
            relationTo: "media",
            label: "Obrazek przy udostępnianiu",
            admin: { description: "Zdjęcie widoczne, gdy ktoś wyśle link w wiadomości lub na Facebooku." },
          },
        ],
      },
      {
        name: "podgladGoogle",
        type: "ui",
        admin: { components: { Field: { path: "/components/SeoPreview#SeoPreview", clientProps: { pagePath } } } },
      },
    ],
  };
}
