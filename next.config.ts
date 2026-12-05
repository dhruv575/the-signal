import type { NextConfig } from "next";

/** Public origin of the Cloudflare Worker that serves D1 content and R2 images (worker/). */
const API = process.env.SIGNAL_API_URL ?? "https://signal-api.dhruv575.workers.dev";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    // Every image is served from R2 through the Worker (scripts/upload-assets.ts, scripts/mirror-images.ts).
    remotePatterns: [new URL(`${API}/img/**`), new URL("http://localhost:8787/img/**")],
    minimumCacheTTL: 2678400,
    // Local previews read images from `bun run dev:api` on localhost; production never points here.
    dangerouslyAllowLocalIP: API.startsWith("http://localhost"),
  },
  async redirects() {
    return [{ source: "/blog-instructions", destination: "/articles/write", permanent: true }];
  },
};

export default nextConfig;
