import type { Metadata } from "next";
import Link from "next/link";

import { buttonClass } from "@/ui/primitives";
import { Hand, Paper, Ransom } from "@/ui/zine";

export const metadata: Metadata = { title: "Page not found" }; // Next adds <meta name="robots" content="noindex"> to 404s itself;

export default function NotFound() {
  return (
    <div className="shell flex min-h-below-header flex-col items-start justify-center gap-5 py-16">
      <Hand size="lg" tone="inherit">
        page 404
      </Hand>
      <Ransom as="h1" text="This page is just noise" size="lg" />
      <Paper seed="404" stock="white" pad="md" tilt={1.5} torn={["bottom"]} wrapClassName="max-w-reading">
        <p className="text-17 leading-160 text-paper-ink">It may have moved, or the link may be wrong. Try one of these instead.</p>
      </Paper>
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
