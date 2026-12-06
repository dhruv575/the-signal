import type { MetadataRoute } from "next";

import { absolute } from "@/lib/seo";

// seo S13: public pages allowed (AI crawlers included, default allow); Next internals, the API and the signed-in /admin kept out.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/_next/", "/api/", "/admin"] }],
    sitemap: absolute("/sitemap.xml"),
  };
}
