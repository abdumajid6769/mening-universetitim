import { resolve } from "node:path";
import type { NextConfig } from "next";

// Message catalogs are loaded in request.ts. Only the request-config alias is needed.
const requestConfig = "./src/i18n/request.ts";
const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: process.cwd(), resolveAlias: { "next-intl/config": requestConfig } },
  webpack(config) {
    config.resolve.alias["next-intl/config"] = resolve(config.context, requestConfig);
    return config;
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default config;
