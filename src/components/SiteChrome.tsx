import type { ReactNode } from "react";

import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

/** The zine around every public page: the desk, skip link, header and footer. (/admin has its own plain shell.) */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <div aria-hidden className="desk" />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-highlight focus:px-4 focus:py-3 focus:text-paper-ink"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1 overflow-x-clip">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
