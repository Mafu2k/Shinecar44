import type { Access, Endpoint, SanitizedConfig } from "payload";
import { hasApiKeyRole } from "../access";

export const INTERNAL_COLLECTIONS: readonly string[] = ["payload-locked-documents", "payload-preferences"];

type RequestUser = { rola?: string | null; _strategy?: string } | null | undefined;

export function isApiKeyUser(user: RequestUser): boolean {
  return hasApiKeyRole(user as Parameters<typeof hasApiKeyRole>[0]) || user?._strategy === "api-key";
}

function denyApiKeys(access: Access | undefined): Access {
  return (args) => {
    if (isApiKeyUser(args.req.user as RequestUser)) return false;
    return access ? access(args) : Boolean(args.req.user);
  };
}

function guardEndpoint(endpoint: Endpoint): Endpoint {
  return {
    ...endpoint,
    handler: (req) =>
      isApiKeyUser(req.user as RequestUser)
        ? Response.json({ errors: [{ message: "Brak dostępu." }] }, { status: 403 })
        : endpoint.handler(req),
  };
}

export function closeInternalCollections(config: SanitizedConfig): SanitizedConfig {
  for (const collection of config.collections) {
    if (!INTERNAL_COLLECTIONS.includes(collection.slug)) continue;
    const access = collection.access as Record<string, Access | undefined>;
    for (const operation of ["create", "read", "update", "delete"]) {
      access[operation] = denyApiKeys(access[operation]);
    }
    if (Array.isArray(collection.endpoints)) collection.endpoints = collection.endpoints.map(guardEndpoint);
  }
  return config;
}
