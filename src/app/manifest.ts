import type { MetadataRoute } from "next";

import { BRAND_NAVY, THEME_COLOR } from "@/lib/brand";
import { SITE } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.name,
    short_name: "Signal",
    description: SITE.description,
    start_url: "/",
    display: "standalone",
    background_color: THEME_COLOR.light,
    theme_color: BRAND_NAVY,
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
