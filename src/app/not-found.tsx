import type { Metadata } from "next";
import Link from "next/link";

import { buttonClass } from "@/ui/primitives";

export const metadata: Metadata = { title: "Page not found" }; // Next adds <meta name="robots" content="noindex"> to 404s itself;

export default function NotFound() {
  return (
    <div className="shell flex min-h-below-header flex-col items-start justify-center gap-5 py-16">
      <p className="num text-15 text-muted">404</p>
      <h1 className="text-32 leading-115 font-semibold tracking-n030 md:text-40">This page is just noise</h1>
      <p className="max-w-reading text-17 leading-160 text-muted-strong">It may have moved, or the link may be wrong. Try one of these instead.</p>
      <div className="flex flex-wrap gap-2">
        <Link href="/" className={buttonClass("primary")}>
          Go home
        </Link>
        <Link href="/projects" className={buttonClass("secondary")}>
          See projects
        </Link>
      </div>
    </div>
  );
}
