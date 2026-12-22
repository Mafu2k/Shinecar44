import type { BaseFilter, CollectionSlug, Field, Payload, PayloadRequest, Where } from "payload";

export const SHELL_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export const SHELL_COLLECTIONS = [
  { slug: "oferty", title: "tytul" },
  { slug: "paski", title: "tekst" },
  { slug: "realizacje", title: "tytul" },
] as const;

export type ShellSlug = (typeof SHELL_COLLECTIONS)[number]["slug"];

type Access = { overrideAccess: true } | { overrideAccess: false; req: PayloadRequest };

type Data = Record<string, unknown> | null | undefined;

const SYSTEM_FIELDS = new Set(["id", "createdAt", "updatedAt", "deletedAt", "_status", "_order"]);

const SKIPPED_TYPES = new Set(["ui", "join"]);

const untitled = (title: string): Where => ({
  or: [{ [title]: { exists: false } }, { [title]: { equals: "" } }],
});

function richTextHasContent(node: unknown): boolean {
  if (!node || typeof node !== "object") return false;
  const { text, type, children, root } = node as { text?: unknown; type?: unknown; children?: unknown; root?: unknown };
  if (root) return richTextHasContent(root);
  if (typeof text === "string" && text.trim() !== "") return true;
  if (type === "upload" || type === "relationship") return true;
  return Array.isArray(children) && children.some(richTextHasContent);
}

function sameAsDefault(field: Field, value: unknown): boolean {
  const fallback = (field as { defaultValue?: unknown }).defaultValue;
  if (fallback === undefined || typeof fallback === "function") return false;
  return JSON.stringify(fallback) === JSON.stringify(value);
}

function valueHasContent(field: Field, value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (field.type === "richText") return richTextHasContent(value);
  if (typeof value === "string" && value.trim() === "") return false;
  if (Array.isArray(value) && value.length === 0) return false;
  return !sameAsDefault(field, value);
}

export function hasContent(fields: Field[], data: Data): boolean {
  if (!data) return false;
  return fields.some((field) => {
    if (SKIPPED_TYPES.has(field.type)) return false;
    if (field.type === "tabs") {
      return field.tabs.some((tab) =>
        "name" in tab && tab.name ? hasContent(tab.fields, data[tab.name] as Data) : hasContent(tab.fields, data),
      );
    }
    if (!("name" in field) || !field.name) {
      return "fields" in field ? hasContent(field.fields, data) : false;
    }
    if (SYSTEM_FIELDS.has(field.name)) return false;
    const flags = field as { custom?: { derived?: boolean }; virtual?: unknown; hidden?: boolean; admin?: { hidden?: boolean } };
    if (flags.custom?.derived || flags.virtual || flags.hidden || flags.admin?.hidden) return false;
    if (field.type === "group") return hasContent(field.fields, data[field.name] as Data);
    return valueHasContent(field, data[field.name]);
  });
}

async function findShells(
  payload: Payload,
  slug: ShellSlug,
  access: Access,
  updatedBefore?: Date,
): Promise<(number | string)[]> {
  const { title } = SHELL_COLLECTIONS.find((entry) => entry.slug === slug)!;
  const fields = payload.collections[slug].config.fields;
  const conditions: Where[] = [untitled(title), { _status: { not_equals: "published" } }];
  if (updatedBefore) conditions.push({ updatedAt: { less_than: updatedBefore.toISOString() } });
  const read = { collection: slug as CollectionSlug, trash: true, pagination: false, depth: 0, ...access } as const;
  const latest = await payload.find({ ...read, where: { and: conditions }, draft: true });
  const candidates = (latest.docs as unknown as Record<string, unknown>[]).filter((doc) => !hasContent(fields, doc));
  if (candidates.length === 0) return [];
  const main = await payload.find({
    ...read,
    where: { id: { in: candidates.map((doc) => doc.id as number | string) } },
    draft: false,
  });
  return (main.docs as unknown as Record<string, unknown>[])
    .filter((doc) => doc._status !== "published" && !hasContent(fields, doc))
    .map((doc) => doc.id as number | string);
}

export function draftShellIds(req: PayloadRequest, slug: ShellSlug): Promise<(number | string)[]> {
  return findShells(req.payload, slug, { overrideAccess: false, req });
}

export function hideDraftShells(slug: ShellSlug): BaseFilter {
  return async ({ req }) => {
    const ids = await draftShellIds(req, slug);
    return ids.length ? { id: { not_in: ids } } : null;
  };
}

export async function deleteDraftShells(payload: Payload, now: Date): Promise<number> {
  const before = new Date(now.getTime() - SHELL_MAX_AGE_MS);
  let deleted = 0;
  for (const { slug } of SHELL_COLLECTIONS) {
    const ids = await findShells(payload, slug, { overrideAccess: true }, before);
    if (ids.length === 0) continue;
    const result = await payload.delete({
      collection: slug as CollectionSlug,
      where: { id: { in: ids } },
      trash: true,
      overrideAccess: true,
    });
    deleted += result.docs.length;
  }
  return deleted;
}
