import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { GuideArticle } from "../src/components/GuideArticle";
import { dashboardTiles } from "../src/lib/dashboard-data";

const root = path.join(__dirname, "..");
const IMAGE_DIR = path.join(root, "public/api/instrukcja");
const importMap = readFileSync(path.join(root, "src/app/(payload)/[panel]/importMap.js"), "utf8");

const html = renderToStaticMarkup(createElement(GuideArticle));
const sections = html.split("<section").slice(1).map((part) => part.slice(0, part.indexOf("</section>")));
const attribute = (tag: string, name: string) => tag.match(new RegExp(` ${name}="([^"]*)"`))?.[1] ?? "";
const images = html.match(/<img [^>]*>/g) ?? [];

describe("instrukcja w panelu", () => {
  it("jest w import mapie razem z linkiem w menu", () => {
    expect(importMap).toContain('"/components/Guide#Guide":');
    expect(importMap).toContain('"/components/Guide#GuideNavLink":');
  });

  it("jest osobnym widokiem pod ścieżką panelu, z linkiem w menu", async () => {
    const config = await (await import("../src/payload.config")).default;
    expect(config.admin.components.views?.instrukcja).toMatchObject({
      Component: "/components/Guide#Guide",
      path: "/instrukcja",
      exact: true,
    });
    expect(config.admin.components.beforeNavLinks).toContain("/components/Guide#GuideNavLink");
  });

  it.each(["wlasciciel", "redaktor"] as const)("ma kafelek na pulpicie dla roli %s", (role) => {
    expect(dashboardTiles(role, "/studio-lokalny")).toContainEqual(
      expect.objectContaining({ label: "Instrukcja", href: "/studio-lokalny/instrukcja" }),
    );
  });

  it("ma dziesięć sekcji, każdą z nagłówkiem h2 i jednym lub dwoma zrzutami", () => {
    expect(sections).toHaveLength(10);
    for (const section of sections) {
      expect(section.match(/<h2[ >]/g)).toHaveLength(1);
      const count = section.match(/<img /g)?.length ?? 0;
      expect(count).toBeGreaterThanOrEqual(1);
      expect(count).toBeLessThanOrEqual(2);
    }
  });

  it("opisuje każdy zrzut tekstem zastępczym", () => {
    expect(images.length).toBeGreaterThanOrEqual(10);
    for (const image of images) expect(attribute(image, "alt").trim().length).toBeGreaterThan(20);
  });

  it("ma na dysku każdy plik z src, w WebP, najwyżej 1200 px i o zadeklarowanych wymiarach", async () => {
    for (const image of images) {
      const src = attribute(image, "src");
      expect(src).toMatch(/^\/api\/instrukcja\/[a-z0-9-]+\.webp$/);
      const file = path.join(root, "public", src);
      expect(existsSync(file), src).toBe(true);
      const meta = await sharp(file).metadata();
      expect(meta.format).toBe("webp");
      expect(meta.width).toBeLessThanOrEqual(1200);
      expect([meta.width, meta.height]).toEqual([Number(attribute(image, "width")), Number(attribute(image, "height"))]);
    }
  });

  it("nie trzyma nieużywanych zrzutów, a wszystkie razem ważą poniżej 2,5 MB", () => {
    const files = readdirSync(IMAGE_DIR).sort();
    expect(images.map((image) => path.basename(attribute(image, "src"))).sort()).toEqual(files);
    const total = files.reduce((sum, file) => sum + statSync(path.join(IMAGE_DIR, file)).size, 0);
    expect(total).toBeLessThan(2_500_000);
  });
});

describe("treść instrukcji", () => {
  const section = (id: string) => sections.find((part) => part.includes(` id="${id}"`)) ?? "";
  const items = (id: string) => [...section(id).matchAll(/<li>([^<]*)<\/li>/g)].map((match) => match[1] ?? "");

  it("zdejmowanie ze strony dotyczy tylko ofert, pasków i realizacji", () => {
    const removal = items("podglad").find((step) => step.includes("zdjąć ze strony"));
    expect(removal).toMatch(/ofertę, pasek albo realizację.*„Cofnij publikację”/);
    const fixed = items("podglad").find((step) => step.includes("„Podstron usług”"));
    expect(fixed).toContain("stronę główną");
    expect(fixed).toContain("nie da się zdjąć");
    expect(fixed).toContain("„Cofnij publikację” przywraca tam pierwotne teksty");
    expect(fixed).toContain("popraw treść i opublikuj");
  });

  it("mówi, jak wyjść z podglądu na telefonie i w przeglądarce", () => {
    expect(items("pomoc")).toContainEqual(expect.stringMatching(/dalej pokazuje szkice.*„Zakończ podgląd”.*zamknij przeglądarkę/));
  });

  it("nie zwraca się do czytelnika w rodzaju męskim ani żeńskim", () => {
    expect(html).not.toMatch(/\p{L}+(?:łeś|łaś|łbyś|łabyś)(?!\p{L})/u);
  });

  it("punkt ostrości ustawia się stuknięciem, także na telefonie", () => {
    expect(items("zdjecie")).toContainEqual(expect.stringMatching(/stuknij w zdjęcie.*„Zapisz”/));
    expect(section("zdjecie")).not.toContain("Edytuj obraz");
  });

  it("opisuje usuwanie do kosza", () => {
    expect(items("wersje")).toContainEqual(
      expect.stringMatching(/usunąć ofertę, pasek albo realizację.*trzema kropkami.*„Usuń”.*„Potwierdź”.*„Śmieci”/),
    );
  });

  it("mówi, że podstron usług nie da się dodać ani usunąć", () => {
    expect(html).toContain("tych nie da się dodać ani usunąć, można je tylko edytować");
  });

  it("nie obiecuje więcej, niż robi panel", () => {
    expect(html).toContain("kasuje poprawki, które nie są jeszcze opublikowane; zostaje to, co jest na stronie");
    expect(html).toContain("Po 8 godzinach bez używania panel wylogowuje się sam");
    expect(html).not.toMatch(/przyciskami[^.]*„Telefon do studia”/);
  });
});
