"use client";

import { useFormFields } from "@payloadcms/ui";
import { SERP_DESCRIPTION_MAX, SERP_TITLE_MAX, serpCrumbs, serpTitle, truncateForSerp } from "./serp";
import "./seo-preview.css";

function useText(path: string): string {
  return useFormFields(([fields]) => {
    const value = fields[path]?.value;
    return typeof value === "string" ? value : "";
  });
}

export function SeoPreview({ pagePath }: { pagePath: string }) {
  const title = useText("seo.tytul");
  const description = useText("seo.opis");
  const address = useText("adres");
  const path = pagePath.replace("{adres}", address);
  const shownTitle = title.trim();
  const shownDescription = description.trim();

  return (
    <section className="sp" aria-label="Podgląd wyniku w Google">
      <h3 className="sp-title">Tak strona może wyglądać w Google</h3>
      <div className="sp-result">
        <p className="sp-url">{serpCrumbs(path)}</p>
        <p className={shownTitle ? "sp-heading" : "sp-heading sp-default"}>
          {shownTitle ? truncateForSerp(serpTitle(shownTitle, path), SERP_TITLE_MAX) : "Dzisiejszy tytuł tej strony"}
        </p>
        <p className={shownDescription ? "sp-text" : "sp-text sp-default"}>
          {shownDescription ? truncateForSerp(shownDescription, SERP_DESCRIPTION_MAX) : "Dzisiejszy opis tej strony"}
        </p>
      </div>
      <p className="sp-counters">
        <span>
          Tytuł: {title.length}/{SERP_TITLE_MAX}
        </span>
        <span>
          Opis: {description.length}/{SERP_DESCRIPTION_MAX}
        </span>
      </p>
      <p className="sp-hint">Puste pole: strona użyje dzisiejszego tytułu</p>
    </section>
  );
}
