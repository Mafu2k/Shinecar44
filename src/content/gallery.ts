export interface GalleryItem {
  image: string;
  width: number;
  height: number;
  title: string;
  vehicle: string;
  services: string[];
}

export const GALLERY: readonly GalleryItem[] = [
  {
    image: "/zdjecia/lexus_strona_www_2026.jpg",
    width: 1648,
    height: 1536,
    title: "Okleina i ochrona",
    vehicle: "Lexus IS",
    services: [
      "Przygotowanie auta",
      "Wykonanie indywidualnej okleiny",
      "Zabezpieczenie auta twardym woskiem",
      "Aplikacja powłoki ceramicznej na felgi",
    ],
  },
  {
    image: "/zdjecia/mercedes_strona_www_2026.jpg",
    width: 1330,
    height: 2106,
    title: "Korekta i detailing",
    vehicle: "Mercedes C-Klasa",
    services: [
      "Pranie skórzanej tapicerki",
      "Pełna dekontaminacja lakieru",
      "Korekta one step",
      "Aplikacja twardego naturalnego wosku",
    ],
  },
  {
    image: "/zdjecia/miata_strona_www_2026.jpg",
    width: 1387,
    height: 1755,
    title: "Korekta i zabezpieczenie",
    vehicle: "Mazda MX-5 (Miata)",
    services: [
      "Korekta one step",
      "Aplikacja twardego wosku syntetycznego",
      "Zabezpieczenie lamp folią PPF (ochronną)",
      "Impregnacja dachu cabrio",
    ],
  },
  {
    image: "/zdjecia/mx5_strona_www_2026.jpg",
    width: 1182,
    height: 1086,
    title: "Mycie i ochrona",
    vehicle: "Mazda MX-5",
    services: ["Mycie detailingowe", "Aplikacja powłoki na szyby", "Aplikacja twardego wosku"],
  },
];
