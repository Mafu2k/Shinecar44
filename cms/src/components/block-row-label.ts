export const BLOCK_ROW_LABEL_COMPONENT = "/components/BlockRowLabel#BlockRowLabel";

export const BLOCK_TYPE_LABELS: Record<string, string> = {
  naglowek: "Nagłówek główny",
  uslugi: "Usługi",
  oferty: "Oferty specjalne",
  "o-nas": "O nas",
  realizacje: "Realizacje",
  zacheta: "Pasek zachęty",
  opinie: "Opinie klientów",
  voucher: "Voucher",
  sklep: "Sklep",
  kafelki: "Kafelki",
  "zdjecie-z-tekstem": "Zdjęcie z tekstem",
  baner: "Baner",
};

const MAX_TITLE = 48;

function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > 0 ? clean : null;
}

function firstInRows(rows: unknown, key: string): string | null {
  if (!Array.isArray(rows)) return null;
  for (const row of rows) {
    const found = row && typeof row === "object" ? text((row as Record<string, unknown>)[key]) : null;
    if (found) return found;
  }
  return null;
}

function sectionTitle(data: Record<string, unknown>): string | null {
  return text(data.tytul) ?? text(data.haslo) ?? firstInRows(data.kafelki, "tytul") ?? firstInRows(data.akapity, "tekst");
}

export function blockRowLabel(data: unknown): string {
  const row = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const type = (typeof row.blockType === "string" && BLOCK_TYPE_LABELS[row.blockType]) || "Sekcja";
  const title = sectionTitle(row);
  const short = title && title.length > MAX_TITLE ? `${title.slice(0, MAX_TITLE - 1)}…` : title;
  const label = short ? `${type}: ${short}` : type;
  return row.ukryty === true ? `${label} (ukryta)` : label;
}
