import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import { securityHeaders } from "./src/security/headers";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    const panelUrl = process.env.PANEL_URL ?? "http://localhost:3100";
    return [{ source: "/:path*", headers: securityHeaders(panelUrl, process.env.SITE_URL) }];
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
