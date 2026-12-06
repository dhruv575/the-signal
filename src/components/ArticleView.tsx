// An article as readers see it: title, subtitle, byline and date on white paper, the cover, then the body
// (an editor document, or Markdown for older posts). The public article page and the /admin preview share it,
// so a preview is exactly what will be published.
import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";

import { PostBody } from "@/components/PostBody";
import { formatDate } from "@/components/PostRow";
import { PAGE_MOTION, PAPER_OUT, postSheet } from "@/lib/transitions";
import type { DocNode, ImageRef } from "@/lib/types";
import { Img } from "@/ui/image";
import { Icon, Sep } from "@/ui/primitives";
import { Hand, Paper } from "@/ui/zine";

export interface ArticleViewProps {
  seed: string;
  title: string;
  subtitle: string;
  byline: string;
  /** Null for an unpublished draft. */
  publishedAt: string | null;
  cover: ImageRef | null;
  doc: DocNode | null;
  markdown: string;
  /** Above the paper: the back link on the site, the preview notice in /admin. */
  top?: ReactNode;
  /** The article's slug: its row on /articles morphs into this sheet. */
  slug?: string;
}

export function ArticleView({ seed, title, subtitle, byline, publishedAt, cover, doc, markdown, top, slug }: ArticleViewProps) {
  return (
    <ViewTransition {...PAGE_MOTION}>
      <article className="shell-reading page-in pt-6 md:pt-10">
        {top ?? (
          <Link
            href="/articles"
            transitionTypes={PAPER_OUT}
            className="press type inline-flex min-h-tap items-center gap-1.5 bg-paper-ink px-3 text-14 text-paper shadow-paper"
          >
            <Icon name="arrow-left" className="size-4" />
            Articles
          </Link>
        )}
        <ViewTransition name={slug ? postSheet(slug) : undefined} share="sheet" default="none">
          <Paper seed={seed} stock="white" pad="lg" tilt={0.5} className="mt-6">
            <header className="mb-8">
              <Hand as="h1" size="xl" bold tone="ink">
                {title || "Untitled"}
              </Hand>
              {subtitle ? <p className="mt-3 text-20 leading-140 text-muted-strong">{subtitle}</p> : null}
              <p className="mt-4 flex flex-wrap text-15 text-muted">
                <span>{byline}</span>
                {publishedAt ? (
                  <>
                    <Sep />
                    <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
                  </>
                ) : null}
              </p>
            </header>
            {cover ? (
              <div className="relative mb-10 aspect-16/9 overflow-hidden">
                <Img src={cover} alt="" fill sizes="(min-width: 760px) 680px, 100vw" lcp />
              </div>
            ) : null}
            <PostBody doc={doc} markdown={markdown} />
          </Paper>
        </ViewTransition>
      </article>
    </ViewTransition>
  );
}
