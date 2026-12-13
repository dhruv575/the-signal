import { Alegreya_Sans, Special_Elite } from "next/font/google";

const body = Alegreya_Sans({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-alegreya-sans", display: "swap" });
const heading = Special_Elite({ subsets: ["latin"], weight: "400", variable: "--font-special-elite", display: "swap" });

export const fontVariables = [body.variable, heading.variable].join(" ");
