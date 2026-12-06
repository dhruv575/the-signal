// An article as readers see it, as a zine spread: a navy cover title page (cut-out title, typed subtitle, handwritten
// byline), then the article on white paper with the cover taped on, then the body
// (an editor document, or Markdown for older posts). The public article page and the /admin preview share it,
// so a preview is exactly what will be published.
import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";

import { PostBody } from "@/components/PostBody";
import { formatDate } from "@/components/PostRow";
import { PAGE_MOTION, PAPER_OUT, postSheet } from "@/lib/transitions";
import type { DocNode, ImageRef } from "@/lib/types";
import { Img } from "@/ui/image";
import { Icon } from "@/ui/primitives";
import { Hand, Paper, Ransom } from "@/ui/zine";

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
      <article className="page-in pt-6 md:pt-10">
        <div className="shell-reading">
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
        </div>
        {/* The cover page: the title cut out of magazines on the navy cover, the subtitle typed on a strip. */}
        <Paper seed={seed} stock="cover" tilt={0} torn={["bottom"]} pad="spread" wrapClassName="mt-6">
          <header className="mx-auto flex max-w-(--reading) flex-col items-center gap-5 text-center">
            <Ransom as="h1" text={title || "Untitled"} size="lg" className="justify-center" />
            {subtitle ? (
              <Paper seed={`${seed}:sub`} stock="white" pad="sm" tilt={1.5} className="max-w-130">
                <p className="type text-15 leading-140 md:text-17">{subtitle}</p>
              </Paper>
            ) : null}
            <Hand as="p" size="lg" bold tone="yellow">
              by {byline}
              {publishedAt ? (
                <>
                  <span aria-hidden>, </span>
                  <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
                </>
              ) : null}
            </Hand>
          </header>
        </Paper>
        <div className="shell-reading">
          <ViewTransition name={slug ? postSheet(slug) : undefined} share="sheet" default="none">
            <Paper seed={seed} stock="white" pad="lg" tilt={0} className="relative -mt-8 md:-mt-12">
              {cover ? (
                <Paper seed={`${seed}:cover`} stock="white" tape="top" pad="print" tilt={1.4} className="mb-10">
                  <div className="relative aspect-16/9 overflow-hidden bg-surface">
                    <Img src={cover} alt="" fill sizes="(min-width: 760px) 640px, 92vw" lcp className="object-contain" />
                  </div>
                </Paper>
              ) : null}
              <PostBody doc={doc} markdown={markdown} className="post-zine" />
            </Paper>
          </ViewTransition>
        </div>
      </article>
    </ViewTransition>
  );
}
