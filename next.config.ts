import type { NextConfig } from "next";
import { buildSecurityHeaders } from "./lib/security-headers";

const defaultServerActionOrigins = [
  "wolfe-wedding.com",
  "www.wolfe-wedding.com",
];

const serverActionOrigins = (
  process.env.NEXT_SERVER_ACTION_ALLOWED_ORIGINS ||
  defaultServerActionOrigins.join(",")
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["exceljs", "xlsx"],
  experimental: {
    serverActions: {
      allowedOrigins: serverActionOrigins,
      // The file validator enforces 10 MiB. Leave room for multipart metadata.
      bodySizeLimit: "11mb",
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: buildSecurityHeaders(),
      },
    ];
  },
};

export default nextConfig;
