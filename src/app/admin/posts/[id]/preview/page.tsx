import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { ArticleView } from "@/components/ArticleView";
import { SiteChrome } from "@/components/SiteChrome";
import { adminRead, requireViewer } from "@/lib/admin";
import { getMembers } from "@/lib/api";
import type { AdminPost } from "@/lib/types";
import { Icon } from "@/ui/primitives";

export const metadata: Metadata = { title: "Preview" };

export default function PreviewPage({ params }: PageProps<"/admin/posts/[id]/preview">) {
  return (
    <Suspense fallback={<AdminLoading label="Loading the preview" />}>
      <Preview params={params} />
    </Suspense>
  );
}

/** "Ava Chen", "Ava Chen and Bill Chen", "A, B and C". */
function byline(names: string[]): string {
  if (names.length <= 2) return names.join(" and ");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

async function Preview({ params }: Pick<PageProps<"/admin/posts/[id]/preview">, "params">) {
  await requireViewer();
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const [post, members] = await Promise.all([adminRead<AdminPost>(`/posts/${id}`), getMembers()]);
  if (!post) notFound();
  const d = post.draft;
  const names = d.authors.map((s) => members.find((m) => m.slug === s)?.name).filter((n): n is string => Boolean(n));
  // The preview wears the real site (zine chrome and all), so it shows exactly how the article will look.
  return (
    <SiteChrome>
      <ArticleView
        seed={`post:${d.slug || post.id}`}
        title={d.title}
        subtitle={d.subtitle}
        byline={byline(names) || post.author}
        publishedAt={post.status === "draft" ? null : post.publishedAt}
        cover={d.cover}
        doc={post.legacyMd ? null : d.doc}
        markdown={post.legacyMd ?? ""}
        top={
          <div className="paper-highlight flex flex-wrap items-center justify-between gap-3 px-4 py-2 text-15 text-paper-ink shadow-paper">
            <p>
              <span className="font-semibold">Preview.</span> {post.status === "published" ? "Changes here aren't live yet." : "Not published yet."}
            </p>
            <Link href={`/admin/posts/${post.id}`} className="press inline-flex min-h-tap items-center gap-1.5 font-medium underline underline-offset-4">
              <Icon name="arrow-left" className="size-4" />
              Back to editing
            </Link>
          </div>
        }
      />
    </SiteChrome>
  );
}
