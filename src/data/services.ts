export type SizeId = "maly" | "sredni" | "duzy";

export const SERVICE_IDS = [
  "komplet",
  "odswiezenie",
  "premium",
  "pranie-podstawowe",
  "pranie-pelne",
  "czyszczenie-skor",
  "mycie-podstawowe",
  "mycie-premium",
  "dekontaminacja",
  "felgi",
  "pol-1step",
  "pol-2step",
  "pelna-korekta",
  "wosk",
  "powloka-15",
  "powloka-3",
  "powloka-5",
  "ppf",
  "folia-winyl",
] as const;

export type ServiceId = (typeof SERVICE_IDS)[number];

export type CategoryId = "zestawy" | "wnetrze" | "zewnatrz" | "polerowanie" | "ochrona" | "folia";

export type ServicePageSlug =
  | "czyszczenie-wnetrza"
  | "mycie-detailingowe"
  | "korekta-lakieru"
  | "powloki-ceramiczne"
  | "folie-ppf"
  | "pakiety";

export interface Service {
  id: ServiceId;
  name: string;
  desc: string;
  min: number;
  max: number;
  category: CategoryId;
  page: ServicePageSlug;
  individual?: true;
  minBySize?: Record<SizeId, number>;
}

export const CATEGORY_PAGE: Record<CategoryId, ServicePageSlug> = {
  zestawy: "pakiety",
  wnetrze: "czyszczenie-wnetrza",
  zewnatrz: "mycie-detailingowe",
  polerowanie: "korekta-lakieru",
  ochrona: "powloki-ceramiczne",
  folia: "folie-ppf",
};

type ServiceInput = Omit<Service, "id" | "page">;

const INPUT: Record<ServiceId, ServiceInput> = {
  komplet: {
    name: "Komplet",
    min: 250,
    max: 350,
    category: "zestawy",
    desc: "Odświeżenie wnętrza i mycie podstawowe nadwozia w jednym pakiecie. Cena zależna od rozmiaru auta.",
  },
  odswiezenie: {
    name: "Odświeżenie",
    min: 150,
    max: 200,
    category: "wnetrze",
    desc: "Odkurzanie, przetarcie plastików, mycie szyb i kokpitu. Wnętrze schludne i świeże.",
  },
  premium: {
    name: "Premium",
    min: 250,
    max: 600,
    category: "wnetrze",
    desc: "Dogłębne czyszczenie całego wnętrza: detale, szczeliny, plastiki, podsufitka i dezynfekcja.",
  },
  "pranie-podstawowe": {
    name: "Pranie podstawowe",
    min: 250,
    max: 400,
    category: "wnetrze",
    desc: "Pranie ekstrakcyjne foteli lub dywaników w wybranych strefach.",
  },
  "pranie-pelne": {
    name: "Pranie pełne",
    min: 450,
    max: 1200,
    category: "wnetrze",
    desc: "Pranie ekstrakcyjne całej tapicerki, dywanów i boczków. Usuwa plamy i zapachy.",
  },
  "czyszczenie-skor": {
    name: "Czyszczenie skór",
    min: 150,
    max: 550,
    category: "wnetrze",
    desc: "Czyszczenie i pielęgnacja tapicerki skórzanej dedykowanymi preparatami.",
  },
  "mycie-podstawowe": {
    name: "Mycie podstawowe",
    min: 100,
    max: 200,
    category: "zewnatrz",
    desc: "Bezpieczne mycie ręczne nadwozia, felg i szyb wraz z osuszeniem.",
  },
  "mycie-premium": {
    name: "Mycie premium",
    min: 250,
    max: 600,
    category: "zewnatrz",
    desc: "Mycie detailingowe z dekontaminacją wstępną i woskiem w sprayu.",
  },
  dekontaminacja: {
    name: "Dekontaminacja lakieru",
    min: 350,
    max: 800,
    category: "zewnatrz",
    desc: "Usunięcie zanieczyszczeń wżartych w lakier (smoła, opad, glinkowanie). Baza pod korektę i powłoki.",
  },
  felgi: {
    name: "Felgi +",
    min: 100,
    max: 250,
    category: "zewnatrz",
    desc: "Dokładne czyszczenie felg z wewnętrznej strony i ich zabezpieczenie.",
  },
  "pol-1step": {
    name: "Polerowanie 1-step",
    min: 400,
    max: 800,
    category: "polerowanie",
    desc: "Jednoetapowa korekta lakieru. Redukcja drobnych rys i matu, wyraźna poprawa połysku.",
  },
  "pol-2step": {
    name: "Polerowanie 2-step",
    min: 850,
    max: 1300,
    category: "polerowanie",
    desc: "Dwuetapowa korekta. Usunięcie głębszych rys i hologramów, mocny efekt lustra.",
  },
  "pelna-korekta": {
    name: "Pełna korekta",
    min: 900,
    max: 2000,
    category: "polerowanie",
    desc: "Wieloetapowa korekta przywracająca maksymalny połysk; w pakiecie renowacja reflektorów.",
  },
  wosk: {
    name: "Wosk",
    min: 150,
    max: 350,
    category: "ochrona",
    desc: "Naturalny lub syntetyczny wosk dający połysk i kilkumiesięczną ochronę.",
  },
  "powloka-15": {
    name: "Powłoka 1,5-roczna",
    min: 200,
    max: 600,
    minBySize: { maly: 200, sredni: 350, duzy: 500 },
    category: "ochrona",
    desc: "Powłoka ceramiczna z ochroną ok. 1,5 roku. Efekt hydrofobowy i głębia lakieru.",
  },
  "powloka-3": {
    name: "Powłoka 3-letnia",
    min: 500,
    max: 750,
    category: "ochrona",
    desc: "Powłoka ceramiczna z ochroną do 3 lat. Trwała hydrofobowość i twardość.",
  },
  "powloka-5": {
    name: "Powłoka 5-letnia",
    min: 600,
    max: 900,
    category: "ochrona",
    desc: "Powłoka ceramiczna z ochroną do 5 lat. Najwyższa trwałość i odporność.",
  },
  ppf: {
    name: "Folia PPF",
    min: 0,
    max: 0,
    individual: true,
    category: "folia",
    desc: "Bezbarwna folia ochronna chroniąca lakier przed odpryskami i rysami.",
  },
  "folia-winyl": {
    name: "Folia winylowa",
    min: 0,
    max: 0,
    individual: true,
    category: "folia",
    desc: "Zmiana koloru auta lub dechroming folią winylową.",
  },
};

