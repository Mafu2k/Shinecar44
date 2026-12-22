import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { GALLERY } from "@/content/gallery";
import { cmsCacheLife, type CmsResult } from "@/lib/cms/cache";
import { cmsConfigured, cmsGet } from "@/lib/cms/client";
import { readWithSnapshot } from "@/lib/cms/snapshot";
import { docsListSchema, optionalText, toCmsImage, type CmsImage } from "@/lib/cms/schemas";

export type { CmsImage } from "@/lib/cms/schemas";

export type Project = {
  id: string;
  title: string;
  vehicle: string;
  images: CmsImage[];
  services: string[];
  featured: boolean;
};

export const PROJECTS_TAG = "realizacje";

export const PROJECTS_QUERY = "/realizacje?where[_status][equals]=published&sort=_order&depth=1&limit=100";

export const PROJECTS_DRAFT_QUERY = "/realizacje?sort=_order&depth=1&limit=100&draft=true";

const MAX_IMAGES = 8;

function defaultAlt(vehicle: string, title: string): string {
  return `${vehicle} po usłudze: ${title.toLowerCase()}`;
}

export const FALLBACK_PROJECTS: Project[] = GALLERY.map((item, i) => ({
  id: `zapas-${i + 1}`,
  title: item.title,
  vehicle: item.vehicle,
  images: [
    {
      url: item.image,
      alt: defaultAlt(item.vehicle, item.title),
      width: item.width,
      height: item.height,
      focalX: 50,
      focalY: 50,
      sizes: [],
    },
  ],
  services: [...item.services],
  featured: true,
}));

const rawProjectSchema = z.object({
  id: z.union([z.number(), z.string().min(1)]).transform(String),
  tytul: z.string().trim().min(1),
  auto: z.string().trim().min(1),
  zdjecia: z.array(z.unknown()).nullish(),
  uslugi: z.array(z.object({ nazwa: optionalText }).nullish()).nullish(),
  naGlownej: z.boolean().nullish(),
});

export function toProject(raw: unknown): Project | null {
  const parsed = rawProjectSchema.safeParse(raw);
  if (!parsed.success) return null;
  const doc = parsed.data;
  const images = (doc.zdjecia ?? [])
    .map(toCmsImage)
    .filter((img): img is CmsImage => img !== null)
    .slice(0, MAX_IMAGES)
    .map((img) => (img.alt ? img : { ...img, alt: defaultAlt(doc.auto, doc.tytul) }));
  if (images.length === 0) return null;
  return {
    id: doc.id,
    title: doc.tytul,
    vehicle: doc.auto,
    images,
    services: (doc.uslugi ?? []).map((s) => s?.nazwa).filter((name): name is string => Boolean(name)),
    featured: doc.naGlownej ?? false,
  };
}

export function parseProjects(json: unknown): Project[] {
  const list = docsListSchema.safeParse(json);
  if (!list.success) return [];
  return list.data.docs.map(toProject).filter((project): project is Project => project !== null);
}

function parseProjectsList(json: unknown): Project[] | null {
  return docsListSchema.safeParse(json).success ? parseProjects(json) : null;
}

export async function fetchProjects(): Promise<Project[]> {
  if (!cmsConfigured()) return FALLBACK_PROJECTS;
  const projects = parseProjectsList(await cmsGet(PROJECTS_QUERY));
  if (projects === null) throw new Error("Panel nie zwrócił listy realizacji.");
  return projects;
}

export async function getProjectsCached(): Promise<CmsResult<Project[]>> {
  "use cache";
  cacheTag(PROJECTS_TAG);
  const result = await readWithSnapshot({
    panel: fetchProjects,
    draftPath: PROJECTS_DRAFT_QUERY,
    key: "realizacje",
    parse: parseProjectsList,
    fallback: FALLBACK_PROJECTS,
  });
  cacheLife(cmsCacheLife(result.source));
  return result;
}

export async function getProjects(): Promise<Project[]> {
  return (await getProjectsCached()).data;
}
