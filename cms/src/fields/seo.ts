import type { Field } from "payload";

export const seoField: Field = {
  name: "seo",
  type: "group",
  label: "Wyszukiwarki i udostępnianie",
  admin: { description: "Nie musisz tego wypełniać. Bez tego strona użyje tytułu i zajawki." },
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
};
