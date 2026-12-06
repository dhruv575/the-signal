import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ArticleView } from "@/components/ArticleView";
import { docText } from "@/components/PostBody";
import { getPost, getPosts } from "@/lib/api";
import { imageUrl } from "@/lib/image";
import { absolute, breadcrumbs, clip, jsonLd, pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/site";
import type { Post } from "@/lib/types";

export async function generateStaticParams() {
  const posts = await getPosts();
  // Cache Components needs at least one param to prerender; an unknown slug renders on demand and 404s.
  return posts.length > 0 ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "_" }];
}

/** First paragraph of Markdown as plain text. */
function firstParagraph(md: string): string {
  const para = md.split(/\n\s*\n/).find((b) => b.trim() && !/^\s*(#|!\[|>|```|[-*] )/.test(b)) ?? "";
  return para.replace(/[*_`[\]]|\(https?:[^)]+\)/g, "").trim();
}

/** The search/share description: SEO description, summary, subtitle, then the opening text. */
function description(p: Post): string {
  return p.seoDescription || p.summary || p.subtitle || (p.doc ? docText(p.doc) : firstParagraph(p.bodyMd));
}

export async function generateMetadata({ params }: PageProps<"/articles/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) return { title: "Not found", robots: { index: false, follow: true } };
  const cover = imageUrl(p.cover);
  return pageMeta({
    title: p.seoTitle || p.title,
    description: description(p),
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
  const authors = p.authors.length > 0 ? p.authors.map((a) => ({ "@type": "Person", name: a.name })) : [{ "@type": "Person", name: p.author }];
  return (
    <>
      <ArticleView
        seed={`post:${p.slug}`}
        slug={p.slug}
        title={p.title}
        subtitle={p.subtitle}
        byline={p.author}
        publishedAt={p.publishedAt}
        cover={p.cover}
        doc={p.doc}
        markdown={p.bodyMd}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@type": "BlogPosting",
            headline: p.title,
            description: clip(description(p)),
            datePublished: p.publishedAt,
            dateModified: p.updatedAt,
            author: authors.length === 1 ? authors[0] : authors,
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
    </>
  );
}
