import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminLoading } from "@/components/admin/AdminLoading";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { ProjectForm } from "@/components/admin/ProjectForm";
import { adminRead, requireDirector } from "@/lib/admin";
import type { AdminProject } from "@/lib/types";

export const metadata: Metadata = { title: "Add a project" };

export default function NewProjectPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <NewProject />
    </Suspense>
  );
}

async function NewProject() {
  const v = await requireDirector();
  const projects = (await adminRead<{ items: AdminProject[] }>("/projects"))?.items ?? [];
  return (
    <AdminShell viewer={v}>
      <div className="shell-reading page-in pt-6 pb-16 md:pt-8">
        <AdminHeading title="Add a project" back={{ href: "/admin/projects", label: "Projects" }} />
        <ProjectForm project={null} nextSort={Math.max(0, ...projects.map((p) => p.sort)) + 1} />
      </div>
    </AdminShell>
  );
}
