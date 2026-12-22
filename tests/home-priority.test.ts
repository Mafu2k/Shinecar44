import { createElement, isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pictures = vi.hoisted(() => ({ calls: [] as { alt: string; priority?: boolean }[] }));
vi.mock("@/components/CmsPicture", () => ({
  CmsPicture: (props: { image: { alt: string }; priority?: boolean }) => {
    pictures.calls.push({ alt: props.image.alt, priority: props.priority });
    return null;
  },
}));
vi.mock("next/link", () => ({
  default: ({ href, children, className }: { href: string; children: unknown; className?: string }) =>
    createElement("a", { href, className }, children as never),
}));
const projects = vi.hoisted(() => ({ list: [] as unknown[] }));
vi.mock("@/lib/cms/projects", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cms/projects")>()),
  getProjects: async () => projects.list,
}));

import { HomeBlocks } from "@/components/home/HomeBlocks";
import { AboutSection } from "@/components/home/blocks/AboutSection";
import { ProjectsSection } from "@/components/home/blocks/ProjectsSection";
import { DEFAULT_HOME_LAYOUT, type HomeBlock } from "@/lib/cms/home";
import { FALLBACK_PROJECTS } from "@/lib/cms/projects";

const of = <T extends HomeBlock["type"]>(type: T) =>
  DEFAULT_HOME_LAYOUT.find((block) => block.type === type) as Extract<HomeBlock, { type: T }>;

function sectionElements(blocks: HomeBlock[]): ReactElement<{ priority?: boolean }>[] {
  const root = HomeBlocks({ blocks }) as ReactElement<{ children: unknown[] }>;
  const [, sections] = root.props.children as [unknown, unknown[]];
  return sections.filter(isValidElement) as ReactElement<{ priority?: boolean }>[];
}

beforeEach(() => {
  pictures.calls.length = 0;
  projects.list = FALLBACK_PROJECTS;
});

describe("zdjęcie pierwszej sekcji ładuje się priorytetowo", () => {
  const sample = {
    about: of("about"),
    projects: of("projects"),
    tiles: { id: "k", type: "tiles", background: "ciemne", title: null, layout: "columns-2", tiles: [] },
    imageText: { id: "z", type: "imageText", background: "sciana", title: "T", paragraphs: [], image: null, side: "left", button: null },
    banner: { id: "b", type: "banner", background: "czarne", headline: "H", description: null, image: null, button: null },
  } as unknown as Record<string, HomeBlock>;

  it.each(Object.keys(sample))("%s jako pierwszy blok dostaje priority, jako drugi nie", (type) => {
    const services = of("services");
    const [first] = sectionElements([sample[type]!, services]);
    expect(first!.props.priority).toBe(true);
    const [, second] = sectionElements([services, sample[type]!]);
    expect(second!.props.priority).toBe(false);
  });

  it("O nas: priority trafia do zdjęcia sekcji", () => {
    renderToStaticMarkup(createElement(AboutSection, { block: of("about"), headingId: "pasja-tytul", priority: true }));
    expect(pictures.calls).toEqual([{ alt: of("about").image!.alt, priority: true }]);
    pictures.calls.length = 0;
    renderToStaticMarkup(createElement(AboutSection, { block: of("about"), headingId: "pasja-tytul", priority: false }));
    expect(pictures.calls.map((call) => call.priority)).toEqual([false]);
  });

  it("Realizacje: priority ma tylko pierwsze zdjęcie", async () => {
    const block = { ...of("projects"), count: 4 };
    renderToStaticMarkup((await ProjectsSection({ block, headingId: "realizacje-tytul", priority: true }))!);
    expect(pictures.calls.map((call) => call.priority)).toEqual([true, false, false, false]);
    pictures.calls.length = 0;
    renderToStaticMarkup((await ProjectsSection({ block, headingId: "realizacje-tytul", priority: false }))!);
    expect(pictures.calls.map((call) => call.priority)).toEqual([false, false, false, false]);
  });
});
