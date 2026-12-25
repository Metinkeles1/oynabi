import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // Küçük CSS dosyası sayfanın içinde gelir, ilk görüntü ayrı bir isteği beklemez.
  experimental: { inlineCss: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
