import { ABOUT } from "./about";

export const HOME = {
  hero: {
    image: {
      src: "/zdjecia/polerki-hero.webp",
      width: 2400,
      height: 1309,
      alt: "Dwie polerki rotacyjne w czerwonym świetle studia SHINE CAR 44",
    },
    title: "Każde auto\njak własne.",
    subtitle: "Auto detailing w Knurowie",
    description:
      "Korekta lakieru, powłoki ceramiczne, pranie tapicerki i folie PPF. Robimy to z pasji, która zaczęła się od własnych aut.",
    buttons: [
      { kind: "telefon", label: "Zadzwoń" },
      { kind: "podstrona", path: "/kalkulator", label: "Sprawdź cenę" },
    ],
  },
  services: { title: "Od prania foteli po folię na lakier" },
  offers: { title: "Oferty specjalne", count: 3 },
  about: {
    image: {
      src: "/zdjecia/studio.webp",
      width: 1672,
      height: 941,
      alt: "Studio SHINE CAR 44 z czerwonym neonem i autem przygotowanym do detailingu",
    },
    title: ABOUT.heading,
    paragraphs: ABOUT.paragraphs,
    pillars: ABOUT.pillars,
    path: "/o-nas",
  },
  projects: { title: "Ostatnio w studiu", count: 4 },
  cta: {
    title: "Policz orientacyjną cenę dla swojego auta",
    text: "Zaznacz usługi, wybierz rozmiar auta i wyślij nam wycenę jednym kliknięciem. Oddzwonimy i potwierdzimy termin.",
  },
} as const;
