import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/PageHeader";
import { PostRow } from "@/components/PostRow";
import { getPosts } from "@/lib/api";
import { pageMeta } from "@/lib/seo";
import { EmptyAction } from "@/ui/feedback";
import { buttonClass } from "@/ui/primitives";
import { Paper } from "@/ui/zine";

export async function generateMetadata(): Promise<Metadata> {
  const posts = await getPosts();
  return pageMeta({
    title: "Articles",
    description: "Essays and stories by Penn students, published by The Signal.",
    path: "/articles",
    // An empty index is thin: keep it out of search until there is something to read (seo S9).
    noindex: posts.length === 0,
  });
}

export default async function ArticlesPage() {
  const posts = await getPosts();
  return (
    <>
      <PageHeader title="Articles" intro="Essays and stories by Penn students.">
        <Link href="/articles/write" className={buttonClass("secondary", "sm")}>
          Write for The Signal
        </Link>
      </PageHeader>
      <div className="shell-reading">
        {posts.length > 0 ? (
          <Paper seed="articles" stock="lined-plain" pad="md" tilt={0.6} tape="top">
            <ul className="divide-y divide-line">
              {posts.map((p) => (
                <li key={p.slug}>
                  <PostRow p={p} />
                </li>
              ))}
            </ul>
          </Paper>
        ) : (
          <EmptyAction
            title="The first articles are on their way"
            body="Have a story about Penn worth telling? We'd love to publish it."
            action={
              <Link href="/articles/write" className={buttonClass("primary", "sm")}>
                Submit an article
              </Link>
            }
          />
        )}
      </div>
    </>
  );
}
