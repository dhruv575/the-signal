import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { THEME_COLOR } from "@/lib/brand";
import { OG_DEFAULT, jsonLd } from "@/lib/seo";
import { SITE, SOCIALS } from "@/lib/site";

import { fontVariables } from "./fonts";

import "@/styles/app.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} | Penn`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: { siteName: SITE.name, locale: SITE.locale, type: "website", images: [OG_DEFAULT] },
  twitter: { card: "summary_large_image" },
  appleWebApp: { title: SITE.name, statusBarStyle: "default" },
};

// mobile-web M4/M11/M12: safe areas, keyboard resizes content, theme color per scheme; zoom is never disabled.
export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR.dark },
  ],
};

const ORG = {
  "@type": "Organization",
  name: SITE.name,
  url: SITE.url,
  logo: `${SITE.url}/icon.png`,
  sameAs: SOCIALS.map((s) => s.href),
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="flex min-h-svh flex-col">
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ORG) }} />
      </body>
    </html>
  );
}