export const SERVICES = Object.fromEntries(
  SERVICE_IDS.map((id) => [id, { id, page: CATEGORY_PAGE[INPUT[id].category], ...INPUT[id] }]),
) as Record<ServiceId, Service>;

export function isServiceId(value: unknown): value is ServiceId {
  return typeof value === "string" && (SERVICE_IDS as readonly string[]).includes(value);
}

export const SIZE_IDS: readonly SizeId[] = ["maly", "sredni", "duzy"];

export const SIZES: Record<
  SizeId,
  { label: string; desc: string; komplet: { min: number; max: number }; minMult: number; maxMult: number }
> = {
  maly: {
    label: "Małe",
    desc: "Auta miejskie, np. Škoda Citigo, VW up!",
    komplet: { min: 150, max: 250 },
    minMult: 1.0,
    maxMult: 0.65,
  },
  sredni: {
    label: "Średnie",
    desc: "5-drzwiowe, coupé, sedany, hatchbacki",
    komplet: { min: 250, max: 350 },
    minMult: 1.2,
    maxMult: 0.85,
  },
  duzy: {
    label: "Duże",
    desc: "SUV-y i auta terenowe",
    komplet: { min: 350, max: 450 },
    minMult: 1.5,
    maxMult: 1.2,
  },
};

export function isSizeId(value: unknown): value is SizeId {
  return typeof value === "string" && (SIZE_IDS as readonly string[]).includes(value);
}

export const DEFAULT_SIZE: SizeId = "sredni";

export const REQUIRES: Partial<Record<ServiceId, readonly ServiceId[]>> = {
  "pranie-podstawowe": ["premium"],
  "pranie-pelne": ["premium"],
  "czyszczenie-skor": ["premium"],
  "pol-1step": ["dekontaminacja"],
  "pol-2step": ["dekontaminacja"],
  "pelna-korekta": ["dekontaminacja"],
  wosk: ["dekontaminacja"],
  "powloka-15": ["dekontaminacja", "pelna-korekta"],
  "powloka-3": ["dekontaminacja", "pelna-korekta"],
  "powloka-5": ["dekontaminacja", "pelna-korekta"],
};

export const EXCLUSIVE_GROUPS: readonly (readonly ServiceId[])[] = [
  ["odswiezenie", "premium"],
  ["pranie-podstawowe", "pranie-pelne"],
  ["mycie-podstawowe", "mycie-premium"],
  ["pol-1step", "pol-2step", "pelna-korekta"],
  ["wosk", "powloka-15", "powloka-3", "powloka-5"],
];

export interface Category {
  id: CategoryId;
  label: string;
  serviceIds: readonly ServiceId[];
  featured?: true;
}

export const CATEGORIES: readonly Category[] = [
  { id: "zestawy", label: "Zestawy", serviceIds: ["komplet"] },
  {
    id: "wnetrze",
    label: "Wnętrze",
    serviceIds: ["odswiezenie", "premium", "pranie-podstawowe", "pranie-pelne", "czyszczenie-skor"],
  },
  {
    id: "zewnatrz",
    label: "Zewnątrz",
    serviceIds: ["mycie-podstawowe", "mycie-premium", "dekontaminacja", "felgi"],
  },
  { id: "polerowanie", label: "Polerowanie", serviceIds: ["pol-1step", "pol-2step", "pelna-korekta"] },
  {
    id: "ochrona",
    label: "Ochrona",
    serviceIds: ["wosk", "powloka-15", "powloka-3", "powloka-5"],
    featured: true,
  },
  { id: "folia", label: "Folia", serviceIds: ["ppf", "folia-winyl"] },
];
