import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { ProjectForm } from "@/components/admin/ProjectForm";
import { adminRead, requireDirector } from "@/lib/admin";
import type { AdminProject } from "@/lib/types";
import { FormMessage } from "@/ui/form";

export const metadata: Metadata = { title: "Edit project" };

export default function EditProjectPage({ params, searchParams }: PageProps<"/admin/projects/[slug]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <EditProject params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditProject({ params, searchParams }: Pick<PageProps<"/admin/projects/[slug]">, "params" | "searchParams">) {
  const v = await requireDirector();
  const [{ slug }, { added }] = await Promise.all([params, searchParams]);
  const projects = (await adminRead<{ items: AdminProject[] }>("/projects"))?.items ?? [];
  const p = projects.find((x) => x.slug === slug);
  if (!p) notFound();
  return (
    <AdminShell viewer={v}>
      <div className="shell-reading page-in pt-6 pb-16 md:pt-8">
        <AdminHeading title={p.title} back={{ href: "/admin/projects", label: "Projects" }} />
        {added ? (
          <div className="mb-8">
            <FormMessage tone="done">Added. Members can now tag themselves with it.</FormMessage>
          </div>
        ) : null}
        <ProjectForm key={p.slug} project={p} nextSort={p.sort} />
      </div>
    </AdminShell>
  );
}
