import { fileTypeFromBuffer } from "file-type";

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

export const NOT_AN_IMAGE_MESSAGE = "Ten plik nie jest zdjęciem JPG, PNG ani WebP.";

export async function sniffImage(buffer: Buffer): Promise<AllowedImageType | null> {
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected) return null;
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes(detected.mime)
    ? (detected.mime as AllowedImageType)
    : null;
}
