import Link from "next/link";
import { ViewTransition } from "react";

import { PAPER_IN, postSheet } from "@/lib/transitions";
import type { PostCard } from "@/lib/types";
import { Img } from "@/ui/image";
import { Sep } from "@/ui/primitives";

/** "March 11, 2025". A bare date is taken as written; a full time is shown in Philadelphia's time zone. */
export function formatDate(iso: string): string {
  const full = iso.length > 10;
  return new Date(full ? iso : `${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: full ? "America/New_York" : "UTC",
  });
}

/** An article in a list: full-width row, cover on the right, byline that never wraps the date (R13). */
export function PostRow({ p }: { p: PostCard }) {
  return (
    <ViewTransition name={postSheet(p.slug)} share="sheet" default="none">
      <Link href={`/articles/${p.slug}`} transitionTypes={PAPER_IN} className="press group flex items-start gap-5">
        <div className="min-w-0 flex-1">
          <h2 className="text-20 leading-rule font-semibold tracking-n010 group-hover:underline group-hover:underline-offset-4">{p.title}</h2>
          {p.summary ? <p className="clamp-2 text-15 leading-rule text-muted-strong">{p.summary}</p> : null}
          <p className="flex min-w-0 text-13 leading-rule text-muted">
            <span className="truncate">{p.author}</span>
            <Sep />
            <time dateTime={p.publishedAt} className="shrink-0">
              {formatDate(p.publishedAt)}
            </time>
          </p>
        </div>
        <div className="relative h-rule-3 w-28 shrink-0 overflow-hidden rounded-md outline -outline-offset-1 outline-image-outline sm:h-rule-4 sm:w-40">
          <Img src={p.cover} alt="" fallback={p.title} fill sizes="160px" />
        </div>
      </Link>
    </ViewTransition>
  );
}
