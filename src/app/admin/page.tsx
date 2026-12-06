import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { MemberCard } from "@/components/MemberGrid";
import { adminRead, requireViewer } from "@/lib/admin";
import type { AdminMember, AdminPostCard } from "@/lib/types";
import { Icon } from "@/ui/primitives";

export const metadata: Metadata = { title: { absolute: "Admin | The Signal" } };

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const v = await requireViewer();
  const [me, posts, { welcome }] = await Promise.all([
    adminRead<AdminMember>(`/members/${encodeURIComponent(v.memberSlug)}`),
    adminRead<{ items: AdminPostCard[] }>("/posts"),
    searchParams,
  ]);
  const mine = posts?.items.filter((p) => p.mine) ?? [];
  const drafts = mine.filter((p) => p.status === "draft").length;
  const director = v.role === "director";
  const first = v.name.split(" ")[0];
  const tiles = [
    { href: "/admin/profile", title: "Your profile", body: "Photo, class, schools, what you're into and your projects." },
    { href: "/admin/posts", title: "Articles", body: drafts > 0 ? `${drafts} draft${drafts === 1 ? "" : "s"} in progress.` : "Write something for the site." },
    ...(director
      ? [
          { href: "/admin/people", title: "People", body: "Everyone's profiles and logins. Add someone new." },
          { href: "/admin/projects", title: "Projects", body: "Links, stickers, and what's listed on the Projects page." },
        ]
      : []),
  ];
  return (
    <AdminShell viewer={v}>
      <div className="shell page-in pt-8 pb-16 md:pt-10">
        <AdminHeading
          title={welcome ? `Welcome, ${first}` : `Hi, ${first}`}
          description={welcome ? "You're all set. Start with your profile so your card looks right." : undefined}
        />
        <div className="grid gap-10 lg:grid-cols-3">
          <ul className="grid content-start gap-3 sm:grid-cols-2 lg:col-span-2">
            {tiles.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="press flex h-full items-start gap-3 rounded-lg border border-line p-5 transition-ink hover:bg-surface-subtle">
                  <span className="min-w-0 flex-1">
                    <span className="block text-16 font-semibold">{t.title}</span>
                    <span className="mt-1 block text-14 leading-150 text-muted">{t.body}</span>
                  </span>
                  <Icon name="chevron" className="mt-1 size-4 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
          {me ? (
            <section aria-labelledby="your-card" className="flex flex-col gap-3">
              <h2 id="your-card" className="text-14 font-medium text-muted">
                Your card on the team page
              </h2>
              <ul>
                <MemberCard m={me} />
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </AdminShell>
  );
}
