import { postgresAdapter } from "@payloadcms/db-postgres";
import {
  BoldFeature,
  ItalicFeature,
  LinkFeature,
  OrderedListFeature,
  UnorderedListFeature,
  lexicalEditor,
} from "@payloadcms/richtext-lexical";
import { pl } from "@payloadcms/translations/languages/pl";
import { buildConfig } from "payload";
import { payloadTotp } from "payload-totp";
import path from "node:path";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import type { CollectionConfig, GlobalConfig, Plugin } from "payload";
import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import { Bars } from "./collections/Bars";
import { LoginAttempts } from "./collections/LoginAttempts";
import { MAX_UPLOAD_BYTES, Media, TOO_LARGE_MESSAGE } from "./collections/Media";
import { Offers } from "./collections/Offers";
import { Projects } from "./collections/Projects";
import { ServicePages } from "./collections/ServicePages";
import { About } from "./globals/About";
import { CompanyData } from "./globals/CompanyData";
import { HomePage } from "./globals/HomePage";
import { Shop } from "./globals/Shop";
import { Voucher } from "./globals/Voucher";
import { DATE_TIME_PICKER } from "./fields/date";
import { hideOrderInVersions } from "./fields/order-diff";
import { blobStorageOptions } from "./storage";
import { backupEndpoint } from "./endpoints/backup";
import { USERS_SLUG, Users } from "./collections/Users";
import { migrations } from "./migrations";
import { PANEL_TRANSLATIONS } from "./lib/translations-pl";
import { PREVIEW_BREAKPOINTS, PREVIEW_COLLECTIONS, PREVIEW_GLOBALS, livePreviewUrl } from "./lib/preview";
import { closeInternalCollections } from "./security/internal-collections";
import { panelPath } from "./security/panel-path";
import { totpDisabled } from "./security/totp";

export { panelPath };

const dirname = path.dirname(fileURLToPath(import.meta.url));
const totpOff = totpDisabled();

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Brak zmiennej środowiskowej ${name}.`);
  return value;
}

const withoutApiTab = <T extends CollectionConfig | GlobalConfig>(entity: T): T => ({
  ...entity,
  admin: { ...entity.admin, hideAPIURL: true },
});

const collections: CollectionConfig[] = [Users, LoginAttempts, Media, Offers, Bars, Projects, ServicePages].map(withoutApiTab);
const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
const plugins: Plugin[] = [
  vercelBlobStorage(blobStorageOptions(blobToken)),
];

export default buildConfig({
  routes: { admin: panelPath() },
  secret: requiredEnv("PAYLOAD_SECRET"),
  graphQL: { disable: true },
  cors: [],
  sharp,
  upload: { limits: { fileSize: MAX_UPLOAD_BYTES }, responseOnLimit: TOO_LARGE_MESSAGE },
  csrf: [requiredEnv("PANEL_URL")],
  admin: {
    user: USERS_SLUG,
    avatar: "default",
    theme: "dark",
    dateFormat: DATE_TIME_PICKER.displayFormat,
    components: {
      graphics: {
        Logo: "/components/Logo#Logo",
        Icon: "/components/Icon#Icon",
      },
      views: {
        dashboard: { Component: "/components/Dashboard#Dashboard" },
        instrukcja: { Component: "/components/Guide#Guide", path: "/instrukcja", exact: true },
      },
      beforeNavLinks: ["/components/Guide#GuideNavLink"],
      providers: ["/components/UploadDownscaleProvider#UploadDownscaleProvider"],
    },
    livePreview: {
      collections: PREVIEW_COLLECTIONS,
      globals: PREVIEW_GLOBALS,
      breakpoints: PREVIEW_BREAKPOINTS,
      url: ({ collectionConfig, globalConfig, data }) =>
        livePreviewUrl({ slug: collectionConfig?.slug ?? globalConfig?.slug ?? "", data }),
    },
    importMap: {
      autoGenerate: !totpOff,
      baseDir: dirname,
      importMapFile: path.resolve(dirname, "app/(payload)/[panel]/importMap.js"),
    },
    meta: {
      robots: "noindex, nofollow",
      titleSuffix: " | Panel SHINE CAR 44",
      icons: [{ rel: "icon", type: "image/png", url: "/api/marka/ikona.png" }],
    },
  },
  i18n: {
    fallbackLanguage: "pl",
    supportedLanguages: { pl },
    translations: PANEL_TRANSLATIONS,
  },
  collections,
  globals: [HomePage, About, Voucher, Shop, CompanyData].map(withoutApiTab),
  endpoints: [backupEndpoint],
  plugins: [
    ...plugins,
    payloadTotp({
      collection: USERS_SLUG,
      forceSetup: true,
      totp: { issuer: "SHINE CAR 44" },
      forceWhiteBackgroundOnQrCode: true,
      disabled: totpOff,
    }),
  ],
  editor: lexicalEditor({
    features: () => [
      BoldFeature(),
      ItalicFeature(),
      UnorderedListFeature(),
      OrderedListFeature(),
      LinkFeature({ enabledCollections: [] }),
    ],
  }),
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI || requiredEnv("DATABASE_URL") },
    prodMigrations: migrations,
  }),
  typescript: { outputFile: "src/payload-types.ts", autoGenerate: false },
})
  .then(closeInternalCollections)
  .then(hideOrderInVersions);
