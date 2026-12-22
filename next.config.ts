import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { missingSnapshotWarning } from "./src/lib/cms/client";

type RemotePattern = NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number];

function cmsImagePattern(): RemotePattern[] {
  const raw = process.env.CMS_URL?.trim();
  if (!raw) return [];
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return [];
    return [
      {
        protocol: url.protocol === "https:" ? "https" : "http",
        hostname: url.hostname,
        ...(url.port ? { port: url.port } : {}),
        pathname: "/api/media/file/**",
      },
    ];
  } catch {
    return [];
  }
}

function allowLocalCmsImages(): boolean {
  if (process.env.NODE_ENV !== "development") return false;
  try {
    const { hostname } = new URL(process.env.CMS_URL?.trim() ?? "");
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
  } catch {
    return false;
  }
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      ...cmsImagePattern(),
    ],
    dangerouslyAllowLocalIP: allowLocalCmsImages(),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const WARNED_ENV = "SHINECAR_MIGAWKA_OSTRZEZENIE";

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD && !process.env[WARNED_ENV]) {
    const warning = missingSnapshotWarning();
    if (warning) {
      console.warn(warning);
      process.env[WARNED_ENV] = "1";
    }
  }
  return nextConfig;
}
