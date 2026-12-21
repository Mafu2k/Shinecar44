import type { Access, AccessArgs } from "payload";

export type Role = "wlasciciel" | "redaktor" | "strona";

type MaybeUser = { rola?: Role | null } | null | undefined;

function roleOf(user: MaybeUser): Role | undefined {
  return user?.rola ?? undefined;
}

export const isOwner: Access = ({ req: { user } }) => roleOf(user) === "wlasciciel";

export const isEditor: Access = ({ req: { user } }) => {
  const role = roleOf(user);
  return role === "redaktor" || role === "wlasciciel";
};

export const isSiteReader: Access = ({ req: { user } }) => roleOf(user) === "strona";

export const canReadContent: Access = ({ req: { user } }) => Boolean(user);

export const canTrashOrOwnerDelete: Access = ({ req: { user }, data }) => {
  const role = roleOf(user);
  if (role === "wlasciciel") return true;
  if (role === "redaktor") {
    return typeof data === "object" && data !== null && "deletedAt" in data && data.deletedAt != null;
  }
  return false;
};

export const canReadPublishedForSite: Access = (args) => {
  if (!canReadContent(args)) return false;
  if (roleOf(args.req.user) === "strona") return { _status: { equals: "published" } };
  return true;
};

export const canReadVersions: Access = isEditor;

export function isMediaFileRequest(args: AccessArgs): boolean {
  if (args.isReadingStaticFile !== true) return false;
  const req = args.req as AccessArgs["req"] & { pathname?: string };
  let pathname = req.pathname;
  if (typeof pathname !== "string" && typeof req.url === "string") {
    try {
      pathname = new URL(req.url).pathname;
    } catch {
      return false;
    }
  }
  return typeof pathname === "string" && pathname.startsWith("/api/media/file/");
}
