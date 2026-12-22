import type { ArrayFieldValidation, CollectionConfig, UploadFieldManyValidation } from "payload";
import { upload as uploadValidation } from "payload/shared";
import { canReadPublishedForSite, canReadVersions, canTrashOrOwnerDelete, isEditor } from "../access";
import { notifyHooks } from "../hooks/notify-site";
import { forcePublishedForSite } from "../hooks/site-published-only";
import { arrayLabels, newDocLabel } from "../fields/admin-labels";
import { hideDraftShells } from "../lib/draft-shells";

export const PROJECTS_SLUG = "realizacje";

const notify = notifyHooks(["realizacje"]);
const serviceRows = arrayLabels("Usługa", "usługę", "Usługi");

const MAX_IMAGES = 8;
const MAX_SERVICES = 8;

export const PROJECT_IMAGES_MIN_MESSAGE = "Dodaj co najmniej jedno zdjęcie.";
export const PROJECT_IMAGES_MAX_MESSAGE = `Możesz dodać najwyżej ${MAX_IMAGES} zdjęć.`;
export const PROJECT_SERVICES_MIN_MESSAGE = "Dodaj co najmniej jedną usługę.";
export const PROJECT_SERVICES_MAX_MESSAGE = `Możesz dodać najwyżej ${MAX_SERVICES} usług.`;

const validateImages: UploadFieldManyValidation = async (value, options) => {
  const count = Array.isArray(value) ? value.length : 0;
  if (count < 1) return PROJECT_IMAGES_MIN_MESSAGE;
  if (count > MAX_IMAGES) return PROJECT_IMAGES_MAX_MESSAGE;
  return uploadValidation(value, options);
};

const validateServices: ArrayFieldValidation = (value) => {
  const count = Array.isArray(value) ? value.length : typeof value === "number" ? value : 0;
  if (count < 1) return PROJECT_SERVICES_MIN_MESSAGE;
  if (count > MAX_SERVICES) return PROJECT_SERVICES_MAX_MESSAGE;
  return true;
};

export const Projects: CollectionConfig = {
  slug: PROJECTS_SLUG,
  labels: { singular: "Realizacja", plural: "Realizacje" },
  orderable: true,
  trash: true,
  versions: { drafts: { autosave: { interval: 800 } }, maxPerDoc: 25 },
  admin: {
    useAsTitle: "tytul",
    baseFilter: hideDraftShells("realizacje"),
    components: { edit: { beforeDocumentControls: newDocLabel("Nowa realizacja", "tytul") } },
    defaultColumns: ["tytul", "auto", "naGlownej", "_status"],
    description: "Auta, które wyjechały ze studia. Kolejność na liście to kolejność na stronie.",
  },
  hooks: {
    beforeOperation: [forcePublishedForSite],
    beforeChange: [notify.beforeChange],
    afterChange: [notify.afterChange],
    afterDelete: [notify.afterDelete],
  },
  access: {
    read: canReadPublishedForSite,
    readVersions: canReadVersions,
    create: isEditor,
    update: isEditor,
    delete: canTrashOrOwnerDelete,
  },
  fields: [
    {
      name: "tytul",
      type: "text",
      label: "Co zrobiliśmy",
      required: true,
      maxLength: 60,
      admin: { description: "Krótko, czym była praca, np. „Korekta i zabezpieczenie”. Do 60 znaków." },
    },
    {
      name: "auto",
      type: "text",
      label: "Auto",
      required: true,
      maxLength: 40,
      admin: { description: "Marka i model, np. „Mazda MX-5”. Do 40 znaków." },
    },
    {
      name: "zdjecia",
      type: "upload",
      relationTo: "media",
      hasMany: true,
      label: "Zdjęcia",
      required: true,
      minRows: 1,
      maxRows: MAX_IMAGES,
      validate: validateImages,
      admin: {
        description: `Od 1 do ${MAX_IMAGES} zdjęć. Pierwsze jest główne, pozostałe pokażą się jako miniatury.`,
      },
    },
    {
      name: "uslugi",
      type: "array",
      label: "Wykonane usługi",
      labels: serviceRows.labels,
      required: true,
      minRows: 1,
      maxRows: MAX_SERVICES,
      validate: validateServices,
      admin: {
        description: `Lista prac przy tym aucie, od 1 do ${MAX_SERVICES} pozycji.`,
        components: { RowLabel: serviceRows.rowLabel },
      },
      fields: [
        {
          name: "nazwa",
          type: "text",
          label: "Usługa",
          required: true,
          maxLength: 80,
          admin: { description: "Jedna praca, np. „Korekta one step”. Do 80 znaków." },
        },
      ],
    },
    {
      name: "naGlownej",
      type: "checkbox",
      label: "Pokaż na stronie głównej",
      defaultValue: false,
      admin: { description: "Zaznaczone realizacje są pierwsze w sekcji realizacji na stronie głównej. Gdy jest ich mniej, niż sekcja pokazuje, resztę uzupełniają pozostałe." },
    },
  ],
};
