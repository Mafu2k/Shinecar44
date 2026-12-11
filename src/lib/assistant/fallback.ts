import type { ServiceId } from "@/data/services";

export type Starter = { label: string; prompt: string; ids: ServiceId[]; reply: string };

export const STARTERS: readonly Starter[] = [
  {
    label: "Mam brudne wnętrze",
    prompt: "Mam mocno zabrudzone wnętrze i plamy na fotelach. Co polecasz?",
    ids: ["premium", "pranie-pelne"],
    reply: "Przy plamach na fotelach najlepiej sprawdza się pranie tapicerki połączone z dokładnym czyszczeniem wnętrza Premium.",
  },
  {
    label: "Lakier jest matowy i porysowany",
    prompt: "Lakier jest matowy i widać na nim rysy w słońcu. Co z tym zrobić?",
    ids: ["pol-1step", "pol-2step"],
    reply: "Matowy lakier z drobnymi rysami to zadanie dla korekty lakieru. Przy głębszych rysach lepiej wypada 2-step.",
  },
  {
    label: "Chcę zabezpieczyć nowe auto",
    prompt: "Kupiłem nowe auto i chcę zabezpieczyć lakier. Co wybrać?",
    ids: ["powloka-3", "ppf"],
    reply: "Nowe auto najlepiej zabezpieczyć powłoką ceramiczną, a przód przed odpryskami folią PPF.",
  },
  {
    label: "Szybkie odświeżenie",
    prompt: "Chcę szybko odświeżyć auto w środku i na zewnątrz.",
    ids: ["komplet"],
    reply: "Na szybkie odświeżenie w jednym terminie mamy Komplet: wnętrze i mycie nadwozia.",
  },
];
