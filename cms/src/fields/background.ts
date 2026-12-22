import type { SelectField } from "payload";

export type Background = "ciemne" | "sciana" | "czarne" | "czerwone";

const LABELS: Record<Background, string> = {
  ciemne: "Ciemne",
  sciana: "Jasna ściana",
  czarne: "Czarne",
  czerwone: "Czerwone",
};

export function backgroundField(
  defaultValue: Background,
  allowed: Background[] = ["ciemne", "sciana", "czarne"],
): SelectField {
  return {
    name: "tlo",
    type: "select",
    label: "Tło bloku",
    defaultValue,
    required: true,
    options: allowed.map((value) => ({ label: LABELS[value], value })),
    admin: { description: "Wybierz jedno z gotowych teł. Kolory dobiera strona." },
  };
}
