import type { NextConfig } from "next";

/** Public origin of the Cloudflare Worker that serves D1 content and R2 images (worker/). */
const API = process.env.SIGNAL_API_URL ?? "https://signal-api.dhruv575.workers.dev";

const nextConfig: NextConfig = {
  // Images load from the same Worker as the content, so a local API (bun run dev:api) also serves local uploads.
  env: { NEXT_PUBLIC_SIGNAL_IMG_URL: process.env.NEXT_PUBLIC_SIGNAL_IMG_URL ?? API },
  cacheComponents: true,
  partialPrefetching: true,
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    // /admin image uploads go through server actions. The browser resizes first (lib/resize-image.ts) to stay
    // under Vercel's 4.5 MB request limit; this only lifts Next's 1 MB default.
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Uploaded images are served from R2 through the Worker.
    // Optimize public Instagram thumbnails and YouTube posters on our origin too.
    remotePatterns: [
      new URL(`${API}/img/**`),
      new URL("http://localhost:8787/img/**"),
      new URL("https://i.ytimg.com/vi/**"),
      new URL("https://www.instagram.com/p/*/media/?size=l"),
    ],
    minimumCacheTTL: 2678400,
    // Local previews read images from `bun run dev:api` on localhost; production never points here.
    dangerouslyAllowLocalIP: API.startsWith("http://localhost"),
  },
  async redirects() {
    return [{ source: "/blog-instructions", destination: "/articles/write", permanent: true }];
  },
};

export default nextConfig;
