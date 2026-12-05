"use client";
// Route-level error boundary: the content API failed or a render threw. Offers a retry, keeps the chrome.
import Link from "next/link";

import { Button, buttonClass } from "@/ui/primitives";

export default function RouteError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="shell flex min-h-below-header flex-col items-start justify-center gap-5 py-16">
      <h1 className="text-32 leading-115 font-semibold tracking-n030">Something went wrong</h1>
      <p className="max-w-reading text-17 leading-160 text-muted-strong">We couldn&apos;t load this page. It&apos;s usually temporary.</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => retry()}>Try again</Button>
        <Link href="/" className={buttonClass("secondary")}>
          Go home
        </Link>
      </div>
    </div>
  );
}
