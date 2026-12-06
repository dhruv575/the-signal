import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { ADMIN_LIST, ADMIN_ROW, AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { BadgeArt } from "@/components/Stickers";
import { adminRead, requireDirector } from "@/lib/admin";
import type { AdminProject } from "@/lib/types";
import { Icon, Sep, buttonClass } from "@/ui/primitives";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsAdminPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Projects />
    </Suspense>
  );
}

async function Projects() {
  const v = await requireDirector();
  const projects = (await adminRead<{ items: AdminProject[] }>("/projects"))?.items ?? [];
  return (
    <AdminShell viewer={v}>
      <div className="shell page-in pt-8 pb-16 md:pt-10">
        <AdminHeading
          title="Projects"
          description="Listed projects show on the Projects page. Every project's sticker shows on the cards of the people tagged with it."
          action={
            <Link href="/admin/projects/new" className={buttonClass("primary", "sm")}>
              Add a project
            </Link>
          }
        />
        <ul className={ADMIN_LIST}>
          {projects.map((p) => (
            <li key={p.slug}>
              <Link href={`/admin/projects/${p.slug}`} className={ADMIN_ROW}>
                <span className="flex w-12 shrink-0 justify-center">
                  <BadgeArt badge={p.badge} title={p.title} className="h-9 w-auto max-w-full" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-15 font-medium">{p.title}</span>
                  <span className="flex flex-wrap text-13 text-muted">
                    <span>{p.published ? "Listed" : "Not listed"}</span>
                    <Sep />
                    <span>
                      <span className="num">{p.members}</span> {p.members === 1 ? "person" : "people"}
                    </span>
                    <Sep />
                    <span>{p.href ? "Has a link" : "No link yet"}</span>
                  </span>
                </span>
                <Icon name="chevron" className="size-4 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </AdminShell>
  );
}
