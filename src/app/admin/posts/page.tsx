import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { newPost } from "@/app/admin/actions";
import { AdminLoading } from "@/components/admin/AdminLoading";
import { ADMIN_LIST, ADMIN_ROW, AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { formatDate } from "@/components/PostRow";
import { adminRead, requireViewer } from "@/lib/admin";
import type { AdminPostCard, PostStatus } from "@/lib/types";
import { EmptyAction } from "@/ui/feedback";
import { Icon, Sep, buttonClass } from "@/ui/primitives";

export const metadata: Metadata = { title: "Articles" };

const GROUPS: { status: PostStatus; title: string }[] = [
  { status: "draft", title: "Drafts" },
  { status: "scheduled", title: "Scheduled" },
  { status: "published", title: "Published" },
];

/** SQLite's "YYYY-MM-DD HH:MM:SS" (UTC) or ISO, as a Date. */
const when = (s: string) => new Date(/^\d{4}-\d\d-\d\d \d/.test(s) ? `${s.replace(" ", "T")}Z` : s);
const edited = (s: string) =>
  when(s).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });

export default function PostsAdminPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Posts />
    </Suspense>
  );
}

async function Posts() {
  const v = await requireViewer();
  const posts = (await adminRead<{ items: AdminPostCard[] }>("/posts"))?.items ?? [];
  const director = v.role === "director";
  const newButton = (
    <form action={newPost}>
      <button type="submit" className={buttonClass("primary", "sm")}>
        New article
      </button>
    </form>
  );
  return (
    <AdminShell viewer={v}>
      <div className="shell page-in pt-8 pb-16 md:pt-10">
        <AdminHeading
          title="Articles"
          action={newButton}
          description={
            director
              ? "Everyone's drafts are here. Open one to edit, preview and publish it."
              : "Write and preview here; your work saves as you go. When it's ready, tell a co-director and they'll publish it."
          }
        />
        {posts.length === 0 ? (
          <EmptyAction title="No articles yet" body="Start one: it saves as a draft while you write." action={newButton} />
        ) : (
          GROUPS.map((g) => {
            const items = posts.filter((p) => p.status === g.status);
            if (items.length === 0) return null;
            return (
              <section key={g.status} aria-labelledby={`g-${g.status}`} className="mb-10">
                <h2 id={`g-${g.status}`} className="mb-3 text-16 font-semibold">
                  {g.title} <span className="num ml-1 text-14 font-normal text-muted">{items.length}</span>
                </h2>
                <ul className={ADMIN_LIST}>
                  {items.map((p) => (
                    <li key={p.id}>
                      <Link href={`/admin/posts/${p.id}`} className={ADMIN_ROW}>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-15 font-medium">{p.title || "Untitled"}</span>
                          <span className="flex flex-wrap text-13 text-muted">
                            {p.author ? (
                              <>
                                <span>{p.author}</span>
                                <Sep />
                              </>
                            ) : null}
                            {p.status === "scheduled" && p.publishedAt ? <span>Goes live {edited(p.publishedAt)}</span> : null}
                            {p.status === "published" && p.publishedAt ? <span>{formatDate(p.publishedAt)}</span> : null}
                            {p.status === "draft" ? <span>Edited {edited(p.updatedAt)}</span> : null}
                            {p.changed ? (
                              <>
                                <Sep />
                                <span className="font-medium text-fg">Unpublished changes</span>
                              </>
                            ) : null}
                          </span>
                        </span>
                        <Icon name="chevron" className="size-4 text-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })
        )}
      </div>
    </AdminShell>
  );
}
