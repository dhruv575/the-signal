import localFont from "next/font/local";

/** Self-hosted Geist, three weights, swap with a metric-matched fallback (web-responsiveness R12). */
export const geist = localFont({
  src: [
    { path: "../../node_modules/geist/dist/fonts/geist-sans/Geist-Regular.woff2", weight: "400", style: "normal" },
    { path: "../../node_modules/geist/dist/fonts/geist-sans/Geist-Medium.woff2", weight: "500", style: "normal" },
    { path: "../../node_modules/geist/dist/fonts/geist-sans/Geist-SemiBold.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-geist-sans",
  display: "swap",
  adjustFontFallback: "Arial",
});
