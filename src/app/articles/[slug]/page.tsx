import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";

import { formatDate } from "@/components/PostRow";
import { getPost, getPosts } from "@/lib/api";
import { imageUrl } from "@/lib/image";
import { absolute, breadcrumbs, clip, jsonLd, pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { Img } from "@/ui/image";
import { Icon, Sep } from "@/ui/primitives";

export async function generateStaticParams() {
  const posts = await getPosts();
  // Cache Components needs at least one param to prerender; an unknown slug renders on demand and 404s.
  return posts.length > 0 ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "_" }];
}

/** Links in article bodies: external ones open a new tab, internal ones use next/link. */
function MarkdownLink({ href = "", children }: { href?: string; children?: ReactNode }) {
  return /^https?:/.test(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : (
    <Link href={href}>{children}</Link>
  );
}
const MARKDOWN: Components = { a: MarkdownLink };

/** First paragraph of Markdown as plain text, for descriptions when there is no summary. */
function firstParagraph(md: string): string {
  const para = md.split(/\n\s*\n/).find((b) => b.trim() && !/^\s*(#|!\[|>|```|[-*] )/.test(b)) ?? "";
  return para.replace(/[*_`[\]]|\(https?:[^)]+\)/g, "").trim();
}

export async function generateMetadata({ params }: PageProps<"/articles/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) return { title: "Not found", robots: { index: false, follow: true } };
  const cover = imageUrl(p.cover);
  return pageMeta({
    title: p.title,
    description: p.summary || firstParagraph(p.bodyMd),
    path: `/articles/${p.slug}`,
    type: "article",
    publishedTime: p.publishedAt,
    image: cover ? { url: cover, alt: p.title } : null,
  });
}

export default async function ArticlePage({ params }: PageProps<"/articles/[slug]">) {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) notFound();
  return (
    <article className="shell-reading pt-6 md:pt-10">
      <Link href="/articles" className="-ml-2 inline-flex min-h-tap items-center gap-1.5 rounded-md px-2 text-15 text-muted hover:text-fg">
        <Icon name="arrow-left" className="size-4" />
        Articles
      </Link>
      <header className="mt-4 mb-8">
        <h1 className="text-32 leading-115 font-semibold tracking-n030 text-balance md:text-40">{p.title}</h1>
        <p className="mt-3 flex text-15 text-muted">
          <span>{p.author}</span>
          <Sep />
          <time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time>
        </p>
      </header>
      {p.cover ? (
        <div className="relative mb-10 aspect-16/9 overflow-hidden rounded-lg">
          <Img src={p.cover} alt="" fill sizes="(min-width: 760px) 680px, 100vw" lcp />
        </div>
      ) : null}
      <div className="prose">
        <ReactMarkdown components={MARKDOWN}>{p.bodyMd}</ReactMarkdown>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@type": "BlogPosting",
            headline: p.title,
            description: clip(p.summary || firstParagraph(p.bodyMd)),
            datePublished: p.publishedAt,
            dateModified: p.updatedAt,
            author: { "@type": "Person", name: p.author },
            publisher: { "@type": "Organization", name: SITE.name, logo: { "@type": "ImageObject", url: absolute("/icon.png") } },
            mainEntityOfPage: absolute(`/articles/${p.slug}`),
            ...(imageUrl(p.cover) ? { image: imageUrl(p.cover) } : {}),
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            breadcrumbs([
              { name: "Articles", path: "/articles" },
              { name: p.title, path: `/articles/${p.slug}` },
            ]),
          ),
        }}
      />
    </article>
  );
}
