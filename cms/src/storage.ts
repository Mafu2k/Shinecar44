import type { VercelBlobStorageOptions } from "@payloadcms/storage-vercel-blob";

export function blobStorageOptions(token: string | undefined): VercelBlobStorageOptions {
  return {
    enabled: Boolean(token),
    alwaysInsertFields: true,
    collections: { media: { disablePayloadAccessControl: true } },
    token: token ?? "",
  };
}
