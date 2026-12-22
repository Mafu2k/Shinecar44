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
import type { CollectionConfig, Plugin } from "payload";
import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import { Bars } from "./collections/Bars";
import { LoginAttempts } from "./collections/LoginAttempts";
import { MAX_UPLOAD_BYTES, Media, TOO_LARGE_MESSAGE } from "./collections/Media";
import { Offers } from "./collections/Offers";
import { Projects } from "./collections/Projects";
import { HomePage } from "./globals/HomePage";
import { blobStorageOptions } from "./storage";
import { backupEndpoint } from "./endpoints/backup";
import { USERS_SLUG, Users } from "./collections/Users";
import { migrations } from "./migrations";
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

const collections: CollectionConfig[] = [Users, LoginAttempts, Media, Offers, Bars, Projects];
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
    components: {
      providers: ["/components/UploadDownscaleProvider#UploadDownscaleProvider"],
    },
    importMap: {
      autoGenerate: !totpOff,
      baseDir: dirname,
      importMapFile: path.resolve(dirname, "app/(payload)/[panel]/importMap.js"),
    },
    meta: {
      robots: "noindex, nofollow",
      titleSuffix: " | Panel SHINE CAR 44",
    },
  },
  i18n: {
    fallbackLanguage: "pl",
    supportedLanguages: { pl },
  },
  collections,
  globals: [HomePage],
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
    pool: { connectionString: requiredEnv("DATABASE_URI") },
    prodMigrations: migrations,
  }),
  typescript: { outputFile: "src/payload-types.ts", autoGenerate: false },
});
