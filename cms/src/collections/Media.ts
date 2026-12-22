import { APIError, type Access, type CollectionConfig } from "payload";
import { totpAccess } from "payload-totp";
import { canReadContent, canTrashOrOwnerDelete, isEditor, isMediaFileRequest } from "../access";
import { notifyHooks } from "../hooks/notify-site";
import { ALLOWED_IMAGE_TYPES, NOT_AN_IMAGE_MESSAGE, sniffImage } from "../security/image-sniff";
import { newDocLabel } from "../fields/admin-labels";

export const MEDIA_SLUG = "media";

export const MEDIA_NOTIFY_TAGS = [
  "oferty",
  "paski",
  "realizacje",
  "strona-glowna",
  "o-nas",
  "voucher",
  "sklep",
  "podstrony-uslug",
];

const notify = notifyHooks(MEDIA_NOTIFY_TAGS);

export const MAX_UPLOAD_BYTES = 4_000_000;

export const TOO_LARGE_MESSAGE =
  "Zdjęcie jest za duże (maks. 4 MB). Wyślij mniejsze zdjęcie albo zrób je w niższej rozdzielczości.";

const WIDTHS = [480, 800, 1200, 1600, 2400] as const;

const readContentWithTotp = totpAccess(canReadContent);

const readMedia: Access = (args) => (isMediaFileRequest(args) ? true : readContentWithTotp(args));

export const Media: CollectionConfig = {
  slug: MEDIA_SLUG,
  labels: { singular: "Zdjęcie", plural: "Zdjęcia" },
  trash: true,
  admin: {
    useAsTitle: "alt",
    defaultColumns: ["filename", "alt", "createdAt"],
    components: { edit: { beforeDocumentControls: newDocLabel("Nowe zdjęcie") } },
  },
  custom: { totp: { disableAccessWrapper: { read: true } } },
  access: {
    read: readMedia,
    create: isEditor,
    update: isEditor,
    delete: canTrashOrOwnerDelete,
  },
  upload: {
    mimeTypes: [...ALLOWED_IMAGE_TYPES],
    focalPoint: true,
    crop: true,
    resizeOptions: { width: 2400, withoutEnlargement: true },
    formatOptions: { format: "webp", options: { quality: 82 } },
    imageSizes: WIDTHS.map((width) => ({
      name: `w${width}`,
      width,
      withoutEnlargement: true,
      formatOptions: { format: "webp" as const, options: { quality: 80 } },
    })),
  },
  hooks: {
    afterChange: [notify.afterChange],
    afterDelete: [notify.afterDelete],
    beforeOperation: [
      async ({ operation, req }) => {
        if (operation !== "create" && operation !== "update") return;
        const file = req.file;
        if (!file) return;
        if (file.data.length > MAX_UPLOAD_BYTES) {
          throw new APIError(TOO_LARGE_MESSAGE, 400, null, true);
        }
        const sniffed = await sniffImage(file.data);
        if (!sniffed || sniffed !== file.mimetype) {
          throw new APIError(NOT_AN_IMAGE_MESSAGE, 400, null, true);
        }
      },
    ],
  },
  fields: [
    {
      name: "alt",
      type: "text",
      label: "Opis zdjęcia",
      required: true,
      maxLength: 150,
      admin: {
        description:
          "Opisz, co widać na zdjęciu, np. Mazda MX-5 po korekcie lakieru.",
      },
    },
    {
      name: "podgladKadrow",
      type: "ui",
      admin: { components: { Field: "/components/CropPreview#CropPreview" } },
    },
  ],
};
