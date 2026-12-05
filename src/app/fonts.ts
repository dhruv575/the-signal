import { Anton, Archivo_Black, Caveat, DM_Serif_Display, Playfair_Display, Special_Elite } from "next/font/google";
import localFont from "next/font/local";

/** Body text: self-hosted Geist, three weights, swap with a metric-matched fallback (web-responsiveness R12). */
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

/** The zine's handwriting: names, captions, sign-offs. */
export const caveat = Caveat({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-hand", display: "swap" });

/** Cut-out ransom letters mix these three; Special Elite doubles as the typewriter label face. */
export const archivoBlack = Archivo_Black({ subsets: ["latin"], weight: "400", variable: "--font-cut-heavy", display: "swap" });
export const dmSerif = DM_Serif_Display({ subsets: ["latin"], weight: "400", variable: "--font-cut-serif", display: "swap" });
export const specialElite = Special_Elite({ subsets: ["latin"], weight: "400", variable: "--font-type", display: "swap" });

/** More magazine faces for the ransom letters: a condensed poster sans and a heavy italic serif. */
export const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-cut-condensed", display: "swap" });
export const playfair = Playfair_Display({ subsets: ["latin"], weight: ["900"], style: ["italic"], variable: "--font-cut-italic", display: "swap" });

export const fontVariables = [
  geist.variable,
  caveat.variable,
  archivoBlack.variable,
  dmSerif.variable,
  specialElite.variable,
  anton.variable,
  playfair.variable,
].join(" ");
